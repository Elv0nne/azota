import * as XLSX from 'xlsx';

export interface ParsedQuestion {
  type: 'mcq' | 'multi' | 'tf' | 'short' | 'essay';
  content: string;
  options: { id: string; text: string }[];
  correctAnswer: any;
  explanation: string;
  points: number;
  section?: string;
  difficulty?: 'nb' | 'th' | 'vd' | 'vdc';
}

export interface ParsedAnswerKeys {
  mcqBySection: Map<string, Map<number, string | string[]>>;
  tfBySection: Map<string, Map<number, Record<string, boolean>>>;
  shortBySection: Map<string, Map<number, string>>;
  flatMcq: Map<number, string | string[]>;
  flatTf: Map<number, Record<string, boolean>>;
  flatShort: Map<number, string>;
}

function detectSectionKey(line: string): string | null {
  const clean = line.trim();
  if (/^(?:PHẦN|PART)\s+[A-Z0-9IVX]+/i.test(clean) || /^[A-D]\.\s*(?:BÀI TẬP|TRẮC NGHIỆM|TỰ LUẬN)/i.test(clean)) {
    if (/ĐÚNG\s*[–\-/]?\s*SAI/i.test(clean) || /^PHẦN\s*(?:II|2|C)\b/i.test(clean) || /^C\.\s/i.test(clean)) {
      return 'tf';
    }
    if (/TRẢ\s*LỜI\s*NGẮN/i.test(clean) || /^PHẦN\s*(?:III|3|D)\b/i.test(clean)) {
      return 'short';
    }
    if (/TỰ\s*LUẬN/i.test(clean) || /^PHẦN\s*(?:IV|4)\b/i.test(clean)) {
      return 'essay';
    }
    return 'mcq';
  }
  return null;
}

/**
 * Parses any trailing or standalone Answer Key text ("ĐÁP ÁN THAM KHẢO", "BẢNG ĐÁP ÁN", horizontal tables, T/F tables, 1A 2B, 1.A 2.B).
 */
