import {
  applyAnswerKeyToQuestions,
  parseDocxFileInBrowser,
  parseExcelFileInBrowser,
  parseSmartExamText,
} from './utils/clientParser';

const STORAGE_KEY = 'azota_static_db_v1';

interface StaticStore {
  nextId: number;
  users: any[];
  classes: any[];
  class_members: any[];
  question_bank: any[];
  exams: any[];
  exam_questions: any[];
  exam_submissions: any[];
  homeworks: any[];
  homework_submissions: any[];
  announcements: any[];
  notifications: any[];
  archived_assignments: any[];
  hidden_teachers: any[];
  calendar_events: any[];
}

function createInitialStore(): StaticStore {
  const now = new Date();
  const iso = (d: Date) => d.toISOString();
  const daysAgo = (d: number) => iso(new Date(now.getTime() - d * 86400000));
  const daysAhead = (d: number) => iso(new Date(now.getTime() + d * 86400000));
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');

  const teacher = {
    id: 1,
    name: 'Nguyễn Thị Minh Anh',
    email: 'giaovien@azota.vn',
    password: '123456',
    role: 'teacher',
    student_code: 'GV001',
    avatar_color: '#1e3faf',
    username: 'minhanh_gv',
    dob: '1990-04-12',
    gender: 'Nữ',
    school: 'THPT Chu Văn An',
    phone: '',
    parent_phone: '',
    date_format: 'dd/mm/yyyy',
    privacy_accepted_at: daysAgo(30),
    created_at: daysAgo(60),
  };

  const student = {
    id: 2,
    name: 'Trần Minh Khôi',
    email: 'hocsinh@azota.vn',
    password: '123456',
    role: 'student',
    student_code: '105220688',
    avatar_color: '#2b3ba6',
    username: 'minhkhoi12a1',
    dob: '2008-05-14',
    gender: 'Nam',
    school: 'THPT Chuyên Khoa học Tự nhiên',
    phone: '',
    parent_phone: '',
    date_format: 'dd/mm/yyyy',
    privacy_accepted_at: daysAgo(20),
    created_at: daysAgo(45),
  };

  const bank = [
    {
      id: 10,
      teacher_id: 1,
      subject: 'Toán học',
      topic: 'Tích phân & Nguyên hàm',
      difficulty: 'nb',
      type: 'mcq',
      content: 'Tính giá trị tích phân $I = \\int_0^1 x^2\\,dx$:',
      options: [
        { id: 'A', text: '$\\frac{1}{2}$' },
        { id: 'B', text: '$\\frac{1}{3}$' },
        { id: 'C', text: '$1$' },
        { id: 'D', text: '$\\frac{2}{3}$' },
      ],
      correctAnswer: 'B',
      explanation: 'Ta có $\\int_0^1 x^2\\,dx = \\left.\\frac{x^3}{3}\\right|_0^1 = \\frac{1}{3}$.',
      points: 1,
    },
    {
      id: 11,
      teacher_id: 1,
      subject: 'Toán học',
      topic: 'Hàm số & Đạo hàm',
      difficulty: 'th',
      type: 'mcq',
      content: 'Cho hàm số $y = x^3 - 3x + 2$. Số điểm cực trị của hàm số là:',
      options: [
        { id: 'A', text: '$0$' },
        { id: 'B', text: '$1$' },
        { id: 'C', text: '$2$' },
        { id: 'D', text: '$3$' },
      ],
      correctAnswer: 'C',
      explanation: "$y' = 3x^2 - 3 = 0 \\Leftrightarrow x = \\pm 1$. Có 2 điểm cực trị.",
      points: 1,
    },
    {
      id: 12,
      teacher_id: 1,
      subject: 'Toán học',
      topic: 'Khảo sát hàm số (Chuẩn 2025)',
      difficulty: 'vd',
      type: 'tf',
      content: 'Cho hàm số $f(x) = x^3 - 3x^2 + 2$. Xét tính đúng sai của các mệnh đề sau:',
      options: [
        { id: 'a', text: "Đạo hàm của hàm số là $f'(x) = 3x^2 - 6x$." },
        { id: 'b', text: 'Hàm số đồng biến trên khoảng $(0; 2)$.' },
        { id: 'c', text: 'Giá trị cực đại của hàm số bằng $2$.' },
        { id: 'd', text: 'Đồ thị hàm số đi qua điểm $M(1; 0)$.' },
      ],
      correctAnswer: { a: true, b: false, c: true, d: true },
      explanation: "Trên $(0;2)$, $f'(x) < 0$ nên hàm nghịch biến.",
      points: 1,
    },
    {
      id: 13,
      teacher_id: 1,
      subject: 'Toán học',
      topic: 'Ứng dụng Tích phân',
      difficulty: 'vdc',
      type: 'short',
      content: 'Tính diện tích hình phẳng giới hạn bởi $y = x^2$ và $y = 2x$ (nhập phân số a/b).',
      options: [],
      correctAnswer: '4/3',
      explanation: '$S = \\int_0^2 (2x - x^2)\\,dx = \\frac{4}{3}$.',
      points: 1.5,
    },
    {
      id: 14,
      teacher_id: 1,
      subject: 'Lịch Sử',
      topic: 'Bài 9: Bảo vệ Tổ quốc từ sau 4-1975',
      difficulty: 'nb',
      type: 'mcq',
      content: 'Một trong những nội dung thuận lợi của cách mạng Việt Nam từ sau tháng 4-1975 là:',
      options: [
        { id: 'A', text: 'được sự lãnh đạo của Đảng.' },
        { id: 'B', text: 'Mỹ dỡ bỏ những cấm kinh tế.' },
        { id: 'C', text: 'Khơ-me đỏ nên nắm quyền.' },
        { id: 'D', text: 'Trung Quốc cải cách, mở cửa.' },
      ],
      correctAnswer: 'A',
      explanation: 'Sau 1975, cách mạng Việt Nam có thuận lợi cơ bản là có sự lãnh đạo sáng suốt của Đảng.',
      points: 1,
    },
    {
      id: 15,
      teacher_id: 1,
      subject: 'Lịch Sử',
      topic: 'Bài 9: Bảo vệ Tổ quốc từ sau 4-1975',
      difficulty: 'th',
      type: 'mcq',
      content: 'Tháng 3 năm 1988, Trung Quốc đã sử dụng lực lượng lớn tấn công vào đảo nào thuộc quần đảo Trường Sa?',
      options: [
        { id: 'A', text: 'Phú Lâm.' },
        { id: 'B', text: 'Gạc Ma.' },
        { id: 'C', text: 'Đá Bắc.' },
        { id: 'D', text: 'Hữu Nhật.' },
      ],
      correctAnswer: 'B',
      explanation: 'Sự kiện Gạc Ma ngày 14/3/1988.',
      points: 1,
    },
    {
      id: 16,
      teacher_id: 1,
      subject: 'Tiếng Anh',
      topic: 'Grammar',
      difficulty: 'nb',
      type: 'mcq',
      content: 'By the time we arrived at the station, the train ______.',
      options: [
        { id: 'A', text: 'had already left' },
        { id: 'B', text: 'has already left' },
        { id: 'C', text: 'already leaves' },
        { id: 'D', text: 'was leaving' },
      ],
      correctAnswer: 'A',
      explanation: 'Quá khứ hoàn thành cho hành động xảy ra trước mốc quá khứ.',
      points: 2,
    },
  ];

  const exams = [
    {
      id: 20,
      teacher_id: 1,
      code: 'TOAN26',
      title: 'Đề thi thử THPT Quốc Gia 2026 - Môn Toán (Chuẩn mới)',
      subject: 'Toán học',
      mode: 'standard',
      pdf_url: '',
      status: 'published',
      duration_minutes: 45,
      start_time: daysAgo(5),
      end_time: daysAhead(30),
      password: '',
      max_attempts: 3,
      shuffle_questions: 1,
      shuffle_options: 1,
      require_fullscreen: 0,
      anti_cheat_enabled: 1,
      max_violations: 5,
      show_score_mode: 'immediate',
      show_answer_mode: 'after_submit',
      access_mode: 'all',
      class_ids: [100],
      created_at: daysAgo(5),
    },
    {
      id: 21,
      teacher_id: 1,
      code: 'BAI9SU',
      title: 'Lịch Sử 12 - Bài 9: Đấu tranh bảo vệ Tổ quốc sau 1975',
      subject: 'Lịch Sử',
      mode: 'standard',
      pdf_url: '',
      status: 'published',
      duration_minutes: 30,
      start_time: daysAgo(1),
      end_time: daysAhead(20),
      password: '',
      max_attempts: 5,
      shuffle_questions: 1,
      shuffle_options: 1,
      require_fullscreen: 0,
      anti_cheat_enabled: 1,
      max_violations: 5,
      show_score_mode: 'immediate',
      show_answer_mode: 'after_submit',
      access_mode: 'all',
      class_ids: [100],
      created_at: daysAgo(1),
    },
    {
      id: 22,
      teacher_id: 1,
      code: 'LY12PD',
      title: 'Đề thi Vật Lý 12 - Dao động cơ & Sóng cơ (Chế độ PDF)',
      subject: 'Vật Lý',
      mode: 'pdf',
      pdf_url: '/uploads/sample-physics-exam.pdf',
      status: 'published',
      duration_minutes: 30,
      start_time: daysAgo(3),
      end_time: daysAhead(25),
      password: '',
      max_attempts: 3,
      shuffle_questions: 0,
      shuffle_options: 0,
      require_fullscreen: 0,
      anti_cheat_enabled: 1,
      max_violations: 5,
      show_score_mode: 'immediate',
      show_answer_mode: 'after_submit',
      access_mode: 'all',
      class_ids: [100, 101],
      created_at: daysAgo(3),
    },
  ];

  const exam_questions = [
    { ...bank[0], id: 201, exam_id: 20, order_index: 1 },
    { ...bank[1], id: 202, exam_id: 20, order_index: 2 },
    { ...bank[2], id: 203, exam_id: 20, order_index: 3 },
    { ...bank[3], id: 204, exam_id: 20, order_index: 4 },
    { ...bank[4], id: 211, exam_id: 21, order_index: 1 },
    { ...bank[5], id: 212, exam_id: 21, order_index: 2 },
    {
      id: 213,
      exam_id: 21,
      order_index: 3,
      type: 'tf',
      content: 'Đọc đoạn tư liệu: “Về mặt khó khăn, sau thắng lợi mùa xuân 1975, ở miền Nam vẫn còn một phần nhỏ thế lực chống phá lén lút hoạt động...”',
      options: [
        { id: 'a', text: 'Sau năm 1975, đất nước Việt Nam gặp nhiều khó khăn và thử thách.' },
        { id: 'b', text: 'Sau năm 1975, thù trong giặc ngoài tăng cường các hoạt động phá hoại.' },
        { id: 'c', text: 'Sau năm 1975, đất nước sạch bóng kẻ thù, nhân dân phấn khởi sản xuất.' },
        { id: 'd', text: 'Sau năm 1975, các thế lực chống phá cách mạng đã gục ngã hoàn toàn.' },
      ],
      correctAnswer: { a: true, b: true, c: false, d: false },
      explanation: 'Dựa vào tư liệu Đảng toàn tập Tập 37.',
      points: 1,
    },
    ...['B', 'A', 'B', 'C', 'B', 'A', 'B', 'C', 'A', 'B'].map((key, idx) => ({
      id: 221 + idx,
      exam_id: 22,
      order_index: idx + 1,
      type: 'mcq',
      content: `Câu ${idx + 1} (Theo đề PDF)`,
      options: [
        { id: 'A', text: 'A' },
        { id: 'B', text: 'B' },
        { id: 'C', text: 'C' },
        { id: 'D', text: 'D' },
      ],
      correctAnswer: key,
      explanation: `Đáp án đúng theo đề PDF là ${key}.`,
      points: 1,
    })),
  ];

  return {
    nextId: 1000,
    users: [teacher, student],
    classes: [
      { id: 100, teacher_id: 1, name: 'Lớp 12A1', grade: 'Khối 12', school_year: '2025-2026', join_code: '12A1VN', created_at: daysAgo(50) },
      { id: 101, teacher_id: 1, name: 'Lớp HÓA 12K', grade: 'Khối 12', school_year: '2025-2026', join_code: 'HOA12K', created_at: daysAgo(45) },
      { id: 102, teacher_id: 1, name: 'Lớp Tiếng Anh 12', grade: 'Khối 12', school_year: '2025-2026', join_code: 'ENG12A', created_at: daysAgo(30) },
    ],
    class_members: [
      { id: 301, class_id: 100, student_id: 2, student_name: 'Trần Minh Khôi', student_code: '105220688', dob: '2008-05-14', joined_at: daysAgo(30) },
      { id: 302, class_id: 101, student_id: 2, student_name: 'Trần Minh Khôi', student_code: '105220688', dob: '2008-05-14', joined_at: daysAgo(28) },
      { id: 303, class_id: 102, student_id: 2, student_name: 'Trần Minh Khôi', student_code: '105220688', dob: '2008-05-14', joined_at: daysAgo(20) },
    ],
    question_bank: bank,
    exams,
    exam_questions,
    exam_submissions: [
      {
        id: 401,
        exam_id: 20,
        student_id: 99,
        student_name: 'Lê Bảo Ngọc',
        student_class: 'Lớp 12A1',
        student_code: '105220689',
        status: 'graded',
        answers: { 201: 'B', 202: 'C' },
        question_order: [201, 202, 203, 204],
        answer_history: [],
        auto_score: 9.25,
        essay_score: 0,
        total_score: 9.25,
        max_score: 10,
        violations_count: 0,
        violation_logs: [],
        started_at: daysAgo(2),
        submitted_at: daysAgo(2),
        duration_seconds: 1240,
        teacher_feedback: 'Bài làm xuất sắc!',
        essay_grades: {},
      },
    ],
    homeworks: [
      {
        id: 501,
        teacher_id: 1,
        code: 'BTTOAN01',
        title: 'Bài tập về nhà: Ứng dụng Tích phân tính diện tích',
        subject: 'Toán học',
        description: 'Giải các bài tập SGK trang 124 và nộp lời giải chi tiết.',
        due_date: daysAhead(3),
        class_ids: [100],
        status: 'published',
        created_at: daysAgo(2),
      },
      {
        id: 502,
        teacher_id: 1,
        code: 'BTHOA02',
        title: 'Bài tập chuyên đề Este - Phản ứng xà phòng hóa',
        subject: 'Hóa Học',
        description: 'Viết phương trình phản ứng và tính khối lượng xà phòng.',
        due_date: daysAgo(1),
        class_ids: [101],
        status: 'published',
        created_at: daysAgo(6),
      },
    ],
    homework_submissions: [],
    announcements: [
      {
        id: 601,
        teacher_id: 1,
        class_id: 100,
        title: 'Lịch thi thử THPT Quốc Gia & Đề Lịch Sử Bài 9',
        content: 'Các em hoàn thành đề TOAN26 và BAI9SU trong tuần này nhé!',
        category: 'announcement',
        author_id: 1,
        author_name: 'Nguyễn Thị Minh Anh',
        created_at: daysAgo(1),
      },
    ],
    notifications: [
      {
        id: 701,
        user_id: 2,
        sender_name: 'Nguyễn Thị Minh Anh',
        category: 'assignment',
        message: 'Cô Minh Anh đã giao đề Lịch Sử 12 Bài 9 (BAI9SU) cho bạn',
        class_name: 'Lớp 12A1',
        link: '/exam/BAI9SU',
        is_read: 0,
        created_at: daysAgo(0),
      },
      {
        id: 702,
        user_id: 2,
        sender_name: 'Nguyễn Thị Minh Anh',
        category: 'assignment',
        message: 'Cô Minh Anh đã giao đề thi thử Toán TOAN26',
        class_name: 'Lớp 12A1',
        link: '/exam/TOAN26',
        is_read: 0,
        created_at: daysAgo(0),
      },
    ],
    archived_assignments: [],
    hidden_teachers: [],
    calendar_events: [
      { id: 801, teacher_id: 1, class_id: 100, title: 'Ôn tập Lịch Sử Bài 9', event_type: 'theory', event_date: `${y}-${m}-15`, start_time: '20:00', created_at: iso(now) },
      { id: 802, teacher_id: 1, class_id: 100, title: 'Live chữa đề TOAN26', event_type: 'review', event_date: `${y}-${m}-20`, start_time: '20:30', created_at: iso(now) },
    ],
  };
}

