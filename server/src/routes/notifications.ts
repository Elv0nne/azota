import { Router } from 'express';
import { db } from '../db.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.get('/', authMiddleware, (req, res) => {
  const { category, unread } = req.query as Record<string, string>;
  const rows = db
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC, id DESC')
    .all(req.user!.id) as any[];

  const unreadCounts = {
    all: rows.filter((r) => !r.is_read).length,
    assignment: rows.filter((r) => !r.is_read && r.category === 'assignment').length,
    feed: rows.filter((r) => !r.is_read && r.category === 'feed').length,
    score: rows.filter((r) => !r.is_read && r.category === 'score').length,
  };

  let filtered = rows;
  if (category && category !== 'all') {
    filtered = filtered.filter((r) => r.category === category);
  }
  if (unread === '1' || unread === 'true') {
    filtered = filtered.filter((r) => !r.is_read);
  }

  res.json({ notifications: filtered, unreadCounts });
});

router.put('/read-all', authMiddleware, (req, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.user!.id);
  res.json({ ok: true });
});

router.put('/:id/read', authMiddleware, (req, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(
    Number(req.params.id),
    req.user!.id
  );
  res.json({ ok: true });
});

export default router;