export function parseAnswerKeyText(rawKeyText: string): ParsedAnswerKeys {
  const mcqBySection = new Map<string, Map<number, string | string[]>>();
  const tfBySection = new Map<string, Map<number, Record<string, boolean>>>();
  const shortBySection = new Map<string, Map<number, string>>();
  const flatMcq = new Map<number, string | string[]>();
  const flatTf = new Map<number, Record<string, boolean>>();
  const flatShort = new Map<number, string>();

  const text = rawKeyText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);

  let currentSection = 'mcq';
  let pendingRowNums: number[] = [];

  for (const line of lines) {
    const sec = detectSectionKey(line);
    if (sec) {
      currentSection = sec;
      pendingRowNums = [];
      continue;
    }

    // 1. True/False table row: "Câu 1 | Đúng | Đúng | Sai | Sai" or "Câu 1 Đúng Đúng Sai Sai" or "1. Đ S Đ S"
    const tfRowMatch = line.match(
      /^(?:Câu\s*)?(\d+)\s*[.:\t| ]+\s*(Đúng|Sai|Đ|S|True|False|T|F)\s*[|\t ,;]+\s*(Đúng|Sai|Đ|S|True|False|T|F)\s*[|\t ,;]+\s*(Đúng|Sai|Đ|S|True|False|T|F)\s*[|\t ,;]+\s*(Đúng|Sai|Đ|S|True|False|T|F)/i
    );
    if (tfRowMatch) {
      const qNum = Number(tfRowMatch[1]);
      const toBool = (tok: string) => {
        const u = tok.trim().toUpperCase();
        return u === 'ĐÚNG' || u === 'Đ' || u === 'TRUE' || u === 'T';
      };
      const val = {
        a: toBool(tfRowMatch[2]),
        b: toBool(tfRowMatch[3]),
        c: toBool(tfRowMatch[4]),
        d: toBool(tfRowMatch[5]),
      };
      if (!tfBySection.has(currentSection)) tfBySection.set(currentSection, new Map());
      tfBySection.get(currentSection)!.set(qNum, val);
      flatTf.set(qNum, val);
      continue;
    }

    // 2. Horizontal MCQ table header: "Câu 1  Câu 2  Câu 3 ..." or "Câu 1 | Câu 2 | ..."
    const headerNums = [...line.matchAll(/Câu\s*(\d+)/gi)].map((m) => Number(m[1]));
    if (headerNums.length >= 2) {
      pendingRowNums = headerNums;
      continue;
    }

    // 3. Horizontal MCQ table answers row matching pendingRowNums: "A | B | C | D ..."
    if (pendingRowNums.length >= 2) {
      const tokens = line
        .replace(/\|/g, ' ')
        .trim()
        .split(/\s+/)
        .map((t) => t.toUpperCase())
        .filter((t) => /^[A-D](?:,[A-D])*$/.test(t));
      if (tokens.length >= 2) {
        if (!mcqBySection.has(currentSection)) mcqBySection.set(currentSection, new Map());
        const map = mcqBySection.get(currentSection)!;
        tokens.forEach((ans, idx) => {
          const qNum = pendingRowNums[idx];
          if (qNum !== undefined) {
            const parsedVal = ans.includes(',') ? ans.split(',') : ans;
            map.set(qNum, parsedVal);
            flatMcq.set(qNum, parsedVal);
          }
        });
        pendingRowNums = [];
        continue;
      }
    }

    // 4. Inline TF: "Câu 1: a-Đ, b-S, c-Đ, d-S"
    const tfInlineMatches = [...line.matchAll(/([a-d])\s*[-:]\s*(Đúng|Sai|Đ|S|T|F|True|False)/gi)];
    if (tfInlineMatches.length >= 2) {
      const qNumMatch = line.match(/^(?:Câu\s*)?(\d+)/i);
      const qNum = qNumMatch ? Number(qNumMatch[1]) : 1;
      const val: Record<string, boolean> = {};
      for (const m of tfInlineMatches) {
        const u = m[2].toUpperCase();
        val[m[1].toLowerCase()] = u === 'ĐÚNG' || u === 'Đ' || u === 'T' || u === 'TRUE';
      }
      if (!tfBySection.has(currentSection)) tfBySection.set(currentSection, new Map());
      tfBySection.get(currentSection)!.set(qNum, val);
      flatTf.set(qNum, val);
      continue;
    }

    // 5. Standard pairs: "1.A 2.B 3.C" or "1A 2B 3C" or "Câu 1: A"
    const pairRegex = /(?:Câu\s*)?(\d+)\s*[.:-]?\s*([A-D](?:\s*,\s*[A-D])*)(?=\s|$|[|;,])/gi;
    const pairs = [...line.matchAll(pairRegex)];
    if (pairs.length > 0) {
      if (!mcqBySection.has(currentSection)) mcqBySection.set(currentSection, new Map());
      const map = mcqBySection.get(currentSection)!;
      for (const m of pairs) {
        const qNum = Number(m[1]);
        const ansClean = m[2].replace(/\s+/g, '').toUpperCase();
        const parsedVal = ansClean.includes(',') ? ansClean.split(',') : ansClean;
        map.set(qNum, parsedVal);
        flatMcq.set(qNum, parsedVal);
      }
      continue;
    }

    // 6. Short answer key: "Câu 1: 42" or "1. 4/3"
    const shortMatch = line.match(/^(?:Câu\s*)?(\d+)\s*[.:-]\s*(.+)$/i);
    if (shortMatch) {
      const qNum = Number(shortMatch[1]);
      const val = shortMatch[2].trim();
      if (!shortBySection.has(currentSection)) shortBySection.set(currentSection, new Map());
      shortBySection.get(currentSection)!.set(qNum, val);
      flatShort.set(qNum, val);
    }
  }

  return { mcqBySection, tfBySection, shortBySection, flatMcq, flatTf, flatShort };
}

