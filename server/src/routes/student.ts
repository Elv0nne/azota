import { Router } from 'express';
import { db, parseJson } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

function buildStudentAssignments(studentId: number) {
  const joined = db
    .prepare(
      `SELECT c.id, c.name FROM class_members m JOIN classes c ON c.id = m.class_id WHERE m.student_id = ?`
    )
    .all(studentId) as { id: number; name: string }[];
  const joinedMap = new Map(joined.map((c) => [c.id, c.name]));

  const archivedRows = db
    .prepare('SELECT item_uid FROM archived_assignments WHERE user_id = ?')
    .all(studentId) as { item_uid: string }[];
  const archivedSet = new Set(archivedRows.map((a) => a.item_uid));

  const exams = db
    .prepare(
      `SELECT e.*, u.name as teacher_name,
        (SELECT COUNT(*) FROM exam_questions q WHERE q.exam_id = e.id) as question_count
       FROM exams e JOIN users u ON u.id = e.teacher_id
       WHERE e.status = 'published' AND e.access_mode != 'practice'`
    )
    .all() as any[];

  const examSubs = db
    .prepare("SELECT * FROM exam_submissions WHERE student_id = ? AND status != 'in_progress' ORDER BY id DESC")
    .all(studentId) as any[];

  const homeworks = db
    .prepare('SELECT h.*, u.name as teacher_name FROM homeworks h JOIN users u ON u.id = h.teacher_id')
    .all() as any[];

  const hwSubs = db.prepare('SELECT * FROM homework_submissions WHERE student_id = ?').all(studentId) as any[];

  const now = Date.now();
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date();
  todayEnd.setHours(23, 59, 59, 999);

  const items: any[] = [];

  for (const e of exams) {
    const cids = parseJson<number[]>(e.class_ids_json, []);
    if (e.access_mode !== 'all' && !cids.some((id) => joinedMap.has(id))) continue;
    const sub = examSubs.find((s) => s.exam_id === e.id);
    const endMs = e.end_time ? new Date(e.end_time).getTime() : null;

    let statusCategory: 'done' | 'overdue' | 'todo' = 'todo';
    if (sub) statusCategory = 'done';
    else if (endMs && endMs < now) statusCategory = 'overdue';

    const dueToday = Boolean(endMs && endMs >= todayStart.getTime() && endMs <= todayEnd.getTime());
    const classNames = cids.map((id) => joinedMap.get(id)).filter(Boolean);
    const uid = `exam-${e.id}`;

    items.push({
      uid,
      kind: 'exam',
      id: e.id,
      code: e.code,
      title: e.title,
      subject: e.subject,
      mode: e.mode,
      teacher_name: e.teacher_name,
      class_ids: cids,
      class_name: classNames[0] || 'Tự do',
      due_date: e.end_time,
      created_at: e.created_at,
      duration_minutes: e.duration_minutes,
      question_count: e.question_count,
      max_attempts: e.max_attempts,
      my_attempts: examSubs.filter((s) => s.exam_id === e.id).length,
      statusCategory,
      dueToday,
      isArchived: archivedSet.has(uid),
      score: sub ? sub.total_score : null,
      submission_id: sub ? sub.id : null,
      submission_status: sub ? sub.status : null,
    });
  }

  for (const h of homeworks) {
    const cids = parseJson<number[]>(h.class_ids_json, []);
    if (cids.length > 0 && !cids.some((id) => joinedMap.has(id))) continue;
    const sub = hwSubs.find((s) => s.homework_id === h.id);
    const dueMs = h.due_date ? new Date(h.due_date).getTime() : null;

    let statusCategory: 'done' | 'overdue' | 'todo' = 'todo';
    if (sub && sub.status !== 'redo') statusCategory = 'done';
    else if (dueMs && dueMs < now) statusCategory = 'overdue';

    const dueToday = Boolean(dueMs && dueMs >= todayStart.getTime() && dueMs <= todayEnd.getTime());
    const classNames = cids.map((id) => joinedMap.get(id)).filter(Boolean);
    const uid = `hw-${h.id}`;

    items.push({
      uid,
      kind: 'homework',
      id: h.id,
      code: h.code,
      title: h.title,
      subject: h.subject,
      teacher_name: h.teacher_name,
      class_ids: cids,
      class_name: classNames[0] || 'Tự do',
      due_date: h.due_date,
      created_at: h.created_at,
      statusCategory,
      dueToday,
      isArchived: archivedSet.has(uid),
      score: sub ? sub.score : null,
      submission_id: sub ? sub.id : null,
      submission_status: sub ? sub.status : null,
    });
  }

  items.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  return { items, joinedClasses: joined };
}

