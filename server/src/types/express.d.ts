export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: 'teacher' | 'student';
  student_code: string;
  avatar_color: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