/**
 * Splits off any trailing Answer Key section ("ĐÁP ÁN THAM KHẢO", "BẢNG ĐÁP ÁN", "ĐÁP ÁN")
 * and any leading theory/preamble before the first question or exam section.
 */
export function parseSmartExamText(rawText: string, extraAnswerKeyText?: string): ParsedQuestion[] {
  const normalized = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  if (!normalized) return [];

  // 1. Extract trailing answer key section
  let mainText = normalized;
  let keySectionText = extraAnswerKeyText ? `\n${extraAnswerKeyText}` : '';

  const answerHeaderRegex =
    /(?:^|\n)\s*(?:-------HẾT-------\s*\n\s*)?(?:ĐÁP\s+ÁN\s+THAM\s+KHẢO|BẢNG\s+ĐÁP\s+ÁN|ĐÁP\s+ÁN\s+CHI\s+TIẾT|ĐÁP\s+ÁN)\s*:?\s*(?:\n|$)/i;
  const ansHeaderMatch = normalized.match(answerHeaderRegex);
  if (ansHeaderMatch && ansHeaderMatch.index !== undefined) {
    mainText = normalized.slice(0, ansHeaderMatch.index).trim();
    keySectionText = normalized.slice(ansHeaderMatch.index + ansHeaderMatch[0].length) + keySectionText;
  }

  const keys = parseAnswerKeyText(keySectionText);

  // 2. Skip preamble before first section or first question (Câu 1 / Bài 1 / Question 1)
  const firstStart = mainText.search(
    /(?:^|\n)\s*(?:(?:PHẦN\s+[A-Z0-9IVX]+|[A-D]\.\s*(?:BÀI TẬP|TRẮC NGHIỆM|TỰ LUẬN))|(?:Câu|Cau|Bài|Bai|Question)\s*1\s*[:.)])/i
  );
  if (firstStart > 0) {
    mainText = mainText.slice(firstStart).trim();
  }

  // 3. Walk line-by-line to segment by section + question blocks cleanly
  const lines = mainText.split('\n');
  let activeSection = 'mcq';
  const rawBlocks: { section: string; qNum: number; text: string }[] = [];
  let currentBlock: { section: string; qNum: number; lines: string[] } | null = null;

  for (const line of lines) {
    const trimmed = line.trim();
    // Skip page footers/headers like "NĂM HỌC 2026 - 2027" or standalone page numbers
    if (/^NĂM HỌC\s+\d{4}/i.test(trimmed) || /^\d{1,2}$/.test(trimmed)) {
      continue;
    }

    const sec = detectSectionKey(trimmed);
    if (sec) {
      if (currentBlock) {
        rawBlocks.push({ section: currentBlock.section, qNum: currentBlock.qNum, text: currentBlock.lines.join('\n').trim() });
        currentBlock = null;
      }
      activeSection = sec;
      continue;
    }

    const qMatch = trimmed.match(/^(?:Câu|Cau|Bài|Bai|Question)\s*(\d+)\s*(?:\((NB|TH|VD|VDC)\))?\s*[:.)]\s*(.*)$/i);
    if (qMatch) {
      if (currentBlock) {
        rawBlocks.push({ section: currentBlock.section, qNum: currentBlock.qNum, text: currentBlock.lines.join('\n').trim() });
      }
      currentBlock = {
        section: activeSection,
        qNum: Number(qMatch[1]),
        lines: [line],
      };
    } else if (currentBlock) {
      currentBlock.lines.push(line);
    }
  }
  if (currentBlock) {
    rawBlocks.push({ section: currentBlock.section, qNum: currentBlock.qNum, text: currentBlock.lines.join('\n').trim() });
  }

  // 4. Parse each question block into structured Question object
  const questions: ParsedQuestion[] = [];

  rawBlocks.forEach((blk) => {
    const headerMatch = blk.text.match(/^(?:Câu|Cau|Bài|Bai|Question)\s*(\d+)\s*(?:\((NB|TH|VD|VDC)\))?\s*[:.)]\s*/i);
    const qNumber = headerMatch ? Number(headerMatch[1]) : blk.qNum;
    const diffTag = headerMatch?.[2]?.toLowerCase() as 'nb' | 'th' | 'vd' | 'vdc' | undefined;
    let body = headerMatch ? blk.text.slice(headerMatch[0].length).trim() : blk.text;

    let explanation = '';
    const expMatch = body.match(/\n\s*(?:Lời\s*giải|Hướng\s*dẫn\s*giải|Giải\s*thích)\s*:?\s*([\s\S]+)$/i);
    if (expMatch && expMatch.index !== undefined) {
      explanation = expMatch[1].trim();
      body = body.slice(0, expMatch.index).trim();
    }

    let inlineAnswer = '';
    const ansMatch = body.match(/(?:^|\n)\s*(?:Đáp\s*án|Key)\s*:\s*([^\n]+)/i);
    if (ansMatch && ansMatch.index !== undefined) {
      inlineAnswer = ansMatch[1].trim();
      body = (body.slice(0, ansMatch.index) + body.slice(ansMatch.index + ansMatch[0].length)).trim();
    }

    // A) Check for True/False 4 statements: supports BOTH "a) ..." AND "a. ..."
    const tfOptionRegex = /(?:^|\n)\s*(\*?)([a-d])\s*[).]\s*([\s\S]*?)(?=(?:\n\s*\*?[a-d]\s*[).]\s)|$)/g;
    const tfMatches = [...body.matchAll(tfOptionRegex)];
    if (tfMatches.length >= 2) {
      const firstIdx = tfMatches[0].index ?? 0;
      const stem = body.slice(0, firstIdx).trim();
      const options = tfMatches.map((m) => ({
        id: m[2].toLowerCase(),
        text: m[3].replace(/\s+/g, ' ').trim(),
      }));

      let tfAns: Record<string, boolean> = {};
      const keyFromTable = keys.tfBySection.get(blk.section)?.get(qNumber) || keys.tfBySection.get('tf')?.get(qNumber) || keys.flatTf.get(qNumber);
      if (keyFromTable) {
        tfAns = { ...keyFromTable };
      } else {
        tfMatches.forEach((m) => {
          tfAns[m[2].toLowerCase()] = m[1] === '*';
        });
      }

      if (inlineAnswer) {
        for (const m of inlineAnswer.matchAll(/([a-d])\s*[-:]\s*(Đúng|Sai|Đ|S|T|F|True|False)/gi)) {
          const val = m[2].toUpperCase();
          tfAns[m[1].toLowerCase()] = val === 'ĐÚNG' || val === 'Đ' || val === 'T' || val === 'TRUE';
        }
      }

      questions.push({
        type: 'tf',
        content: stem,
        options,
        correctAnswer: tfAns,
        explanation,
        points: 1,
        section: blk.section,
        difficulty: diffTag || 'vd',
      });
      return;
    }

    // B) Check for MCQ options: A. ... B. ... C. ... D. ... (supports multiline AND 2-column side-by-side)
    const firstOptionStart = body.search(/(?:^|\n|\s)(\*?)A\.\s/);
    if (firstOptionStart !== -1) {
      const stem = body.slice(0, firstOptionStart).trim();
      const optRegion = body.slice(firstOptionStart).trim();
      const optionPattern = /(?:^|\n|\s)(\*?)([A-D])\.\s*([\s\S]*?)(?=(?:\s+\*?[A-D]\.\s)|$)/g;
      const options: { id: string; text: string }[] = [];
      const starredLetters: string[] = [];

      let m: RegExpExecArray | null;
      while ((m = optionPattern.exec(optRegion)) !== null) {
        const letter = m[2].toUpperCase();
        if (m[1] === '*') starredLetters.push(letter);
        options.push({
          id: letter,
          text: m[3].replace(/\s+/g, ' ').trim(),
        });
      }

      if (options.length >= 2) {
        if (starredLetters.length > 1) {
          questions.push({
            type: 'multi',
            content: stem,
            options,
            correctAnswer: starredLetters,
            explanation,
            points: 1,
            section: blk.section,
            difficulty: diffTag || 'th',
          });
          return;
        }

        const keyFromTable =
          keys.mcqBySection.get(blk.section)?.get(qNumber) ||
          keys.mcqBySection.get('mcq')?.get(qNumber) ||
          keys.flatMcq.get(qNumber);

        const detected =
          starredLetters[0] ||
          (inlineAnswer ? inlineAnswer.replace(/[^A-D]/gi, '').toUpperCase().slice(0, 1) : '') ||
          (Array.isArray(keyFromTable) ? keyFromTable[0] : keyFromTable) ||
          'A';

        questions.push({
          type: Array.isArray(keyFromTable) ? 'multi' : 'mcq',
          content: stem,
          options,
          correctAnswer: Array.isArray(keyFromTable) ? keyFromTable : detected,
          explanation,
          points: 1,
          section: blk.section,
          difficulty: diffTag || 'nb',
        });
        return;
      }
    }

    // C) Short Answer vs Essay
    const keyShort = keys.shortBySection.get(blk.section)?.get(qNumber) || keys.flatShort.get(qNumber);
    if (inlineAnswer || keyShort || /\[TLN\]/i.test(body) || blk.section === 'short') {
      questions.push({
        type: 'short',
        content: body.replace(/\[TLN\]/gi, '').trim(),
        options: [],
        correctAnswer: inlineAnswer || keyShort || '',
        explanation,
        points: 1,
        section: blk.section,
        difficulty: diffTag || 'vd',
      });
      return;
    }

    questions.push({
      type: 'essay',
      content: body.replace(/\[TL\]/gi, '').trim(),
      options: [],
      correctAnswer: '',
      explanation,
      points: 2,
      section: blk.section,
      difficulty: diffTag || 'vd',
    });
  });

  return questions;
}

