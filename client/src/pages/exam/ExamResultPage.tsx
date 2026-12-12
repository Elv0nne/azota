import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  History,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldAlert,
  X,
  XCircle,
} from 'lucide-react';
import { api, formatDateTime, formatDuration } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { MathText } from '../../components/MathText';

export const ExamResultPage: React.FC = () => {
  const { submissionId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [correctFilter, setCorrectFilter] = useState<'all' | 'correct' | 'wrong'>('all');
  const [versionMode, setVersionMode] = useState<'original' | 'shuffled'>('original');
  const [historyModal, setHistoryModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    api(`/exams/submissions/${submissionId}`)
      .then(setData)
      .finally(() => setLoading(false));
  }, [submissionId]);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-sm text-[#667085]">Đang tải kết quả bài thi...</div>;
  }

  if (!data) {
    return <div className="min-h-screen flex items-center justify-center text-sm text-[#d92d20]">Không tìm thấy bài nộp.</div>;
  }

  const { exam, submission, questions, sectionBreakdown } = data;

  const sortedQuestions =
    versionMode === 'shuffled'
      ? [...questions].sort((a, b) => a.shuffled_index - b.shuffled_index)
      : questions;

  const filteredQuestions = sortedQuestions.filter((q: any) => {
    if (correctFilter === 'correct') return q.isCorrect === true;
    if (correctFilter === 'wrong') return q.isCorrect === false;
    return true;
  });

  const cycleFilter = () => {
    setCorrectFilter((prev) => (prev === 'all' ? 'correct' : prev === 'correct' ? 'wrong' : 'all'));
  };

  const filterLabel =
    correctFilter === 'all' ? 'Đúng & sai' : correctFilter === 'correct' ? 'Chỉ câu đúng' : 'Chỉ câu sai';

  return (
    <div className="min-h-screen bg-[#f4f6fb] py-6 px-4">
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            onClick={() => navigate(user?.role === 'teacher' ? `/teacher/exams/${exam.id}/results` : '/student/assignments')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1e3faf] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> Quay về danh sách
          </button>

          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-[#eaecf0] px-3 py-1.5 text-xs font-bold text-[#344054]"
          >
            {sidebarOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
            {sidebarOpen ? 'Thu gọn bảng điểm' : 'Mở bảng điểm'}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Collapsible Azota Left Summary Sidebar */}
          {sidebarOpen && (
            <div className="lg:col-span-4 space-y-4">
              <div className="rounded-3xl bg-white border border-[#eaecf0] p-5 shadow-sm space-y-4 sticky top-6">
                <div className="rounded-2xl bg-gradient-to-br from-[#152b78] to-[#1e3faf] p-5 text-center text-white">
                  <Award className="h-6 w-6 mx-auto mb-1 text-[#ffc83d]" />
                  <div className="text-xs opacity-85">Điểm của bạn</div>
                  <div className="text-3xl font-extrabold">
                    {submission.total_score !== null ? `${submission.total_score}/10` : 'Đã ẩn'}
                  </div>
                  <div className="text-[11px] opacity-80 mt-0.5">
                    {submission.status === 'submitted' ? 'Đang chờ chấm tự luận' : 'Thang điểm 10'}
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="font-extrabold text-[#101828]">Thông tin chi tiết</div>
                  <div className="flex justify-between text-[#475467]">
                    <span>Thí sinh:</span>
                    <strong className="text-[#101828]">{submission.student_name}</strong>
                  </div>
                  <div className="flex justify-between text-[#475467]">
                    <span>Thời gian làm bài:</span>
                    <strong className="text-[#101828] inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {formatDuration(submission.duration_seconds)}
                    </strong>
                  </div>
                  <div className="flex justify-between text-[#475467]">
                    <span>Thời gian nộp bài:</span>
                    <strong className="text-[#101828]">{formatDateTime(submission.submitted_at)}</strong>
                  </div>
                </div>

                {/* Chi tiết theo phần */}
                {sectionBreakdown?.length > 0 && (
                  <div className="pt-3 border-t border-[#f2f4f7] space-y-2">
                    <div className="text-xs font-extrabold text-[#101828]">Chi tiết theo phần</div>
                    {sectionBreakdown.map((sec: any) => (
                      <div key={sec.type} className="rounded-xl bg-[#f9fafb] px-3 py-2 text-xs">
                        <div className="font-bold text-[#101828]">{sec.label}</div>
                        <div className="text-[#667085]">
                          {sec.total} câu ({sec.correct} đúng - {sec.wrong} sai)
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {submission.violations_count > 0 && (
                  <div className="rounded-xl bg-[#fef3f2] border border-[#fecdca] p-3 text-xs font-bold text-[#d92d20] flex items-center gap-1.5">
                    <ShieldAlert className="h-4 w-4 shrink-0" />
                    Ghi nhận {submission.violations_count} cảnh báo giám sát
                  </div>
                )}

                <div className="space-y-2 pt-2 border-t border-[#f2f4f7]">
                  <button
                    onClick={() => setHistoryModal(true)}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#eef0fb] py-2.5 text-xs font-bold text-[#1e3faf] hover:bg-[#dbe3f6]"
                  >
                    <History className="h-4 w-4" />
                    Xem chi tiết quá trình làm bài
                  </button>

                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(window.location.href);
                      setCopiedLink(true);
                      setTimeout(() => setCopiedLink(false), 1800);
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#d0d5dd] py-2 text-xs font-bold text-[#344054] hover:bg-[#f9fafb]"
                  >
                    {copiedLink ? <Check className="h-4 w-4 text-[#067647]" /> : <Copy className="h-4 w-4" />}
                    {copiedLink ? 'Đã sao chép link!' : 'Copy link gửi giáo viên'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Main Review Pane */}
          <div className={`${sidebarOpen ? 'lg:col-span-8' : 'lg:col-span-12'} space-y-4`}>
            <div className="rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="rounded-lg bg-[#eef0fb] px-2.5 py-0.5 text-xs font-extrabold text-[#1e3faf]">
                  {exam.code} • {exam.subject}
                </span>
                <h1 className="mt-1.5 text-lg font-extrabold text-[#101828]">{exam.title}</h1>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={cycleFilter}
                  className="rounded-xl border border-[#d0d5dd] bg-white px-3.5 py-1.5 text-xs font-bold text-[#344054] hover:bg-[#f9fafb]"
                >
                  Lọc: {filterLabel}
                </button>
                <button
                  onClick={() => setVersionMode((m) => (m === 'original' ? 'shuffled' : 'original'))}
                  className="rounded-xl bg-[#eef0fb] px-3.5 py-1.5 text-xs font-bold text-[#1e3faf]"
                >
                  {versionMode === 'original' ? 'Đề gốc' : 'Đề đảo'}
                </button>
              </div>
            </div>

            {submission.teacher_feedback && (
              <div className="rounded-2xl bg-[#ecfdf3] border border-[#abefc6] p-4 text-sm text-[#067647]">
                <strong>Nhận xét của giáo viên:</strong> {submission.teacher_feedback}
              </div>
            )}

            <div className="space-y-3">
              {filteredQuestions.map((q: any) => (
                <div key={q.id} className="rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm">
                  <div className="flex items-center justify-between pb-2 border-b border-[#f2f4f7]">
                    <span className="text-xs font-extrabold text-[#1e3faf]">
                      Câu {versionMode === 'shuffled' ? q.shuffled_index : q.order_index} ({q.type.toUpperCase()}) • {q.points} điểm
                    </span>
                    {q.isCorrect === true && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#067647]">
                        <CheckCircle2 className="h-4 w-4" /> Chính xác
                      </span>
                    )}
                    {q.isCorrect === false && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#d92d20]">
                        <XCircle className="h-4 w-4" /> Chưa đúng
                      </span>
                    )}
                  </div>

                  <div className="mt-2.5 text-sm text-[#101828]">
                    <MathText text={q.content} />
                  </div>

                  {q.options?.length > 0 && q.type === 'mcq' && (
                    <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {q.options.map((opt: any) => {
                        const isUser = q.userAnswer === opt.id;
                        const isCorr = q.correctAnswer === opt.id;
                        return (
                          <div
                            key={opt.id}
                            className={`rounded-xl border px-3 py-2 ${
                              isCorr
                                ? 'border-[#067647] bg-[#ecfdf3] font-bold text-[#067647]'
                                : isUser
                                  ? 'border-[#d92d20] bg-[#fef3f2] text-[#d92d20]'
                                  : 'border-[#eaecf0] text-[#475467]'
                            }`}
                          >
                            <strong>{opt.id}.</strong> <MathText text={opt.text} />
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {q.type !== 'mcq' && (
                    <div className="mt-3 space-y-1 text-xs bg-[#f9fafb] rounded-xl p-3">
                      <div>
                        <span className="font-bold text-[#344054]">Bạn trả lời: </span>
                        <span>{JSON.stringify(q.userAnswer) ?? 'Bỏ trống'}</span>
                      </div>
                      {q.correctAnswer !== undefined && q.type !== 'essay' && (
                        <div className="text-[#067647]">
                          <span className="font-bold">Đáp án đúng: </span>
                          <span>{JSON.stringify(q.correctAnswer)}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {q.explanation && (
                    <div className="mt-3 rounded-xl bg-[#f5f7ff] border border-[#dbe3f6] p-3 text-xs text-[#1e3faf]">
                      <strong>Lời giải: </strong>
                      <MathText text={q.explanation} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Modal Chi tiết quá trình làm bài */}
      {historyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-[#eaecf0]">
              <h3 className="text-base font-extrabold text-[#101828]">Chi tiết quá trình làm bài</h3>
              <button onClick={() => setHistoryModal(false)}>
                <X className="h-5 w-5 text-[#667085]" />
              </button>
            </div>
            <div className="mt-3 flex-1 overflow-y-auto">
              {(submission.answer_history || []).length === 0 ? (
                <p className="py-8 text-center text-xs text-[#667085]">Chưa ghi nhận thao tác chọn đáp án nào.</p>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#eaecf0] font-bold text-[#667085]">
                      <th className="py-2">Câu hỏi</th>
                      <th className="py-2">Thời gian</th>
                      <th className="py-2">Đáp án</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f2f4f7]">
                    {submission.answer_history.map((h: any, idx: number) => (
                      <tr key={idx}>
                        <td className="py-2 font-bold text-[#101828]">Câu {h.orderIndex}</td>
                        <td className="py-2 text-[#667085]">{formatDateTime(h.time)}</td>
                        <td className="py-2 font-bold text-[#1e3faf]">{JSON.stringify(h.answer)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div className="mt-4 text-right">
              <button
                onClick={() => setHistoryModal(false)}
                className="rounded-xl bg-[#1e3faf] px-4 py-2 text-xs font-bold text-white"
              >
                Thoát
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
