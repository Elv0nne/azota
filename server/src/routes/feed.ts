import { Router } from 'express';
import { db } from '../db.js';
import { authMiddleware, requireTeacher } from '../middleware/auth.js';

const router = Router();

router.get('/', authMiddleware, (req, res) => {
  if (req.user!.role === 'teacher') {
    const rows = db
      .prepare(
        `SELECT a.*, c.name as class_name, u.name as teacher_name
         FROM announcements a
         LEFT JOIN classes c ON c.id = a.class_id
         JOIN users u ON u.id = a.teacher_id
         WHERE a.teacher_id = ?
         ORDER BY a.created_at DESC`
      )
      .all(req.user!.id);
    res.json({ announcements: rows });
    return;
  }

  const rows = db
    .prepare(
      `SELECT a.*, c.name as class_name, u.name as teacher_name
       FROM announcements a
       LEFT JOIN classes c ON c.id = a.class_id
       JOIN users u ON u.id = a.teacher_id
       WHERE (a.class_id IS NULL
          OR a.class_id IN (SELECT class_id FROM class_members WHERE student_id = ?))
          AND a.teacher_id NOT IN (SELECT teacher_id FROM hidden_teachers WHERE student_id = ?)
       ORDER BY a.created_at DESC`
    )
    .all(req.user!.id, req.user!.id);
  res.json({ announcements: rows });
});

// List teachers / class communities for Student Feed
router.get('/teachers', authMiddleware, (req, res) => {
  const hiddenRows = db
    .prepare('SELECT teacher_id FROM hidden_teachers WHERE student_id = ?')
    .all(req.user!.id) as { teacher_id: number }[];
  const hiddenSet = new Set(hiddenRows.map((h) => h.teacher_id));

  const rows = db
    .prepare(
      `SELECT u.id as teacher_id, u.name as teacher_name, u.avatar_color,
        GROUP_CONCAT(DISTINCT c.name) as class_names,
        (SELECT COUNT(DISTINCT m2.student_code) FROM class_members m2 JOIN classes c2 ON c2.id = m2.class_id WHERE c2.teacher_id = u.id) as student_count,
        (SELECT COUNT(*) FROM announcements a WHERE a.teacher_id = u.id) as post_count
       FROM classes c
       JOIN users u ON u.id = c.teacher_id
       LEFT JOIN class_members m ON m.class_id = c.id
       WHERE m.student_id = ? OR EXISTS (SELECT 1 FROM users u2 WHERE u2.id = ? AND u2.role = 'student')
       GROUP BY u.id`
    )
    .all(req.user!.id, req.user!.id) as any[];

  res.json({
    teachers: rows.map((r) => ({
      ...r,
      isHidden: hiddenSet.has(r.teacher_id),
    })),
  });
});

router.post('/teachers/:teacherId/hide', authMiddleware, (req, res) => {
  db.prepare('INSERT OR IGNORE INTO hidden_teachers (student_id, teacher_id, hidden_at) VALUES (?, ?, ?)').run(
    req.user!.id,
    Number(req.params.teacherId),
    new Date().toISOString()
  );
  res.json({ ok: true });
});

router.delete('/teachers/:teacherId/hide', authMiddleware, (req, res) => {
  db.prepare('DELETE FROM hidden_teachers WHERE student_id = ? AND teacher_id = ?').run(
    req.user!.id,
    Number(req.params.teacherId)
  );
  res.json({ ok: true });
});

