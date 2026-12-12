import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../db.js';
import type { AuthUser } from '../types/express.js';

export const JWT_SECRET = process.env.JWT_SECRET || 'azota-clone-super-secret-key-2026';

export function signToken(userId: number): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });
}

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Vui lòng đăng nhập để tiếp tục.' });
    return;
  }
  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { userId: number };
    const user = db
      .prepare('SELECT id, name, email, role, student_code, avatar_color FROM users WHERE id = ?')
      .get(payload.userId) as AuthUser | undefined;
    if (!user) {
      res.status(401).json({ error: 'Tài khoản không tồn tại.' });
      return;
    }
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: 'Phiên đăng nhập đã hết hạn.' });
  }
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    try {
      const payload = jwt.verify(header.slice(7), JWT_SECRET) as { userId: number };
      const user = db
        .prepare('SELECT id, name, email, role, student_code, avatar_color FROM users WHERE id = ?')
        .get(payload.userId) as AuthUser | undefined;
      if (user) req.user = user;
    } catch {
      // ignore invalid optional token
    }
  }
  next();
}

export function requireTeacher(req: Request, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== 'teacher') {
    res.status(403).json({ error: 'Chức năng này chỉ dành cho tài khoản Giáo viên.' });
    return;
  }
  next();
}
