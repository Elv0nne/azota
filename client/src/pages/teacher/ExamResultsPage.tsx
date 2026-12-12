import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import * as XLSX from 'xlsx';
import { AlertTriangle, CheckCircle2, Download, Eye, X } from 'lucide-react';
import { api, formatDateTime, formatDuration } from '../../api';
import { MathText } from '../../components/MathText';

export const ExamResultsPage: React.FC = () => {
  const { id } = useParams();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [gradingSub, setGradingSub] = useState<any>(null);
  const [essayScores, setEssayScores] = useState<Record<string, number>>({});
  const [feedback, setFeedback] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await api(`/exams/${id}/results`);
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const openSubmissionDetail = async (subId: number) => {
    const res = await api(`/exams/submissions/${subId}`);
    setGradingSub(res);
    const map: Record<string, number> = {};
    res.questions
      .filter((q: any) => q.type === 'essay')
      .forEach((q: any) => {
        map[String(q.id)] = q.essayScore ?? 0;
      });
    setEssayScores(map);
    setFeedback(res.submission.teacher_feedback || '');
  };

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradingSub) return;
    await api(`/exams/submissions/${gradingSub.submission.id}/grade`, {
      method: 'PUT',
      body: JSON.stringify({ essay_grades: essayScores, teacher_feedback: feedback }),
    });
    setGradingSub(null);
    load();
  };

  const handleExportExcel = () => {
    if (!data) return;
    const rows = data.submissions.map((s: any, idx: number) => ({
      STT: idx + 1,
      'Họ và tên': s.student_name,
      Lớp: s.student_class,
      'Mã học sinh': s.student_code,
      'Điểm trắc nghiệm': s.auto_score,
      'Điểm tự luận': s.essay_score,
      'Tổng điểm': s.total_score,
      'Số lần vi phạm': s.violations_count,
      'Thời gian làm (giây)': s.duration_seconds,
      'Thời điểm nộp': formatDateTime(s.submitted_at),
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'BangDiem');
    XLSX.writeFile(wb, `KetQua-${data.exam.code}.xlsx`);
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-[#667085]">Đang tải thống kê đề thi...</div>;
  }

  const stats = data?.stats || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="rounded-lg bg-[#eef0fb] px-2.5 py-1 text-xs font-extrabold text-[#1e3faf]">
            {data.exam.code}
          </span>
          <h2 className="mt-1.5 text-xl font-extrabold text-[#101828]">{data.exam.title}</h2>
        </div>

        <button
          onClick={handleExportExcel}
          className="inline-flex items-center gap-2 rounded-xl bg-[#067647] px-4 py-2 text-xs font-bold text-white hover:bg-[#05603a]"
        >
          <Download className="h-4 w-4" />
          Xuất bảng điểm Excel (.xlsx)
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white border border-[#eaecf0] p-4 shadow-sm">
          <div className="text-xs font-bold text-[#667085]">Tổng lượt nộp</div>
          <div className="mt-1 text-2xl font-extrabold text-[#101828]">{stats.totalSubmissions}</div>
        </div>
        <div className="rounded-2xl bg-white border border-[#eaecf0] p-4 shadow-sm">
          <div className="text-xs font-bold text-[#667085]">Điểm trung bình</div>
          <div className="mt-1 text-2xl font-extrabold text-[#1e3faf]">{stats.avgScore} đ</div>
        </div>
        <div className="rounded-2xl bg-white border border-[#eaecf0] p-4 shadow-sm">
          <div className="text-xs font-bold text-[#667085]">Điểm cao nhất</div>
          <div className="mt-1 text-2xl font-extrabold text-[#067647]">{stats.maxScore} đ</div>
        </div>
        <div className="rounded-2xl bg-white border border-[#eaecf0] p-4 shadow-sm">
          <div className="text-xs font-bold text-[#667085]">Điểm thấp nhất</div>
          <div className="mt-1 text-2xl font-extrabold text-[#d92d20]">{stats.minScore} đ</div>
        </div>
      </div>

      {/* Charts: Score Distribution & Per-Question Accuracy */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm">
          <h3 className="text-sm font-bold text-[#101828] mb-3">Phổ điểm bài thi</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.distribution || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f2f4f7" />
                <XAxis dataKey="range" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" name="Số thí sinh" fill="#1e3faf" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm">
          <h3 className="text-sm font-bold text-[#101828] mb-3">Tỷ lệ làm đúng từng câu</h3>
          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {(stats.questionStats || []).map((q: any) => (
              <div key={q.id} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-bold text-[#344054]">Câu {q.order_index} ({q.type.toUpperCase()})</span>
                  <span className="font-bold text-[#1e3faf]">{q.accuracy}% đúng</span>
                </div>
                <div className="h-2 rounded-full bg-[#f2f4f7] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#1e3faf]"
                    style={{ width: `${q.accuracy}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Submissions Table */}
      <div className="rounded-2xl bg-white border border-[#eaecf0] shadow-sm overflow-hidden">
        <div className="p-4 border-b border-[#eaecf0] font-bold text-sm text-[#101828]">
          Danh sách bài làm của học sinh
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-[#f9fafb] border-b border-[#eaecf0] text-[11px] font-bold uppercase text-[#667085]">
                <th className="py-3 px-4">Học sinh</th>
                <th className="py-3 px-4">Thời gian làm</th>
                <th className="py-3 px-4">Giám sát gian lận</th>
                <th className="py-3 px-4">Trạng thái</th>
                <th className="py-3 px-4">Tổng điểm</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f2f4f7]">
              {data.submissions.map((sub: any) => (
                <tr key={sub.id} className="hover:bg-[#f9fafb]">
                  <td className="py-3 px-4">
                    <div className="font-bold text-[#101828]">{sub.student_name}</div>
                    <div className="text-xs text-[#667085]">
                      {sub.student_class} • {sub.student_code}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs text-[#475467]">
                    <div>{formatDuration(sub.duration_seconds)}</div>
                    <div className="text-[#98a2b3]">{formatDateTime(sub.submitted_at)}</div>
                  </td>
                  <td className="py-3 px-4">
                    {sub.violations_count > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#fef3f2] px-2.5 py-1 text-xs font-bold text-[#d92d20]">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        {sub.violations_count} vi phạm
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#ecfdf3] px-2.5 py-1 text-xs font-bold text-[#067647]">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Nghiêm túc
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        sub.status === 'graded'
                          ? 'bg-[#ecfdf3] text-[#067647]'
                          : 'bg-[#fff4e5] text-[#b54708]'
                      }`}
                    >
                      {sub.status === 'graded' ? 'Đã chấm xong' : 'Chờ chấm tự luận'}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-extrabold text-[#1e3faf] text-base">{sub.total_score}</td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => openSubmissionDetail(sub.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#eef0fb] px-3 py-1.5 text-xs font-bold text-[#1e3faf] hover:bg-[#dbe3f6]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Chi tiết / Chấm bài
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Submission Review & Essay Grading Modal */}
      {gradingSub && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-3xl rounded-2xl bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between pb-3 border-b border-[#eaecf0]">
              <div>
                <h3 className="text-lg font-extrabold text-[#101828]">
                  Bài làm: {gradingSub.submission.student_name}
                </h3>
                <p className="text-xs text-[#667085]">
                  Điểm tự động: <strong>{gradingSub.submission.auto_score}</strong> • Vi phạm:{' '}
                  <strong>{gradingSub.submission.violations_count}</strong>
                </p>
              </div>
              <button onClick={() => setGradingSub(null)} className="text-[#667085]">
                <X className="h-5 w-5" />
              </button>
            </div>

            {gradingSub.submission.violation_logs?.length > 0 && (
              <div className="mt-3 rounded-xl bg-[#fef3f2] border border-[#fecdca] p-3 text-xs text-[#d92d20]">
                <div className="font-bold mb-1">Nhật ký cảnh báo gian lận:</div>
                {gradingSub.submission.violation_logs.map((v: any, idx: number) => (
                  <div key={idx}>
                    • {formatDateTime(v.time)}: {v.reason}
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleSaveGrade} className="mt-4 space-y-4">
              {gradingSub.questions.map((q: any) => (
                <div key={q.id} className="rounded-xl border border-[#eaecf0] p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-[#1e3faf]">
                    <span>
                      Câu {q.order_index} ({q.type.toUpperCase()})
                    </span>
                    <span>{q.points} điểm</span>
                  </div>
                  <div className="text-sm text-[#101828]">
                    <MathText text={q.content} />
                  </div>
                  <div className="text-xs bg-[#f9fafb] rounded-lg p-2.5">
                    <span className="font-bold text-[#344054]">Học sinh trả lời: </span>
                    <span>{JSON.stringify(q.userAnswer) || 'Chưa trả lời'}</span>
                  </div>
                  {q.type === 'essay' && (
                    <div className="flex items-center gap-3 pt-1">
                      <label className="text-xs font-bold text-[#067647]">Chấm điểm tự luận (tối đa {q.points}):</label>
                      <input
                        type="number"
                        step="0.25"
                        min={0}
                        max={q.points}
                        value={essayScores[String(q.id)] ?? 0}
                        onChange={(e) =>
                          setEssayScores({ ...essayScores, [String(q.id)]: Number(e.target.value) })
                        }
                        className="w-24 rounded-lg border border-[#d0d5dd] px-2.5 py-1 text-xs font-bold"
                      />
                    </div>
                  )}
                </div>
              ))}

              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1">Lời phê của giáo viên</label>
                <textarea
                  rows={2}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  className="w-full rounded-xl border border-[#d0d5dd] p-2.5 text-sm"
                  placeholder="Nhận xét tổng quan bài làm..."
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setGradingSub(null)}
                  className="rounded-xl border border-[#d0d5dd] px-4 py-2 text-xs font-semibold"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#1e3faf] px-5 py-2 text-xs font-bold text-white hover:bg-[#1a3695]"
                >
                  Lưu điểm & Hoàn tất chấm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
