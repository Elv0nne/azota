import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import { db, parseJson, UPLOADS_DIR } from '../db.js';
import { authMiddleware, requireTeacher } from '../middleware/auth.js';

const router = Router();

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `hw-${Date.now()}-${Math.random().toString(36).slice(2, 7)}${ext}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 20 * 1024 * 1024 } });

function makeHwCode(): string {
  return 'BT' + Math.random().toString(36).slice(2, 8).toUpperCase();
}

router.get('/', authMiddleware, (req, res) => {
  if (req.user!.role === 'teacher') {
    const rows = db
      .prepare(
        `SELECT h.*,
          (SELECT COUNT(*) FROM homework_submissions s WHERE s.homework_id = h.id) as submission_count,
          (SELECT COUNT(*) FROM homework_submissions s WHERE s.homework_id = h.id AND s.status = 'graded') as graded_count
         FROM homeworks h WHERE h.teacher_id = ? ORDER BY h.created_at DESC`
      )
      .all(req.user!.id) as any[];
    res.json({ homeworks: rows.map((r) => ({ ...r, class_ids: parseJson(r.class_ids_json, []) })) });
    return;
  }

  const joined = db.prepare('SELECT class_id FROM class_members WHERE student_id = ?').all(req.user!.id) as { class_id: number }[];
  const joinedSet = new Set(joined.map((c) => c.class_id));
  const rows = db
    .prepare(
      `SELECT h.*, u.name as teacher_name
       FROM homeworks h JOIN users u ON u.id = h.teacher_id
       ORDER BY h.created_at DESC`
    )
    .all() as any[];
  const mySubs = db.prepare('SELECT * FROM homework_submissions WHERE student_id = ?').all(req.user!.id) as any[];

  const visible = rows
    .filter((h) => {
      const cids = parseJson<number[]>(h.class_ids_json, []);
      return cids.length === 0 || cids.some((id) => joinedSet.has(id));
    })
    .map((h) => ({
      ...h,
      class_ids: parseJson(h.class_ids_json, []),
      my_submission: mySubs.find((s) => s.homework_id === h.id) || null,
    }));
  res.json({ homeworks: visible });
});

router.post('/', authMiddleware, requireTeacher, (req, res) => {
  const { title, subject, description, attachment_url, due_date, class_ids } = req.body;
  if (!title?.trim()) {
    res.status(400).json({ error: 'Vui lòng nhập tiêu đề bài tập.' });
    return;
  }
  const code = makeHwCode();
  const result = db
    .prepare(
      `INSERT INTO homeworks (teacher_id, code, title, subject, description, attachment_url, due_date, class_ids_json, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'published', ?)`
    )
    .run(
      req.user!.id,
      code,
      title.trim(),
      subject || 'Toán học',
      description || '',
      attachment_url || '',
      due_date || '',
      JSON.stringify(class_ids || []),
      new Date().toISOString()
    );
  const hw = db.prepare('SELECT * FROM homeworks WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({ homework: hw });
});

router.post('/upload', authMiddleware, upload.array('files', 5), (req, res) => {
  const files = (req.files as Express.Multer.File[]) || [];
  const urls = files.map((f) => `/uploads/${f.filename}`);
  res.json({ urls });
});

router.get('/:id', authMiddleware, (req, res) => {
  const hwId = Number(req.params.id);
  const hw = db
    .prepare('SELECT h.*, u.name as teacher_name FROM homeworks h JOIN users u ON u.id = h.teacher_id WHERE h.id = ?')
    .get(hwId) as any;
  if (!hw) {
    res.status(404).json({ error: 'Không tìm thấy bài tập.' });
    return;
  }

  let submissions: any[] = [];
  if (req.user!.role === 'teacher') {
    submissions = db
      .prepare('SELECT * FROM homework_submissions WHERE homework_id = ? ORDER BY submitted_at DESC')
      .all(hwId)
      .map((s: any) => ({
        ...s,
        attachment_urls: parseJson(s.attachment_urls_json, []),
        annotations: parseJson(s.annotations_json, []),
      }));
  } else {
    const sub = db
      .prepare('SELECT * FROM homework_submissions WHERE homework_id = ? AND student_id = ?')
      .get(hwId, req.user!.id) as any;
    if (sub) {
      submissions = [
        {
          ...sub,
          attachment_urls: parseJson(sub.attachment_urls_json, []),
          annotations: parseJson(sub.annotations_json, []),
        },
      ];
    }
  }
  res.json({
    homework: { ...hw, class_ids: parseJson(hw.class_ids_json, []) },
    submissions,
  });
});

router.delete('/:id', authMiddleware, requireTeacher, (req, res) => {
  db.prepare('DELETE FROM homeworks WHERE id = ? AND teacher_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

// Student submits or updates homework
router.post('/:id/submit', authMiddleware, (req, res) => {
  const hwId = Number(req.params.id);
  const { content, attachment_urls } = req.body as { content?: string; attachment_urls?: string[] };
  if (!content?.trim() && (!attachment_urls || attachment_urls.length === 0)) {
    res.status(400).json({ error: 'Vui lòng nhập nội dung bài làm hoặc đính kèm ảnh/tệp.' });
    return;
  }

  const clsRow = db
    .prepare(
      `SELECT c.name FROM class_members m JOIN classes c ON c.id = m.class_id WHERE m.student_id = ? LIMIT 1`
    )
    .get(req.user!.id) as { name: string } | undefined;

  const existing = db
    .prepare('SELECT id FROM homework_submissions WHERE homework_id = ? AND student_id = ?')
    .get(hwId, req.user!.id) as { id: number } | undefined;

  const now = new Date().toISOString();
  if (existing) {
    db.prepare(
      `UPDATE homework_submissions SET content = ?, attachment_urls_json = ?, status = 'submitted', submitted_at = ? WHERE id = ?`
    ).run(content || '', JSON.stringify(attachment_urls || []), now, existing.id);
    const updated = db.prepare('SELECT * FROM homework_submissions WHERE id = ?').get(existing.id) as any;
    res.json({ submission: { ...updated, attachment_urls: parseJson(updated.attachment_urls_json, []) } });
    return;
  }

  const ins = db
    .prepare(
      `INSERT INTO homework_submissions (homework_id, student_id, student_name, student_class, content, attachment_urls_json, status, submitted_at)
       VALUES (?, ?, ?, ?, ?, ?, 'submitted', ?)`
    )
    .run(
      hwId,
      req.user!.id,
      req.user!.name,
      clsRow?.name || 'Tự do',
      content || '',
      JSON.stringify(attachment_urls || []),
      now
    );
  const created = db.prepare('SELECT * FROM homework_submissions WHERE id = ?').get(Number(ins.lastInsertRowid)) as any;
  res.status(201).json({ submission: { ...created, attachment_urls: parseJson(created.attachment_urls_json, []) } });
});

// Teacher grades homework submission
router.put('/submissions/:subId/grade', authMiddleware, requireTeacher, (req, res) => {
  const subId = Number(req.params.subId);
  const { score, teacher_comment, status, annotations } = req.body as {
    score?: number | null;
    teacher_comment?: string;
    status?: 'graded' | 'redo';
    annotations?: any[];
  };
  const nextStatus = status === 'redo' ? 'redo' : 'graded';
  db.prepare(
    `UPDATE homework_submissions
     SET score = ?, teacher_comment = ?, status = ?, annotations_json = ?, graded_at = ?
     WHERE id = ?`
  ).run(
    score !== undefined && score !== null ? Number(score) : null,
    teacher_comment || '',
    nextStatus,
    JSON.stringify(annotations || []),
    new Date().toISOString(),
    subId
  );
  const updated = db.prepare('SELECT * FROM homework_submissions WHERE id = ?').get(subId) as any;
  res.json({
    submission: {
      ...updated,
      attachment_urls: parseJson(updated.attachment_urls_json, []),
      annotations: parseJson(updated.annotations_json, []),
    },
  });
});

export default router;