/**
 * Enhances raw Word (.docx) extraction by converting HTML tables into clean pipe/newline rows
 * and converting underlined/highlighted option markers (<u>A.</u> or <strong>A.</strong> when other options aren't bold) into *A.
 */
export function preprocessDocxHtmlToText(html: string, fallbackRawText: string): string {
  if (!html) return fallbackRawText;

  let text = html;

  // Preserve underlined option letters like <u>A.</u> or <u><strong>A.</strong></u> as *A.
  text = text.replace(/<u>\s*(?:<strong>)?\s*([A-D])\.\s*(?:<\/strong>)?\s*<\/u>/gi, '*$1. ');
  text = text.replace(/<u>\s*(?:<strong>)?\s*([a-d])\s*[).]\s*(?:<\/strong>)?\s*<\/u>/gi, '*$1) ');

  // Convert HTML tables cleanly row by row with " | " separator so parseAnswerKeyText reads them with 100% accuracy
  text = text.replace(/<tr[^>]*>([\s\S]*?)<\/tr>/gi, (_m, rowInner: string) => {
    const cells: string[] = [];
    const cellRegex = /<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi;
    let cm: RegExpExecArray | null;
    while ((cm = cellRegex.exec(rowInner)) !== null) {
      const cellText = cm[1]
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      cells.push(cellText);
    }
    return `\n${cells.join(' | ')}\n`;
  });

  // Replace block tags with newlines and strip remaining tags
  text = text
    .replace(/<\/(?:p|div|li|h[1-6]|br)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"');

  return text.trim() || fallbackRawText;
}

