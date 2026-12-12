import bcrypt from 'bcryptjs';
import { db, UPLOADS_DIR } from './db.js';
import { ensureSamplePhysicsPdf } from './utils/pdfGenerator.js';

export function seedDatabaseIfEmpty() {
  const now = new Date();
  const iso = (d: Date) => d.toISOString();
  const daysAgo = (days: number) => iso(new Date(now.getTime() - days * 86400000));
  const daysAhead = (days: number) => iso(new Date(now.getTime() + days * 86400000));

  const existing = db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number };

  if (existing.cnt === 0) {
    const hash = bcrypt.hashSync('123456', 10);

    const insertUser = db.prepare(
      `INSERT INTO users (name, email, password_hash, role, student_code, avatar_color, username, dob, gender, school, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const teacherId = Number(
      insertUser.run(
        'Nguyễn Thị Minh Anh',
        'giaovien@azota.vn',
        hash,
        'teacher',
        'GV001',
        '#1e3faf',
        'minhanh_gv',
        '1990-04-12',
        'Nữ',
        'THPT Chu Văn An',
        daysAgo(60)
      ).lastInsertRowid
    );
    const studentId = Number(
      insertUser.run(
        'Trần Minh Khôi',
        'hocsinh@azota.vn',
        hash,
        'student',
        '105220688',
        '#2b3ba6',
        'minhkhoi12a1',
        '2008-05-14',
        'Nam',
        'THPT Chuyên Khoa học Tự nhiên',
        daysAgo(45)
      ).lastInsertRowid
    );
    const s2 = Number(insertUser.run('Lê Bảo Ngọc', 'baongoc@azota.vn', hash, 'student', '105220689', '#067647', 'baongoc', '2008-08-22', 'Nữ', 'THPT Chu Văn An', daysAgo(40)).lastInsertRowid);
    const s3 = Number(insertUser.run('Phạm Gia Huy', 'giahuy@azota.vn', hash, 'student', '105220690', '#b54708', 'giahuy', '2008-01-19', 'Nam', 'THPT Chu Văn An', daysAgo(40)).lastInsertRowid);
    const s4 = Number(insertUser.run('Vũ Khánh Linh', 'khanhlinh@azota.vn', hash, 'student', '105220691', '#7c3aed', 'khanhlinh', '2008-11-03', 'Nữ', 'THPT Chu Văn An', daysAgo(35)).lastInsertRowid);
    const s5 = Number(insertUser.run('Hoàng Đức Anh', 'ducanh@azota.vn', hash, 'student', '105220692', '#0284c7', 'ducanh', '2008-03-27', 'Nam', 'THPT Chu Văn An', daysAgo(35)).lastInsertRowid);

    const insertClass = db.prepare(
      `INSERT INTO classes (teacher_id, name, grade, school_year, join_code, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    const c1 = Number(insertClass.run(teacherId, 'Lớp 12A1', 'Khối 12', '2025-2026', '12A1VN', daysAgo(50)).lastInsertRowid);
    const c2 = Number(insertClass.run(teacherId, 'Lớp HÓA 12K', 'Khối 12', '2025-2026', 'HOA12K', daysAgo(45)).lastInsertRowid);
    const c3 = Number(insertClass.run(teacherId, 'Lớp Tiếng Anh 12', 'Khối 12', '2025-2026', 'ENG12A', daysAgo(30)).lastInsertRowid);

    const insertMember = db.prepare(
      `INSERT INTO class_members (class_id, student_id, student_name, student_code, dob, joined_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    const roster = [
      { id: studentId, name: 'Trần Minh Khôi', code: '105220688', dob: '2008-05-14' },
      { id: s2, name: 'Lê Bảo Ngọc', code: '105220689', dob: '2008-08-22' },
      { id: s3, name: 'Phạm Gia Huy', code: '105220690', dob: '2008-01-19' },
      { id: s4, name: 'Vũ Khánh Linh', code: '105220691', dob: '2008-11-03' },
      { id: s5, name: 'Hoàng Đức Anh', code: '105220692', dob: '2008-03-27' },
    ];
    for (const st of roster) {
      insertMember.run(c1, st.id, st.name, st.code, st.dob, daysAgo(30));
      insertMember.run(c2, st.id, st.name, st.code, st.dob, daysAgo(28));
    }
    insertMember.run(c3, studentId, 'Trần Minh Khôi', '105220688', '2008-05-14', daysAgo(20));
    insertMember.run(c3, s2, 'Lê Bảo Ngọc', '105220689', '2008-08-22', daysAgo(20));
    insertMember.run(c3, s4, 'Vũ Khánh Linh', '105220691', '2008-11-03', daysAgo(20));

    const insertBank = db.prepare(
      `INSERT INTO question_bank (teacher_id, subject, topic, difficulty, type, content, options_json, correct_answer_json, explanation, points, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const bankItems = [
      {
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
        correct: 'B',
        explanation: 'Ta có $\\int_0^1 x^2\\,dx = \\left.\\frac{x^3}{3}\\right|_0^1 = \\frac{1}{3}$.',
        points: 1,
      },
      {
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
        correct: 'C',
        explanation: "$y' = 3x^2 - 3 = 0 \\Leftrightarrow x = \\pm 1$. Có 2 nghiệm phân biệt nên có 2 điểm cực trị.",
        points: 1,
      },
      {
        subject: 'Toán học',
        topic: 'Logarit & Mũ',
        difficulty: 'nb',
        type: 'mcq',
        content: 'Tập nghiệm của bất phương trình $\\log_2(x - 1) > 3$ là:',
        options: [
          { id: 'A', text: '$(9; +\\infty)$' },
          { id: 'B', text: '$(1; 9)$' },
          { id: 'C', text: '$(7; +\\infty)$' },
          { id: 'D', text: '$(8; +\\infty)$' },
        ],
        correct: 'A',
        explanation: '$x - 1 > 2^3 = 8 \\Leftrightarrow x > 9$.',
        points: 1,
      },
      {
        subject: 'Toán học',
        topic: 'Hình học không gian Oxyz',
        difficulty: 'th',
        type: 'mcq',
        content: 'Trong không gian $Oxyz$, mặt phẳng $(P): 2x - 3y + z - 5 = 0$ có một vectơ pháp tuyến là:',
        options: [
          { id: 'A', text: '$\\vec{n} = (2; 3; 1)$' },
          { id: 'B', text: '$\\vec{n} = (2; -3; 1)$' },
          { id: 'C', text: '$\\vec{n} = (-2; -3; 1)$' },
          { id: 'D', text: '$\\vec{n} = (2; -3; -5)$' },
        ],
        correct: 'B',
        explanation: 'Hệ số của $x, y, z$ lần lượt là $(2; -3; 1)$.',
        points: 1,
      },
      {
        subject: 'Toán học',
        topic: 'Khảo sát hàm số (Chuẩn 2025)',
        difficulty: 'vd',
        type: 'tf',
        content: 'Cho hàm số $f(x) = x^3 - 3x^2 + 2$. Xét tính đúng sai của các mệnh đề sau:',
        options: [
          { id: 'a', text: 'Đạo hàm của hàm số là $f\'(x) = 3x^2 - 6x$.' },
          { id: 'b', text: 'Hàm số đồng biến trên khoảng $(0; 2)$.' },
          { id: 'c', text: 'Giá trị cực đại của hàm số bằng $2$.' },
          { id: 'd', text: 'Đồ thị hàm số đi qua điểm $M(1; 0)$.' },
        ],
        correct: { a: true, b: false, c: true, d: true },
        explanation: "$f'(x) = 3x^2 - 6x = 0 \\Leftrightarrow x=0$ hoặc $x=2$. Trên $(0;2)$, $f'(x) < 0$ nên hàm nghịch biến. $f(0)=2$, $f(1)=0$.",
        points: 1,
      },
      {
        subject: 'Toán học',
        topic: 'Xác suất & Tổ hợp',
        difficulty: 'vd',
        type: 'tf',
        content: 'Một hộp chứa 5 bi đỏ và 3 bi xanh. Lấy ngẫu nhiên đồng thời 2 viên bi. Xét các mệnh đề:',
        options: [
          { id: 'a', text: 'Số phần tử của không gian mẫu là $C_8^2 = 28$.' },
          { id: 'b', text: 'Xác suất lấy được 2 bi đỏ là $\\frac{5}{14}$.' },
          { id: 'c', text: 'Xác suất lấy được 2 bi khác màu là $\\frac{15}{28}$.' },
          { id: 'd', text: 'Xác suất lấy được ít nhất 1 bi xanh lớn hơn $0.7$.' },
        ],
        correct: { a: true, b: true, c: true, d: false },
        explanation: 'P(2 đỏ) = 10/28 = 5/14. P(ít nhất 1 xanh) = 1 - 5/14 = 9/14 ≈ 0.643 < 0.7.',
        points: 1,
      },
      {
        subject: 'Toán học',
        topic: 'Ứng dụng Tích phân',
        difficulty: 'vdc',
        type: 'short',
        content: 'Tính diện tích hình phẳng giới hạn bởi đồ thị hàm số $y = x^2$ và đường thẳng $y = 2x$ (nhập kết quả dạng phân số a/b, ví dụ: 4/3).',
        options: [],
        correct: '4/3',
        explanation: 'Hoành độ giao điểm: $x^2 = 2x \\Leftrightarrow x=0, x=2$. $S = \\int_0^2 (2x - x^2)\\,dx = \\frac{4}{3}$.',
        points: 1.5,
      },
      {
        subject: 'Toán học',
        topic: 'Hình học không gian',
        difficulty: 'vd',
        type: 'essay',
        content: 'Cho hình chóp $S.ABCD$ có đáy $ABCD$ là hình vuông cạnh $a$, $SA \\perp (ABCD)$ và $SA = a\\sqrt{3}$. Tính thể tích khối chóp $S.ABCD$ và góc giữa đường thẳng $SC$ với mặt phẳng $(ABCD)$.',
        options: [],
        correct: '',
        explanation: 'Thể tích $V = \\frac{1}{3} S_{ABCD} \\cdot SA = \\frac{a^3\\sqrt{3}}{3}$. Góc $\\widehat{SCA}$ có $\\tan\\alpha = \\frac{SA}{AC} = \\frac{a\\sqrt{3}}{a\\sqrt{2}} = \\frac{\\sqrt{6}}{2}$.',
        points: 2.5,
      },
      {
        subject: 'Vật Lý',
        topic: 'Dao động điều hòa',
        difficulty: 'nb',
        type: 'mcq',
        content: 'Một vật dao động điều hòa với phương trình $x = 5\\cos(4\\pi t + \\frac{\\pi}{3})\\text{ (cm)}$. Chu kỳ dao động của vật là:',
        options: [
          { id: 'A', text: '$0.5\\text{ s}$' },
          { id: 'B', text: '$2\\text{ s}$' },
          { id: 'C', text: '$4\\text{ s}$' },
          { id: 'D', text: '$0.25\\text{ s}$' },
        ],
        correct: 'A',
        explanation: '$T = \\frac{2\\pi}{\\omega} = \\frac{2\\pi}{4\\pi} = 0.5\\text{ s}$.',
        points: 1,
      },
      {
        subject: 'Vật Lý',
        topic: 'Sóng cơ',
        difficulty: 'th',
        type: 'mcq',
        content: 'Một sóng cơ truyền với tần số $f = 20\\text{ Hz}$ và bước sóng $\\lambda = 1.5\\text{ m}$. Tốc độ truyền sóng là:',
        options: [
          { id: 'A', text: '$15\\text{ m/s}$' },
          { id: 'B', text: '$30\\text{ m/s}$' },
          { id: 'C', text: '$20\\text{ m/s}$' },
          { id: 'D', text: '$13.3\\text{ m/s}$' },
        ],
        correct: 'B',
        explanation: '$v = \\lambda \\cdot f = 1.5 \\times 20 = 30\\text{ m/s}$.',
        points: 1,
      },
      {
        subject: 'Vật Lý',
        topic: 'Điện xoay chiều',
        difficulty: 'vd',
        type: 'mcq',
        content: 'Đoạn mạch RLC nối tiếp xảy ra cộng hưởng điện khi:',
        options: [
          { id: 'A', text: '$Z_L > Z_C$' },
          { id: 'B', text: '$Z_L < Z_C$' },
          { id: 'C', text: '$\\omega^2 LC = 1$' },
          { id: 'D', text: '$R = Z_L + Z_C$' },
        ],
        correct: 'C',
        explanation: 'Cộng hưởng khi $Z_L = Z_C \\Leftrightarrow \\omega L = \\frac{1}{\\omega C} \\Leftrightarrow \\omega^2 LC = 1$.',
        points: 1,
      },
      {
        subject: 'Hóa Học',
        topic: 'Este - Lipit',
        difficulty: 'nb',
        type: 'mcq',
        content: 'Thủy phân hoàn toàn este $CH_3COOC_2H_5$ trong dung dịch $NaOH$ đun nóng thu được muối có công thức là:',
        options: [
          { id: 'A', text: '$CH_3COONa$' },
          { id: 'B', text: '$C_2H_5COONa$' },
          { id: 'C', text: '$HCOONa$' },
          { id: 'D', text: '$CH_3ONa$' },
        ],
        correct: 'A',
        explanation: '$CH_3COOC_2H_5 + NaOH \\to CH_3COONa + C_2H_5OH$.',
        points: 1,
      },
      {
        subject: 'Hóa Học',
        topic: 'Cacbohidrat',
        difficulty: 'th',
        type: 'mcq',
        content: 'Chất nào sau đây không tham gia phản ứng tráng bạc với $AgNO_3/NH_3$?',
        options: [
          { id: 'A', text: 'Glucozơ' },
          { id: 'B', text: 'Fructozơ' },
          { id: 'C', text: 'Saccarozơ' },
          { id: 'D', text: 'Andehit axetic' },
        ],
        correct: 'C',
        explanation: 'Saccarozơ là đisaccarit không có nhóm -CHO tự do nên không tráng bạc.',
        points: 1,
      },
      {
        subject: 'Hóa Học',
        topic: 'Kim loại kiềm',
        difficulty: 'vd',
        type: 'short',
        content: 'Cho $4.6\\text{ g}$ Natri tác dụng hoàn toàn với lượng dư nước, thu được $V$ lít khí $H_2$ (đkc $24.79\\text{ lít/mol}$). Tính $V$ (làm tròn 2 chữ số thập phân).',
        options: [],
        correct: '2.48',
        explanation: '$n_{Na} = 0.2\\text{ mol} \\Rightarrow n_{H_2} = 0.1\\text{ mol} \\Rightarrow V = 0.1 \\times 24.79 = 2.479 \\approx 2.48\\text{ lít}$.',
        points: 1,
      },
      {
        subject: 'Tiếng Anh',
        topic: 'Grammar & Tenses',
        difficulty: 'nb',
        type: 'mcq',
        content: 'By the time we arrived at the station, the train ______.',
        options: [
          { id: 'A', text: 'had already left' },
          { id: 'B', text: 'has already left' },
          { id: 'C', text: 'already leaves' },
          { id: 'D', text: 'was leaving' },
        ],
        correct: 'A',
        explanation: 'Hành động xảy ra trước một mốc thời gian trong quá khứ dùng thì Quá khứ hoàn thành.',
        points: 2,
      },
      {
        subject: 'Tiếng Anh',
        topic: 'Conditionals',
        difficulty: 'th',
        type: 'mcq',
        content: 'If she ______ harder last semester, she would have passed the scholarship exam.',
        options: [
          { id: 'A', text: 'studied' },
          { id: 'B', text: 'had studied' },
          { id: 'C', text: 'studies' },
          { id: 'D', text: 'would study' },
        ],
        correct: 'B',
        explanation: 'Câu điều kiện loại 3 diễn tả điều không có thật trong quá khứ: If + S + had + V3/ed.',
        points: 2,
      },
      {
        subject: 'Tiếng Anh',
        topic: 'Vocabulary',
        difficulty: 'nb',
        type: 'mcq',
        content: 'Choose the word closest in meaning to "sustainable" in environmental protection:',
        options: [
          { id: 'A', text: 'temporary' },
          { id: 'B', text: 'eco-friendly and long-lasting' },
          { id: 'C', text: 'expensive' },
          { id: 'D', text: 'polluting' },
        ],
        correct: 'B',
        explanation: '"Sustainable" means able to be maintained at a certain rate/level without depleting natural resources.',
        points: 2,
      },
      {
        subject: 'Tiếng Anh',
        topic: 'Prepositions',
        difficulty: 'th',
        type: 'mcq',
        content: 'My sister is really keen ______ learning Japanese culture and calligraphy.',
        options: [
          { id: 'A', text: 'in' },
          { id: 'B', text: 'at' },
          { id: 'C', text: 'on' },
          { id: 'D', text: 'for' },
        ],
        correct: 'C',
        explanation: 'Cấu trúc: be keen on + V-ing / Noun (hứng thú với).',
        points: 2,
      },
      {
        subject: 'Tiếng Anh',
        topic: 'Relative Clauses',
        difficulty: 'th',
        type: 'mcq',
        content: 'The professor ______ lectured us on quantum computing won an international award.',
        options: [
          { id: 'A', text: 'which' },
          { id: 'B', text: 'whom' },
          { id: 'C', text: 'who' },
          { id: 'D', text: 'whose' },
        ],
        correct: 'C',
        explanation: 'Đại từ quan hệ làm chủ ngữ chỉ người dùng "who".',
        points: 2,
      },
      {
        subject: 'Lịch Sử',
        topic: 'Lịch sử Việt Nam 1945-1975',
        difficulty: 'nb',
        type: 'mcq',
        content: 'Chiến thắng nào của quân và dân ta năm 1954 đã buộc thực dân Pháp phải ký Hiệp định Giơ-ne-vơ?',
        options: [
          { id: 'A', text: 'Chiến dịch Việt Bắc thu - đông 1947' },
          { id: 'B', text: 'Chiến dịch Biên giới thu - đông 1950' },
          { id: 'C', text: 'Chiến dịch Điện Biên Phủ 1954' },
          { id: 'D', text: 'Tổng tiến công Tết Mậu Thân 1968' },
        ],
        correct: 'C',
        explanation: 'Chiến thắng lịch sử Điện Biên Phủ (7/5/1954) quyết định thắng lợi tại Hội nghị Giơ-ne-vơ.',
        points: 1,
      },
      {
        subject: 'Lịch Sử',
        topic: 'Đổi mới 1986',
        difficulty: 'th',
        type: 'mcq',
        content: 'Đường lối Đổi mới đất nước toàn diện được Đảng Cộng sản Việt Nam đề ra tại Đại hội đại biểu toàn quốc lần thứ mấy?',
        options: [
          { id: 'A', text: 'Đại hội IV (1976)' },
          { id: 'B', text: 'Đại hội V (1982)' },
          { id: 'C', text: 'Đại hội VI (1986)' },
          { id: 'D', text: 'Đại hội VII (1991)' },
        ],
        correct: 'C',
        explanation: 'Đại hội VI (12/1986) mở đầu công cuộc Đổi mới toàn diện ở Việt Nam.',
        points: 1,
      },
    ];

    for (const item of bankItems) {
      insertBank.run(
        teacherId,
        item.subject,
        item.topic,
        item.difficulty,
        item.type,
        item.content,
        JSON.stringify(item.options),
        JSON.stringify(item.correct),
        item.explanation,
        item.points,
        daysAgo(20)
      );
    }

    const insertExam = db.prepare(
      `INSERT INTO exams (
        teacher_id, code, title, subject, mode, pdf_url, status, duration_minutes,
        start_time, end_time, password, max_attempts, shuffle_questions, shuffle_options,
        require_fullscreen, anti_cheat_enabled, max_violations, show_score_mode, show_answer_mode,
        access_mode, class_ids_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const insertExamQ = db.prepare(
      `INSERT INTO exam_questions (exam_id, order_index, type, content, options_json, correct_answer_json, explanation, points)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const exam1Id = Number(
      insertExam.run(
        teacherId,
        'TOAN26',
        'Đề thi thử THPT Quốc Gia 2026 - Môn Toán (Chuẩn mới)',
        'Toán học',
        'standard',
        '',
        'published',
        45,
        daysAgo(5),
        daysAhead(30),
        '',
        3,
        1,
        1,
        0,
        1,
        5,
        'immediate',
        'after_submit',
        'all',
        JSON.stringify([c1]),
        daysAgo(5)
      ).lastInsertRowid
    );
    const mathQuestions = bankItems.filter((b) => b.subject === 'Toán học');
    mathQuestions.forEach((q, idx) => {
      insertExamQ.run(
        exam1Id,
        idx + 1,
        q.type,
        q.content,
        JSON.stringify(q.options),
        JSON.stringify(q.correct),
        q.explanation,
        q.points
      );
    });

    const exam2Id = Number(
      insertExam.run(
        teacherId,
        'ENG15P',
        'Kiểm tra 15 phút Tiếng Anh 12 - Unit 4',
        'Tiếng Anh',
        'standard',
        '',
        'published',
        15,
        daysAgo(2),
        daysAhead(14),
        '',
        2,
        1,
        1,
        0,
        1,
        3,
        'immediate',
        'after_submit',
        'all',
        JSON.stringify([c1, c3]),
        daysAgo(2)
      ).lastInsertRowid
    );
    const engQuestions = bankItems.filter((b) => b.subject === 'Tiếng Anh');
    engQuestions.forEach((q, idx) => {
      insertExamQ.run(
        exam2Id,
        idx + 1,
        q.type,
        q.content,
        JSON.stringify(q.options),
        JSON.stringify(q.correct),
        q.explanation,
        q.points
      );
    });

    const pdfUrl = ensureSamplePhysicsPdf(UPLOADS_DIR);
    const exam3Id = Number(
      insertExam.run(
        teacherId,
        'LY12PD',
        'Đề thi Vật Lý 12 - Dao động cơ & Sóng cơ (Chế độ PDF)',
        'Vật Lý',
        'pdf',
        pdfUrl,
        'published',
        30,
        daysAgo(3),
        daysAhead(25),
        '',
        3,
        0,
        0,
        0,
        1,
        5,
        'immediate',
        'after_submit',
        'all',
        JSON.stringify([c1, c2]),
        daysAgo(3)
      ).lastInsertRowid
    );
    const pdfKeys = ['B', 'A', 'B', 'C', 'B', 'A', 'B', 'C', 'A', 'B'];
    pdfKeys.forEach((key, idx) => {
      insertExamQ.run(
        exam3Id,
        idx + 1,
        'mcq',
        `Câu ${idx + 1} (Theo đề PDF)`,
        JSON.stringify([
          { id: 'A', text: 'A' },
          { id: 'B', text: 'B' },
          { id: 'C', text: 'C' },
          { id: 'D', text: 'D' },
        ]),
        JSON.stringify(key),
        `Đáp án đúng theo đề PDF là ${key}.`,
        1
      );
    });

    const exam1Qs = db.prepare('SELECT id FROM exam_questions WHERE exam_id = ? ORDER BY order_index').all(exam1Id) as { id: number }[];
    const qIds = exam1Qs.map((q) => q.id);

    const insertSub = db.prepare(
      `INSERT INTO exam_submissions (
        exam_id, student_id, student_name, student_class, student_code, status,
        answers_json, question_order_json, auto_score, essay_score, total_score, max_score,
        violations_count, violation_logs_json, started_at, submitted_at, duration_seconds, teacher_feedback, essay_grades_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    insertSub.run(
      exam1Id, s2, 'Lê Bảo Ngọc', 'Lớp 12A1', '105220689', 'graded',
      JSON.stringify({ [qIds[0]]: 'B', [qIds[1]]: 'C', [qIds[2]]: 'A', [qIds[3]]: 'B' }),
      JSON.stringify(qIds), 7.0, 2.25, 9.25, 10, 0, '[]', daysAgo(2), daysAgo(2), 1840,
      'Bài làm rất xuất sắc, trình bày tự luận rõ ràng!', JSON.stringify({ [qIds[7]]: 2.25 })
    );
    insertSub.run(
      exam1Id, s3, 'Phạm Gia Huy', 'Lớp 12A1', '105220690', 'submitted',
      JSON.stringify({ [qIds[0]]: 'B', [qIds[1]]: 'A', [qIds[2]]: 'A', [qIds[3]]: 'B' }),
      JSON.stringify(qIds), 5.5, 0, 5.5, 10, 2,
      JSON.stringify([
        { time: daysAgo(1), reason: 'Rời khỏi tab làm bài (tab_switch)' },
        { time: daysAgo(1), reason: 'Mất tiêu điểm cửa sổ (window_blur)' },
      ]),
      daysAgo(1), daysAgo(1), 2110, '', '{}'
    );
    insertSub.run(
      exam1Id, s4, 'Vũ Khánh Linh', 'Lớp 12A1', '105220691', 'graded',
      JSON.stringify({ [qIds[0]]: 'B', [qIds[1]]: 'C', [qIds[2]]: 'A', [qIds[3]]: 'B' }),
      JSON.stringify(qIds), 6.5, 2.0, 8.5, 10, 0, '[]', daysAgo(2), daysAgo(2), 1990,
      'Làm tốt phần trắc nghiệm và Đúng/Sai.', JSON.stringify({ [qIds[7]]: 2.0 })
    );
    insertSub.run(
      exam1Id, s5, 'Hoàng Đức Anh', 'Lớp 12A1', '105220692', 'graded',
      JSON.stringify({ [qIds[0]]: 'A', [qIds[1]]: 'C', [qIds[2]]: 'D', [qIds[3]]: 'B' }),
      JSON.stringify(qIds), 4.5, 1.5, 6.0, 10, 1,
      JSON.stringify([{ time: daysAgo(3), reason: 'Rời khỏi tab làm bài (tab_switch)' }]),
      daysAgo(3), daysAgo(3), 2400, 'Cần ôn kỹ lại phần tích phân cơ bản.', JSON.stringify({ [qIds[7]]: 1.5 })
    );

    const engQs = db.prepare('SELECT id FROM exam_questions WHERE exam_id = ? ORDER BY order_index').all(exam2Id) as { id: number }[];
    const engIds = engQs.map((q) => q.id);
    insertSub.run(
      exam2Id, studentId, 'Trần Minh Khôi', 'Lớp 12A1', '105220688', 'graded',
      JSON.stringify({ [engIds[0]]: 'A', [engIds[1]]: 'B', [engIds[2]]: 'B', [engIds[3]]: 'C', [engIds[4]]: 'C' }),
      JSON.stringify(engIds), 10, 0, 10, 10, 0, '[]', daysAgo(1), daysAgo(1), 540,
      'Hoàn thành xuất sắc!', '{}'
    );

    const insertHw = db.prepare(
      `INSERT INTO homeworks (teacher_id, code, title, subject, description, attachment_url, due_date, class_ids_json, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const hw1 = Number(
      insertHw.run(
        teacherId, 'BTTOAN01', 'Bài tập về nhà: Ứng dụng Tích phân tính diện tích', 'Toán học',
        'Các em giải 3 bài tập trong sách giáo khoa trang 124, chụp ảnh bài giải rõ nét hoặc gõ lời giải chi tiết nộp trước hạn.',
        '', daysAhead(3), JSON.stringify([c1]), 'published', daysAgo(2)
      ).lastInsertRowid
    );
    insertHw.run(
      teacherId, 'BTHOA02', 'Bài tập chuyên đề Este - Phản ứng xà phòng hóa', 'Hóa Học',
      'Viết phương trình phản ứng và tính khối lượng xà phòng thu được ở câu 1 đến câu 5.',
      '', daysAgo(1), JSON.stringify([c2]), 'published', daysAgo(7)
    );
    const hw3 = Number(
      insertHw.run(
        teacherId, 'BTANH03', 'Viết đoạn văn Tiếng Anh 150 từ về Bảo vệ môi trường', 'Tiếng Anh',
        'Write a paragraph (150 words) about practical ways students can reduce plastic waste at school.',
        '', daysAgo(3), JSON.stringify([c1, c3]), 'published', daysAgo(10)
      ).lastInsertRowid
    );

    const insertHwSub = db.prepare(
      `INSERT INTO homework_submissions (homework_id, student_id, student_name, student_class, content, attachment_urls_json, status, score, teacher_comment, annotations_json, submitted_at, graded_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    insertHwSub.run(
      hw1, s2, 'Lê Bảo Ngọc', 'Lớp 12A1',
      'Em gửi bài làm:\nCâu 1: S = ∫(x^2 - 1)dx từ 1 đến 2 = 4/3.\nCâu 2: V = π ∫(sinx)^2 dx = π^2/2.',
      '[]', 'submitted', null, '', '[]', daysAgo(1), ''
    );
    insertHwSub.run(
      hw3, studentId, 'Trần Minh Khôi', 'Lớp 12A1',
      'Reducing plastic waste at school starts with simple daily habits. First, students should bring reusable water bottles and lunch boxes instead of single-use plastic bags. Second, schools can organize recycling clubs to sort paper and plastic bottles every Friday.',
      '[]', 'graded', 9.0, 'Ý tưởng rất tốt, ngữ pháp chuẩn xác, từ vựng phong phú!', '[]', daysAgo(4), daysAgo(3)
    );

    const insertAnn = db.prepare(
      `INSERT INTO announcements (teacher_id, class_id, title, content, category, author_id, author_name, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    insertAnn.run(
      teacherId, c1,
      'Lịch thi thử THPT Quốc Gia lần 1 - Môn Toán',
      'Các em lớp 12A1 lưu ý hoàn thành đề thi thử TOAN26 trong tuần này. Hệ thống có bật giám sát chuyển tab, các em nhớ làm bài nghiêm túc nhé!',
      'announcement', teacherId, 'Nguyễn Thị Minh Anh', daysAgo(1)
    );
    insertAnn.run(
      teacherId, c2,
      'Tổng hợp công thức Este - Lipit trọng tâm',
      'Cô đã mở bài tập BTHOA02 cho lớp HÓA 12K. Bạn nào nộp trễ vui lòng hoàn thành sớm trong hôm nay.',
      'announcement', teacherId, 'Nguyễn Thị Minh Anh', daysAgo(2)
    );
    insertAnn.run(
      teacherId, c1,
      'Hỏi đáp: Cách tính nhanh diện tích hình phẳng câu 7 đề TOAN26',
      'Em thưa cô, ở câu 7 mình có thể dùng tích phân trị tuyệt đối từ 0 đến 2 đúng không ạ?',
      'qa', studentId, 'Trần Minh Khôi', daysAgo(1)
    );
  }

  // Idempotent seed for Notifications (so existing DBs also get them)
  const notifCount = (db.prepare('SELECT COUNT(*) as cnt FROM notifications').get() as { cnt: number }).cnt;
  if (notifCount === 0) {
    const stu = db.prepare("SELECT id FROM users WHERE email = 'hocsinh@azota.vn'").get() as { id: number } | undefined;
    if (stu) {
      const insNotif = db.prepare(
        `INSERT INTO notifications (user_id, sender_name, category, message, class_name, link, is_read, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      );
      insNotif.run(stu.id, 'Nguyễn Thị Minh Anh', 'assignment', 'Nguyễn Thị Minh Anh đã giao đề thi TOAN26 cho bạn', 'Lớp 12A1', '/exam/TOAN26', 0, daysAgo(0));
      insNotif.run(stu.id, 'Nguyễn Thị Minh Anh', 'assignment', 'Nguyễn Thị Minh Anh đã giao đề PDF Vật Lý 12 (LY12PD)', 'Lớp 12A1', '/exam/LY12PD', 0, daysAgo(0));
      insNotif.run(stu.id, 'Nguyễn Thị Minh Anh', 'score', 'Cô đã chấm bài viết Tiếng Anh BTANH03 của bạn: 9.0 điểm', 'Lớp Tiếng Anh 12', '/student/assignments?status=done', 0, daysAgo(1));
      insNotif.run(stu.id, 'Nguyễn Thị Minh Anh', 'feed', 'Thông báo mới trên bảng tin lớp 12A1: Lịch thi thử THPT Quốc Gia', 'Lớp 12A1', '/student/feed', 1, daysAgo(2));
    }
  }

  // Idempotent seed for Calendar Events
  const calCount = (db.prepare('SELECT COUNT(*) as cnt FROM calendar_events').get() as { cnt: number }).cnt;
  if (calCount === 0) {
    const t = db.prepare("SELECT id FROM users WHERE email = 'giaovien@azota.vn' OR role = 'teacher' LIMIT 1").get() as { id: number } | undefined;
    const cls = db.prepare('SELECT id FROM classes LIMIT 1').get() as { id: number } | undefined;
    if (t) {
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, '0');
      const insEv = db.prepare(
        `INSERT INTO calendar_events (teacher_id, class_id, title, event_type, event_date, start_time, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      );
      insEv.run(t.id, cls?.id || null, 'Ôn tập Tích phân & Nguyên hàm', 'theory', `${y}-${m}-15`, '20:00', iso(now));
      insEv.run(t.id, cls?.id || null, 'Chữa đề thi thử THPT QG TOAN26', 'review', `${y}-${m}-20`, '20:30', iso(now));
      insEv.run(t.id, cls?.id || null, 'Live tổng ôn Dao động cơ Vật Lý', 'theory', `${y}-${m}-25`, '19:30', iso(now));
    }
  }
}
