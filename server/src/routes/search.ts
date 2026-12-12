import { Router } from 'express';
import { db } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

const SELF_PRACTICE_SUBJECTS = [
  { id: 'Toán học', name: 'Toán học (Kết nối tri thức)', lessons: 19 },
  { id: 'Vật Lý', name: 'Vật Lý 12', lessons: 14 },
  { id: 'Hóa Học', name: 'Hóa Học 12', lessons: 15 },
  { id: 'Tiếng Anh', name: 'Tiếng Anh 12 Global Success', lessons: 10 },
  { id: 'Lịch Sử', name: 'Lịch Sử 12', lessons: 12 },
  { id: 'Sinh Học', name: 'Sinh Học 12', lessons: 12 },
  { id: 'Địa Lí', name: 'Địa Lí 12', lessons: 12 },
  { id: 'Tin Học', name: 'Tin Học 12', lessons: 10 },
];

router.get('/', authMiddleware, (req, res) => {
  const type = String(req.query.type || 'exam');
  const q = String(req.query.q || '').trim().toLowerCase();

  if (type === 'teacher') {
    const rows = db
      .prepare(
        `SELECT u.id, u.name, u.email, u.student_code,
          (SELECT COUNT(*) FROM classes c WHERE c.teacher_id = u.id) as class_count
         FROM users u WHERE u.role = 'teacher' OR EXISTS (SELECT 1 FROM classes c WHERE c.teacher_id = u.id)`
      )
      .all() as any[];
    const results = rows.filter(
      (r) => !q || r.name.toLowerCase().includes(q) || r.email.toLowerCase().includes(q)
    );
    res.json({ results });
    return;
  }

  if (type === 'course') {
    const results = SELF_PRACTICE_SUBJECTS.filter(
      (s) => !q || s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q)
    );
    res.json({ results });
    return;
  }

  // Default: exams
  const rows = db
    .prepare(
      `SELECT e.id, e.code, e.title, e.subject, e.duration_minutes, e.mode, u.name as teacher_name
       FROM exams e JOIN users u ON u.id = e.teacher_id
       WHERE e.status = 'published' AND e.access_mode != 'practice'
       ORDER BY e.created_at DESC`
    )
    .all() as any[];

  const results = rows.filter(
    (e) =>
      !q ||
      e.title.toLowerCase().includes(q) ||
      e.code.toLowerCase().includes(q) ||
      e.subject.toLowerCase().includes(q) ||
      e.teacher_name.toLowerCase().includes(q)
  );
  res.json({ results });
});

export default router;
