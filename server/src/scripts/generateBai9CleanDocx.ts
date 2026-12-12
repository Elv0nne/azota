import mammoth from 'mammoth';
import fs from 'node:fs';
import path from 'node:path';
import { Document, Packer, Paragraph, TextRun } from 'docx';
import { preprocessDocxHtmlToText, parseSmartExamText } from '../utils/parser.js';

async function main() {
  const inputPath = 'C:/Users/Elvonne/Downloads/bai9su.docx';
  const [h, t] = await Promise.all([
    mammoth.convertToHtml({ path: inputPath }),
    mammoth.extractRawText({ path: inputPath }),
  ]);

  const clean = preprocessDocxHtmlToText(h.value, t.value);
  const questions = parseSmartExamText(clean);

  const mcq = questions.filter((q) => q.type === 'mcq');
  const tf = questions.filter((q) => q.type === 'tf');
  if (mcq.length !== 30 || tf.length !== 4) {
    throw new Error(`Expected 30 MCQ and 4 TF, got ${mcq.length} MCQ and ${tf.length} TF`);
  }

  const lines: string[] = [];
  const docParagraphs: Paragraph[] = [];

  const pushLine = (text: string, bold = false) => {
    lines.push(text);
    docParagraphs.push(
      new Paragraph({
        children: [new TextRun({ text, bold, size: 24, font: 'Times New Roman' })],
      })
    );
  };

  pushLine('PHẦN I. TRẮC NGHIỆM NHIỀU LỰA CHỌN', true);
  mcq.forEach((q, idx) => {
    pushLine(`Câu ${idx + 1}. ${q.content}`, true);
    q.options.forEach((opt) => {
      const prefix = String(q.correctAnswer).toUpperCase() === opt.id ? `*${opt.id}.` : `${opt.id}.`;
      pushLine(`${prefix} ${opt.text}`);
    });
    pushLine('');
  });

  pushLine('PHẦN II. TRẮC NGHIỆM ĐÚNG – SAI', true);
  tf.forEach((q, idx) => {
    pushLine(`Câu ${idx + 1}. ${q.content}`, true);
    q.options.forEach((opt) => {
      const isTrue = Boolean(q.correctAnswer?.[opt.id]);
      const prefix = isTrue ? `*${opt.id})` : `${opt.id})`;
      pushLine(`${prefix} ${opt.text}`);
    });
    pushLine('');
  });

  pushLine('-------HẾT-------', true);
  pushLine('BẢNG ĐÁP ÁN', true);
  pushLine('PHẦN I. TRẮC NGHIỆM', true);
  pushLine(mcq.map((q, idx) => `${idx + 1}${q.correctAnswer}`).join(' '));
  pushLine('PHẦN II. ĐÚNG – SAI', true);
  tf.forEach((q, idx) => {
    const a = q.correctAnswer?.a ? 'Đúng' : 'Sai';
    const b = q.correctAnswer?.b ? 'Đúng' : 'Sai';
    const c = q.correctAnswer?.c ? 'Đúng' : 'Sai';
    const d = q.correctAnswer?.d ? 'Đúng' : 'Sai';
    pushLine(`Câu ${idx + 1} | ${a} | ${b} | ${c} | ${d}`);
  });

  const doc = new Document({
    sections: [{ properties: {}, children: docParagraphs }],
  });

  const buf = await Packer.toBuffer(doc);
  const samplesDir = path.resolve(process.cwd(), '../samples');
  if (!fs.existsSync(samplesDir)) fs.mkdirSync(samplesDir, { recursive: true });

  fs.writeFileSync('C:/Users/Elvonne/Downloads/bai9su_chuan_azota.docx', buf);
  fs.writeFileSync(path.join(samplesDir, 'bai9su_chuan_azota.docx'), buf);
  fs.writeFileSync(path.join(samplesDir, 'bai9su_chuan_azota.txt'), lines.join('\n'), 'utf8');

  console.log('Generated clean Azota Word & TXT files successfully:', questions.length, 'questions');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
