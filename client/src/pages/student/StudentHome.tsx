import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  Gamepad2,
  Hash,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { api, formatDateTime } from '../../api';
import { useAuth } from '../../context/AuthContext';

const IQ_QUESTIONS = [
  {
    q: 'Số tiếp theo trong dãy số: 2, 6, 12, 20, 30, ... là số nào?',
    opts: ['40', '42', '44', '38'],
    ans: '42',
  },
  {
    q: 'Nếu 5 máy dệt 5 chiếc áo trong 5 phút, thì 100 máy dệt 100 chiếc áo trong bao lâu?',
    opts: ['100 phút', '20 phút', '5 phút', '1 phút'],
    ans: '5 phút',
  },
  {
    q: 'Một cuốn sách và một cây bút giá 110.000đ. Cuốn sách đắt hơn cây bút 100.000đ. Cây bút giá bao nhiêu?',
    opts: ['10.000đ', '5.000đ', '15.000đ', '20.000đ'],
    ans: '5.000đ',
  },
];

export const StudentHome: React.FC = () => {
  const { user, themeSettings } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [codeModal, setCodeModal] = useState(false);
  const [examCode, setExamCode] = useState('');
  const [joinClassModal, setJoinClassModal] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [joinMsg, setJoinMsg] = useState('');

  // IQ Quiz Mini-Game state
  const [iqOpen, setIqOpen] = useState(false);
  const [iqIdx, setIqIdx] = useState(0);
  const [iqScore, setIqScore] = useState(0);
  const [iqDone, setIqDone] = useState(false);

  const load = async () => {
    try {
      const res = await api('/student/dashboard');
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleOpenCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!examCode.trim()) return;
    setCodeModal(false);
    navigate(`/exam/${examCode.trim().toUpperCase()}`);
  };

  const handleJoinClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinMsg('');
    try {
      const res = await api('/classes/join', {
        method: 'POST',
        body: JSON.stringify({ join_code: joinCode }),
      });
      setJoinMsg(
        res.alreadyJoined
          ? `Bạn đã ở trong lớp "${res.classItem.name}".`
          : `Tham gia thành công lớp "${res.classItem.name}"!`
      );
      setJoinCode('');
      load();
    } catch (err: any) {
      setJoinMsg(err.message || 'Không tìm thấy mã lớp');
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-[#667085]">Đang tải trang chủ...</div>;
  }

  const counts = data?.counts || { total: 0, todo: 0, overdue: 0, done: 0, classes: 0 };
  const todayLabel = new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit' });
  const firstName = user?.name?.split(' ').slice(-1)[0] || user?.name;

  return (
    <div className="space-y-6">
      {/* Azota Greeting Banner (Holiday mode aware) */}
      <div className="rounded-3xl bg-gradient-to-r from-[#152b78] via-[#1e3faf] to-[#3355bf] p-6 text-white shadow-md flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-white/80">
            {todayLabel}
          </div>
          <h2 className="mt-1 text-2xl font-extrabold">
            {themeSettings.holidayTheme ? `Giáng sinh an lành, ${firstName}` : `Xin chào, ${user?.name}`}
          </h2>
          <p className="mt-1 text-sm text-white/90">
            Bạn có <strong>{counts.todo} bài cần làm</strong> và{' '}
            <strong>{counts.overdue} bài trễ hạn</strong> • Đang học {counts.classes} lớp
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => setCodeModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#1e3faf] hover:bg-[#f5f7ff] shadow-sm"
          >
            <Hash className="h-4 w-4" />
            Nhập mã đề
          </button>
          <button
            onClick={() => setJoinClassModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-white/15 border border-white/25 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/25"
          >
            <Users className="h-4 w-4" />
            Tham gia lớp
          </button>
        </div>
      </div>

      {/* Lối tắt */}
      <div>
        <h3 className="text-sm font-bold text-[#101828] mb-3">Lối tắt</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            onClick={() => setCodeModal(true)}
            className="flex items-center gap-3 rounded-2xl bg-white p-4 border border-[#eaecf0] hover:border-[#1e3faf]/50 hover:shadow-sm transition text-left"
          >
            <div className="h-10 w-10 rounded-xl bg-[#eef0fb] text-[#1e3faf] flex items-center justify-center shrink-0">
              <Hash className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#101828]">Nhập mã đề</div>
              <div className="text-xs text-[#667085]">Thi ngay bằng mã</div>
            </div>
          </button>

          <button
            onClick={() => navigate('/student/courses?tab=self')}
            className="flex items-center gap-3 rounded-2xl bg-white p-4 border border-[#eaecf0] hover:border-[#1e3faf]/50 hover:shadow-sm transition text-left"
          >
            <div className="h-10 w-10 rounded-xl bg-[#ecfdf3] text-[#067647] flex items-center justify-center shrink-0">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#101828]">Luyện tập</div>
              <div className="text-xs text-[#667085]">Tạo đề tự ôn 30s</div>
            </div>
          </button>

          <button
            onClick={() => navigate('/student/profile?tab=scoreboard')}
            className="flex items-center gap-3 rounded-2xl bg-white p-4 border border-[#eaecf0] hover:border-[#1e3faf]/50 hover:shadow-sm transition text-left"
          >
            <div className="h-10 w-10 rounded-xl bg-[#fff4e5] text-[#b54708] flex items-center justify-center shrink-0">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#101828]">Bảng điểm</div>
              <div className="text-xs text-[#667085]">TB: {data?.avgScore ?? 0} điểm</div>
            </div>
          </button>

          <button
            onClick={() => setJoinClassModal(true)}
            className="flex items-center gap-3 rounded-2xl bg-white p-4 border border-[#eaecf0] hover:border-[#1e3faf]/50 hover:shadow-sm transition text-left"
          >
            <div className="h-10 w-10 rounded-xl bg-[#eef0fb] text-[#2b3ba6] flex items-center justify-center shrink-0">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#101828]">Vào lớp học</div>
              <div className="text-xs text-[#667085]">{counts.classes} lớp đang học</div>
            </div>
          </button>
        </div>
      </div>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Cần làm */}
        <div className="lg:col-span-2 space-y-5">
          <div className="rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-[#101828]">Cần làm</h3>
                <span className="rounded-full bg-[#eef0fb] px-2.5 py-0.5 text-xs font-bold text-[#1e3faf]">
                  {counts.todo}
                </span>
              </div>
              <button
                onClick={() => navigate('/student/assignments')}
                className="text-xs font-semibold text-[#1e3faf] hover:underline"
              >
                Xem tất cả →
              </button>
            </div>

            {data?.todayItems?.length === 0 ? (
              <div className="rounded-xl bg-[#f9fafb] p-8 text-center">
                <CheckCircle2 className="h-10 w-10 text-[#067647] mx-auto mb-2" />
                <p className="text-sm font-semibold text-[#101828]">Bạn đã hoàn thành tất cả bài được giao!</p>
              </div>
            ) : (
              <div className="divide-y divide-[#f2f4f7]">
                {data.todayItems.map((item: any) => (
                  <div
                    key={item.uid}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`mt-0.5 h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                          item.kind === 'exam'
                            ? 'bg-[#eef0fb] text-[#1e3faf]'
                            : 'bg-[#fff4e5] text-[#b54708]'
                        }`}
                      >
                        {item.kind === 'exam' ? <FileText className="h-4 w-4" /> : <BookOpen className="h-4 w-4" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-[#101828]">{item.title}</span>
                          <span className="rounded-md bg-[#f4f6fb] px-1.5 py-0.5 text-[11px] font-semibold text-[#475467]">
                            {item.code}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#667085]">
                          <span>{item.kind === 'exam' ? 'Đề thi' : 'Bài tập'}</span>
                          <span>• {item.class_name}, {item.teacher_name}</span>
                          {item.duration_minutes && (
                            <span className="inline-flex items-center gap-1">
                              • <Clock className="h-3 w-3" /> {item.duration_minutes} phút
                            </span>
                          )}
                          <span>• {item.due_date ? formatDateTime(item.due_date) : 'Không hạn'}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() =>
                        item.kind === 'exam'
                          ? navigate(`/exam/${item.code}`)
                          : navigate(`/student/assignments?openHw=${item.id}`)
                      }
                      className="shrink-0 rounded-xl bg-[#1e3faf] px-4 py-2 text-xs font-bold text-white hover:bg-[#1a3695]"
                    >
                      {item.kind === 'exam' ? 'Làm bài' : 'Nộp bài'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Tự học promo card */}
          <div className="rounded-2xl bg-gradient-to-br from-[#eef0fb] to-[#dbe3f6] border border-[#c7d3f4] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="inline-block rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#1e3faf]">
                TỰ HỌC THÔNG MINH
              </span>
              <h3 className="mt-2 text-lg font-extrabold text-[#101828]">
                Tự học thôi! Tạo khoá ôn tập riêng cho bạn trong 30 giây
              </h3>
              <p className="mt-1 text-xs text-[#344054]">
                Chọn môn • chọn bài sách giáo khoa • có đề ngay
              </p>
            </div>
            <button
              onClick={() => navigate('/student/courses?tab=self')}
              className="shrink-0 rounded-xl bg-[#1e3faf] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1a3695] shadow-sm"
            >
              Bắt đầu →
            </button>
          </div>
        </div>

        {/* Right complementary rail matching Azota */}
        <div className="space-y-4">
          {/* IQ Quiz Card */}
          <div className="rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm">
            <div className="flex items-center gap-2.5">
              <div className="h-10 w-10 rounded-xl bg-[#ecfdf3] text-[#067647] flex items-center justify-center">
                <Gamepad2 className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-extrabold text-[#101828]">Thử thách IQ Quiz!</h4>
                <p className="text-xs text-[#667085]">Giải trí nhanh giữa giờ ôn tập</p>
              </div>
            </div>
            <button
              onClick={() => {
                setIqIdx(0);
                setIqScore(0);
                setIqDone(false);
                setIqOpen(true);
              }}
              className="mt-3 w-full rounded-xl bg-[#ecfdf3] border border-[#abefc6] py-2 text-xs font-bold text-[#067647] hover:bg-[#d1fadf]"
            >
              Chơi game ngay
            </button>
          </div>

          {/* Overdue Warning Card */}
          {counts.overdue > 0 && (
            <div
              onClick={() => navigate('/student/assignments?status=overdue')}
              className="cursor-pointer rounded-2xl bg-[#fef3f2] border border-[#fecdca] p-4 text-xs text-[#d92d20] hover:bg-[#fee4e2] transition"
            >
              <div className="flex items-center justify-between font-bold">
                <span className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" />
                  {counts.overdue} bài đã quá hạn
                </span>
                <ArrowRight className="h-4 w-4" />
              </div>
              <p className="mt-1 text-[#b42318]">Xem lại hoặc lưu trữ trong Được giao</p>
            </div>
          )}

          {/* Tiếp tục học & Lớp */}
          <div className="rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm">
            <div className="flex items-center justify-between mb-2.5">
              <h4 className="text-sm font-bold text-[#101828]">Lớp học của tôi</h4>
              <button
                onClick={() => navigate('/student/courses')}
                className="text-xs font-semibold text-[#1e3faf] hover:underline"
              >
                Tất cả khóa học
              </button>
            </div>
            <div className="space-y-2">
              {(data?.joinedClasses || []).map((c: any) => (
                <div
                  key={c.id}
                  onClick={() => navigate(`/student/assignments?classId=${c.id}`)}
                  className="cursor-pointer flex items-center justify-between rounded-xl bg-[#f9fafb] px-3 py-2.5 hover:bg-[#f5f7ff] transition"
                >
                  <span className="text-xs font-bold text-[#101828]">{c.name}</span>
                  <span className="text-[11px] font-semibold text-[#1e3faf]">Xem bài →</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* IQ Quiz Modal */}
      {iqOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-extrabold text-[#101828]">Azota IQ Quiz</h3>
              <button onClick={() => setIqOpen(false)}>
                <X className="h-5 w-5 text-[#667085]" />
              </button>
            </div>
            {iqDone ? (
              <div className="text-center py-4 space-y-3">
                <Award className="h-12 w-12 text-[#ffc83d] mx-auto" />
                <div className="text-lg font-extrabold text-[#101828]">
                  Bạn đạt {iqScore}/{IQ_QUESTIONS.length} câu đúng!
                </div>
                <button
                  onClick={() => setIqOpen(false)}
                  className="rounded-xl bg-[#1e3faf] px-5 py-2 text-xs font-bold text-white"
                >
                  Quay lại học tập
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="text-xs font-bold text-[#1e3faf]">
                  Câu {iqIdx + 1}/{IQ_QUESTIONS.length}
                </div>
                <p className="text-sm font-semibold text-[#101828]">{IQ_QUESTIONS[iqIdx].q}</p>
                <div className="grid grid-cols-2 gap-2">
                  {IQ_QUESTIONS[iqIdx].opts.map((opt) => (
                    <button
                      key={opt}
                      onClick={() => {
                        if (opt === IQ_QUESTIONS[iqIdx].ans) setIqScore((s) => s + 1);
                        if (iqIdx + 1 >= IQ_QUESTIONS.length) setIqDone(true);
                        else setIqIdx((i) => i + 1);
                      }}
                      className="rounded-xl border border-[#eaecf0] p-3 text-xs font-bold hover:border-[#1e3faf] hover:bg-[#f5f7ff]"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Nhập mã đề */}
      {codeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-[#101828]">Nhập mã đề thi</h3>
              <button onClick={() => setCodeModal(false)} className="text-[#667085]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleOpenCode} className="space-y-3">
              <input
                autoFocus
                value={examCode}
                onChange={(e) => setExamCode(e.target.value)}
                placeholder="VD: TOAN26, ENG15P, LY12PD"
                className="w-full rounded-xl border border-[#d0d5dd] px-3.5 py-2.5 text-sm font-bold uppercase tracking-wider focus:border-[#1e3faf] focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCodeModal(false)}
                  className="rounded-xl border border-[#d0d5dd] px-4 py-2 text-xs font-semibold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#1e3faf] px-4 py-2 text-xs font-bold text-white hover:bg-[#1a3695]"
                >
                  Vào phòng thi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tham gia lớp */}
      {joinClassModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-[#101828]">Tham gia lớp học</h3>
              <button onClick={() => setJoinClassModal(false)} className="text-[#667085]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleJoinClass} className="space-y-3">
              <input
                autoFocus
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                placeholder="Nhập mã lớp (VD: 12A1VN)"
                className="w-full rounded-xl border border-[#d0d5dd] px-3.5 py-2.5 text-sm font-bold uppercase tracking-wider focus:border-[#1e3faf] focus:outline-none"
              />
              {joinMsg && <p className="text-xs font-semibold text-[#1e3faf]">{joinMsg}</p>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setJoinClassModal(false)}
                  className="rounded-xl border border-[#d0d5dd] px-4 py-2 text-xs font-semibold"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#1e3faf] px-4 py-2 text-xs font-bold text-white hover:bg-[#1a3695]"
                >
                  Tham gia
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
