import { Router } from 'express';
import { db } from '../db.js';
import { authMiddleware, requireTeacher } from '../middleware/auth.js';

const router = Router();

router.get('/dashboard', authMiddleware, requireTeacher, (req, res) => {
  const tid = req.user!.id;
  const examCount = (db.prepare('SELECT COUNT(*) as c FROM exams WHERE teacher_id = ?').get(tid) as { c: number }).c;
  const hwCount = (db.prepare('SELECT COUNT(*) as c FROM homeworks WHERE teacher_id = ?').get(tid) as { c: number }).c;
  const classCount = (db.prepare('SELECT COUNT(*) as c FROM classes WHERE teacher_id = ?').get(tid) as { c: number }).c;
  const bankCount = (db.prepare('SELECT COUNT(*) as c FROM question_bank WHERE teacher_id = ?').get(tid) as { c: number }).c;
  const studentCount = (
    db
      .prepare(
        `SELECT COUNT(*) as c FROM class_members m JOIN classes c ON c.id = m.class_id WHERE c.teacher_id = ?`
      )
      .get(tid) as { c: number }
  ).c;

  const recentSubmissions = db
    .prepare(
      `SELECT s.id, s.student_name, s.student_class, s.total_score, s.status, s.violations_count, s.submitted_at,
              e.title as exam_title, e.code as exam_code, e.id as exam_id
       FROM exam_submissions s
       JOIN exams e ON e.id = s.exam_id
       WHERE e.teacher_id = ? AND s.status != 'in_progress'
       ORDER BY s.submitted_at DESC
       LIMIT 8`
    )
    .all(tid);

  const pendingGrading = db
    .prepare(
      `SELECT s.id, s.student_name, s.submitted_at, h.title as homework_title, h.id as homework_id
       FROM homework_submissions s
       JOIN homeworks h ON h.id = s.homework_id
       WHERE h.teacher_id = ? AND s.status = 'submitted'
       ORDER BY s.submitted_at DESC
       LIMIT 5`
    )
    .all(tid);

  res.json({
    stats: { examCount, hwCount, classCount, bankCount, studentCount },
    recentSubmissions,
    pendingGrading,
  });
});

router.get('/analytics', authMiddleware, requireTeacher, (req, res) => {
  const tid = req.user!.id;
  const examStats = db
    .prepare(
      `SELECT e.id, e.title, e.code, e.subject,
        COUNT(s.id) as attempts,
        ROUND(AVG(s.total_score), 2) as avg_score,
        SUM(CASE WHEN s.violations_count > 0 THEN 1 ELSE 0 END) as flagged_count
       FROM exams e
       LEFT JOIN exam_submissions s ON s.exam_id = e.id AND s.status != 'in_progress'
       WHERE e.teacher_id = ?
       GROUP BY e.id
       ORDER BY e.created_at DESC`
    )
    .all(tid);

  const allScores = db
    .prepare(
      `SELECT s.total_score FROM exam_submissions s JOIN exams e ON e.id = s.exam_id
       WHERE e.teacher_id = ? AND s.status != 'in_progress'`
    )
    .all(tid) as { total_score: number }[];

  const distribution = [
    { range: '0-2', count: 0 },
    { range: '2-4', count: 0 },
    { range: '4-6', count: 0 },
    { range: '6-8', count: 0 },
    { range: '8-10', count: 0 },
  ];
  for (const row of allScores) {
    const sc = Number(row.total_score) || 0;
    if (sc < 2) distribution[0].count++;
    else if (sc < 4) distribution[1].count++;
    else if (sc < 6) distribution[2].count++;
    else if (sc < 8) distribution[3].count++;
    else distribution[4].count++;
  }

  res.json({ examStats, distribution });
});

export default router;
