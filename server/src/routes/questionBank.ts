import { Router } from 'express';
import multer from 'multer';
import mammoth from 'mammoth';
import { createRequire } from 'node:module';
import path from 'node:path';
import { db, parseJson } from '../db.js';
import { authMiddleware, requireTeacher } from '../middleware/auth.js';
import { parseExcelBuffer, parseSmartExamText, preprocessDocxHtmlToText } from '../utils/parser.js';

const require = createRequire(import.meta.url);
const pdfParse = require('pdf-parse/lib/pdf-parse.js');

const router = Router();

const memUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } });

router.get('/', authMiddleware, (req, res) => {
  const { subject, difficulty, type, search } = req.query as Record<string, string>;
  const clauses: string[] = [];
  const params: any[] = [];

  if (req.user!.role === 'teacher') {
    clauses.push('teacher_id = ?');
    params.push(req.user!.id);
  }
  if (subject && subject !== 'all') {
    clauses.push('subject = ?');
    params.push(subject);
  }
  if (difficulty && difficulty !== 'all') {
    clauses.push('difficulty = ?');
    params.push(difficulty);
  }
  if (type && type !== 'all') {
    clauses.push('type = ?');
    params.push(type);
  }
  if (search?.trim()) {
    clauses.push('(content LIKE ? OR topic LIKE ?)');
    params.push(`%${search.trim()}%`, `%${search.trim()}%`);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db.prepare(`SELECT * FROM question_bank ${where} ORDER BY id DESC`).all(...params) as any[];
  const questions = rows.map((r) => ({
    ...r,
    options: parseJson(r.options_json, []),
    correctAnswer: parseJson(r.correct_answer_json, null),
  }));
  res.json({ questions });
});

router.post('/', authMiddleware, requireTeacher, (req, res) => {
  const { subject, topic, difficulty, type, content, options, correctAnswer, explanation, points } = req.body;
  if (!content?.trim()) {
    res.status(400).json({ error: 'Nội dung câu hỏi không được để trống.' });
    return;
  }
  const result = db
    .prepare(
      `INSERT INTO question_bank (teacher_id, subject, topic, difficulty, type, content, options_json, correct_answer_json, explanation, points, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      req.user!.id,
      subject || 'Toán học',
      topic || 'Tổng hợp',
      difficulty || 'nb',
      type || 'mcq',
      content.trim(),
      JSON.stringify(options || []),
      JSON.stringify(correctAnswer ?? null),
      explanation || '',
      Number(points) || 1,
      new Date().toISOString()
    );
  const row = db.prepare('SELECT * FROM question_bank WHERE id = ?').get(Number(result.lastInsertRowid)) as any;
  res.status(201).json({
    question: {
      ...row,
      options: parseJson(row.options_json, []),
      correctAnswer: parseJson(row.correct_answer_json, null),
    },
  });
});

router.post('/batch-import', authMiddleware, requireTeacher, (req, res) => {
  const { text, subject, topic, difficulty } = req.body as {
    text?: string;
    subject?: string;
    topic?: string;
    difficulty?: string;
  };
  if (!text?.trim()) {
    res.status(400).json({ error: 'Vui lòng dán nội dung câu hỏi.' });
    return;
  }
  const parsed = parseSmartExamText(text);
  const insert = db.prepare(
    `INSERT INTO question_bank (teacher_id, subject, topic, difficulty, type, content, options_json, correct_answer_json, explanation, points, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const now = new Date().toISOString();
  for (const q of parsed) {
    insert.run(
      req.user!.id,
      subject || 'Toán học',
      topic || 'Nhập nhanh',
      q.difficulty || difficulty || 'th',
      q.type,
      q.content,
      JSON.stringify(q.options),
      JSON.stringify(q.correctAnswer),
      q.explanation,
      q.points,
      now
    );
  }
  res.status(201).json({ imported: parsed.length, questions: parsed });
});

router.post('/import-file', authMiddleware, requireTeacher, memUpload.single('file'), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'Vui lòng chọn tệp Word (.docx), PDF (.pdf) hoặc Excel (.xlsx).' });
    return;
  }
  const subject = String(req.body.subject || 'Lịch Sử');
  const topic = String(req.body.topic || 'Nhập từ file');
  const defaultDiff = String(req.body.difficulty || 'th');
  const ext = path.extname(req.file.originalname).toLowerCase();

  try {
    let parsed: any[] = [];
    if (ext === '.docx') {
      const [htmlRes, textRes] = await Promise.all([
        mammoth.convertToHtml({ buffer: req.file.buffer }),
        mammoth.extractRawText({ buffer: req.file.buffer }),
      ]);
      parsed = parseSmartExamText(preprocessDocxHtmlToText(htmlRes.value, textRes.value));
    } else if (ext === '.pdf') {
      const data = await pdfParse(Uint8Array.from(req.file.buffer));
      parsed = parseSmartExamText(String(data?.text || ''));
    } else if (ext === '.xlsx' || ext === '.xls' || ext === '.csv') {
      parsed = parseExcelBuffer(req.file.buffer);
    } else {
      parsed = parseSmartExamText(req.file.buffer.toString('utf8'));
    }

    const insert = db.prepare(
      `INSERT INTO question_bank (teacher_id, subject, topic, difficulty, type, content, options_json, correct_answer_json, explanation, points, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const now = new Date().toISOString();
    for (const q of parsed) {
      insert.run(
        req.user!.id,
        subject,
        topic,
        q.difficulty || defaultDiff,
        q.type,
        q.content,
        JSON.stringify(q.options),
        JSON.stringify(q.correctAnswer),
        q.explanation,
        q.points,
        now
      );
    }

    res.status(201).json({ imported: parsed.length, questions: parsed });
  } catch (err: any) {
    res.status(500).json({ error: 'Lỗi nhập file: ' + (err?.message || 'Không xác định') });
  }
});

router.put('/:id', authMiddleware, requireTeacher, (req, res) => {
  const { subject, topic, difficulty, type, content, options, correctAnswer, explanation, points } = req.body;
  db.prepare(
    `UPDATE question_bank
     SET subject = COALESCE(?, subject),
         topic = COALESCE(?, topic),
         difficulty = COALESCE(?, difficulty),
         type = COALESCE(?, type),
         content = COALESCE(?, content),
         options_json = COALESCE(?, options_json),
         correct_answer_json = COALESCE(?, correct_answer_json),
         explanation = COALESCE(?, explanation),
         points = COALESCE(?, points)
     WHERE id = ? AND teacher_id = ?`
  ).run(
    subject ?? null,
    topic ?? null,
    difficulty ?? null,
    type ?? null,
    content ?? null,
    options ? JSON.stringify(options) : null,
    correctAnswer !== undefined ? JSON.stringify(correctAnswer) : null,
    explanation ?? null,
    points !== undefined ? Number(points) : null,
    Number(req.params.id),
    req.user!.id
  );
  const row = db.prepare('SELECT * FROM question_bank WHERE id = ?').get(Number(req.params.id)) as any;
  res.json({
    question: {
      ...row,
      options: parseJson(row.options_json, []),
      correctAnswer: parseJson(row.correct_answer_json, null),
    },
  });
});

router.delete('/:id', authMiddleware, requireTeacher, (req, res) => {
  db.prepare('DELETE FROM question_bank WHERE id = ? AND teacher_id = ?').run(Number(req.params.id), req.user!.id);
  res.json({ ok: true });
});

export default router;