function loadStore(): StaticStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as StaticStore;
  } catch {
    // ignore
  }
  const initial = createInitialStore();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
  return initial;
}

function saveStore(s: StaticStore) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
}

function getAuthUser(s: StaticStore) {
  const token = localStorage.getItem('azota_token') || '';
  const m = token.match(/^static-token-(\d+)$/);
  if (m) return s.users.find((u) => u.id === Number(m[1])) || null;
  return null;
}

function summarize(qs: any[]) {
  const byType: Record<string, number> = { mcq: 0, multi: 0, tf: 0, short: 0, essay: 0 };
  qs.forEach((q) => {
    byType[q.type] = (byType[q.type] || 0) + 1;
  });
  return { total: qs.length, byType };
}

function scoreSubmission(questions: any[], answers: Record<string, any>) {
  let autoScore = 0;
  let maxScore = 0;
  let hasEssay = false;
  for (const q of questions) {
    const pts = Number(q.points) || 1;
    maxScore += pts;
    const ans = answers[String(q.id)];
    const corr = q.correctAnswer;
    if (q.type === 'mcq' && ans && String(ans).toUpperCase() === String(corr).toUpperCase()) autoScore += pts;
    else if (q.type === 'multi' && Array.isArray(ans) && JSON.stringify([...ans].sort()) === JSON.stringify([...(corr || [])].sort())) autoScore += pts;
    else if (q.type === 'tf' && ans && corr) {
      const keys = Object.keys(corr);
      const matched = keys.filter((k) => ans[k] !== undefined && Boolean(ans[k]) === Boolean(corr[k])).length;
      const ratio = matched >= 4 ? 1 : matched === 3 ? 0.5 : matched === 2 ? 0.25 : matched === 1 ? 0.1 : 0;
      autoScore += pts * ratio;
    } else if (q.type === 'short' && ans && String(ans).trim().toLowerCase() === String(corr).trim().toLowerCase()) autoScore += pts;
    else if (q.type === 'essay') hasEssay = true;
  }
  const auto10 = maxScore > 0 ? Math.round(((autoScore / maxScore) * 10) * 100) / 100 : 0;
  return { autoScore10: auto10, hasEssay };
}

