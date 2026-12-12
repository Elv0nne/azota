import React, { useEffect, useState } from 'react';
import { FileUp, Plus, Search, Trash2, UploadCloud, X } from 'lucide-react';
import { api } from '../../api';
import { MathText } from '../../components/MathText';
import { QuestionDraft, QuestionEditor } from '../../components/QuestionEditor';

export const QuestionBankPage: React.FC = () => {
  const [questions, setQuestions] = useState<any[]>([]);
  const [subject, setSubject] = useState('all');
  const [difficulty, setDifficulty] = useState('all');
  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importMeta, setImportMeta] = useState({ subject: 'Lịch Sử', topic: 'Nhập từ file', difficulty: 'th' });
  const [importMsg, setImportMsg] = useState('');

  const [newMeta, setNewMeta] = useState({ subject: 'Toán học', topic: 'Tổng hợp', difficulty: 'nb' });
  const [draft, setDraft] = useState<QuestionDraft>({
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
  });

  const load = async () => {
    const qs = new URLSearchParams({ subject, difficulty, search }).toString();
    const res = await api(`/question-bank?${qs}`);
    setQuestions(res.questions || []);
  };

  useEffect(() => {
    load();
  }, [subject, difficulty, search]);

  const handleSaveNew = async (e: React.FormEvent) => {
    e.preventDefault();
    await api('/question-bank', {
      method: 'POST',
      body: JSON.stringify({ ...newMeta, ...draft }),
    });
    setCreateOpen(false);
    load();
  };

  const handleImportFile = async (file: File) => {
    setImportMsg('Đang bóc tách và lưu vào ngân hàng...');
    const fd = new FormData();
    fd.append('file', file);
    fd.append('subject', importMeta.subject);
    fd.append('topic', importMeta.topic);
    fd.append('difficulty', importMeta.difficulty);
    try {
      const res = await api<{ imported: number }>('/question-bank/import-file', {
        method: 'POST',
        body: fd,
      });
      setImportMsg(`Đã nhập thành công ${res.imported} câu hỏi vào Ngân hàng!`);
      load();
    } catch (err: any) {
      setImportMsg(err.message || 'Lỗi nhập file');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Xóa câu hỏi này khỏi ngân hàng?')) return;
    await api(`/question-bank/${id}`, { method: 'DELETE' });
    load();
  };

  const diffLabels: Record<string, string> = {
    nb: 'Nhận biết',
    th: 'Thông hiểu',
    vd: 'Vận dụng',
    vdc: 'Vận dụng cao',
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#101828]">Ngân hàng câu hỏi</h2>
          <p className="text-xs text-[#667085] mt-0.5">
            Kho câu hỏi chuẩn hóa theo Môn học, Chuyên đề và Mức độ nhận thức ({questions.length} câu)
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              setImportMsg('');
              setImportOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#eef0fb] px-4 py-2 text-sm font-bold text-[#1e3faf] hover:bg-[#dbe3f6]"
          >
            <FileUp className="h-4 w-4" />
            Nhập từ Word / PDF / Excel
          </button>
          <button
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1e3faf] px-4 py-2 text-sm font-bold text-white"
          >
            <Plus className="h-4 w-4" />
            Thêm câu hỏi
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl bg-white border border-[#eaecf0] p-4 shadow-sm flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="h-4 w-4 text-[#98a2b3] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm nội dung câu hỏi hoặc chuyên đề..."
            className="w-full rounded-xl border border-[#d0d5dd] pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <select
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="rounded-xl border border-[#d0d5dd] px-3 py-2 text-xs font-bold"
        >
          <option value="all">Tất cả môn</option>
          <option value="Toán học">Toán học</option>
          <option value="Vật Lý">Vật Lý</option>
          <option value="Hóa Học">Hóa Học</option>
          <option value="Tiếng Anh">Tiếng Anh</option>
          <option value="Lịch Sử">Lịch Sử</option>
        </select>
        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="rounded-xl border border-[#d0d5dd] px-3 py-2 text-xs font-bold"
        >
          <option value="all">Tất cả mức độ</option>
          <option value="nb">Nhận biết</option>
          <option value="th">Thông hiểu</option>
          <option value="vd">Vận dụng</option>
          <option value="vdc">Vận dụng cao</option>
        </select>
      </div>

      {/* Question Cards */}
      <div className="space-y-3">
        {questions.map((q, idx) => (
          <div key={q.id} className="rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#f2f4f7]">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                <span className="rounded-lg bg-[#eef0fb] px-2.5 py-0.5 text-[#1e3faf]">#{idx + 1}</span>
                <span className="text-[#101828]">{q.subject}</span>
                <span className="text-[#667085]">• {q.topic}</span>
                <span className="rounded-full bg-[#ecfdf3] px-2 py-0.5 text-[11px] text-[#067647]">
                  {diffLabels[q.difficulty] || q.difficulty}
                </span>
                <span className="rounded-full bg-[#f4f6fb] px-2 py-0.5 text-[11px] text-[#475467]">
                  {q.type.toUpperCase()}
                </span>
              </div>
              <button
                onClick={() => handleDelete(q.id)}
                className="rounded-lg p-1 text-[#d92d20] hover:bg-[#fef3f2]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 text-sm text-[#101828]">
              <MathText text={q.content} />
            </div>
            {q.options?.length > 0 && (
              <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-[#475467]">
                {q.options.map((o: any) => (
                  <div key={o.id} className="rounded-lg bg-[#f9fafb] px-2.5 py-1.5">
                    <strong>{o.id}.</strong> <MathText text={o.text} />
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Modal Nhập câu hỏi từ file Word / PDF / Excel */}
      {importOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#101828]">Nhập câu hỏi vào Ngân hàng từ File</h3>
              <button onClick={() => setImportOpen(false)}>
                <X className="h-5 w-5 text-[#667085]" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <select
                value={importMeta.subject}
                onChange={(e) => setImportMeta({ ...importMeta, subject: e.target.value })}
                className="rounded-xl border border-[#d0d5dd] px-2.5 py-2 text-xs font-bold"
              >
                <option value="Toán học">Toán học</option>
                <option value="Vật Lý">Vật Lý</option>
                <option value="Hóa Học">Hóa Học</option>
                <option value="Tiếng Anh">Tiếng Anh</option>
                <option value="Lịch Sử">Lịch Sử</option>
              </select>
              <input
                value={importMeta.topic}
                onChange={(e) => setImportMeta({ ...importMeta, topic: e.target.value })}
                placeholder="Chuyên đề..."
                className="rounded-xl border border-[#d0d5dd] px-2.5 py-2 text-xs"
              />
              <select
                value={importMeta.difficulty}
                onChange={(e) => setImportMeta({ ...importMeta, difficulty: e.target.value })}
                className="rounded-xl border border-[#d0d5dd] px-2.5 py-2 text-xs font-bold"
              >
                <option value="nb">Nhận biết</option>
                <option value="th">Thông hiểu</option>
                <option value="vd">Vận dụng</option>
                <option value="vdc">Vận dụng cao</option>
              </select>
            </div>

            <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#8ea4e1] bg-[#f5f7ff] p-8 cursor-pointer hover:bg-[#eef0fb] text-center">
              <UploadCloud className="h-10 w-10 text-[#1e3faf] mb-2" />
              <div className="text-xs font-bold text-[#101828]">Chọn file .docx, .pdf, .xlsx hoặc .txt</div>
              <input
                type="file"
                accept=".docx,.pdf,.xlsx,.xls,.csv,.txt"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleImportFile(f);
                }}
              />
            </label>

            {importMsg && <p className="text-xs font-bold text-[#1e3faf]">{importMsg}</p>}
          </div>
        </div>
      )}

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-extrabold text-[#101828]">Thêm câu hỏi vào Ngân hàng</h3>
              <button onClick={() => setCreateOpen(false)}>
                <X className="h-5 w-5 text-[#667085]" />
              </button>
            </div>
            <form onSubmit={handleSaveNew} className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <select
                  value={newMeta.subject}
                  onChange={(e) => setNewMeta({ ...newMeta, subject: e.target.value })}
                  className="rounded-xl border border-[#d0d5dd] px-3 py-2 text-xs font-bold"
                >
                  <option value="Toán học">Toán học</option>
                  <option value="Vật Lý">Vật Lý</option>
                  <option value="Hóa Học">Hóa Học</option>
                  <option value="Tiếng Anh">Tiếng Anh</option>
                  <option value="Lịch Sử">Lịch Sử</option>
                </select>
                <input
                  value={newMeta.topic}
                  onChange={(e) => setNewMeta({ ...newMeta, topic: e.target.value })}
                  placeholder="Chuyên đề..."
                  className="rounded-xl border border-[#d0d5dd] px-3 py-2 text-xs"
                />
                <select
                  value={newMeta.difficulty}
                  onChange={(e) => setNewMeta({ ...newMeta, difficulty: e.target.value })}
                  className="rounded-xl border border-[#d0d5dd] px-3 py-2 text-xs font-bold"
                >
                  <option value="nb">Nhận biết</option>
                  <option value="th">Thông hiểu</option>
                  <option value="vd">Vận dụng</option>
                  <option value="vdc">Vận dụng cao</option>
                </select>
              </div>

              <QuestionEditor index={0} question={draft} onChange={setDraft} />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-[#d0d5dd] px-4 py-2 text-xs font-semibold"
                >
                  Hủy
                </button>
                <button type="submit" className="rounded-xl bg-[#1e3faf] px-5 py-2 text-xs font-bold text-white">
                  Lưu vào Ngân hàng
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
