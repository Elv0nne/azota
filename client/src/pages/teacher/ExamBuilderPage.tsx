import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Columns2,
  Database,
  Download,
  FileSpreadsheet,
  FileText,
  FileUp,
  Info,
  KeyRound,
  LayoutGrid,
  Plus,
  Save,
  Sparkles,
  UploadCloud,
  Wand2,
  X,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { api, isStaticMode } from '../../api';
import { QuestionDraft, QuestionEditor } from '../../components/QuestionEditor';

const TEMPLATES: Record<string, { label: string; text: string }> = {
  history12: {
    label: 'Mẫu Lịch Sử 12 (TN + Đúng/Sai a.b.c.d. + Bảng đáp án)',
    text: `B. BÀI TẬP TRẮC NGHIỆM
Câu 1. Một trong những nội dung thuận lợi của cách mạng Việt Nam từ sau tháng 4-1975 là
A. được sự lãnh đạo của Đảng.
B. Mỹ dỡ bỏ những cấm kinh tế.
C. Khơ-me đỏ nên nắm quyền.
D. Trung Quốc cải cách, mở cửa.

Câu 2. Chiến thắng nào của quân và dân ta năm 1954 buộc thực dân Pháp ký Hiệp định Giơ-ne-vơ?
A. Chiến dịch Việt Bắc 1947.
B. Chiến dịch Biên giới 1950.
C. Chiến dịch Điện Biên Phủ 1954.
D. Tổng tiến công Tết Mậu Thân 1968.

Câu 3. Tháng 3 năm 1988, Trung Quốc đã sử dụng lực lượng lớn tấn công vào đảo nào thuộc quần đảo Trường Sa?
A. Phú Lâm.
B. Gạc Ma.
C. Đá Bắc.
D. Hữu Nhật.

C. TRẮC NGHIỆM LỰA CHỌN ĐÚNG – SAI
Câu 1: Đọc đoạn tư liệu sau đây:
“Về mặt khó khăn, do thắng lợi nhanh chóng của quân và dân ta, ở miền Nam ngụy quân, ngụy quyền tan rã tại chỗ; một phần lớn đang được cải tạo, nhưng một phần nhỏ vẫn lén lút hoạt động phá hoại dưới nhiều hình thức...”
a. Sau năm 1975, đất nước Việt Nam gặp nhiều khó khăn và thử thách.
b. Sau năm 1975, thù trong giặc ngoài tăng cường các hoạt động phá hoại.
c. Sau năm 1975, đất nước sạch bóng kẻ thù, nhân dân phấn khởi sản xuất.
d. Sau năm 1975, các thế lực chống phá cách mạng đã gục ngã hoàn toàn.

-------HẾT-------
ĐÁP ÁN THAM KHẢO
PHẦN B. BÀI TẬP TRẮC NGHIỆM
Câu 1 | Câu 2 | Câu 3
A | C | B

PHẦN C. TRẮC NGHIỆM LỰA CHỌN ĐÚNG – SAI
Câu 1 | Đúng | Đúng | Sai | Sai`,
  },
  math: {
    label: 'Mẫu Toán KaTeX (* đánh dấu đáp án)',
    text: `Câu 1: Giá trị của $\\lim_{x \\to 2} (x^2 + 1)$ bằng:
A. 3
*B. 5
C. 4
D. 2
Lời giải: Thay trực tiếp $x = 2$ ta được $2^2 + 1 = 5$.

Câu 2: Cho hàm số $f(x) = x^2 - 4x + 3$. Xét tính đúng sai của các mệnh đề sau:
*a) Đạo hàm là $f'(x) = 2x - 4$.
b) Hàm số đạt cực đại tại $x = 2$.
*c) Giá trị nhỏ nhất của hàm số là $-1$.
*d) Đồ thị cắt trục hoành tại 2 điểm phân biệt.

Câu 3: Tính diện tích hình vuông có cạnh bằng $5\\text{ cm}$.
Đáp án: 25`,
  },
  trailingKey: {
    label: 'Mẫu Bảng đáp án cuối đề (1A 2B 3C)',
    text: `Câu 1. Thủ đô của Việt Nam là thành phố nào?
A. Hà Nội   B. Đà Nẵng   C. TP. Hồ Chí Minh   D. Hải Phòng

Câu 2. Sông nào dài nhất khu vực Đông Nam Á?
A. Sông Hồng   B. Sông Mê Kông   C. Sông Đồng Nai   D. Sông Tiền

-------HẾT-------
BẢNG ĐÁP ÁN
1A 2B`,
  },
};

