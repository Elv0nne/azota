import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DATA_DIR = path.resolve(__dirname, '../data');
export const UPLOADS_DIR = path.resolve(__dirname, '../uploads');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const dbPath = path.join(DATA_DIR, 'azota.db');
export const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('teacher', 'student')),
    student_code TEXT NOT NULL,
    avatar_color TEXT NOT NULL DEFAULT '#1e3faf',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS classes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    teacher_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    grade TEXT NOT NULL DEFAULT 'Khối 12',
    school_year TEXT NOT NULL DEFAULT '2025-2026',
    join_code TEXT UNIQUE NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY(teacher_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS class_members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    class_id INTEGER NOT NULL,
    student_id INTEGER,
    student_name TEXT NOT NULL,
    student_code TEXT NOT NULL,
    dob TEXT DEFAULT '',
    joined_at TEXT NOT NULL,
    FOREIGN KEY(class_id) REFERENCES classes(id) ON DELETE CASCADE,
    FOREIGN KEY(student_id) REFERENCES users(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS question_bank (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    teacher_id INTEGER NOT NULL,
    subject TEXT NOT NULL,
    topic TEXT NOT NULL DEFAULT 'Tổng hợp',
    difficulty TEXT NOT NULL CHECK(difficulty IN ('nb', 'th', 'vd', 'vdc')) DEFAULT 'nb',
    type TEXT NOT NULL CHECK(type IN ('mcq', 'multi', 'tf', 'short', 'essay')),
    content TEXT NOT NULL,
    options_json TEXT NOT NULL DEFAULT '[]',
    correct_answer_json TEXT NOT NULL DEFAULT 'null',
    explanation TEXT NOT NULL DEFAULT '',
    points REAL NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    FOREIGN KEY(teacher_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS exams (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    teacher_id INTEGER NOT NULL,
    code TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    subject TEXT NOT NULL,
    mode TEXT NOT NULL CHECK(mode IN ('standard', 'pdf')) DEFAULT 'standard',
    pdf_url TEXT DEFAULT '',
    status TEXT NOT NULL CHECK(status IN ('published', 'draft', 'closed')) DEFAULT 'published',
    duration_minutes INTEGER NOT NULL DEFAULT 45,
    start_time TEXT DEFAULT '',
    end_time TEXT DEFAULT '',
    password TEXT DEFAULT '',
    max_attempts INTEGER NOT NULL DEFAULT 3,
    shuffle_questions INTEGER NOT NULL DEFAULT 0,
    shuffle_options INTEGER NOT NULL DEFAULT 0,
    require_fullscreen INTEGER NOT NULL DEFAULT 0,
    anti_cheat_enabled INTEGER NOT NULL DEFAULT 1,
    max_violations INTEGER NOT NULL DEFAULT 5,
    show_score_mode TEXT NOT NULL DEFAULT 'immediate',
    show_answer_mode TEXT NOT NULL DEFAULT 'after_submit',
    access_mode TEXT NOT NULL DEFAULT 'all',
    class_ids_json TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL,
    FOREIGN KEY(teacher_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS exam_questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    exam_id INTEGER NOT NULL,
    order_index INTEGER NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('mcq', 'multi', 'tf', 'short', 'essay')),
    content TEXT NOT NULL,
    options_json TEXT NOT NULL DEFAULT '[]',
    correct_answer_json TEXT NOT NULL DEFAULT 'null',
    explanation TEXT NOT NULL DEFAULT '',
    points REAL NOT NULL DEFAULT 1,
    FOREIGN KEY(exam_id) REFERENCES exams(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS exam_submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    exam_id INTEGER NOT NULL,
    student_id INTEGER,
    student_name TEXT NOT NULL,
    student_class TEXT NOT NULL DEFAULT 'Tự do',
    student_code TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL CHECK(status IN ('in_progress', 'submitted', 'graded')) DEFAULT 'in_progress',
    answers_json TEXT NOT NULL DEFAULT '{}',
    question_order_json TEXT NOT NULL DEFAULT '[]',
    auto_score REAL NOT NULL DEFAULT 0,
    essay_score REAL NOT NULL DEFAULT 0,
    total_score REAL NOT NULL DEFAULT 0,
    max_score REAL NOT NULL DEFAULT 10,
    violations_count INTEGER NOT NULL DEFAULT 0,
    violation_logs_json TEXT NOT NULL DEFAULT '[]',
    started_at TEXT NOT NULL,
    submitted_at TEXT DEFAULT '',
    duration_seconds INTEGER NOT NULL DEFAULT 0,
    teacher_feedback TEXT DEFAULT '',
    essay_grades_json TEXT NOT NULL DEFAULT '{}',
    FOREIGN KEY(exam_id) REFERENCES exams(id) ON DELETE CASCADE,
    FOREIGN KEY(student_id) REFERENCES users(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS homeworks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    teacher_id INTEGER NOT NULL,
    code TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    subject TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    attachment_url TEXT DEFAULT '',
    due_date TEXT DEFAULT '',
    class_ids_json TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL DEFAULT 'published',
    created_at TEXT NOT NULL,
    FOREIGN KEY(teacher_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS homework_submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    homework_id INTEGER NOT NULL,
    student_id INTEGER,
    student_name TEXT NOT NULL,
    student_class TEXT NOT NULL DEFAULT 'Tự do',
    content TEXT NOT NULL DEFAULT '',
    attachment_urls_json TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL CHECK(status IN ('submitted', 'graded', 'redo')) DEFAULT 'submitted',
    score REAL,
    teacher_comment TEXT DEFAULT '',
    annotations_json TEXT NOT NULL DEFAULT '[]',
    submitted_at TEXT NOT NULL,
    graded_at TEXT DEFAULT '',
    FOREIGN KEY(homework_id) REFERENCES homeworks(id) ON DELETE CASCADE,
    FOREIGN KEY(student_id) REFERENCES users(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS announcements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    teacher_id INTEGER NOT NULL,
    class_id INTEGER,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY(teacher_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    sender_name TEXT NOT NULL,
    category TEXT NOT NULL CHECK(category IN ('assignment', 'feed', 'score')) DEFAULT 'assignment',
    message TEXT NOT NULL,
    class_name TEXT DEFAULT '',
    link TEXT DEFAULT '/student/assignments',
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS archived_assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    item_uid TEXT NOT NULL,
    archived_at TEXT NOT NULL,
    UNIQUE(user_id, item_uid),
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS hidden_teachers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    teacher_id INTEGER NOT NULL,
    hidden_at TEXT NOT NULL,
    UNIQUE(student_id, teacher_id),
    FOREIGN KEY(student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY(teacher_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS calendar_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    teacher_id INTEGER NOT NULL,
    class_id INTEGER,
    title TEXT NOT NULL,
    event_type TEXT NOT NULL CHECK(event_type IN ('theory', 'review')) DEFAULT 'theory',
    event_date TEXT NOT NULL,
    start_time TEXT NOT NULL DEFAULT '20:00',
    created_at TEXT NOT NULL,
    FOREIGN KEY(teacher_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

function safeAddColumn(sql: string) {
  try {
    db.exec(sql);
  } catch {
    // Column already exists
  }
}

safeAddColumn(`ALTER TABLE users ADD COLUMN username TEXT DEFAULT ''`);
safeAddColumn(`ALTER TABLE users ADD COLUMN dob TEXT DEFAULT '2008-05-14'`);
safeAddColumn(`ALTER TABLE users ADD COLUMN gender TEXT DEFAULT 'Nam'`);
safeAddColumn(`ALTER TABLE users ADD COLUMN school TEXT DEFAULT 'THPT Chuyên Khoa học Tự nhiên'`);
safeAddColumn(`ALTER TABLE users ADD COLUMN phone TEXT DEFAULT ''`);
safeAddColumn(`ALTER TABLE users ADD COLUMN parent_phone TEXT DEFAULT ''`);
safeAddColumn(`ALTER TABLE users ADD COLUMN date_format TEXT DEFAULT 'dd/mm/yyyy'`);
safeAddColumn(`ALTER TABLE users ADD COLUMN privacy_accepted_at TEXT DEFAULT '2026-11-29T18:49:00.000Z'`);

safeAddColumn(`ALTER TABLE exam_submissions ADD COLUMN answer_history_json TEXT NOT NULL DEFAULT '[]'`);
safeAddColumn(`ALTER TABLE announcements ADD COLUMN category TEXT NOT NULL DEFAULT 'announcement'`);
safeAddColumn(`ALTER TABLE announcements ADD COLUMN author_id INTEGER`);
safeAddColumn(`ALTER TABLE announcements ADD COLUMN author_name TEXT DEFAULT ''`);

export function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