// Specific Teacher Community Feed + Calendar Events
router.get('/teacher/:teacherId', authMiddleware, (req, res) => {
  const teacherId = Number(req.params.teacherId);
  const category = String(req.query.category || 'all');

  const teacher = db
    .prepare(
      `SELECT u.id, u.name, u.avatar_color,
        (SELECT GROUP_CONCAT(name, ', ') FROM classes WHERE teacher_id = u.id) as class_names,
        (SELECT COUNT(DISTINCT m.student_code) FROM class_members m JOIN classes c ON c.id = m.class_id WHERE c.teacher_id = u.id) as student_count
       FROM users u WHERE u.id = ?`
    )
    .get(teacherId) as any;

  if (!teacher) {
    res.status(404).json({ error: 'Không tìm thấy giáo viên.' });
    return;
  }

  let posts = db
    .prepare(
      `SELECT a.*, c.name as class_name, u.name as teacher_name
       FROM announcements a
       LEFT JOIN classes c ON c.id = a.class_id
       JOIN users u ON u.id = a.teacher_id
       WHERE a.teacher_id = ?
       ORDER BY a.created_at DESC`
    )
    .all(teacherId) as any[];

  if (category !== 'all') {
    posts = posts.filter((p) => (p.category || 'announcement') === category);
  }

  const events = db
    .prepare('SELECT * FROM calendar_events WHERE teacher_id = ? ORDER BY event_date ASC, start_time ASC')
    .all(teacherId);

  res.json({ teacher, posts, events });
});

// Student or Teacher posts Q&A in a teacher's community
router.post('/teacher/:teacherId/qa', authMiddleware, (req, res) => {
  const teacherId = Number(req.params.teacherId);
  const { title, content } = req.body as { title?: string; content?: string };
  if (!title?.trim() || !content?.trim()) {
    res.status(400).json({ error: 'Vui lòng nhập tiêu đề và câu hỏi.' });
    return;
  }
  const result = db
    .prepare(
      `INSERT INTO announcements (teacher_id, class_id, title, content, category, author_id, author_name, created_at)
       VALUES (?, NULL, ?, ?, 'qa', ?, ?, ?)`
    )
    .run(teacherId, title.trim(), content.trim(), req.user!.id, req.user!.name, new Date().toISOString());

  const post = db.prepare('SELECT * FROM announcements WHERE id = ?').get(Number(result.lastInsertRowid));
  res.status(201).json({ post });
});

// Teacher creates calendar live event
router.post('/events', authMiddleware, requireTeacher, (req, res) => {
  const { title, event_type, event_date, start_time, class_id } = req.body as Record<string, any>;
  if (!title?.trim() || !event_date) {
    res.status(400).json({ error: 'Vui lòng nhập tiêu đề và ngày diễn ra sự kiện.' });
    return;
  }
  const resIns = db
    .prepare(
      `INSERT INTO calendar_events (teacher_id, class_id, title, event_type, event_date, start_time, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      req.user!.id,
      class_id || null,
      title.trim(),
      event_type === 'review' ? 'review' : 'theory',
      event_date,
      start_time || '20:00',
      new Date().toISOString()
    );
  const event = db.prepare('SELECT * FROM calendar_events WHERE id = ?').get(Number(resIns.lastInsertRowid));
  res.status(201).json({ event });
});

router.post('/', authMiddleware, requireTeacher, (req, res) => {
  const { class_id, title, content, category } = req.body as {
    class_id?: number | null;
    title?: string;
    content?: string;
    category?: 'announcement' | 'qa';
  };
  if (!title?.trim() || !content?.trim()) {
    res.status(400).json({ error: 'Vui lòng nhập tiêu đề và nội dung thông báo.' });
    return;
  }
  const result = db
    .prepare(
      `INSERT INTO announcements (teacher_id, class_id, title, content, category, author_id, author_name, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      req.user!.id,
      class_id || null,
      title.trim(),
      content.trim(),
      category === 'qa' ? 'qa' : 'announcement',
      req.user!.id,
      req.user!.name,
      new Date().toISOString()
    );

  const created = db
    .prepare(
      `SELECT a.*, c.name as class_name, u.name as teacher_name
       FROM announcements a LEFT JOIN classes c ON c.id = a.class_id JOIN users u ON u.id = a.teacher_id
       WHERE a.id = ?`
    )
    .get(Number(result.lastInsertRowid));
  res.status(201).json({ announcement: created });
});

router.delete('/:id', authMiddleware, requireTeacher, (req, res) => {
  db.prepare('DELETE FROM announcements WHERE id = ? AND teacher_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

export default router;
