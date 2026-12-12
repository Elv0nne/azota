import { Router } from 'express';
import multer from 'multer';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import { createRequire } from 'node:module';
import path from 'node:path';
import { db, parseJson, UPLOADS_DIR } from '../db.js';
import { authMiddleware, optionalAuth, requireTeacher } from '../middleware/auth.js';
import {
  applyAnswerKeyToQuestions,
  ParsedQuestion,
  parseExcelBuffer,
  parseSmartExamText,
  preprocessDocxHtmlToText,
} from '../utils/parser.js';

const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse/lib/pdf-parse.js');

const router = Router();

function summarizeParsed(questions: ParsedQuestion[]) {
  const byType: Record<string, number> = { mcq: 0, multi: 0, tf: 0, short: 0, essay: 0 };
  questions.forEach((q) => {
    byType[q.type] = (byType[q.type] || 0) + 1;
  });
  return { total: questions.length, byType };
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 25 * 1024 * 1024 } });
const memUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } });

function makeExamCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c = '';
  for (let i = 0; i < 6; i++) c += chars[Math.floor(Math.random() * chars.length)];
  return c;
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function scoreExamSubmission(questions: any[], answers: Record<string, any>) {
  let autoScore = 0;
  let maxScore = 0;
  let hasEssay = false;

  for (const q of questions) {
    const pts = Number(q.points) || 1;
    maxScore += pts;
    const ans = answers[String(q.id)] ?? answers[q.id];
    const correct = parseJson(q.correct_answer_json, null);

    if (q.type === 'mcq') {
      if (ans && typeof ans === 'string' && ans.toUpperCase() === String(correct).toUpperCase()) {
        autoScore += pts;
      }
    } else if (q.type === 'multi') {
      const userArr = Array.isArray(ans) ? [...ans].map(String).sort() : [];
      const corrArr = Array.isArray(correct) ? [...correct].map(String).sort() : [];
      if (userArr.length > 0 && JSON.stringify(userArr) === JSON.stringify(corrArr)) {
        autoScore += pts;
      }
    } else if (q.type === 'tf') {
      const corrObj: Record<string, any> = correct && typeof correct === 'object' ? correct : {};
      const userObj: Record<string, any> = ans && typeof ans === 'object' ? ans : {};
      const keys = Object.keys(corrObj);
      if (keys.length > 0) {
        let matched = 0;
        for (const k of keys) {
          if (userObj[k] !== undefined && Boolean(userObj[k]) === Boolean(corrObj[k])) {
            matched++;
          }
        }
        const ratio =
          matched >= 4 ? 1 : matched === 3 ? 0.5 : matched === 2 ? 0.25 : matched === 1 ? 0.1 : 0;
        autoScore += pts * ratio;
      }
    } else if (q.type === 'short') {
      const u = String(ans ?? '').trim().toLowerCase().replace(',', '.');
      const c = String(correct ?? '').trim().toLowerCase().replace(',', '.');
      if (u && c && u === c) {
        autoScore += pts;
      }
    } else if (q.type === 'essay') {
      hasEssay = true;
    }
  }

  const normalizedAuto = maxScore > 0 ? Math.round(((autoScore / maxScore) * 10) * 100) / 100 : 0;
  return {
    rawAutoScore: Math.round(autoScore * 100) / 100,
    rawMaxScore: Math.round(maxScore * 100) / 100,
    autoScore10: normalizedAuto,
    hasEssay,
  };
}

router.post('/parse-text', authMiddleware, (req, res) => {
  const { text, answerKeyText } = req.body as { text?: string; answerKeyText?: string };
  if (!text?.trim()) {
    res.status(400).json({ error: 'Vui lòng nhập nội dung cần phân tích.' });
    return;
  }
  const questions = parseSmartExamText(text, answerKeyText);
  res.json({ questions, summary: summarizeParsed(questions) });
});

router.post('/parse-docx', authMiddleware, memUpload.single('file'), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'Chưa chọn tệp Word (.docx).' });
    return;
  }
  try {
    const [htmlRes, textRes] = await Promise.all([
      mammoth.convertToHtml({ buffer: req.file.buffer }),
      mammoth.extractRawText({ buffer: req.file.buffer }),
    ]);
    const cleanText = preprocessDocxHtmlToText(htmlRes.value, textRes.value);
    const questions = parseSmartExamText(cleanText);
    res.json({ rawText: cleanText, questions, summary: summarizeParsed(questions) });
  } catch (err: any) {
    res.status(500).json({ error: 'Không thể đọc tệp Word: ' + (err?.message || 'Lỗi định dạng') });
  }
});

router.post('/parse-pdf-questions', authMiddleware, memUpload.single('file'), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'Chưa chọn tệp PDF.' });
    return;
  }
  try {
    const data = await pdfParse(Uint8Array.from(req.file.buffer));
    const rawText = String(data?.text || '');
    const questions = parseSmartExamText(rawText);
    res.json({ rawText, questions, summary: summarizeParsed(questions) });
  } catch (err: any) {
    res.status(500).json({ error: 'Không thể đọc nội dung PDF: ' + (err?.message || 'Lỗi định dạng') });
  }
});