export const ExamBuilderPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [tab, setTab] = useState<'import' | 'split' | 'pdf' | 'matrix'>('split');
  const [classes, setClasses] = useState<any[]>([]);
  const [bankQuestions, setBankQuestions] = useState<any[]>([]);
  const [showBankModal, setShowBankModal] = useState(false);

  // Exam Settings
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Lịch Sử');
  const [mode, setMode] = useState<'standard' | 'pdf'>('standard');
  const [pdfUrl, setPdfUrl] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [password, setPassword] = useState('');
  const [maxAttempts, setMaxAttempts] = useState(3);
  const [shuffleQuestions, setShuffleQuestions] = useState(true);
  const [shuffleOptions, setShuffleOptions] = useState(true);
  const [requireFullscreen, setRequireFullscreen] = useState(false);
  const [antiCheatEnabled, setAntiCheatEnabled] = useState(true);
  const [maxViolations, setMaxViolations] = useState(5);
  const [showScoreMode, setShowScoreMode] = useState('immediate');
  const [showAnswerMode, setShowAnswerMode] = useState('after_submit');
  const [accessMode, setAccessMode] = useState('all');
  const [selectedClasses, setSelectedClasses] = useState<number[]>([]);

  const [questions, setQuestions] = useState<QuestionDraft[]>([
    {
      type: 'mcq',
      content: '',
      options: [
        { id: 'A', text: '' },
        { id: 'B', text: '' },
        { id: 'C', text: '' },
        { id: 'D', text: '' },
      ],
      correctAnswer: 'A',
      explanation: '',
      points: 1,
    },
  ]);

  // Import & Split Editor State
  const [rawText, setRawText] = useState(TEMPLATES.history12.text);
  const [appendMode, setAppendMode] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importNotice, setImportNotice] = useState('');
  const [keyModalOpen, setKeyModalOpen] = useState(false);
  const [separateKeyText, setSeparateKeyText] = useState('');

  // PDF & Matrix State
  const [pdfBubbleCount, setPdfBubbleCount] = useState(10);
  const [matrixCounts, setMatrixCounts] = useState({ nb: 2, th: 2, vd: 1, vdc: 0 });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/classes').then((res) => setClasses(res.classes || []));
    api('/question-bank').then((res) => setBankQuestions(res.questions || []));

    if (isEdit && id) {
      api(`/exams/${id}`).then((res) => {
        const e = res.exam;
        setTitle(e.title);
        setSubject(e.subject);
        setMode(e.mode);
        setPdfUrl(e.pdf_url || '');
        setDurationMinutes(e.duration_minutes);
        setPassword(e.password || '');
        setMaxAttempts(e.max_attempts);
        setShuffleQuestions(Boolean(e.shuffle_questions));
        setShuffleOptions(Boolean(e.shuffle_options));
        setRequireFullscreen(Boolean(e.require_fullscreen));
        setAntiCheatEnabled(Boolean(e.anti_cheat_enabled));
        setMaxViolations(e.max_violations);
        setShowScoreMode(e.show_score_mode);
        setShowAnswerMode(e.show_answer_mode);
        setAccessMode(e.access_mode);
        setSelectedClasses(e.class_ids || []);
        setTab(e.mode === 'pdf' ? 'pdf' : 'split');
        if (res.questions?.length) {
          setQuestions(
            res.questions.map((q: any) => ({
              type: q.type,
              content: q.content,
              options: q.options,
              correctAnswer: q.correctAnswer,
              explanation: q.explanation || '',
              points: q.points,
            }))
          );
        }
      });
    }
  }, [id, isEdit]);

  const applyParsedQuestions = (parsed: QuestionDraft[], raw?: string) => {
    if (raw) setRawText(raw);
    if (!parsed || parsed.length === 0) {
      setError('Không nhận diện được câu hỏi nào. Hãy kiểm tra định dạng Câu 1: ... A. ... B. ...');
      return;
    }
    setError('');
    setMode('standard');
    setQuestions((prev) => (appendMode ? [...prev, ...parsed] : parsed));
    setImportNotice(`Đã nhận diện thành công ${parsed.length} câu hỏi kèm đáp án!`);
  };

  const handleParseText = async () => {
    setError('');
    const res = await api<{ questions: QuestionDraft[] }>('/exams/parse-text', {
      method: 'POST',
      body: JSON.stringify({ text: rawText }),
    });
    applyParsedQuestions(res.questions || []);
  };

  const handleAutoRenumber = () => {
    let idx = 1;
    const fixed = rawText.replace(/^(?:Câu|Bài|Question)\s*\d+\s*([:.)])/gim, () => `Câu ${idx++}$1`);
    setRawText(fixed);
  };

  const handleFileUpload = async (file: File) => {
    setError('');
    setImportNotice('');
    setImporting(true);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      const fd = new FormData();
      fd.append('file', file);

      if (ext === 'docx') {
        const res = await api<{ rawText: string; questions: QuestionDraft[] }>('/exams/parse-docx', {
          method: 'POST',
          body: fd,
        });
        applyParsedQuestions(res.questions, res.rawText);
        if (!title) setTitle(file.name.replace(/\.[^/.]+$/, ''));
        setTab('split');
      } else if (ext === 'pdf') {
        const res = await api<{ rawText: string; questions: QuestionDraft[] }>('/exams/parse-pdf-questions', {
          method: 'POST',
          body: fd,
        });
        applyParsedQuestions(res.questions, res.rawText);
        if (!title) setTitle(file.name.replace(/\.[^/.]+$/, ''));
        setTab('split');
      } else if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') {
        const res = await api<{ questions: QuestionDraft[] }>('/exams/parse-excel', {
          method: 'POST',
          body: fd,
        });
        applyParsedQuestions(res.questions);
        if (!title) setTitle(file.name.replace(/\.[^/.]+$/, ''));
        setTab('split');
      } else if (ext === 'txt') {
        const txt = await file.text();
        const res = await api<{ questions: QuestionDraft[] }>('/exams/parse-text', {
          method: 'POST',
          body: JSON.stringify({ text: txt }),
        });
        applyParsedQuestions(res.questions, txt);
        if (!title) setTitle(file.name.replace(/\.[^/.]+$/, ''));
        setTab('split');
      } else {
        setError('Chỉ hỗ trợ file .docx, .pdf, .xlsx, .xls, .csv hoặc .txt');
      }
    } catch (err: any) {
      setError(err.message || 'Lỗi khi đọc file đề thi');
    } finally {
      setImporting(false);
    }
  };

  const handleApplySeparateKeys = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!separateKeyText.trim()) return;
    const res = await api<{ questions: QuestionDraft[] }>('/exams/apply-answer-key', {
      method: 'POST',
      body: JSON.stringify({ questions, answerKeyText: separateKeyText }),
    });
    setQuestions(res.questions || questions);
    setKeyModalOpen(false);
    setSeparateKeyText('');
    setImportNotice('Đã ghép bảng đáp án vào danh sách câu hỏi thành công!');
  };

  const handleMatrixGenerate = async () => {
    setError('');
    const res = await api<{ questions: QuestionDraft[] }>('/exams/matrix-generate', {
      method: 'POST',
      body: JSON.stringify({ subject, counts: matrixCounts }),
    });
    if (!res.questions?.length) {
      setError('Ngân hàng chưa có đủ câu hỏi cho môn học này.');
      return;
    }
    setQuestions(res.questions);
    setMode('standard');
    setImportNotice(`Đã sinh ${res.questions.length} câu hỏi từ Ma trận ngân hàng!`);
    setTab('split');
  };

  const handleUploadPdfViewer = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    const res = await api<{ pdfUrl: string }>('/exams/upload-pdf', { method: 'POST', body: fd });
    setPdfUrl(res.pdfUrl);
    setMode('pdf');
    generatePdfBubbles(pdfBubbleCount);
  };

  const generatePdfBubbles = (count: number) => {
    const arr: QuestionDraft[] = [];
    for (let i = 0; i < count; i++) {
      const existing = questions[i];
      arr.push({
        type: 'mcq',
        content: `Câu ${i + 1} (Theo đề PDF)`,
        options: [
          { id: 'A', text: 'A' },
          { id: 'B', text: 'B' },
          { id: 'C', text: 'C' },
          { id: 'D', text: 'D' },
        ],
        correctAnswer: existing?.correctAnswer || 'A',
        explanation: existing?.explanation || '',
        points: 1,
      });
    }
    setQuestions(arr);
  };

  const handleAddBlankQuestion = () => {
    setQuestions((prev) => [
      ...prev,
      {
        type: 'mcq',
        content: '',
        options: [
          { id: 'A', text: '' },
          { id: 'B', text: '' },
          { id: 'C', text: '' },
          { id: 'D', text: '' },
        ],
        correctAnswer: 'A',
        explanation: '',
        points: 1,
      },
    ]);
  };

  const handlePickFromBank = (q: any) => {
    setQuestions((prev) => [
      ...prev,
      {
        type: q.type,
        content: q.content,
        options: q.options || [],
        correctAnswer: q.correctAnswer,
        explanation: q.explanation || '',
        points: q.points || 1,
      },
    ]);
  };

  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!title.trim()) {
      setError('Vui lòng nhập tên đề thi.');
      return;
    }
    if (questions.length === 0) {
      setError('Đề thi cần có ít nhất 1 câu hỏi.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title,
        subject,
        mode,
        pdf_url: pdfUrl,
        status: 'published',
        duration_minutes: durationMinutes,
        password,
        max_attempts: maxAttempts,
        shuffle_questions: shuffleQuestions,
        shuffle_options: shuffleOptions,
        require_fullscreen: requireFullscreen,
        anti_cheat_enabled: antiCheatEnabled,
        max_violations: maxViolations,
        show_score_mode: showScoreMode,
        show_answer_mode: showAnswerMode,
        access_mode: accessMode,
        class_ids: selectedClasses,
        questions,
      };
      if (isEdit && id) {
        await api(`/exams/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await api('/exams', { method: 'POST', body: JSON.stringify(payload) });
      }
      navigate('/teacher/exams');
    } catch (err: any) {
      setError(err.message || 'Không thể lưu đề thi');
    } finally {
      setSaving(false);
    }
  };

  // Summary counts for Azota "Thông tin đề"
  const countMcq = questions.filter((q) => q.type === 'mcq' || q.type === 'multi').length;
  const countTf = questions.filter((q) => q.type === 'tf').length;
  const countShort = questions.filter((q) => q.type === 'short').length;
  const countEssay = questions.filter((q) => q.type === 'essay').length;

  return (
    <form onSubmit={handleSaveExam} className="space-y-5 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#101828]">
            {isEdit ? 'Chỉnh sửa Đề thi' : 'Tạo Đề thi mới (Chuẩn Azota Editor)'}
          </h2>
          <p className="text-xs text-[#667085] mt-0.5">
            Nhập trực tiếp từ Word (.docx), PDF, Excel (.xlsx), soạn thảo 2 cột hoặc sinh từ Ma trận Ngân hàng
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1e3faf] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1a3695] shadow-sm disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Đang xuất bản...' : 'Lưu & Xuất bản đề thi'}
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-[#fef3f2] border border-[#fecdca] px-4 py-3 text-sm text-[#d92d20]">
          {error}
        </div>
      )}
      {importNotice && (
        <div className="rounded-xl bg-[#ecfdf3] border border-[#abefc6] px-4 py-3 text-xs font-bold text-[#067647] flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" /> {importNotice}
          </span>
          <button type="button" onClick={() => setImportNotice('')} className="underline">
            Đóng
          </button>
        </div>
      )}

      {/* 4 Azota Creation Mode Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setTab('import');
            setMode('standard');
          }}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold border transition ${
            tab === 'import'
              ? 'bg-[#1e3faf] text-white border-[#1e3faf]'
              : 'bg-white text-[#344054] border-[#eaecf0]'
          }`}
        >
          <UploadCloud className="h-4 w-4" />
          1. Tải file Word / PDF / Excel
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('split');
            setMode('standard');
          }}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold border transition ${
            tab === 'split'
              ? 'bg-[#1e3faf] text-white border-[#1e3faf]'
              : 'bg-white text-[#344054] border-[#eaecf0]'
          }`}
        >
          <Columns2 className="h-4 w-4" />
          2. Trình soạn thảo 2 cột Azota ({questions.length} câu)
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('pdf');
            setMode('pdf');
          }}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold border transition ${
            tab === 'pdf'
              ? 'bg-[#1e3faf] text-white border-[#1e3faf]'
              : 'bg-white text-[#344054] border-[#eaecf0]'
          }`}
        >
          <FileUp className="h-4 w-4" />
          3. Đề PDF + Phiếu tô đáp án
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('matrix');
            setMode('standard');
          }}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold border transition ${
            tab === 'matrix'
              ? 'bg-[#1e3faf] text-white border-[#1e3faf]'
              : 'bg-white text-[#344054] border-[#eaecf0]'
          }`}
        >
          <LayoutGrid className="h-4 w-4" />
          4. Ma trận & Ngân hàng câu hỏi
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Main Builder Area (9 cols on xl) */}
        <div className="xl:col-span-9 space-y-5">
          {tab === 'import' && (
            <div className="rounded-2xl bg-white border border-[#eaecf0] p-6 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-[#101828]">
                    Nhập đề thi & đáp án từ Word, PDF hoặc Excel
                  </h3>
                  <p className="text-xs text-[#667085] mt-0.5">
                    Tự động nhận diện Trắc nghiệm (A/B/C/D), Đúng/Sai 4 ý (a.b.c.d. hoặc a)b)c)d)), và Bảng Đáp Án cuối đề!
                  </p>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#344054]">
                  <input
                    type="checkbox"
                    checked={appendMode}
                    onChange={(e) => setAppendMode(e.target.checked)}
                    className="accent-[#1e3faf]"
                  />
                  Chèn thêm vào đề hiện tại (thay vì thay thế)
                </label>
              </div>

              {/* Drag and drop zone */}
              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const f = e.dataTransfer.files?.[0];
                  if (f) handleFileUpload(f);
                }}
                className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#8ea4e1] bg-[#f5f7ff] p-10 cursor-pointer hover:bg-[#eef0fb] transition text-center"
              >
                <UploadCloud className="h-12 w-12 text-[#1e3faf] mb-3" />
                <div className="text-sm font-extrabold text-[#101828]">
                  {importing ? 'Đang bóc tách câu hỏi & đáp án...' : 'Kéo thả file vào đây hoặc bấm để chọn tệp'}
                </div>
                <div className="text-xs text-[#667085] mt-1">
                  Hỗ trợ: <strong>.docx</strong> (Word), <strong>.pdf</strong>, <strong>.xlsx / .xls / .csv</strong> (Excel), <strong>.txt</strong>
                </div>
                <input
                  type="file"
                  accept=".docx,.pdf,.xlsx,.xls,.csv,.txt"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFileUpload(f);
                  }}
                />
              </label>

              {/* Sample Downloads */}
              <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#f2f4f7]">
                <span className="text-xs font-bold text-[#475467]">Tải file mẫu chuẩn Azota:</span>
                <button
                  type="button"
                  onClick={() => {
                    if (!isStaticMode()) {
                      window.open('/api/exams/sample-template/txt', '_blank');
                      return;
                    }
                    const blob = new Blob([TEMPLATES.history12.text], { type: 'text/plain;charset=utf-8' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'mau_de_azota.txt';
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#d0d5dd] bg-white px-3 py-1.5 text-xs font-bold text-[#1e3faf] hover:bg-[#f9fafb]"
                >
                  <Download className="h-3.5 w-3.5" /> Đề mẫu Word/Text (.txt)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!isStaticMode()) {
                      window.open('/api/exams/sample-template/excel', '_blank');
                      return;
                    }
                    const ws = XLSX.utils.json_to_sheet([
                      { 'Nội dung': 'Chiến thắng Điện Biên Phủ năm nào?', 'Loại': 'mcq', A: '1945', B: '1954', C: '1968', D: '1975', 'Đáp án đúng': 'B', 'Lời giải': '7/5/1954', 'Điểm': 1 },
                    ]);
                    const wb = XLSX.utils.book_new();
                    XLSX.utils.book_append_sheet(wb, ws, 'DeMauAzota');
                    XLSX.writeFile(wb, 'mau_de_azota.xlsx');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#d0d5dd] bg-white px-3 py-1.5 text-xs font-bold text-[#067647] hover:bg-[#f9fafb]"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" /> File Excel mẫu (.xlsx)
                </button>
              </div>
            </div>
          )}

          {tab === 'split' && (
            <div className="space-y-4">
              {/* Azota Editor Toolbar */}
              <div className="rounded-2xl bg-white border border-[#eaecf0] p-3.5 shadow-sm flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#f5f7ff] px-3 py-1.5 text-xs font-bold text-[#1e3faf]">
                    <Info className="h-3.5 w-3.5" />
                    Tổng: {questions.length} câu ({countMcq} TN • {countTf} Đ/S • {countShort} TLN • {countEssay} TL)
                  </span>

                  <select
                    defaultValue=""
                    onChange={(e) => {
                      const tpl = TEMPLATES[e.target.value];
                      if (tpl) setRawText(tpl.text);
                    }}
                    className="rounded-xl border border-[#d0d5dd] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#344054]"
                  >
                    <option value="" disabled>
                      Chọn đề mẫu Azota...
                    </option>
                    {Object.entries(TEMPLATES).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#d0d5dd] px-3 py-1.5 text-xs font-bold text-[#344054] hover:bg-[#f9fafb]">
                    <FileUp className="h-3.5 w-3.5 text-[#1e3faf]" />
                    Nạp file Word/PDF/Excel
                    <input
                      type="file"
                      accept=".docx,.pdf,.xlsx,.xls,.csv,.txt"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleFileUpload(f);
                      }}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => setKeyModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#fff4e5] border border-[#fedf89] px-3 py-1.5 text-xs font-bold text-[#b54708]"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    Nhập bảng đáp án riêng
                  </button>

                  <button
                    type="button"
                    onClick={handleAutoRenumber}
                    className="rounded-xl border border-[#d0d5dd] px-3 py-1.5 text-xs font-bold text-[#344054] hover:bg-[#f9fafb]"
                  >
                    Sửa STT câu
                  </button>
                </div>
              </div>

              {/* Azota 2-Column Split Editor (Left Syntax Editor / Right Live Question Cards) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Left Pane: Text/Syntax Input */}
                <div className="rounded-2xl bg-white border border-[#eaecf0] p-4 shadow-sm flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-extrabold uppercase text-[#1e3faf]">
                      Vùng nhập nhanh nội dung đề (Copy-Paste từ Word)
                    </div>
                    <button
                      type="button"
                      onClick={handleParseText}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#1e3faf] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#1a3695]"
                    >
                      <Wand2 className="h-3.5 w-3.5" />
                      Phân tích ngay →
                    </button>
                  </div>
                  <textarea
                    rows={22}
                    value={rawText}
                    onChange={(e) => setRawText(e.target.value)}
                    placeholder="Dán nội dung đề thi từ Word/PDF vào đây..."
                    className="w-full flex-1 rounded-xl border border-[#d0d5dd] p-3 text-xs font-mono leading-relaxed focus:border-[#1e3faf] focus:outline-none"
                  />
                </div>

                {/* Right Pane: Live Preview & Editable Cards */}
                <div className="space-y-3 max-h-[680px] overflow-y-auto pr-1">
                  <div className="flex items-center justify-between bg-white rounded-2xl border border-[#eaecf0] px-4 py-2.5 sticky top-0 z-10">
                    <span className="text-xs font-extrabold text-[#101828]">
                      Xem trước & Chỉnh sửa ({questions.length} câu)
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setShowBankModal(true)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#eef0fb] px-2.5 py-1 text-[11px] font-bold text-[#1e3faf]"
                      >
                        <Database className="h-3 w-3" /> + Ngân hàng
                      </button>
                      <button
                        type="button"
                        onClick={handleAddBlankQuestion}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#1e3faf] px-2.5 py-1 text-[11px] font-bold text-white"
                      >
                        <Plus className="h-3 w-3" /> + Câu mới
                      </button>
                    </div>
                  </div>

                  {questions.map((q, idx) => (
                    <QuestionEditor
                      key={idx}
                      index={idx}
                      question={q}
                      onChange={(updated) => {
                        const next = [...questions];
                        next[idx] = updated;
                        setQuestions(next);
                      }}
                      onRemove={
                        questions.length > 1
                          ? () => setQuestions((prev) => prev.filter((_, i) => i !== idx))
                          : undefined
                      }
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'pdf' && (
            <div className="rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-[#101828]">Cấu hình Đề thi PDF (Chia đôi màn hình)</h3>
                  <p className="text-xs text-[#667085]">Học sinh xem đề PDF bên trái và tô đáp án nhanh ở cột bên phải</p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#1e3faf] px-3.5 py-2 text-xs font-bold text-white">
                  <FileUp className="h-4 w-4" />
                  Tải lên file PDF
                  <input type="file" accept=".pdf" className="hidden" onChange={handleUploadPdfViewer} />
                </label>
              </div>

              {pdfUrl && (
                <div className="rounded-xl bg-[#ecfdf3] border border-[#abefc6] px-3 py-2 text-xs font-semibold text-[#067647]">
                  Đã gắn file PDF: {pdfUrl}
                </div>
              )}

              <div className="flex items-center gap-3">
                <label className="text-xs font-bold text-[#344054]">Số câu hỏi trên phiếu tô:</label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={pdfBubbleCount}
                  onChange={(e) => setPdfBubbleCount(Number(e.target.value) || 10)}
                  className="w-20 rounded-xl border border-[#d0d5dd] px-3 py-1.5 text-sm font-bold"
                />
                <button
                  type="button"
                  onClick={() => generatePdfBubbles(pdfBubbleCount)}
                  className="rounded-xl bg-[#eef0fb] px-3.5 py-1.5 text-xs font-bold text-[#1e3faf]"
                >
                  Tạo lưới đáp án
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5 pt-2">
                {questions.map((q, idx) => (
                  <div key={idx} className="rounded-xl border border-[#eaecf0] p-2.5 bg-[#f9fafb]">
                    <div className="text-xs font-bold text-[#101828] mb-1.5">Câu {idx + 1}</div>
                    <div className="flex gap-1">
                      {['A', 'B', 'C', 'D'].map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            const next = [...questions];
                            next[idx] = { ...q, correctAnswer: opt };
                            setQuestions(next);
                          }}
                          className={`flex-1 rounded-lg py-1 text-xs font-bold ${
                            q.correctAnswer === opt
                              ? 'bg-[#1e3faf] text-white'
                              : 'bg-white border border-[#d0d5dd] text-[#475467]'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'matrix' && (
            <div className="rounded-2xl bg-white border border-[#eaecf0] p-6 shadow-sm space-y-5">
              <div>
                <h3 className="text-base font-extrabold text-[#101828]">Tạo đề từ Ma trận Ngân hàng câu hỏi</h3>
                <p className="text-xs text-[#667085] mt-0.5">
                  Chọn số lượng câu hỏi theo mức độ nhận thức (Nhận biết, Thông hiểu, Vận dụng, Vận dụng cao)
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { key: 'nb', label: 'Nhận biết' },
                  { key: 'th', label: 'Thông hiểu' },
                  { key: 'vd', label: 'Vận dụng' },
                  { key: 'vdc', label: 'Vận dụng cao' },
                ].map((d) => (
                  <div key={d.key} className="rounded-xl border border-[#eaecf0] p-3 bg-[#f9fafb]">
                    <label className="block text-xs font-bold text-[#344054] mb-1">{d.label}</label>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      value={(matrixCounts as any)[d.key]}
                      onChange={(e) =>
                        setMatrixCounts({ ...matrixCounts, [d.key]: Number(e.target.value) || 0 })
                      }
                      className="w-full rounded-lg border border-[#d0d5dd] bg-white px-2.5 py-1.5 text-sm font-extrabold"
                    />
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleMatrixGenerate}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1e3faf] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1a3695]"
                >
                  <Sparkles className="h-4 w-4" />
                  Sinh đề từ Ma trận
                </button>
                <button
                  type="button"
                  onClick={() => setShowBankModal(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#d0d5dd] bg-white px-4 py-2.5 text-xs font-bold text-[#344054]"
                >
                  <FileText className="h-4 w-4 text-[#1e3faf]" />
                  Chọn thủ công từng câu ({bankQuestions.length} câu sẵn có)
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Azota Exam Configuration Panel (3 cols on xl) */}
        <div className="xl:col-span-3 space-y-4">
          <div className="rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm space-y-4 sticky top-20">
            <h3 className="text-sm font-extrabold text-[#101828] border-b border-[#f2f4f7] pb-2.5">
              Cấu hình đề thi Azota
            </h3>

            <div>
              <label className="block text-xs font-bold text-[#344054] mb-1">Tên đề thi *</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Kiểm tra Lịch Sử 12"
                className="w-full rounded-xl border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1e3faf] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1">Môn học</label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-xl border border-[#d0d5dd] px-2 py-2 text-xs font-semibold"
                >
                  <option value="Toán học">Toán học</option>
                  <option value="Vật Lý">Vật Lý</option>
                  <option value="Hóa Học">Hóa Học</option>
                  <option value="Tiếng Anh">Tiếng Anh</option>
                  <option value="Lịch Sử">Lịch Sử</option>
                  <option value="Ngữ Văn">Ngữ Văn</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1">Thời gian (phút)</label>
                <input
                  type="number"
                  min={1}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value) || 45)}
                  className="w-full rounded-xl border border-[#d0d5dd] px-3 py-2 text-sm font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1">Mật khẩu đề</label>
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Không đặt"
                  className="w-full rounded-xl border border-[#d0d5dd] px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1">Số lượt thi</label>
                <input
                  type="number"
                  min={1}
                  value={maxAttempts}
                  onChange={(e) => setMaxAttempts(Number(e.target.value) || 1)}
                  className="w-full rounded-xl border border-[#d0d5dd] px-2.5 py-1.5 text-xs font-bold"
                />
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#f2f4f7]">
              <label className="flex items-center justify-between text-xs font-semibold text-[#344054]">
                <span>Đảo thứ tự câu hỏi</span>
                <input
                  type="checkbox"
                  checked={shuffleQuestions}
                  onChange={(e) => setShuffleQuestions(e.target.checked)}
                  className="h-4 w-4 accent-[#1e3faf]"
                />
              </label>
              <label className="flex items-center justify-between text-xs font-semibold text-[#344054]">
                <span>Đảo đáp án A/B/C/D</span>
                <input
                  type="checkbox"
                  checked={shuffleOptions}
                  onChange={(e) => setShuffleOptions(e.target.checked)}
                  className="h-4 w-4 accent-[#1e3faf]"
                />
              </label>
              <label className="flex items-center justify-between text-xs font-semibold text-[#344054]">
                <span>Bắt buộc Toàn màn hình</span>
                <input
                  type="checkbox"
                  checked={requireFullscreen}
                  onChange={(e) => setRequireFullscreen(e.target.checked)}
                  className="h-4 w-4 accent-[#1e3faf]"
                />
              </label>
              <label className="flex items-center justify-between text-xs font-semibold text-[#344054]">
                <span>Chống gian lận (Tab)</span>
                <input
                  type="checkbox"
                  checked={antiCheatEnabled}
                  onChange={(e) => setAntiCheatEnabled(e.target.checked)}
                  className="h-4 w-4 accent-[#1e3faf]"
                />
              </label>
              {antiCheatEnabled && (
                <div className="flex items-center justify-between text-xs text-[#475467]">
                  <span>Vi phạm tối đa:</span>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={maxViolations}
                    onChange={(e) => setMaxViolations(Number(e.target.value) || 5)}
                    className="w-16 rounded-lg border border-[#d0d5dd] px-2 py-1 text-xs font-bold"
                  />
                </div>
              )}
            </div>

            <div className="space-y-2 pt-2 border-t border-[#f2f4f7]">
              <label className="block text-xs font-bold text-[#344054]">Cho xem điểm</label>
              <select
                value={showScoreMode}
                onChange={(e) => setShowScoreMode(e.target.value)}
                className="w-full rounded-xl border border-[#d0d5dd] px-2.5 py-1.5 text-xs"
              >
                <option value="immediate">Ngay sau khi nộp bài</option>
                <option value="never">Không hiển thị điểm</option>
              </select>

              <label className="block text-xs font-bold text-[#344054] mt-2">Cho xem đáp án</label>
              <select
                value={showAnswerMode}
                onChange={(e) => setShowAnswerMode(e.target.value)}
                className="w-full rounded-xl border border-[#d0d5dd] px-2.5 py-1.5 text-xs"
              >
                <option value="after_submit">Ngay sau khi nộp bài</option>
                <option value="never">Không cho xem đáp án</option>
              </select>
            </div>

            <div className="space-y-2 pt-2 border-t border-[#f2f4f7]">
              <label className="block text-xs font-bold text-[#344054]">Đối tượng giao đề</label>
              <select
                value={accessMode}
                onChange={(e) => setAccessMode(e.target.value)}
                className="w-full rounded-xl border border-[#d0d5dd] px-2.5 py-1.5 text-xs"
              >
                <option value="all">Tất cả mọi người</option>
                <option value="class">Chỉ các lớp được chọn</option>
              </select>
              {accessMode === 'class' && (
                <div className="space-y-1 max-h-32 overflow-y-auto pt-1">
                  {classes.map((c) => (
                    <label key={c.id} className="flex items-center gap-2 text-xs text-[#344054]">
                      <input
                        type="checkbox"
                        checked={selectedClasses.includes(c.id)}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedClasses([...selectedClasses, c.id]);
                          else setSelectedClasses(selectedClasses.filter((idVal) => idVal !== c.id));
                        }}
                      />
                      {c.name}
                    </label>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Modal Nhập bảng đáp án riêng */}
      {keyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#101828]">Nhập nhanh Bảng đáp án</h3>
              <button type="button" onClick={() => setKeyModalOpen(false)}>
                <X className="h-5 w-5 text-[#667085]" />
              </button>
            </div>
            <p className="text-xs text-[#667085]">
              Dán bảng đáp án dạng <code>1A 2B 3C</code>, bảng copy từ Word, hoặc Đúng/Sai dạng <code>Câu 1 | Đúng | Đúng | Sai | Sai</code>.
            </p>
            <textarea
              rows={8}
              value={separateKeyText}
              onChange={(e) => setSeparateKeyText(e.target.value)}
              placeholder="1A 2B 3C 4D&#10;PHẦN C. ĐÚNG - SAI&#10;Câu 1 | Đúng | Đúng | Sai | Sai"
              className="w-full rounded-xl border border-[#d0d5dd] p-3 text-xs font-mono"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setKeyModalOpen(false)}
                className="rounded-xl border border-[#d0d5dd] px-4 py-2 text-xs font-semibold"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleApplySeparateKeys}
                className="rounded-xl bg-[#1e3faf] px-5 py-2 text-xs font-bold text-white"
              >
                Ghép vào đề thi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Question Bank Picker Modal */}
      {showBankModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-[#eaecf0]">
              <h3 className="text-base font-extrabold text-[#101828]">Chọn câu hỏi từ Ngân hàng</h3>
              <button
                type="button"
                onClick={() => setShowBankModal(false)}
                className="text-xs font-bold text-[#1e3faf]"
              >
                Đóng
              </button>
            </div>
            <div className="mt-3 flex-1 overflow-y-auto space-y-2">
              {bankQuestions.map((bq) => (
                <div
                  key={bq.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[#eaecf0] p-3"
                >
                  <div>
                    <div className="flex items-center gap-2 text-[11px] font-bold text-[#1e3faf]">
                      <span>{bq.subject}</span>
                      <span>• {bq.type.toUpperCase()}</span>
                      <span>• {bq.points} đ</span>
                    </div>
                    <p className="text-xs text-[#101828] mt-1 line-clamp-2">{bq.content}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      handlePickFromBank(bq);
                      setTab('split');
                    }}
                    className="shrink-0 rounded-lg bg-[#eef0fb] px-3 py-1.5 text-xs font-bold text-[#1e3faf] hover:bg-[#dbe3f6]"
                  >
                    + Thêm
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </form>
  );
};
