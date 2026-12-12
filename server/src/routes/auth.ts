import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db.js';
import { authMiddleware, signToken } from '../middleware/auth.js';

const router = Router();

const USER_COLS =
  'id, name, email, role, student_code, avatar_color, username, dob, gender, school, phone, parent_phone, date_format, privacy_accepted_at, created_at';

router.post('/register', (req, res) => {
  const { name, email, password, role, birthYear, parentEmail } = req.body as {
    name?: string;
    email?: string;
    password?: string;
    role?: 'teacher' | 'student';
    birthYear?: number;
    parentEmail?: string;
  };
  if (!name?.trim() || !email?.trim() || !password || password.length < 4) {
    res.status(400).json({ error: 'Vui lòng nhập đầy đủ họ tên, số điện thoại/email và mật khẩu.' });
    return;
  }
  const rawIdent = email.trim();
  const isPhone = /^[0-9+\s]{8,15}$/.test(rawIdent);
  const cleanEmail = isPhone ? `${rawIdent.replace(/\s+/g, '')}@phone.azota.vn` : rawIdent.toLowerCase();
  const phoneVal = isPhone ? rawIdent.replace(/\s+/g, '') : '';

  const existing = db.prepare('SELECT id FROM users WHERE email = ? OR (phone != "" AND phone = ?)').get(cleanEmail, phoneVal);
  if (existing) {
    res.status(409).json({ error: 'Số điện thoại hoặc email này đã được đăng ký.' });
    return;
  }

  const userRole = role === 'teacher' ? 'teacher' : 'student';
  const studentCode =
    userRole === 'teacher'
      ? `GV${Math.floor(100 + Math.random() * 900)}`
      : `${Math.floor(105220000 + Math.random() * 99999)}`;
  const hash = bcrypt.hashSync(password, 10);
  const colors = ['#1e3faf', '#067647', '#2b3ba6', '#7c3aed', '#0284c7'];
  const avatarColor = colors[Math.floor(Math.random() * colors.length)];
  const username = cleanEmail.split('@')[0];
  const dob = birthYear ? `${birthYear}-01-01` : '2008-05-14';

  const result = db
    .prepare(
      `INSERT INTO users (name, email, password_hash, role, student_code, avatar_color, username, dob, phone, parent_phone, privacy_accepted_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      name.trim(),
      cleanEmail,
      hash,
      userRole,
      studentCode,
      avatarColor,
      username,
      dob,
      phoneVal,
      parentEmail?.trim() || '',
      new Date().toISOString(),
      new Date().toISOString()
    );

  const userId = Number(result.lastInsertRowid);
  const user = db.prepare(`SELECT ${USER_COLS} FROM users WHERE id = ?`).get(userId);
  const token = signToken(userId);
  res.status(201).json({ token, user });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };
  if (!email?.trim() || !password) {
    res.status(400).json({ error: 'Vui lòng nhập đầy đủ thông tin.' });
    return;
  }
  const ident = email.trim().toLowerCase();
  const row = db
    .prepare('SELECT * FROM users WHERE LOWER(email) = ? OR LOWER(username) = ? OR (phone != "" AND phone = ?)')
    .get(ident, ident, email.trim()) as any;
  if (!row || !bcrypt.compareSync(password, row.password_hash)) {
    res.status(401).json({ error: 'Tài khoản hoặc mật khẩu không chính xác.' });
    return;
  }
  const token = signToken(row.id);
  const { password_hash: _, ...user } = row;
  res.json({ token, user });
});

router.get('/me', authMiddleware, (req, res) => {
  const user = db.prepare(`SELECT ${USER_COLS} FROM users WHERE id = ?`).get(req.user!.id);
  res.json({ user });
});

router.put('/profile', authMiddleware, (req, res) => {
  const { name, avatar_color, dob, gender, school, phone, parent_phone, date_format, privacy_accepted_at } =
    req.body as Record<string, string | undefined>;

  if (name !== undefined && !name.trim()) {
    res.status(400).json({ error: 'Họ tên không được để trống.' });
    return;
  }

  db.prepare(
    `UPDATE users SET
      name = COALESCE(?, name),
      avatar_color = COALESCE(?, avatar_color),
      dob = COALESCE(?, dob),
      gender = COALESCE(?, gender),
      school = COALESCE(?, school),
      phone = COALESCE(?, phone),
      parent_phone = COALESCE(?, parent_phone),
      date_format = COALESCE(?, date_format),
      privacy_accepted_at = COALESCE(?, privacy_accepted_at)
     WHERE id = ?`
  ).run(
    name?.trim() ?? null,
    avatar_color ?? null,
    dob ?? null,
    gender ?? null,
    school ?? null,
    phone ?? null,
    parent_phone ?? null,
    date_format ?? null,
    privacy_accepted_at ?? null,
    req.user!.id
  );

  const user = db.prepare(`SELECT ${USER_COLS} FROM users WHERE id = ?`).get(req.user!.id);
  res.json({ user });
});

router.put('/password', authMiddleware, (req, res) => {
  const { currentPassword, newPassword } = req.body as { currentPassword?: string; newPassword?: string };
  if (!currentPassword || !newPassword || newPassword.length < 6) {
    res.status(400).json({ error: 'Mật khẩu mới phải có ít nhất 6 ký tự.' });
    return;
  }
  const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user!.id) as { password_hash: string };
  if (!bcrypt.compareSync(currentPassword, row.password_hash)) {
    res.status(400).json({ error: 'Mật khẩu hiện tại không đúng.' });
    return;
  }
  const newHash = bcrypt.hashSync(newPassword, 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(newHash, req.user!.id);
  res.json({ ok: true });
});

router.post('/switch-role', authMiddleware, (req, res) => {
  const { targetRole } = req.body as { targetRole?: 'teacher' | 'student' };
  const nextRole =
    targetRole === 'teacher' || targetRole === 'student'
      ? targetRole
      : req.user!.role === 'student'
        ? 'teacher'
        : 'student';

  db.prepare('UPDATE users SET role = ? WHERE id = ?').run(nextRole, req.user!.id);
  const user = db.prepare(`SELECT ${USER_COLS} FROM users WHERE id = ?`).get(req.user!.id);
  res.json({ user });
});

export default router;
