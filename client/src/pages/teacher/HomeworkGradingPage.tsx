import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { api, formatDateTime } from '../../api';

export const HomeworkGradingPage: React.FC = () => {
  const { id } = useParams();
  const [hw, setHw] = useState<any>(null);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [score, setScore] = useState<string>('9');
  const [comment, setComment] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  const load = async () => {
    const res = await api(`/homeworks/${id}`);
    setHw(res.homework);
    setSubmissions(res.submissions || []);
    if (res.submissions?.length && !selected) {
      selectSub(res.submissions[0]);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const selectSub = (sub: any) => {
    setSelected(sub);
    setScore(sub.score !== null && sub.score !== undefined ? String(sub.score) : '9');
    setComment(sub.teacher_comment || '');
    setSavedMsg('');
  };

  const handleGrade = async (status: 'graded' | 'redo') => {
    if (!selected) return;
    await api(`/homeworks/submissions/${selected.id}/grade`, {
      method: 'PUT',
      body: JSON.stringify({
        score: status === 'graded' ? Number(score) : null,
        teacher_comment: comment,
        status,
      }),
    });
    setSavedMsg(status === 'graded' ? 'Đã lưu điểm & nhận xét!' : 'Đã gửi yêu cầu làm lại!');
    const res = await api(`/homeworks/${id}`);
    setSubmissions(res.submissions || []);
    const updated = res.submissions.find((s: any) => s.id === selected.id);
    if (updated) setSelected(updated);
  };

  return (
    <div className="space-y-5">
      <div>
        <span className="text-xs font-bold text-[#1e3faf]">{hw?.subject} • {hw?.code}</span>
        <h2 className="text-xl font-extrabold text-[#101828]">Chấm bài: {hw?.title}</h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Student submission list */}
        <div className="rounded-2xl bg-white border border-[#eaecf0] p-4 shadow-sm space-y-2 h-fit">
          <div className="text-xs font-bold uppercase text-[#667085] pb-2 border-b border-[#f2f4f7]">
            Danh sách đã nộp ({submissions.length})
          </div>
          {submissions.length === 0 ? (
            <p className="text-xs text-[#667085] py-4">Chưa có học sinh nào nộp bài.</p>
          ) : (
            submissions.map((sub) => (
              <button
                key={sub.id}
                onClick={() => selectSub(sub)}
                className={`w-full text-left rounded-xl p-3 border transition ${
                  selected?.id === sub.id
                    ? 'border-[#1e3faf] bg-[#f5f7ff]'
                    : 'border-[#eaecf0] hover:bg-[#f9fafb]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#101828]">{sub.student_name}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      sub.status === 'graded'
                        ? 'bg-[#ecfdf3] text-[#067647]'
                        : sub.status === 'redo'
                          ? 'bg-[#fef3f2] text-[#d92d20]'
                          : 'bg-[#fff4e5] text-[#b54708]'
                    }`}
                  >
                    {sub.status === 'graded' ? `${sub.score} đ` : sub.status === 'redo' ? 'Làm lại' : 'Chờ chấm'}
                  </span>
                </div>
                <div className="text-[11px] text-[#667085] mt-0.5">{formatDateTime(sub.submitted_at)}</div>
              </button>
            ))
          )}
        </div>

        {/* Grading Workspace */}
        <div className="lg:col-span-2 rounded-2xl bg-white border border-[#eaecf0] p-6 shadow-sm">
          {!selected ? (
            <div className="py-12 text-center text-sm text-[#667085]">Chọn một học sinh để xem và chấm bài.</div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#f2f4f7] pb-3">
                <div>
                  <h3 className="text-base font-extrabold text-[#101828]">{selected.student_name}</h3>
                  <p className="text-xs text-[#667085]">Nộp lúc {formatDateTime(selected.submitted_at)}</p>
                </div>
              </div>

              <div className="rounded-xl bg-[#f9fafb] border border-[#eaecf0] p-4 text-sm text-[#101828] whitespace-pre-wrap">
                {selected.content || '(Học sinh chỉ đính kèm tệp)'}
              </div>

              {selected.attachment_urls?.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {selected.attachment_urls.map((url: string, idx: number) => (
                    <a
                      key={idx}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="block rounded-xl border border-[#eaecf0] overflow-hidden bg-[#f9fafb] p-2 text-xs text-[#1e3faf] font-semibold"
                    >
                      <img src={url} alt={`Bài làm ${idx + 1}`} className="max-h-60 object-contain mx-auto mb-1" />
                      Mở tệp đính kèm {idx + 1}
                    </a>
                  ))}
                </div>
              )}

              <div className="pt-4 border-t border-[#f2f4f7] space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#344054] mb-1">Điểm số (0 - 10)</label>
                    <input
                      type="number"
                      step="0.25"
                      min={0}
                      max={10}
                      value={score}
                      onChange={(e) => setScore(e.target.value)}
                      className="w-full rounded-xl border border-[#d0d5dd] px-3 py-2 text-sm font-extrabold text-[#1e3faf]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-[#344054] mb-1">Nhận xét của giáo viên</label>
                    <input
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="VD: Trình bày sạch đẹp, đúng công thức..."
                      className="w-full rounded-xl border border-[#d0d5dd] px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                {savedMsg && <p className="text-xs font-bold text-[#067647]">{savedMsg}</p>}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleGrade('graded')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1e3faf] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1a3695]"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Lưu điểm & Hoàn tất
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGrade('redo')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#fef3f2] border border-[#fecdca] px-4 py-2.5 text-xs font-bold text-[#d92d20]"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Yêu cầu làm lại
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