router.get('/dashboard', authMiddleware, (req, res) => {
  const { items, joinedClasses } = buildStudentAssignments(req.user!.id);
  const active = items.filter((i) => !i.isArchived);
  const todo = active.filter((i) => i.statusCategory === 'todo');
  const overdue = active.filter((i) => i.statusCategory === 'overdue');
  const done = active.filter((i) => i.statusCategory === 'done');

  const scored = done.filter((d) => d.score !== null && d.score !== undefined);
  const avgScore = scored.length
    ? Math.round((scored.reduce((a, b) => a + Number(b.score), 0) / scored.length) * 100) / 100
    : 0;

  res.json({
    counts: {
      total: active.length,
      todo: todo.length,
      overdue: overdue.length,
      done: done.length,
      classes: joinedClasses.length,
    },
    avgScore,
    todayItems: todo.slice(0, 4),
    overdueItems: overdue,
    joinedClasses,
  });
});

router.get('/assignments', authMiddleware, (req, res) => {
  const { status, classId, subject, kind, archived, search } = req.query as Record<string, string>;
  const { items, joinedClasses } = buildStudentAssignments(req.user!.id);

  const archivedItems = items.filter((i) => i.isArchived);
  const activeItems = items.filter((i) => !i.isArchived);

  if (archived === '1' || archived === 'true') {
    res.json({
      assignments: archivedItems,
      archivedCount: archivedItems.length,
      joinedClasses,
    });
    return;
  }

  let filtered = activeItems;
  if (status && status !== 'all') {
    if (status === 'today') filtered = filtered.filter((i) => i.dueToday || i.statusCategory === 'todo');
    else filtered = filtered.filter((i) => i.statusCategory === status);
  }
  if (classId && classId !== '0' && classId !== 'all') {
    const cid = Number(classId);
    filtered = filtered.filter((i) => i.class_ids.includes(cid));
  }
  if (subject && subject !== 'all') {
    filtered = filtered.filter((i) => i.subject === subject);
  }
  if (kind && kind !== 'all') {
    filtered = filtered.filter((i) => i.kind === kind);
  }
  if (search?.trim()) {
    const q = search.trim().toLowerCase();
    filtered = filtered.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.code.toLowerCase().includes(q) ||
        i.teacher_name.toLowerCase().includes(q)
    );
  }

  const counts = {
    all: activeItems.length,
    today: activeItems.filter((i) => i.dueToday || i.statusCategory === 'todo').length,
    overdue: activeItems.filter((i) => i.statusCategory === 'overdue').length,
    todo: activeItems.filter((i) => i.statusCategory === 'todo').length,
    done: activeItems.filter((i) => i.statusCategory === 'done').length,
  };

  res.json({
    assignments: filtered,
    counts,
    archivedCount: archivedItems.length,
    joinedClasses,
  });
});

router.post('/assignments/archive', authMiddleware, (req, res) => {
  const { item_uid } = req.body as { item_uid?: string };
  if (!item_uid) {
    res.status(400).json({ error: 'Thiếu mã bài cần lưu trữ.' });
    return;
  }
  db.prepare(
    `INSERT OR IGNORE INTO archived_assignments (user_id, item_uid, archived_at) VALUES (?, ?, ?)`
  ).run(req.user!.id, item_uid, new Date().toISOString());
  res.json({ ok: true });
});

router.delete('/assignments/archive/:itemUid', authMiddleware, (req, res) => {
  db.prepare('DELETE FROM archived_assignments WHERE user_id = ? AND item_uid = ?').run(
    req.user!.id,
    req.params.itemUid
  );
  res.json({ ok: true });
});

router.get('/profile-stats', authMiddleware, (req, res) => {
  const { items, joinedClasses } = buildStudentAssignments(req.user!.id);
  const done = items.filter((i) => i.statusCategory === 'done');
  const scored = done.filter((i) => i.score !== null && i.score !== undefined);
  const accuracyPercent = scored.length
    ? Math.round((scored.reduce((acc, s) => acc + Number(s.score) * 10, 0) / scored.length))
    : 89;

  res.json({
    submittedCount: done.length,
    totalAssigned: items.length,
    accuracyPercent: Math.min(100, Math.max(0, accuracyPercent)),
    coursesCount: 0,
    classes: joinedClasses,
  });
});

router.get('/scoreboard', authMiddleware, (req, res) => {
  const examScores = db
    .prepare(
      `SELECT s.id, s.total_score as score, s.submitted_at, s.duration_seconds, s.violations_count,
              e.title, e.code, e.subject, 'exam' as kind
       FROM exam_submissions s
       JOIN exams e ON e.id = s.exam_id
       WHERE s.student_id = ? AND s.status != 'in_progress'
       ORDER BY s.submitted_at DESC`
    )
    .all(req.user!.id) as any[];

  const hwScores = db
    .prepare(
      `SELECT s.id, s.score, s.submitted_at, h.title, h.code, h.subject, 'homework' as kind, s.status
       FROM homework_submissions s
       JOIN homeworks h ON h.id = s.homework_id
       WHERE s.student_id = ?
       ORDER BY s.submitted_at DESC`
    )
    .all(req.user!.id) as any[];

  res.json({ scores: [...examScores, ...hwScores] });
});

export default router;
