import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart2, Edit3, FileText, Plus, QrCode, Search, Trash2 } from 'lucide-react';
import { api, formatDateTime } from '../../api';
import { ShareExamModal } from '../../components/ShareExamModal';

export const TeacherExams: React.FC = () => {
  const navigate = useNavigate();
  const [exams, setExams] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [shareTarget, setShareTarget] = useState<any>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api('/exams');
      setExams(res.exams || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id: number, title: string) => {
    if (!window.confirm(`Xóa đề thi "${title}"?`)) return;
    await api(`/exams/${id}`, { method: 'DELETE' });
    load();
  };

  const filtered = exams.filter(
    (e) =>
      e.title.toLowerCase().includes(search.toLowerCase()) ||
      e.code.toLowerCase().includes(search.toLowerCase()) ||
      e.subject.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#101828]">Quản lý Đề thi</h2>
          <p className="text-xs text-[#667085] mt-0.5">Tạo, chia sẻ mã QR, cấu hình chống gian lận và xem thống kê điểm</p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="h-4 w-4 text-[#98a2b3] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên hoặc mã đề..."
              className="rounded-xl border border-[#d0d5dd] bg-white pl-9 pr-3 py-2 text-sm focus:border-[#1e3faf] focus:outline-none"
            />
          </div>
          <button
            onClick={() => navigate('/teacher/exams/new')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1e3faf] px-4 py-2 text-sm font-bold text-white hover:bg-[#1a3695]"
          >
            <Plus className="h-4 w-4" />
            Tạo đề thi
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#667085]">Đang tải danh sách đề thi...</div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#eaecf0] p-12 text-center">
          <FileText className="h-12 w-12 text-[#8ea4e1] mx-auto mb-3" />
          <p className="text-sm font-bold text-[#101828]">Chưa có đề thi nào</p>
          <button
            onClick={() => navigate('/teacher/exams/new')}
            className="mt-3 rounded-xl bg-[#1e3faf] px-4 py-2 text-xs font-bold text-white"
          >
            Tạo đề thi đầu tiên
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((exam) => (
            <div
              key={exam.id}
              className="rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm flex flex-col justify-between hover:border-[#1e3faf]/40 transition"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg bg-[#eef0fb] px-2.5 py-1 text-xs font-extrabold text-[#1e3faf]">
                    {exam.code}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      exam.mode === 'pdf'
                        ? 'bg-[#fff4e5] text-[#b54708]'
                        : 'bg-[#ecfdf3] text-[#067647]'
                    }`}
                  >
                    {exam.mode === 'pdf' ? 'Đề PDF' : 'Trắc nghiệm / Tự luận'}
                  </span>
                </div>

                <h3 className="mt-3 text-base font-bold text-[#101828] line-clamp-2">{exam.title}</h3>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#667085]">
                  <span>Môn: {exam.subject}</span>
                  <span>• {exam.question_count} câu</span>
                  <span>• {exam.duration_minutes} phút</span>
                </div>
                <div className="mt-1 text-[11px] text-[#667085]">
                  Đã nộp: <strong className="text-[#101828]">{exam.submission_count} lượt</strong> • Tạo:{' '}
                  {formatDateTime(exam.created_at)}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[#f2f4f7] flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => navigate(`/teacher/exams/${exam.id}/results`)}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#eef0fb] px-3 py-1.5 text-xs font-bold text-[#1e3faf] hover:bg-[#dbe3f6]"
                  >
                    <BarChart2 className="h-3.5 w-3.5" />
                    Kết quả
                  </button>
                  <button
                    onClick={() => setShareTarget(exam)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#d0d5dd] px-2.5 py-1.5 text-xs font-semibold text-[#344054] hover:bg-[#f4f6fb]"
                    title="Chia sẻ link / QR"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    Chia sẻ
                  </button>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => navigate(`/teacher/exams/${exam.id}/edit`)}
                    className="rounded-lg p-1.5 text-[#475467] hover:bg-[#f4f6fb]"
                    title="Chỉnh sửa"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(exam.id, exam.title)}
                    className="rounded-lg p-1.5 text-[#d92d20] hover:bg-[#fef3f2]"
                    title="Xóa đề thi"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {shareTarget && (
        <ShareExamModal
          open={Boolean(shareTarget)}
          onClose={() => setShareTarget(null)}
          title={shareTarget.title}
          code={shareTarget.code}
        />
      )}
    </div>
  );
};