/**
 * Merges a separate Answer Key block into an already-parsed list of questions.
 */
export function applyAnswerKeyToQuestions(questions: ParsedQuestion[], answerKeyText: string): ParsedQuestion[] {
  const keys = parseAnswerKeyText(answerKeyText);
  let mcqCounter = 0;
  let tfCounter = 0;
  let shortCounter = 0;

  return questions.map((q) => {
    if (q.type === 'mcq' || q.type === 'multi') {
      mcqCounter++;
      const found = keys.mcqBySection.get('mcq')?.get(mcqCounter) || keys.flatMcq.get(mcqCounter);
      if (found) {
        return {
          ...q,
          type: Array.isArray(found) ? 'multi' : 'mcq',
          correctAnswer: found,
        };
      }
    } else if (q.type === 'tf') {
      tfCounter++;
      const found = keys.tfBySection.get('tf')?.get(tfCounter) || keys.flatTf.get(tfCounter);
      if (found) {
        return { ...q, correctAnswer: found };
      }
    } else if (q.type === 'short') {
      shortCounter++;
      const found = keys.shortBySection.get('short')?.get(shortCounter) || keys.flatShort.get(shortCounter);
      if (found) {
        return { ...q, correctAnswer: found };
      }
    }
    return q;
  });
}

/**
 * Parses an Excel (.xlsx / .xls / .csv) file buffer into structured Azota questions.
 */