router.post('/parse-excel', authMiddleware, memUpload.single('file'), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'Chưa chọn tệp Excel (.xlsx).' });
    return;
  }
  try {
    const questions = parseExcelBuffer(req.file.buffer);
    res.json({ questions, summary: summarizeParsed(questions) });
  } catch (err: any) {
    res.status(500).json({ error: 'Không thể đọc tệp Excel: ' + (err?.message || 'Lỗi định dạng') });
  }
});

router.post('/apply-answer-key', authMiddleware, (req, res) => {
  const { questions, answerKeyText } = req.body as { questions?: ParsedQuestion[]; answerKeyText?: string };
  if (!Array.isArray(questions) || !answerKeyText?.trim()) {
    res.status(400).json({ error: 'Thiếu danh sách câu hỏi hoặc bảng đáp án.' });
    return;
  }
  const merged = applyAnswerKeyToQuestions(questions, answerKeyText);
  res.json({ questions: merged, summary: summarizeParsed(merged) });
});

router.post('/matrix-generate', authMiddleware, requireTeacher, (req, res) => {
  const { subject, counts } = req.body as {
    subject?: string;
    counts?: { nb?: number; th?: number; vd?: number; vdc?: number };
  };
  const diffs: Array<'nb' | 'th' | 'vd' | 'vdc'> = ['nb', 'th', 'vd', 'vdc'];
  const result: any[] = [];

  for (const diff of diffs) {
    const need = Number(counts?.[diff]) || 0;
    if (need <= 0) continue;
    const clauses = ['difficulty = ?'];
    const params: any[] = [diff];
    if (subject && subject !== 'all') {
      clauses.push('subject = ?');
      params.push(subject);
    }
    let pool = db.prepare(`SELECT * FROM question_bank WHERE ${clauses.join(' AND ')}`).all(...params) as any[];
    if (pool.length === 0 && subject && subject !== 'all') {
      pool = db.prepare('SELECT * FROM question_bank WHERE subject = ?').all(subject) as any[];
    }
    const picked = shuffleArray(pool).slice(0, need);
    for (const q of picked) {
      result.push({
        type: q.type,
        content: q.content,
        options: parseJson(q.options_json, []),
        correctAnswer: parseJson(q.correct_answer_json, null),
        explanation: q.explanation || '',
        points: q.points || 1,
        difficulty: q.difficulty,
      });
    }
  }

  res.json({ questions: result, summary: summarizeParsed(result) });
});

router.get('/sample-template/:type', (_req, res) => {
  const t = _req.params.type;
  if (t === 'excel') {
    const rows = [
      {
        'Nội dung': 'Tính tích phân I = ∫(0..1) x^2 dx',
        'Loại': 'mcq',
        A: '1/2',
        B: '1/3',
        C: '1',
        D: '2/3',
        'Đáp án đúng': 'B',
        'Lời giải': 'Nguyên hàm x^3/3, thay cận được 1/3',
        'Điểm': 1,
      },
      {
        'Nội dung': 'Chiến thắng Điện Biên Phủ diễn ra năm nào?',
        'Loại': 'mcq',
        A: '1945',
        B: '1954',
        C: '1968',
        D: '1975',
        'Đáp án đúng': 'B',
        'Lời giải': '7/5/1954',
        'Điểm': 1,
      },
    ];
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'DeMauAzota');
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Disposition', 'attachment; filename="mau_de_azota.xlsx"');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.send(buf);
    return;
  }

  const sampleTxt = `PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN
Câu 1. Một trong những nội dung thuận lợi của cách mạng Việt Nam từ sau tháng 4-1975 là
A. được sự lãnh đạo của Đảng.
B. Mỹ dỡ bỏ những cấm kinh tế.
C. Khơ-me đỏ nên nắm quyền.
D. Trung Quốc cải cách, mở cửa.

Câu 2. Chiến thắng nào buộc thực dân Pháp ký Hiệp định Giơ-ne-vơ năm 1954?
A. Việt Bắc 1947.
B. Biên giới 1950.
C. Điện Biên Phủ 1954.
D. Mậu Thân 1968.

PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI
Câu 1: Đọc đoạn tư liệu sau đây:
“Sau thắng lợi mùa xuân 1975, đất nước thống nhất, toàn Đảng toàn dân bắt tay vào khắc phục hậu quả chiến tranh và bảo vệ biên giới Tổ quốc.”
a. Sau năm 1975, đất nước Việt Nam gặp nhiều khó khăn và thử thách.
b. Sau năm 1975, thù trong giặc ngoài tăng cường các hoạt động phá hoại.
c. Sau năm 1975, đất nước không còn thế lực thù địch nào.
d. Công cuộc xây dựng và bảo vệ Tổ quốc diễn ra hoàn toàn thuận lợi.

-------HẾT-------
ĐÁP ÁN THAM KHẢO
PHẦN I. TRẮC NGHIỆM
Câu 1 | Câu 2
A | C

PHẦN II. ĐÚNG – SAI
Câu 1 | Đúng | Đúng | Sai | Sai
`;
  res.setHeader('Content-Disposition', 'attachment; filename="mau_de_azota.txt"');
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.send(sampleTxt);
});

