import { Router } from 'express';
import { db } from '../db.js';
import { authMiddleware, requireTeacher } from '../middleware/auth.js';

const router = Router();

function makeJoinCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

// List classes (for teacher: owned classes; for student: joined classes)
router.get('/', authMiddleware, (req, res) => {
  if (req.user!.role === 'teacher') {
    const rows = db
      .prepare(
        `SELECT c.*, (SELECT COUNT(*) FROM class_members m WHERE m.class_id = c.id) as member_count
         FROM classes c WHERE c.teacher_id = ? ORDER BY c.created_at DESC`
      )
      .all(req.user!.id);
    res.json({ classes: rows });
    return;
  }
  const rows = db
    .prepare(
      `SELECT c.*, u.name as teacher_name,
        (SELECT COUNT(*) FROM class_members m2 WHERE m2.class_id = c.id) as member_count
       FROM classes c
       JOIN class_members m ON m.class_id = c.id
       JOIN users u ON u.id = c.teacher_id
       WHERE m.student_id = ?
       ORDER BY m.joined_at DESC`
    )
    .all(req.user!.id);
  res.json({ classes: rows });
});

router.post('/', authMiddleware, requireTeacher, (req, res) => {
  const { name, grade, school_year } = req.body as { name?: string; grade?: string; school_year?: string };
  if (!name?.trim()) {
    res.status(400).json({ error: 'Vui lòng nhập tên lớp học.' });
    return;
  }
  let joinCode = makeJoinCode();
  while (db.prepare('SELECT id FROM classes WHERE join_code = ?').get(joinCode)) {
    joinCode = makeJoinCode();
  }
  const result = db
    .prepare(
      `INSERT INTO classes (teacher_id, name, grade, school_year, join_code, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(
      req.user!.id,
      name.trim(),
      grade?.trim() || 'Khối 12',
      school_year?.trim() || '2025-2026',
      joinCode,
      new Date().toISOString()
    );
  const created = db
    .prepare('SELECT *, 0 as member_count FROM classes WHERE id = ?')
    .get(Number(result.lastInsertRowid));
  res.status(201).json({ classItem: created });
});

router.get('/:id', authMiddleware, (req, res) => {
  const classId = Number(req.params.id);
  const cls = db.prepare('SELECT * FROM classes WHERE id = ?').get(classId) as any;
  if (!cls) {
    res.status(404).json({ error: 'Không tìm thấy lớp học.' });
    return;
  }
  const members = db
    .prepare('SELECT * FROM class_members WHERE class_id = ? ORDER BY student_name ASC')
    .all(classId);
  res.json({ classItem: cls, members });
});

router.put('/:id', authMiddleware, requireTeacher, (req, res) => {
  const classId = Number(req.params.id);
  const { name, grade, school_year } = req.body as { name?: string; grade?: string; school_year?: string };
  db.prepare(
    `UPDATE classes SET name = COALESCE(?, name), grade = COALESCE(?, grade), school_year = COALESCE(?, school_year)
     WHERE id = ? AND teacher_id = ?`
  ).run(name?.trim() || null, grade?.trim() || null, school_year?.trim() || null, classId, req.user!.id);
  const updated = db.prepare('SELECT * FROM classes WHERE id = ?').get(classId);
  res.json({ classItem: updated });
});

router.delete('/:id', authMiddleware, requireTeacher, (req, res) => {
  db.prepare('DELETE FROM classes WHERE id = ? AND teacher_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

// Add single or bulk students to class
router.post('/:id/members', authMiddleware, requireTeacher, (req, res) => {
  const classId = Number(req.params.id);
  const cls = db.prepare('SELECT id FROM classes WHERE id = ? AND teacher_id = ?').get(classId, req.user!.id);
  if (!cls) {
    res.status(404).json({ error: 'Lớp học không tồn tại.' });
    return;
  }
  const { student_name, student_code, dob, bulkText } = req.body as {
    student_name?: string;
    student_code?: string;
    dob?: string;
    bulkText?: string;
  };

  const insertMember = db.prepare(
    `INSERT INTO class_members (class_id, student_id, student_name, student_code, dob, joined_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  );
  const now = new Date().toISOString();
  let added = 0;

  if (bulkText?.trim()) {
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    for (const line of lines) {
      const parts = line.split(/[,;\t|]+/).map((p) => p.trim());
      const name = parts[0];
      if (!name) continue;
      const code = parts[1] || `HS${Math.floor(10000 + Math.random() * 89999)}`;
      const d = parts[2] || '';
      const matchedUser = db.prepare('SELECT id FROM users WHERE student_code = ?').get(code) as { id: number } | undefined;
      insertMember.run(classId, matchedUser?.id ?? null, name, code, d, now);
      added++;
    }
  } else if (student_name?.trim()) {
    const code = student_code?.trim() || `HS${Math.floor(10000 + Math.random() * 89999)}`;
    const matchedUser = db.prepare('SELECT id FROM users WHERE student_code = ?').get(code) as { id: number } | undefined;
    insertMember.run(classId, matchedUser?.id ?? null, student_name.trim(), code, dob || '', now);
    added = 1;
  } else {
    res.status(400).json({ error: 'Vui lòng nhập tên học sinh hoặc danh sách học sinh.' });
    return;
  }

  const members = db.prepare('SELECT * FROM class_members WHERE class_id = ? ORDER BY student_name ASC').all(classId);
  res.status(201).json({ added, members });
});

router.delete('/:id/members/:memberId', authMiddleware, requireTeacher, (req, res) => {
  db.prepare('DELETE FROM class_members WHERE id = ? AND class_id = ?').run(
    Number(req.params.memberId),
    Number(req.params.id)
  );
  res.json({ ok: true });
});

// Student joins class by join_code
router.post('/join', authMiddleware, (req, res) => {
  const { join_code } = req.body as { join_code?: string };
  if (!join_code?.trim()) {
    res.status(400).json({ error: 'Vui lòng nhập mã lớp học.' });
    return;
  }
  const cls = db
    .prepare('SELECT * FROM classes WHERE UPPER(join_code) = UPPER(?)')
    .get(join_code.trim()) as any;
  if (!cls) {
    res.status(404).json({ error: 'Không tìm thấy lớp học với mã này.' });
    return;
  }
  const already = db
    .prepare('SELECT id FROM class_members WHERE class_id = ? AND student_id = ?')
    .get(cls.id, req.user!.id);
  if (already) {
    res.json({ classItem: cls, alreadyJoined: true });
    return;
  }
  db.prepare(
    `INSERT INTO class_members (class_id, student_id, student_name, student_code, dob, joined_at)
     VALUES (?, ?, ?, ?, '', ?)`
  ).run(cls.id, req.user!.id, req.user!.name, req.user!.student_code, new Date().toISOString());

  res.status(201).json({ classItem: cls, alreadyJoined: false });
});

export default router;