export function parseExcelBuffer(buffer: Buffer): ParsedQuestion[] {
  const wb = XLSX.read(buffer, { type: 'buffer' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  if (!sheet) return [];

  const rows = XLSX.utils.sheet_to_json<Record<string, any>>(sheet, { defval: '' });
  const questions: ParsedQuestion[] = [];

  for (const row of rows) {
    const getCol = (names: string[]) => {
      for (const k of Object.keys(row)) {
        const lower = k.trim().toLowerCase();
        if (names.some((n) => lower === n || lower.includes(n))) {
          return String(row[k] ?? '').trim();
        }
      }
      return '';
    };

    const content = getCol(['nội dung', 'noi dung', 'câu hỏi', 'cau hoi', 'question', 'content']);
    if (!content) continue;

    const rawType = getCol(['loại', 'loai', 'type']).toLowerCase();
    const optA = getCol(['đáp án a', 'dap an a', 'a']);
    const optB = getCol(['đáp án b', 'dap an b', 'b']);
    const optC = getCol(['đáp án c', 'dap an c', 'c']);
    const optD = getCol(['đáp án d', 'dap an d', 'd']);
    const ans = getCol(['đáp án đúng', 'dap an dung', 'đáp án', 'dap an', 'key', 'correct']);
    const explanation = getCol(['lời giải', 'loi giai', 'giải thích', 'explanation']);
    const points = Number(getCol(['điểm', 'diem', 'points'])) || 1;

    if (rawType.includes('đúng') || rawType === 'tf' || rawType.includes('true')) {
      const parts = ans.split(/[,;]+/).map((s) => s.trim().toUpperCase());
      const toB = (s: string) => s === 'Đ' || s === 'ĐÚNG' || s === 'T' || s === 'TRUE';
      questions.push({
        type: 'tf',
        content,
        options: [
          { id: 'a', text: optA || 'Ý a' },
          { id: 'b', text: optB || 'Ý b' },
          { id: 'c', text: optC || 'Ý c' },
          { id: 'd', text: optD || 'Ý d' },
        ],
        correctAnswer: {
          a: toB(parts[0] || 'Đ'),
          b: toB(parts[1] || 'S'),
          c: toB(parts[2] || 'Đ'),
          d: toB(parts[3] || 'S'),
        },
        explanation,
        points,
      });
    } else if (optA || optB) {
      const options = [
        { id: 'A', text: optA },
        { id: 'B', text: optB },
        { id: 'C', text: optC },
        { id: 'D', text: optD },
      ].filter((o) => o.text !== '');

      const cleanAns = ans.toUpperCase().replace(/\s+/g, '');
      const isMulti = cleanAns.includes(',');
      questions.push({
        type: isMulti ? 'multi' : 'mcq',
        content,
        options,
        correctAnswer: isMulti ? cleanAns.split(',') : cleanAns || 'A',
        explanation,
        points,
      });
    } else if (ans) {
      questions.push({
        type: 'short',
        content,
        options: [],
        correctAnswer: ans,
        explanation,
        points,
      });
    } else {
      questions.push({
        type: 'essay',
        content,
        options: [],
        correctAnswer: '',
        explanation,
        points,
      });
    }
  }

  return questions;
}