router.post('/upload-pdf', authMiddleware, upload.single('file'), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'Chưa chọn tệp PDF.' });
    return;
  }
  res.json({ pdfUrl: `/uploads/${req.file.filename}`, originalName: req.file.originalname });
});

// Student 30-second self-practice exam generator (supports Grade & Textbook Lessons)
router.post('/practice', authMiddleware, (req, res) => {
  const { subject, count, difficulty, grade, lessons } = req.body as {
    subject?: string;
    count?: number;
    difficulty?: string;
    grade?: string;
    lessons?: string[];
  };
  const limit = Math.min(Math.max(Number(count) || (lessons?.length ? Math.min(15, lessons.length * 2) : 5), 1), 30);
  const clauses: string[] = ["type != 'essay'"];
  const params: any[] = [];
  if (subject && subject !== 'all') {
    clauses.push('subject = ?');
    params.push(subject);
  }
  if (difficulty && difficulty !== 'all') {
    clauses.push('difficulty = ?');
    params.push(difficulty);
  }
  let pool = db.prepare(`SELECT * FROM question_bank WHERE ${clauses.join(' AND ')}`).all(...params) as any[];
  if (pool.length === 0) {
    pool = db.prepare("SELECT * FROM question_bank WHERE type != 'essay'").all() as any[];
  }
  const picked = shuffleArray(pool).slice(0, limit);
  if (picked.length === 0) {
    res.status(400).json({ error: 'Ngân hàng câu hỏi chưa có dữ liệu phù hợp.' });
    return;
  }

  let code = 'LT' + makeExamCode().slice(0, 4);
  while (db.prepare('SELECT id FROM exams WHERE code = ?').get(code)) {
    code = 'LT' + makeExamCode().slice(0, 4);
  }

  const teacherRow = db.prepare("SELECT id FROM users WHERE role = 'teacher' LIMIT 1").get() as { id: number } | undefined;
  const ownerId = teacherRow?.id ?? req.user!.id;
  const lessonLabel = lessons?.length ? ` (${lessons.length} bài SGK)` : ` (${picked.length} câu)`;
  const gradeLabel = grade ? ` ${grade}` : '';
  const title = `Tự luyện ${subject && subject !== 'all' ? subject : 'Tổng hợp'}${gradeLabel}${lessonLabel}`;

  const examRes = db
    .prepare(
      `INSERT INTO exams (
        teacher_id, code, title, subject, mode, pdf_url, status, duration_minutes,
        start_time, end_time, password, max_attempts, shuffle_questions, shuffle_options,
        require_fullscreen, anti_cheat_enabled, max_violations, show_score_mode, show_answer_mode,
        access_mode, class_ids_json, created_at
      ) VALUES (?, ?, ?, ?, 'standard', '', 'published', ?, '', '', '', 10, 1, 1, 0, 0, 10, 'immediate', 'after_submit', 'practice', '[]', ?)`
    )
    .run(
      ownerId,
      code,
      title,
      subject && subject !== 'all' ? subject : 'Tổng hợp',
      Math.max(10, picked.length * 2),
      new Date().toISOString()
    );

  const examId = Number(examRes.lastInsertRowid);
  const insQ = db.prepare(
    `INSERT INTO exam_questions (exam_id, order_index, type, content, options_json, correct_answer_json, explanation, points)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  picked.forEach((q, idx) => {
    insQ.run(examId, idx + 1, q.type, q.content, q.options_json, q.correct_answer_json, q.explanation, q.points);
  });

  res.status(201).json({ code, examId, title });
});

router.get('/', authMiddleware, (req, res) => {
  if (req.user!.role === 'teacher') {
    const rows = db
      .prepare(
        `SELECT e.*,
          (SELECT COUNT(*) FROM exam_questions q WHERE q.exam_id = e.id) as question_count,
          (SELECT COUNT(*) FROM exam_submissions s WHERE s.exam_id = e.id AND s.status != 'in_progress') as submission_count
         FROM exams e WHERE e.teacher_id = ? ORDER BY e.created_at DESC`
      )
      .all(req.user!.id) as any[];
    res.json({
      exams: rows.map((r) => ({ ...r, class_ids: parseJson(r.class_ids_json, []) })),
    });
    return;
  }

  const joinedClasses = db
    .prepare('SELECT class_id FROM class_members WHERE student_id = ?')
    .all(req.user!.id) as { class_id: number }[];
  const joinedSet = new Set(joinedClasses.map((c) => c.class_id));

  const rows = db
    .prepare(
      `SELECT e.*, u.name as teacher_name,
        (SELECT COUNT(*) FROM exam_questions q WHERE q.exam_id = e.id) as question_count
       FROM exams e
       JOIN users u ON u.id = e.teacher_id
       WHERE e.status = 'published' AND e.access_mode != 'practice'
       ORDER BY e.created_at DESC`
    )
    .all() as any[];

  const mySubs = db
    .prepare('SELECT * FROM exam_submissions WHERE student_id = ? ORDER BY id DESC')
    .all(req.user!.id) as any[];

  const visible = rows
    .filter((e) => {
      if (e.access_mode === 'all') return true;
      const cids = parseJson<number[]>(e.class_ids_json, []);
      return cids.some((id) => joinedSet.has(id));
    })
    .map((e) => {
      const subs = mySubs.filter((s) => s.exam_id === e.id);
      const completed = subs.filter((s) => s.status !== 'in_progress');
      return {
        ...e,
        class_ids: parseJson(e.class_ids_json, []),
        my_attempts: completed.length,
        latest_submission: completed[0] || subs[0] || null,
      };
    });

  res.json({ exams: visible });
});

router.post('/', authMiddleware, requireTeacher, (req, res) => {
  const b = req.body;
  if (!b.title?.trim()) {
    res.status(400).json({ error: 'Vui lòng nhập tiêu đề đề thi.' });
    return;
  }
  let code = (b.code?.trim() || makeExamCode()).toUpperCase();
  if (db.prepare('SELECT id FROM exams WHERE code = ?').get(code)) {
    code = makeExamCode();
  }

  const result = db
    .prepare(
      `INSERT INTO exams (
        teacher_id, code, title, subject, mode, pdf_url, status, duration_minutes,
        start_time, end_time, password, max_attempts, shuffle_questions, shuffle_options,
        require_fullscreen, anti_cheat_enabled, max_violations, show_score_mode, show_answer_mode,
        access_mode, class_ids_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      req.user!.id,
      code,
      b.title.trim(),
      b.subject || 'Toán học',
      b.mode === 'pdf' ? 'pdf' : 'standard',
      b.pdf_url || '',
      b.status || 'published',
      Number(b.duration_minutes) || 45,
      b.start_time || '',
      b.end_time || '',
      b.password || '',
      Number(b.max_attempts) || 3,
      b.shuffle_questions ? 1 : 0,
      b.shuffle_options ? 1 : 0,
      b.require_fullscreen ? 1 : 0,
      b.anti_cheat_enabled !== false ? 1 : 0,
      Number(b.max_violations) || 5,
      b.show_score_mode || 'immediate',
      b.show_answer_mode || 'after_submit',
      b.access_mode || 'all',
      JSON.stringify(b.class_ids || []),
      new Date().toISOString()
    );

  const examId = Number(result.lastInsertRowid);
  const questions = Array.isArray(b.questions) ? b.questions : [];
  const insQ = db.prepare(
    `INSERT INTO exam_questions (exam_id, order_index, type, content, options_json, correct_answer_json, explanation, points)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  questions.forEach((q: any, idx: number) => {
    insQ.run(
      examId,
      idx + 1,
      q.type || 'mcq',
      q.content || `Câu ${idx + 1}`,
      JSON.stringify(q.options || []),
      JSON.stringify(q.correctAnswer ?? null),
      q.explanation || '',
      Number(q.points) || 1
    );
  });

  const exam = db.prepare('SELECT * FROM exams WHERE id = ?').get(examId);
  res.status(201).json({ exam });
});

router.get('/:id', authMiddleware, (req, res) => {
  const examId = Number(req.params.id);
  const exam = db.prepare('SELECT * FROM exams WHERE id = ?').get(examId) as any;
  if (!exam) {
    res.status(404).json({ error: 'Không tìm thấy đề thi.' });
    return;
  }
  const questions = db
    .prepare('SELECT * FROM exam_questions WHERE exam_id = ? ORDER BY order_index ASC')
    .all(examId) as any[];
  const sanitized = questions.map((q) => ({
    ...q,
    options: parseJson(q.options_json, []),
    correctAnswer: req.user!.role === 'teacher' ? parseJson(q.correct_answer_json, null) : undefined,
  }));
  res.json({
    exam: { ...exam, class_ids: parseJson(exam.class_ids_json, []) },
    questions: sanitized,
  });
});

router.put('/:id', authMiddleware, requireTeacher, (req, res) => {
  const examId = Number(req.params.id);
  const b = req.body;
  const existing = db.prepare('SELECT id FROM exams WHERE id = ? AND teacher_id = ?').get(examId, req.user!.id);
  if (!existing) {
    res.status(404).json({ error: 'Không tìm thấy đề thi.' });
    return;
  }

  db.prepare(
    `UPDATE exams SET
      title = COALESCE(?, title),
      subject = COALESCE(?, subject),
      mode = COALESCE(?, mode),
      pdf_url = COALESCE(?, pdf_url),
      status = COALESCE(?, status),
      duration_minutes = COALESCE(?, duration_minutes),
      start_time = COALESCE(?, start_time),
      end_time = COALESCE(?, end_time),
      password = COALESCE(?, password),
      max_attempts = COALESCE(?, max_attempts),
      shuffle_questions = ?,
      shuffle_options = ?,
      require_fullscreen = ?,
      anti_cheat_enabled = ?,
      max_violations = COALESCE(?, max_violations),
      show_score_mode = COALESCE(?, show_score_mode),
      show_answer_mode = COALESCE(?, show_answer_mode),
      access_mode = COALESCE(?, access_mode),
      class_ids_json = COALESCE(?, class_ids_json)
     WHERE id = ?`
  ).run(
    b.title ?? null,
    b.subject ?? null,
    b.mode ?? null,
    b.pdf_url ?? null,
    b.status ?? null,
    b.duration_minutes !== undefined ? Number(b.duration_minutes) : null,
    b.start_time ?? null,
    b.end_time ?? null,
    b.password ?? null,
    b.max_attempts !== undefined ? Number(b.max_attempts) : null,
    b.shuffle_questions ? 1 : 0,
    b.shuffle_options ? 1 : 0,
    b.require_fullscreen ? 1 : 0,
    b.anti_cheat_enabled !== false ? 1 : 0,
    b.max_violations !== undefined ? Number(b.max_violations) : null,
    b.show_score_mode ?? null,
    b.show_answer_mode ?? null,
    b.access_mode ?? null,
    b.class_ids ? JSON.stringify(b.class_ids) : null,
    examId
  );

  if (Array.isArray(b.questions)) {
    db.prepare('DELETE FROM exam_questions WHERE exam_id = ?').run(examId);
    const insQ = db.prepare(
      `INSERT INTO exam_questions (exam_id, order_index, type, content, options_json, correct_answer_json, explanation, points)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    b.questions.forEach((q: any, idx: number) => {
      insQ.run(
        examId,
        idx + 1,
        q.type || 'mcq',
        q.content || `Câu ${idx + 1}`,
        JSON.stringify(q.options || []),
        JSON.stringify(q.correctAnswer ?? null),
        q.explanation || '',
        Number(q.points) || 1
      );
    });
  }

  const updated = db.prepare('SELECT * FROM exams WHERE id = ?').get(examId);
  res.json({ exam: updated });
});

router.delete('/:id', authMiddleware, requireTeacher, (req, res) => {
  db.prepare('DELETE FROM exams WHERE id = ? AND teacher_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

router.get('/by-code/:code', optionalAuth, (req, res) => {
  const code = String(req.params.code).trim().toUpperCase();
  const exam = db
    .prepare(
      `SELECT e.id, e.code, e.title, e.subject, e.mode, e.pdf_url, e.status, e.duration_minutes,
              e.start_time, e.end_time, (CASE WHEN e.password != '' THEN 1 ELSE 0 END) as has_password,
              e.max_attempts, e.shuffle_questions, e.shuffle_options, e.require_fullscreen,
              e.anti_cheat_enabled, e.max_violations, e.show_score_mode, e.show_answer_mode,
              u.name as teacher_name,
              (SELECT COUNT(*) FROM exam_questions q WHERE q.exam_id = e.id) as question_count,
              (SELECT COUNT(*) FROM exam_submissions s WHERE s.exam_id = e.id AND s.status != 'in_progress') as total_attempts
       FROM exams e JOIN users u ON u.id = e.teacher_id
       WHERE UPPER(e.code) = ?`
    )
    .get(code) as any;
  if (!exam) {
    res.status(404).json({ error: 'Không tìm thấy đề thi với mã này.' });
    return;
  }

  let myAttempts: any[] = [];
  if (req.user) {
    myAttempts = db
      .prepare(
        'SELECT id, status, total_score, submitted_at, duration_seconds FROM exam_submissions WHERE exam_id = ? AND student_id = ? ORDER BY id DESC'
      )
      .all(exam.id, req.user.id);
  }
  res.json({ exam, myAttempts });
});

router.post('/:code/start', optionalAuth, (req, res) => {
  const code = String(req.params.code).trim().toUpperCase();
  const { password, student_name, student_class } = req.body as {
    password?: string;
    student_name?: string;
    student_class?: string;
  };

  const exam = db.prepare('SELECT * FROM exams WHERE UPPER(code) = ?').get(code) as any;
  if (!exam) {
    res.status(404).json({ error: 'Mã đề thi không tồn tại.' });
    return;
  }
  if (exam.status === 'closed') {
    res.status(403).json({ error: 'Đề thi này đã đóng.' });
    return;
  }
  if (exam.password && exam.password !== (password || '')) {
    res.status(403).json({ error: 'Mật khẩu đề thi không chính xác.' });
    return;
  }

  const allQuestions = db
    .prepare('SELECT * FROM exam_questions WHERE exam_id = ? ORDER BY order_index ASC')
    .all(exam.id) as any[];

  let submission: any = null;
  if (req.user) {
    submission = db
      .prepare("SELECT * FROM exam_submissions WHERE exam_id = ? AND student_id = ? AND status = 'in_progress' ORDER BY id DESC LIMIT 1")
      .get(exam.id, req.user.id);

    const completedCount = (
      db
        .prepare("SELECT COUNT(*) as cnt FROM exam_submissions WHERE exam_id = ? AND student_id = ? AND status != 'in_progress'")
        .get(exam.id, req.user.id) as { cnt: number }
    ).cnt;

    if (!submission && completedCount >= exam.max_attempts) {
      res.status(403).json({ error: `Bạn đã hết số lượt làm bài (${exam.max_attempts} lượt).` });
      return;
    }
  }

  if (!submission) {
    const orderedIds = exam.shuffle_questions
      ? shuffleArray(allQuestions.map((q) => q.id))
      : allQuestions.map((q) => q.id);

    const name = req.user?.name || student_name?.trim() || 'Thí sinh tự do';
    const cls = student_class?.trim() || 'Tự do';
    const sCode = req.user?.student_code || 'TD001';

    const ins = db
      .prepare(
        `INSERT INTO exam_submissions (
          exam_id, student_id, student_name, student_class, student_code, status,
          answers_json, question_order_json, answer_history_json, max_score, started_at
        ) VALUES (?, ?, ?, ?, ?, 'in_progress', '{}', ?, '[]', 10, ?)`
      )
      .run(exam.id, req.user?.id ?? null, name, cls, sCode, JSON.stringify(orderedIds), new Date().toISOString());

    submission = db.prepare('SELECT * FROM exam_submissions WHERE id = ?').get(Number(ins.lastInsertRowid));
  }

  const qOrder = parseJson<number[]>(submission.question_order_json, allQuestions.map((q) => q.id));
  const qMap = new Map(allQuestions.map((q) => [q.id, q]));
  const orderedQuestions = qOrder
    .map((id) => qMap.get(id))
    .filter(Boolean)
    .map((q: any, index: number) => {
      let opts = parseJson<{ id: string; text: string }[]>(q.options_json, []);
      if (exam.shuffle_options && q.type === 'mcq' && opts.length > 0) {
        opts = shuffleArray(opts);
      }
      return {
        id: q.id,
        displayIndex: index + 1,
        type: q.type,
        content: q.content,
        options: opts,
        points: q.points,
      };
    });

  const elapsedSec = Math.floor((Date.now() - new Date(submission.started_at).getTime()) / 1000);
  const remainingSeconds = Math.max(0, exam.duration_minutes * 60 - elapsedSec);

  res.json({
    exam: {
      id: exam.id,
      code: exam.code,
      title: exam.title,
      subject: exam.subject,
      mode: exam.mode,
      pdf_url: exam.pdf_url,
      duration_minutes: exam.duration_minutes,
      require_fullscreen: Boolean(exam.require_fullscreen),
      anti_cheat_enabled: Boolean(exam.anti_cheat_enabled),
      max_violations: exam.max_violations,
    },
    submission: {
      id: submission.id,
      student_name: submission.student_name,
      answers: parseJson(submission.answers_json, {}),
      answer_history: parseJson(submission.answer_history_json, []),
      violations_count: submission.violations_count,
      started_at: submission.started_at,
      remaining_seconds: remainingSeconds,
    },
    questions: orderedQuestions,
  });
});

router.put('/submissions/:id/autosave', optionalAuth, (req, res) => {
  const subId = Number(req.params.id);
  const { answers, answer_history } = req.body as {
    answers?: Record<string, any>;
    answer_history?: any[];
  };
  const sub = db.prepare('SELECT status FROM exam_submissions WHERE id = ?').get(subId) as { status: string } | undefined;
  if (!sub || sub.status !== 'in_progress') {
    res.status(400).json({ error: 'Bài thi đã được nộp hoặc không tồn tại.' });
    return;
  }
  db.prepare(
    'UPDATE exam_submissions SET answers_json = ?, answer_history_json = COALESCE(?, answer_history_json) WHERE id = ?'
  ).run(JSON.stringify(answers || {}), answer_history ? JSON.stringify(answer_history) : null, subId);
  res.json({ ok: true });
});

router.post('/submissions/:id/violation', optionalAuth, (req, res) => {
  const subId = Number(req.params.id);
  const { reason } = req.body as { reason?: string };
  const sub = db
    .prepare(
      `SELECT s.*, e.max_violations, e.anti_cheat_enabled
       FROM exam_submissions s JOIN exams e ON e.id = s.exam_id
       WHERE s.id = ?`
    )
    .get(subId) as any;

  if (!sub || sub.status !== 'in_progress') {
    res.json({ ok: false, violations_count: sub?.violations_count || 0, shouldAutoSubmit: false });
    return;
  }

  const logs = parseJson<any[]>(sub.violation_logs_json, []);
  logs.push({ time: new Date().toISOString(), reason: reason || 'Chuyển tab hoặc thoát toàn màn hình' });
  const nextCount = sub.violations_count + 1;

  db.prepare('UPDATE exam_submissions SET violations_count = ?, violation_logs_json = ? WHERE id = ?').run(
    nextCount,
    JSON.stringify(logs),
    subId
  );

  const shouldAutoSubmit = Boolean(sub.anti_cheat_enabled) && nextCount >= sub.max_violations;
  res.json({
    ok: true,
    violations_count: nextCount,
    max_violations: sub.max_violations,
    shouldAutoSubmit,
  });
});

router.post('/submissions/:id/submit', optionalAuth, (req, res) => {
  const subId = Number(req.params.id);
  const { answers, answer_history } = req.body as {
    answers?: Record<string, any>;
    answer_history?: any[];
  };
  const sub = db.prepare('SELECT * FROM exam_submissions WHERE id = ?').get(subId) as any;
  if (!sub) {
    res.status(404).json({ error: 'Không tìm thấy lượt làm bài.' });
    return;
  }
  if (sub.status !== 'in_progress') {
    res.json({ submissionId: sub.id, alreadySubmitted: true });
    return;
  }

  const finalAnswers = answers ?? parseJson(sub.answers_json, {});
  const questions = db
    .prepare('SELECT * FROM exam_questions WHERE exam_id = ? ORDER BY order_index ASC')
    .all(sub.exam_id) as any[];

  const result = scoreExamSubmission(questions, finalAnswers);
  const durationSeconds = Math.max(1, Math.floor((Date.now() - new Date(sub.started_at).getTime()) / 1000));
  const nextStatus = result.hasEssay ? 'submitted' : 'graded';

  db.prepare(
    `UPDATE exam_submissions
     SET status = ?, answers_json = ?, answer_history_json = COALESCE(?, answer_history_json),
         auto_score = ?, total_score = ?, max_score = 10,
         submitted_at = ?, duration_seconds = ?
     WHERE id = ?`
  ).run(
    nextStatus,
    JSON.stringify(finalAnswers),
    answer_history ? JSON.stringify(answer_history) : null,
    result.autoScore10,
    result.autoScore10,
    new Date().toISOString(),
    durationSeconds,
    subId
  );

  res.json({
    submissionId: subId,
    status: nextStatus,
    auto_score: result.autoScore10,
    total_score: result.autoScore10,
    hasEssay: result.hasEssay,
  });
});

router.get('/submissions/:id', optionalAuth, (req, res) => {
  const subId = Number(req.params.id);
  const sub = db.prepare('SELECT * FROM exam_submissions WHERE id = ?').get(subId) as any;
  if (!sub) {
    res.status(404).json({ error: 'Không tìm thấy bài nộp.' });
    return;
  }
  const exam = db.prepare('SELECT * FROM exams WHERE id = ?').get(sub.exam_id) as any;
  const isTeacher = req.user?.role === 'teacher' && req.user.id === exam.teacher_id;
  const showScore = isTeacher || exam.show_score_mode === 'immediate' || exam.show_score_mode === 'always';
  const showAnswer = isTeacher || exam.show_answer_mode === 'after_submit';

  const questions = db
    .prepare('SELECT * FROM exam_questions WHERE exam_id = ? ORDER BY order_index ASC')
    .all(exam.id) as any[];
  const answers = parseJson<Record<string, any>>(sub.answers_json, {});
  const essayGrades = parseJson<Record<string, number>>(sub.essay_grades_json, {});
  const questionOrder = parseJson<number[]>(sub.question_order_json, questions.map((q) => q.id));
  const answerHistory = parseJson<any[]>(sub.answer_history_json, []);

  const detailedQuestions = questions.map((q) => {
    const correct = parseJson(q.correct_answer_json, null);
    const userAns = answers[String(q.id)];
    let isCorrect: boolean | null = null;
    if (q.type === 'mcq') {
      isCorrect = Boolean(userAns && String(userAns).toUpperCase() === String(correct).toUpperCase());
    } else if (q.type === 'short') {
      isCorrect = Boolean(
        userAns && String(userAns).trim().toLowerCase() === String(correct).trim().toLowerCase()
      );
    } else if (q.type === 'tf' && correct && typeof correct === 'object') {
      const keys = Object.keys(correct);
      isCorrect = keys.every((k) => userAns && Boolean(userAns[k]) === Boolean(correct[k]));
    }
    const shuffledPos = questionOrder.indexOf(q.id);
    return {
      id: q.id,
      order_index: q.order_index,
      shuffled_index: shuffledPos !== -1 ? shuffledPos + 1 : q.order_index,
      type: q.type,
      content: q.content,
      options: parseJson(q.options_json, []),
      points: q.points,
      userAnswer: userAns ?? null,
      essayScore: essayGrades[String(q.id)] ?? null,
      correctAnswer: showAnswer ? correct : undefined,
      explanation: showAnswer ? q.explanation : undefined,
      isCorrect: showAnswer ? isCorrect : null,
    };
  });

  // Compute section breakdown for Azota left sidebar
  const typeNames: Record<string, string> = {
    mcq: 'Trắc nghiệm',
    multi: 'Nhiều lựa chọn',
    tf: 'Đúng / Sai',
    short: 'Trả lời ngắn',
    essay: 'Tự luận',
  };
  const breakdownMap = new Map<string, { type: string; label: string; total: number; correct: number; wrong: number }>();
  for (const dq of detailedQuestions) {
    const entry = breakdownMap.get(dq.type) || {
      type: dq.type,
      label: typeNames[dq.type] || dq.type,
      total: 0,
      correct: 0,
      wrong: 0,
    };
    entry.total++;
    if (dq.isCorrect === true) entry.correct++;
    else if (dq.isCorrect === false) entry.wrong++;
    breakdownMap.set(dq.type, entry);
  }

  res.json({
    exam: {
      id: exam.id,
      code: exam.code,
      title: exam.title,
      subject: exam.subject,
      mode: exam.mode,
      pdf_url: exam.pdf_url,
      show_score_mode: exam.show_score_mode,
      show_answer_mode: exam.show_answer_mode,
    },
    submission: {
      id: sub.id,
      student_name: sub.student_name,
      student_class: sub.student_class,
      student_code: sub.student_code,
      status: sub.status,
      auto_score: showScore ? sub.auto_score : null,
      essay_score: showScore ? sub.essay_score : null,
      total_score: showScore ? sub.total_score : null,
      max_score: sub.max_score,
      violations_count: sub.violations_count,
      violation_logs: parseJson(sub.violation_logs_json, []),
      answer_history: answerHistory,
      question_order: questionOrder,
      started_at: sub.started_at,
      submitted_at: sub.submitted_at,
      duration_seconds: sub.duration_seconds,
      teacher_feedback: sub.teacher_feedback,
    },
    sectionBreakdown: Array.from(breakdownMap.values()),
    questions: detailedQuestions,
  });
});

router.get('/:id/results', authMiddleware, requireTeacher, (req, res) => {
  const examId = Number(req.params.id);
  const exam = db.prepare('SELECT * FROM exams WHERE id = ? AND teacher_id = ?').get(examId, req.user!.id) as any;
  if (!exam) {
    res.status(404).json({ error: 'Không tìm thấy đề thi.' });
    return;
  }
  const submissions = db
    .prepare("SELECT * FROM exam_submissions WHERE exam_id = ? AND status != 'in_progress' ORDER BY submitted_at DESC")
    .all(examId) as any[];
  const questions = db
    .prepare('SELECT * FROM exam_questions WHERE exam_id = ? ORDER BY order_index ASC')
    .all(examId) as any[];

  const scores = submissions.map((s) => Number(s.total_score) || 0);
  const avg = scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100) / 100 : 0;
  const max = scores.length ? Math.max(...scores) : 0;
  const min = scores.length ? Math.min(...scores) : 0;

  const buckets = [
    { range: '0-2', count: 0 },
    { range: '2-4', count: 0 },
    { range: '4-6', count: 0 },
    { range: '6-8', count: 0 },
    { range: '8-10', count: 0 },
  ];
  for (const sc of scores) {
    if (sc < 2) buckets[0].count++;
    else if (sc < 4) buckets[1].count++;
    else if (sc < 6) buckets[2].count++;
    else if (sc < 8) buckets[3].count++;
    else buckets[4].count++;
  }

  const questionStats = questions.map((q) => {
    let correctCount = 0;
    const correct = parseJson(q.correct_answer_json, null);
    for (const s of submissions) {
      const ans = parseJson<Record<string, any>>(s.answers_json, {})[String(q.id)];
      if (q.type === 'mcq' && ans && String(ans).toUpperCase() === String(correct).toUpperCase()) {
        correctCount++;
      } else if (q.type === 'short' && ans && String(ans).trim().toLowerCase() === String(correct).trim().toLowerCase()) {
        correctCount++;
      } else if (q.type === 'tf' && ans && correct) {
        const keys = Object.keys(correct);
        if (keys.every((k) => Boolean(ans[k]) === Boolean(correct[k]))) correctCount++;
      }
    }
    return {
      id: q.id,
      order_index: q.order_index,
      type: q.type,
      content: q.content,
      accuracy: submissions.length ? Math.round((correctCount / submissions.length) * 100) : 0,
    };
  });

  res.json({
    exam,
    stats: {
      totalSubmissions: submissions.length,
      avgScore: avg,
      maxScore: max,
      minScore: min,
      distribution: buckets,
      questionStats,
    },
    submissions: submissions.map((s) => ({
      ...s,
      violation_logs: parseJson(s.violation_logs_json, []),
    })),
  });
});

router.put('/submissions/:id/grade', authMiddleware, requireTeacher, (req, res) => {
  const subId = Number(req.params.id);
  const { essay_grades, teacher_feedback } = req.body as {
    essay_grades?: Record<string, number>;
    teacher_feedback?: string;
  };
  const sub = db.prepare('SELECT * FROM exam_submissions WHERE id = ?').get(subId) as any;
  if (!sub) {
    res.status(404).json({ error: 'Không tìm thấy bài nộp.' });
    return;
  }

  const questions = db.prepare('SELECT * FROM exam_questions WHERE exam_id = ?').all(sub.exam_id) as any[];
  const totalMaxPoints = questions.reduce((acc, q) => acc + (Number(q.points) || 1), 0);

  const gradesObj = essay_grades || {};
  const rawEssaySum = Object.values(gradesObj).reduce((acc, v) => acc + (Number(v) || 0), 0);
  const scaledEssay10 = totalMaxPoints > 0 ? Math.round(((rawEssaySum / totalMaxPoints) * 10) * 100) / 100 : 0;
  const totalScore = Math.min(10, Math.round((Number(sub.auto_score) + scaledEssay10) * 100) / 100);

  db.prepare(
    `UPDATE exam_submissions
     SET essay_score = ?, total_score = ?, teacher_feedback = ?, essay_grades_json = ?, status = 'graded'
     WHERE id = ?`
  ).run(scaledEssay10, totalScore, teacher_feedback || '', JSON.stringify(gradesObj), subId);

  const updated = db.prepare('SELECT * FROM exam_submissions WHERE id = ?').get(subId);
  res.json({ submission: updated });
});

export default router;