export async function localApi(path: string, options: RequestInit = {}): Promise<any> {
  const s = loadStore();
  const method = (options.method || 'GET').toUpperCase();
  const [cleanPath, queryStr] = path.split('?');
  const qs = new URLSearchParams(queryStr || '');
  const me = getAuthUser(s);

  let body: any = {};
  if (typeof options.body === 'string') {
    try {
      body = JSON.parse(options.body);
    } catch {
      body = {};
    }
  }

  // AUTH
  if (cleanPath === '/auth/login' && method === 'POST') {
    const ident = String(body.email || '').trim().toLowerCase();
    const u = s.users.find(
      (x) =>
        x.email.toLowerCase() === ident ||
        (x.username && x.username.toLowerCase() === ident) ||
        (x.phone && x.phone === String(body.email || '').trim())
    );
    if (!u || u.password !== body.password) throw new Error('Tài khoản hoặc mật khẩu không chính xác.');
    return { token: `static-token-${u.id}`, user: u };
  }
  if (cleanPath === '/auth/register' && method === 'POST') {
    const rawIdent = String(body.email || '').trim();
    const isPhone = /^[0-9+\s]{8,15}$/.test(rawIdent);
    const email = isPhone ? `${rawIdent.replace(/\s+/g, '')}@phone.azota.vn` : rawIdent.toLowerCase();
    const phone = isPhone ? rawIdent.replace(/\s+/g, '') : '';
    if (s.users.some((x) => x.email === email || (phone && x.phone === phone))) {
      throw new Error('Số điện thoại hoặc email này đã được đăng ký.');
    }
    const id = ++s.nextId;
    const role = body.role === 'teacher' ? 'teacher' : 'student';
    const user = {
      id,
      name: body.name || 'Người dùng',
      email,
      password: body.password,
      role,
      student_code: role === 'teacher' ? `GV${id}` : `10522${id}`,
      avatar_color: '#1e3faf',
      username: email.split('@')[0],
      dob: body.birthYear ? `${body.birthYear}-01-01` : '2008-05-14',
      gender: 'Nam',
      school: '',
      phone,
      parent_phone: body.parentEmail || '',
      created_at: new Date().toISOString(),
    };
    s.users.push(user);
    saveStore(s);
    return { token: `static-token-${id}`, user };
  }
  if (cleanPath === '/auth/me') {
    if (!me) throw new Error('Vui lòng đăng nhập.');
    return { user: me };
  }
  if (cleanPath === '/auth/profile' && method === 'PUT') {
    if (!me) throw new Error('Chưa đăng nhập.');
    Object.assign(me, body);
    saveStore(s);
    return { user: me };
  }
  if (cleanPath === '/auth/password' && method === 'PUT') {
    if (!me || me.password !== body.currentPassword) throw new Error('Mật khẩu hiện tại không đúng.');
    me.password = body.newPassword;
    saveStore(s);
    return { ok: true };
  }
  if (cleanPath === '/auth/switch-role' && method === 'POST') {
    if (!me) throw new Error('Chưa đăng nhập.');
    me.role = body.targetRole || (me.role === 'student' ? 'teacher' : 'student');
    saveStore(s);
    return { user: me };
  }

  // FILE PARSERS IN BROWSER (Word .docx / Excel .xlsx / Text)
  if (cleanPath === '/exams/parse-docx' && method === 'POST') {
    const fd = options.body as FormData;
    const file = fd?.get('file') as File;
    if (!file) throw new Error('Chưa chọn tệp Word (.docx).');
    const res = await parseDocxFileInBrowser(file);
    return { ...res, summary: summarize(res.questions) };
  }
  if (cleanPath === '/exams/parse-excel' && method === 'POST') {
    const fd = options.body as FormData;
    const file = fd?.get('file') as File;
    if (!file) throw new Error('Chưa chọn tệp Excel.');
    const questions = await parseExcelFileInBrowser(file);
    return { questions, summary: summarize(questions) };
  }
  if (cleanPath === '/exams/parse-pdf-questions' && method === 'POST') {
    throw new Error('Trên bản tĩnh Cloudflare Pages hãy dùng file Word (.docx), Excel (.xlsx) hoặc copy text từ PDF dán vào trình soạn thảo 2 cột Azota.');
  }
  if (cleanPath === '/exams/parse-text' && method === 'POST') {
    const questions = parseSmartExamText(body.text || '', body.answerKeyText);
    return { questions, summary: summarize(questions) };
  }
  if (cleanPath === '/exams/apply-answer-key' && method === 'POST') {
    const merged = applyAnswerKeyToQuestions(body.questions || [], body.answerKeyText || '');
    return { questions: merged, summary: summarize(merged) };
  }
  if (cleanPath === '/exams/matrix-generate' && method === 'POST') {
    const counts = body.counts || {};
    const subj = body.subject;
    const out: any[] = [];
    (['nb', 'th', 'vd', 'vdc'] as const).forEach((d) => {
      const need = Number(counts[d]) || 0;
      const pool = s.question_bank.filter((q) => q.difficulty === d && (!subj || subj === 'all' || q.subject === subj));
      out.push(...pool.slice(0, need));
    });
    return { questions: out, summary: summarize(out) };
  }
  if (cleanPath === '/exams/practice' && method === 'POST') {
    const code = 'LT' + Math.random().toString(36).slice(2, 6).toUpperCase();
    const id = ++s.nextId;
    const pool = s.question_bank.filter((q) => q.type !== 'essay' && (!body.subject || body.subject === 'all' || q.subject === body.subject));
    const picked = (pool.length ? pool : s.question_bank).slice(0, Number(body.count) || 5);
    const exam = {
      id,
      teacher_id: 1,
      code,
      title: `Tự luyện ${body.subject || 'Tổng hợp'}`,
      subject: body.subject || 'Tổng hợp',
      mode: 'standard',
      pdf_url: '',
      status: 'published',
      duration_minutes: 15,
      max_attempts: 10,
      shuffle_questions: 1,
      shuffle_options: 1,
      anti_cheat_enabled: 0,
      max_violations: 10,
      show_score_mode: 'immediate',
      show_answer_mode: 'after_submit',
      access_mode: 'practice',
      class_ids: [],
      created_at: new Date().toISOString(),
    };
    s.exams.unshift(exam);
    picked.forEach((q, idx) => {
      s.exam_questions.push({ ...q, id: ++s.nextId, exam_id: id, order_index: idx + 1 });
    });
    saveStore(s);
    return { code, examId: id, title: exam.title };
  }

  // EXAMS CRUD & TAKING
  if (cleanPath === '/exams' && method === 'GET') {
    const exams = s.exams
      .filter((e) => e.access_mode !== 'practice')
      .map((e) => ({
        ...e,
        teacher_name: s.users.find((u) => u.id === e.teacher_id)?.name || 'Giáo viên',
        question_count: s.exam_questions.filter((q) => q.exam_id === e.id).length,
        submission_count: s.exam_submissions.filter((sub) => sub.exam_id === e.id && sub.status !== 'in_progress').length,
      }));
    return { exams };
  }
  if (cleanPath === '/exams' && method === 'POST') {
    const id = ++s.nextId;
    const code = (body.code || Math.random().toString(36).slice(2, 8)).toUpperCase();
    const exam = {
      id,
      teacher_id: me?.id || 1,
      code,
      title: body.title,
      subject: body.subject || 'Toán học',
      mode: body.mode || 'standard',
      pdf_url: body.pdf_url || '',
      status: 'published',
      duration_minutes: Number(body.duration_minutes) || 45,
      password: body.password || '',
      max_attempts: Number(body.max_attempts) || 3,
      shuffle_questions: body.shuffle_questions ? 1 : 0,
      shuffle_options: body.shuffle_options ? 1 : 0,
      require_fullscreen: body.require_fullscreen ? 1 : 0,
      anti_cheat_enabled: body.anti_cheat_enabled !== false ? 1 : 0,
      max_violations: Number(body.max_violations) || 5,
      show_score_mode: body.show_score_mode || 'immediate',
      show_answer_mode: body.show_answer_mode || 'after_submit',
      access_mode: body.access_mode || 'all',
      class_ids: body.class_ids || [],
      created_at: new Date().toISOString(),
    };
    s.exams.unshift(exam);
    (body.questions || []).forEach((q: any, idx: number) => {
      s.exam_questions.push({ ...q, id: ++s.nextId, exam_id: id, order_index: idx + 1 });
    });
    saveStore(s);
    return { exam };
  }
  if (cleanPath.startsWith('/exams/by-code/')) {
    const code = cleanPath.replace('/exams/by-code/', '').toUpperCase();
    const e = s.exams.find((x) => x.code.toUpperCase() === code);
    if (!e) throw new Error('Không tìm thấy đề thi với mã này.');
    const qCount = s.exam_questions.filter((q) => q.exam_id === e.id).length;
    const totalAttempts = s.exam_submissions.filter((sub) => sub.exam_id === e.id && sub.status !== 'in_progress').length;
    const myAttempts = me ? s.exam_submissions.filter((sub) => sub.exam_id === e.id && sub.student_id === me.id) : [];
    return {
      exam: {
        ...e,
        has_password: e.password ? 1 : 0,
        teacher_name: s.users.find((u) => u.id === e.teacher_id)?.name || 'Giáo viên',
        question_count: qCount,
        total_attempts: totalAttempts,
      },
      myAttempts,
    };
  }
  if (/^\/exams\/[^/]+\/start$/.test(cleanPath) && method === 'POST') {
    const code = cleanPath.split('/')[2].toUpperCase();
    const e = s.exams.find((x) => x.code.toUpperCase() === code);
    if (!e) throw new Error('Mã đề không tồn tại.');
    if (e.password && e.password !== body.password) throw new Error('Mật khẩu đề thi không đúng.');
    const qsList = s.exam_questions.filter((q) => q.exam_id === e.id).sort((a, b) => a.order_index - b.order_index);
    const subId = ++s.nextId;
    const sub = {
      id: subId,
      exam_id: e.id,
      student_id: me?.id || null,
      student_name: me?.name || body.student_name || 'Thí sinh tự do',
      student_class: body.student_class || 'Tự do',
      student_code: me?.student_code || 'TD001',
      status: 'in_progress',
      answers: {},
      question_order: qsList.map((q) => q.id),
      answer_history: [],
      auto_score: 0,
      essay_score: 0,
      total_score: 0,
      max_score: 10,
      violations_count: 0,
      violation_logs: [],
      started_at: new Date().toISOString(),
      submitted_at: '',
      duration_seconds: 0,
      teacher_feedback: '',
      essay_grades: {},
    };
    s.exam_submissions.unshift(sub);
    saveStore(s);
    return {
      exam: e,
      submission: { ...sub, remaining_seconds: e.duration_minutes * 60 },
      questions: qsList.map((q, idx) => ({ id: q.id, displayIndex: idx + 1, type: q.type, content: q.content, options: q.options, points: q.points })),
    };
  }
  if (/^\/exams\/submissions\/\d+\/autosave$/.test(cleanPath) && method === 'PUT') {
    const subId = Number(cleanPath.split('/')[3]);
    const sub = s.exam_submissions.find((x) => x.id === subId);
    if (sub) {
      sub.answers = body.answers || {};
      if (body.answer_history) sub.answer_history = body.answer_history;
      saveStore(s);
    }
    return { ok: true };
  }
  if (/^\/exams\/submissions\/\d+\/violation$/.test(cleanPath) && method === 'POST') {
    const subId = Number(cleanPath.split('/')[3]);
    const sub = s.exam_submissions.find((x) => x.id === subId);
    if (!sub) return { ok: false, violations_count: 0, shouldAutoSubmit: false };
    const e = s.exams.find((x) => x.id === sub.exam_id);
    sub.violations_count++;
    sub.violation_logs.push({ time: new Date().toISOString(), reason: body.reason || 'Rời tab' });
    saveStore(s);
    return {
      ok: true,
      violations_count: sub.violations_count,
      max_violations: e?.max_violations || 5,
      shouldAutoSubmit: Boolean(e?.anti_cheat_enabled) && sub.violations_count >= (e?.max_violations || 5),
    };
  }
  if (/^\/exams\/submissions\/\d+\/submit$/.test(cleanPath) && method === 'POST') {
    const subId = Number(cleanPath.split('/')[3]);
    const sub = s.exam_submissions.find((x) => x.id === subId);
    if (!sub) throw new Error('Không tìm thấy bài làm.');
    const qsList = s.exam_questions.filter((q) => q.exam_id === sub.exam_id);
    const ans = body.answers || sub.answers || {};
    const res = scoreSubmission(qsList, ans);
    sub.answers = ans;
    if (body.answer_history) sub.answer_history = body.answer_history;
    sub.auto_score = res.autoScore10;
    sub.total_score = res.autoScore10;
    sub.status = res.hasEssay ? 'submitted' : 'graded';
    sub.submitted_at = new Date().toISOString();
    sub.duration_seconds = Math.max(1, Math.floor((Date.now() - new Date(sub.started_at).getTime()) / 1000));
    saveStore(s);
    return { submissionId: sub.id, status: sub.status, auto_score: sub.auto_score, total_score: sub.total_score, hasEssay: res.hasEssay };
  }
  if (/^\/exams\/submissions\/\d+$/.test(cleanPath) && method === 'GET') {
    const subId = Number(cleanPath.split('/')[3]);
    const sub = s.exam_submissions.find((x) => x.id === subId);
    if (!sub) throw new Error('Không tìm thấy bài nộp.');
    const e = s.exams.find((x) => x.id === sub.exam_id);
    const qsList = s.exam_questions.filter((q) => q.exam_id === e.id).sort((a, b) => a.order_index - b.order_index);
    const detailed = qsList.map((q) => {
      const ua = sub.answers?.[String(q.id)];
      let isCorrect: boolean | null = null;
      if (q.type === 'mcq') isCorrect = Boolean(ua && String(ua).toUpperCase() === String(q.correctAnswer).toUpperCase());
      else if (q.type === 'short') isCorrect = Boolean(ua && String(ua).trim().toLowerCase() === String(q.correctAnswer).trim().toLowerCase());
      else if (q.type === 'tf' && q.correctAnswer) {
        isCorrect = Object.keys(q.correctAnswer).every((k) => ua && Boolean(ua[k]) === Boolean(q.correctAnswer[k]));
      }
      return { ...q, shuffled_index: q.order_index, userAnswer: ua ?? null, isCorrect };
    });
    return {
      exam: e,
      submission: sub,
      sectionBreakdown: [{ type: 'all', label: 'Tổng hợp', total: detailed.length, correct: detailed.filter((d) => d.isCorrect === true).length, wrong: detailed.filter((d) => d.isCorrect === false).length }],
      questions: detailed,
    };
  }
  if (/^\/exams\/\d+\/results$/.test(cleanPath)) {
    const eid = Number(cleanPath.split('/')[2]);
    const e = s.exams.find((x) => x.id === eid);
    const subs = s.exam_submissions.filter((sub) => sub.exam_id === eid && sub.status !== 'in_progress');
    const scores = subs.map((x) => Number(x.total_score) || 0);
    const avg = scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100) / 100 : 0;
    return {
      exam: e,
      stats: {
        totalSubmissions: subs.length,
        avgScore: avg,
        maxScore: scores.length ? Math.max(...scores) : 0,
        minScore: scores.length ? Math.min(...scores) : 0,
        distribution: [
          { range: '0-2', count: scores.filter((x) => x < 2).length },
          { range: '2-4', count: scores.filter((x) => x >= 2 && x < 4).length },
          { range: '4-6', count: scores.filter((x) => x >= 4 && x < 6).length },
          { range: '6-8', count: scores.filter((x) => x >= 6 && x < 8).length },
          { range: '8-10', count: scores.filter((x) => x >= 8).length },
        ],
        questionStats: [],
      },
      submissions: subs,
    };
  }
  if (/^\/exams\/\d+$/.test(cleanPath)) {
    const eid = Number(cleanPath.split('/')[2]);
    if (method === 'DELETE') {
      s.exams = s.exams.filter((x) => x.id !== eid);
      saveStore(s);
      return { ok: true };
    }
    const e = s.exams.find((x) => x.id === eid);
    return { exam: e, questions: s.exam_questions.filter((q) => q.exam_id === eid) };
  }

  // QUESTION BANK
  if (cleanPath === '/question-bank' && method === 'GET') {
    const subj = qs.get('subject');
    const diff = qs.get('difficulty');
    const q = (qs.get('search') || '').toLowerCase();
    const list = s.question_bank.filter(
      (item) => (!subj || subj === 'all' || item.subject === subj) && (!diff || diff === 'all' || item.difficulty === diff) && (!q || item.content.toLowerCase().includes(q))
    );
    return { questions: list };
  }
  if (cleanPath === '/question-bank' && method === 'POST') {
    const q = { ...body, id: ++s.nextId, teacher_id: me?.id || 1 };
    s.question_bank.unshift(q);
    saveStore(s);
    return { question: q };
  }
  if (cleanPath === '/question-bank/import-file' && method === 'POST') {
    const fd = options.body as FormData;
    const file = fd?.get('file') as File;
    if (!file) throw new Error('Chưa chọn tệp.');
    const ext = file.name.split('.').pop()?.toLowerCase();
    let parsed: any[] = [];
    if (ext === 'docx') parsed = (await parseDocxFileInBrowser(file)).questions;
    else if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') parsed = await parseExcelFileInBrowser(file);
    else parsed = parseSmartExamText(await file.text());
    parsed.forEach((p) => s.question_bank.unshift({ ...p, id: ++s.nextId, teacher_id: me?.id || 1, subject: String(fd.get('subject') || 'Lịch Sử'), topic: String(fd.get('topic') || 'Nhập từ file'), difficulty: String(fd.get('difficulty') || 'th') }));
    saveStore(s);
    return { imported: parsed.length, questions: parsed };
  }
  if (/^\/question-bank\/\d+$/.test(cleanPath) && method === 'DELETE') {
    const qid = Number(cleanPath.split('/')[2]);
    s.question_bank = s.question_bank.filter((x) => x.id !== qid);
    saveStore(s);
    return { ok: true };
  }

  // CLASSES, HOMEWORKS, FEED, NOTIFICATIONS, SEARCH, STUDENT, TEACHER
  if (cleanPath === '/classes' && method === 'GET') {
    return {
      classes: s.classes.map((c) => ({
        ...c,
        member_count: s.class_members.filter((m) => m.class_id === c.id).length,
      })),
    };
  }
  if (cleanPath === '/classes' && method === 'POST') {
    const c = { id: ++s.nextId, teacher_id: me?.id || 1, name: body.name, grade: body.grade || 'Khối 12', school_year: body.school_year || '2025-2026', join_code: Math.random().toString(36).slice(2, 8).toUpperCase(), created_at: new Date().toISOString() };
    s.classes.unshift(c);
    saveStore(s);
    return { classItem: c };
  }
  if (/^\/classes\/\d+$/.test(cleanPath)) {
    const cid = Number(cleanPath.split('/')[2]);
    return { classItem: s.classes.find((c) => c.id === cid), members: s.class_members.filter((m) => m.class_id === cid) };
  }
  if (cleanPath === '/classes/join' && method === 'POST') {
    const c = s.classes.find((x) => x.join_code.toUpperCase() === String(body.join_code || '').trim().toUpperCase());
    if (!c) throw new Error('Không tìm thấy mã lớp học.');
    return { classItem: c, alreadyJoined: true };
  }

  if (cleanPath === '/homeworks' && method === 'GET') {
    return {
      homeworks: s.homeworks.map((h) => ({
        ...h,
        teacher_name: 'Nguyễn Thị Minh Anh',
        submission_count: s.homework_submissions.filter((sub) => sub.homework_id === h.id).length,
        graded_count: s.homework_submissions.filter((sub) => sub.homework_id === h.id && sub.status === 'graded').length,
      })),
    };
  }
  if (cleanPath === '/homeworks' && method === 'POST') {
    const hw = { ...body, id: ++s.nextId, teacher_id: me?.id || 1, code: 'BT' + Math.random().toString(36).slice(2, 7).toUpperCase(), status: 'published', created_at: new Date().toISOString() };
    s.homeworks.unshift(hw);
    saveStore(s);
    return { homework: hw };
  }
  if (/^\/homeworks\/\d+$/.test(cleanPath)) {
    const hid = Number(cleanPath.split('/')[2]);
    return { homework: s.homeworks.find((h) => h.id === hid), submissions: s.homework_submissions.filter((sub) => sub.homework_id === hid) };
  }
  if (/^\/homeworks\/\d+\/submit$/.test(cleanPath) && method === 'POST') {
    const hid = Number(cleanPath.split('/')[2]);
    const sub = { id: ++s.nextId, homework_id: hid, student_id: me?.id, student_name: me?.name || 'Học sinh', content: body.content, attachment_urls: body.attachment_urls || [], status: 'submitted', submitted_at: new Date().toISOString() };
    s.homework_submissions.unshift(sub);
    saveStore(s);
    return { submission: sub };
  }

  if (cleanPath === '/feed/teachers') {
    return {
      teachers: [
        {
          teacher_id: 1,
          teacher_name: 'Nguyễn Thị Minh Anh',
          avatar_color: '#1e3faf',
          class_names: s.classes.map((c) => c.name).join(', '),
          student_count: 5,
          post_count: s.announcements.length,
          isHidden: s.hidden_teachers.some((h) => h.teacher_id === 1),
        },
      ],
    };
  }
  if (cleanPath.startsWith('/feed/teacher/')) {
    const tid = Number(cleanPath.split('/')[3]);
    const cat = qs.get('category') || 'all';
    const posts = s.announcements.filter((a) => a.teacher_id === tid && (cat === 'all' || a.category === cat));
    return {
      teacher: { id: 1, name: 'Nguyễn Thị Minh Anh', avatar_color: '#1e3faf', class_names: 'Lớp 12A1, Lớp HÓA 12K', student_count: 5 },
      posts,
      events: s.calendar_events,
    };
  }
  if (cleanPath === '/feed' && method === 'GET') return { announcements: s.announcements };
  if (cleanPath === '/feed' && method === 'POST') {
    const a = { ...body, id: ++s.nextId, teacher_id: me?.id || 1, teacher_name: me?.name || 'Giáo viên', created_at: new Date().toISOString() };
    s.announcements.unshift(a);
    saveStore(s);
    return { announcement: a };
  }

  if (cleanPath === '/notifications') {
    return {
      notifications: s.notifications,
      unreadCounts: {
        all: s.notifications.filter((n) => !n.is_read).length,
        assignment: s.notifications.filter((n) => !n.is_read && n.category === 'assignment').length,
        feed: 0,
        score: 0,
      },
    };
  }
  if (cleanPath === '/notifications/read-all' && method === 'PUT') {
    s.notifications.forEach((n) => (n.is_read = 1));
    saveStore(s);
    return { ok: true };
  }

  if (cleanPath === '/search') {
    const type = qs.get('type') || 'exam';
    const q = (qs.get('q') || '').toLowerCase();
    if (type === 'teacher') return { results: [{ id: 1, name: 'Nguyễn Thị Minh Anh', email: 'giaovien@azota.vn', class_count: s.classes.length }] };
    if (type === 'course') return { results: [{ id: 'Toán học', name: 'Toán học (Kết nối tri thức)', lessons: 10 }, { id: 'Lịch Sử', name: 'Lịch Sử 12', lessons: 12 }] };
    return { results: s.exams.filter((e) => !q || e.title.toLowerCase().includes(q) || e.code.toLowerCase().includes(q)).map((e) => ({ ...e, teacher_name: 'Nguyễn Thị Minh Anh' })) };
  }

  if (cleanPath === '/student/dashboard' || cleanPath === '/student/assignments') {
    const items = [
      ...s.exams.filter((e) => e.access_mode !== 'practice').map((e) => {
        const sub = s.exam_submissions.find((x) => x.exam_id === e.id && x.student_id === me?.id && x.status !== 'in_progress');
        return {
          uid: `exam-${e.id}`,
          kind: 'exam',
          id: e.id,
          code: e.code,
          title: e.title,
          subject: e.subject,
          teacher_name: 'Nguyễn Thị Minh Anh',
          class_ids: e.class_ids || [],
          class_name: 'Lớp 12A1',
          due_date: e.end_time,
          created_at: e.created_at,
          duration_minutes: e.duration_minutes,
          question_count: s.exam_questions.filter((q) => q.exam_id === e.id).length,
          max_attempts: e.max_attempts,
          my_attempts: sub ? 1 : 0,
          statusCategory: sub ? 'done' : 'todo',
          score: sub ? sub.total_score : null,
          submission_id: sub ? sub.id : null,
        };
      }),
      ...s.homeworks.map((h) => ({
        uid: `hw-${h.id}`,
        kind: 'homework',
        id: h.id,
        code: h.code,
        title: h.title,
        subject: h.subject,
        teacher_name: 'Nguyễn Thị Minh Anh',
        class_ids: h.class_ids || [],
        class_name: 'Lớp 12A1',
        due_date: h.due_date,
        created_at: h.created_at,
        statusCategory: new Date(h.due_date).getTime() < Date.now() ? 'overdue' : 'todo',
        score: null,
      })),
    ];
    return {
      assignments: items,
      counts: {
        all: items.length,
        total: items.length,
        today: items.filter((i) => i.statusCategory === 'todo').length,
        todo: items.filter((i) => i.statusCategory === 'todo').length,
        overdue: items.filter((i) => i.statusCategory === 'overdue').length,
        done: items.filter((i) => i.statusCategory === 'done').length,
        classes: s.classes.length,
      },
      avgScore: 9.0,
      todayItems: items.filter((i) => i.statusCategory === 'todo').slice(0, 4),
      overdueItems: items.filter((i) => i.statusCategory === 'overdue'),
      archivedCount: 0,
      joinedClasses: s.classes,
    };
  }
  if (cleanPath === '/student/profile-stats') {
    return { submittedCount: 1, totalAssigned: 5, accuracyPercent: 90, coursesCount: 0, classes: s.classes };
  }
  if (cleanPath === '/student/scoreboard') {
    return {
      scores: s.exam_submissions
        .filter((sub) => sub.student_id === me?.id)
        .map((sub) => {
          const e = s.exams.find((x) => x.id === sub.exam_id);
          return { id: sub.id, score: sub.total_score, submitted_at: sub.submitted_at, title: e?.title || 'Đề thi', subject: e?.subject || '' };
        }),
    };
  }

  if (cleanPath === '/teacher/dashboard') {
    return {
      stats: {
        examCount: s.exams.length,
        hwCount: s.homeworks.length,
        classCount: s.classes.length,
        bankCount: s.question_bank.length,
        studentCount: 5,
      },
      recentSubmissions: s.exam_submissions.map((sub) => ({
        ...sub,
        exam_title: s.exams.find((e) => e.id === sub.exam_id)?.title || '',
      })),
      pendingGrading: [],
    };
  }
  if (cleanPath === '/teacher/analytics') {
    return {
      examStats: s.exams.map((e) => ({ id: e.id, title: e.title, subject: e.subject, attempts: 1, avg_score: 9.25, flagged_count: 0 })),
      distribution: [
        { range: '0-2', count: 0 },
        { range: '2-4', count: 0 },
        { range: '4-6', count: 0 },
        { range: '6-8', count: 0 },
        { range: '8-10', count: 1 },
      ],
    };
  }

  return { ok: true };
}
