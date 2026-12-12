import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Flag,
  History,
  Lock,
  Maximize2,
  QrCode,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { api, formatDateTime, formatDuration } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { MathText } from '../../components/MathText';

export const ExamTakePage: React.FC = () => {
  const { code } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [phase, setPhase] = useState<'loading' | 'lobby' | 'taking' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState('');
  const [lobbyData, setLobbyData] = useState<any>(null);
  const [showQr, setShowQr] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [password, setPassword] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestClass, setGuestClass] = useState('Tự do');

  const [exam, setExam] = useState<any>(null);
  const [submissionId, setSubmissionId] = useState<number | null>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [answerHistory, setAnswerHistory] = useState<any[]>([]);
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [remainingSec, setRemainingSec] = useState(0);
  const [violations, setViolations] = useState(0);
  const [cheatBanner, setCheatBanner] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const answersRef = useRef(answers);
  answersRef.current = answers;
  const historyRef = useRef(answerHistory);
  historyRef.current = answerHistory;
  const subIdRef = useRef(submissionId);
  subIdRef.current = submissionId;
  const lastViolationTs = useRef(0);
  const submittedRef = useRef(false);

  useEffect(() => {
    if (!code) return;
    api(`/exams/by-code/${code}`)
      .then((res) => {
        setLobbyData(res);
        setPhase('lobby');
      })
      .catch((err) => {
        setErrorMsg(err.message || 'Không tìm thấy đề thi');
        setPhase('error');
      });
  }, [code]);

  const handleFinalSubmit = useCallback(
    async (forced = false) => {
      if (submittedRef.current || !subIdRef.current) return;
      submittedRef.current = true;
      setSubmitting(true);
      try {
        await api(`/exams/submissions/${subIdRef.current}/submit`, {
          method: 'POST',
          body: JSON.stringify({
            answers: answersRef.current,
            answer_history: historyRef.current,
            forced,
          }),
        });
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
        navigate(`/exam/result/${subIdRef.current}`, { replace: true });
      } catch (err: any) {
        submittedRef.current = false;
        setSubmitting(false);
        alert(err.message || 'Lỗi khi nộp bài');
      }
    },
    [navigate]
  );

  useEffect(() => {
    if (phase !== 'taking') return;
    const timer = setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleFinalSubmit(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [phase, handleFinalSubmit]);

  useEffect(() => {
    if (phase !== 'taking' || !exam?.anti_cheat_enabled) return;

    const recordViolation = async (reason: string) => {
      const now = Date.now();
      if (now - lastViolationTs.current < 1500) return;
      lastViolationTs.current = now;
      if (!subIdRef.current || submittedRef.current) return;
      try {
        const res = await api<{
          violations_count: number;
          max_violations: number;
          shouldAutoSubmit: boolean;
        }>(`/exams/submissions/${subIdRef.current}/violation`, {
          method: 'POST',
          body: JSON.stringify({ reason }),
        });
        setViolations(res.violations_count);
        setCheatBanner(
          `Cảnh báo giám sát: Phát hiện ${reason} (${res.violations_count}/${res.max_violations} lần cho phép).`
        );
        if (res.shouldAutoSubmit) {
          handleFinalSubmit(true);
        }
      } catch {
        // ignore
      }
    };

    const onVisibility = () => {
      if (document.hidden) recordViolation('rời khỏi tab làm bài');
    };
    const onBlur = () => recordViolation('chuyển sang cửa sổ khác');
    const onContext = (e: MouseEvent) => e.preventDefault();
    const onCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      recordViolation('sao chép nội dung đề thi');
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    document.addEventListener('contextmenu', onContext);
    document.addEventListener('copy', onCopy);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('contextmenu', onContext);
      document.removeEventListener('copy', onCopy);
    };
  }, [phase, exam, handleFinalSubmit]);

  useEffect(() => {
    if (phase !== 'taking' || !submissionId) return;
    const t = setTimeout(() => {
      api(`/exams/submissions/${submissionId}/autosave`, {
        method: 'PUT',
        body: JSON.stringify({ answers, answer_history: answerHistory }),
      }).catch(() => {});
    }, 800);
    return () => clearTimeout(t);
  }, [answers, answerHistory, phase, submissionId]);

  const handleStartExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      const res = await api(`/exams/${code}/start`, {
        method: 'POST',
        body: JSON.stringify({
          password,
          student_name: guestName,
          student_class: guestClass,
        }),
      });
      setExam(res.exam);
      setSubmissionId(res.submission.id);
      setQuestions(res.questions || []);
      setAnswers(res.submission.answers || {});
      setAnswerHistory(res.submission.answer_history || []);
      setViolations(res.submission.violations_count || 0);
      setRemainingSec(res.submission.remaining_seconds);
      submittedRef.current = false;
      setPhase('taking');

      if (res.exam.require_fullscreen && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Không thể bắt đầu làm bài');
    }
  };

  const setAnswer = (qId: number, displayIndex: number, value: any) => {
    setAnswers((prev) => ({ ...prev, [String(qId)]: value }));
    setAnswerHistory((prev) => [
      ...prev,
      {
        questionId: qId,
        orderIndex: displayIndex,
        answer: value,
        time: new Date().toISOString(),
      },
    ]);
  };

  const isQuestionAnswered = (q: any) => {
    const val = answers[String(q.id)];
    if (val === undefined || val === null || val === '') return false;
    if (Array.isArray(val)) return val.length > 0;
    if (typeof val === 'object') return Object.keys(val).length > 0;
    return true;
  };

  if (phase === 'loading') {
    return <div className="min-h-screen flex items-center justify-center text-sm text-[#667085]">Đang tải phòng thi...</div>;
  }

  if (phase === 'error') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-[#f4f6fb]">
        <div className="rounded-2xl bg-white p-8 shadow-md text-center max-w-md">
          <AlertTriangle className="h-12 w-12 text-[#d92d20] mx-auto mb-3" />
          <h2 className="text-lg font-extrabold text-[#101828]">Không thể truy cập đề thi</h2>
          <p className="text-sm text-[#475467] mt-1">{errorMsg}</p>
          <button
            onClick={() => navigate(-1)}
            className="mt-5 rounded-xl bg-[#1e3faf] px-5 py-2.5 text-xs font-bold text-white"
          >
            Quay lại
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'lobby' && lobbyData) {
    const info = lobbyData.exam;
    const completedAttempts = (lobbyData.myAttempts || []).filter((a: any) => a.status !== 'in_progress');
    return (
      <div className="min-h-screen bg-[#f4f6fb] flex items-center justify-center p-4">
        <div className="w-full max-w-xl rounded-3xl bg-white border border-[#eaecf0] p-7 shadow-xl relative">
          <div className="flex items-center justify-between">
            <button
              onClick={() => navigate(user?.role === 'teacher' ? '/teacher/exams' : '/student/assignments')}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#475467] hover:text-[#1e3faf]"
            >
              <ArrowLeft className="h-4 w-4" /> Quay lại
            </button>

            <button
              type="button"
              onClick={() => setShowQr(!showQr)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#d0d5dd] px-3 py-1.5 text-xs font-bold text-[#344054] hover:bg-[#f4f6fb]"
            >
              <QrCode className="h-4 w-4 text-[#1e3faf]" /> Mã QR
            </button>
          </div>

          {showQr && (
            <div className="mt-3 rounded-2xl bg-[#f5f7ff] border border-[#dbe3f6] p-4 flex flex-col items-center">
              <QRCodeSVG value={window.location.href} size={140} fgColor="#1e3faf" />
              <div className="mt-2 text-xs font-bold text-[#1e3faf]">Quét mã để mở nhanh đề {info.code}</div>
            </div>
          )}

          <div className="mt-4 flex items-center gap-2">
            <span className="rounded-lg bg-[#eef0fb] px-2.5 py-1 text-xs font-extrabold text-[#1e3faf]">
              Mã đề thi: {info.code}
            </span>
            <span className="rounded-lg bg-[#ecfdf3] px-2.5 py-1 text-xs font-bold text-[#067647]">
              {info.subject}
            </span>
          </div>

          <h1 className="mt-3 text-2xl font-extrabold text-[#101828]">{info.title}</h1>
          <p className="mt-1 text-xs text-[#667085]">Giáo viên ra đề: {info.teacher_name}</p>

          <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-left">
            <div className="rounded-xl bg-[#f9fafb] border border-[#eaecf0] p-3">
              <div className="text-[11px] text-[#667085]">Thời gian làm bài</div>
              <div className="mt-0.5 text-sm font-extrabold text-[#101828]">{info.duration_minutes} phút</div>
            </div>
            <div className="rounded-xl bg-[#f9fafb] border border-[#eaecf0] p-3">
              <div className="text-[11px] text-[#667085]">Số lượng câu hỏi</div>
              <div className="mt-0.5 text-sm font-extrabold text-[#101828]">{info.question_count} câu</div>
            </div>
            <div className="rounded-xl bg-[#f9fafb] border border-[#eaecf0] p-3">
              <div className="text-[11px] text-[#667085]">Loại đề</div>
              <div className="mt-0.5 text-sm font-extrabold text-[#101828]">
                {info.mode === 'pdf' ? 'Đề PDF' : 'Trắc nghiệm / Tự luận'}
              </div>
            </div>
            <div className="rounded-xl bg-[#f9fafb] border border-[#eaecf0] p-3">
              <div className="text-[11px] text-[#667085]">Tổng lượt đã làm của đề</div>
              <div className="mt-0.5 text-sm font-extrabold text-[#101828]">{info.total_attempts || 0} lượt</div>
            </div>
            <div className="rounded-xl bg-[#f9fafb] border border-[#eaecf0] p-3">
              <div className="text-[11px] text-[#667085]">Số lượt làm đề của bạn</div>
              <div className="mt-0.5 text-sm font-extrabold text-[#1e3faf]">
                {completedAttempts.length}/{info.max_attempts} lượt
              </div>
            </div>
            <div className="rounded-xl bg-[#f9fafb] border border-[#eaecf0] p-3">
              <div className="text-[11px] text-[#667085]">Thời gian vào thi</div>
              <div className="mt-0.5 text-xs font-bold text-[#101828]">
                {info.start_time ? formatDateTime(info.start_time) : 'Tự do'}
              </div>
            </div>
          </div>

          {info.anti_cheat_enabled ? (
            <div className="mt-4 rounded-xl bg-[#fff4e5] border border-[#fedf89] px-4 py-3 text-xs text-[#b54708] flex items-start gap-2.5">
              <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Đề thi có bật <strong>Giám sát chống gian lận</strong>: Không chuyển tab, không thoát cửa sổ hoặc sao chép đề (tối đa {info.max_violations} lần cảnh báo).
              </span>
            </div>
          ) : null}

          {errorMsg && (
            <div className="mt-4 rounded-xl bg-[#fef3f2] border border-[#fecdca] px-4 py-2.5 text-xs font-bold text-[#d92d20]">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleStartExam} className="mt-5 space-y-3">
            {!user && (
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Họ và tên thí sinh *"
                  className="rounded-xl border border-[#d0d5dd] px-3.5 py-2.5 text-sm"
                />
                <input
                  value={guestClass}
                  onChange={(e) => setGuestClass(e.target.value)}
                  placeholder="Lớp (VD: 12A1)"
                  className="rounded-xl border border-[#d0d5dd] px-3.5 py-2.5 text-sm"
                />
              </div>
            )}

            {Boolean(info.has_password) && (
              <div className="relative">
                <Lock className="h-4 w-4 text-[#98a2b3] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu đề thi..."
                  className="w-full rounded-xl border border-[#d0d5dd] pl-10 pr-4 py-2.5 text-sm"
                />
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="submit"
                className="flex-1 rounded-xl bg-[#1e3faf] py-3.5 text-sm font-extrabold text-white hover:bg-[#1a3695] shadow-md transition"
              >
                Bắt đầu làm bài
              </button>
              {completedAttempts.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowHistory(!showHistory)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#d0d5dd] px-4 py-3 text-xs font-bold text-[#344054] hover:bg-[#f9fafb]"
                >
                  <History className="h-4 w-4" />
                  Xem lịch sử làm bài
                </button>
              )}
            </div>
          </form>

          {showHistory && completedAttempts.length > 0 && (
            <div className="mt-5 pt-4 border-t border-[#f2f4f7]">
              <div className="text-xs font-bold text-[#344054] mb-2">Lịch sử làm bài của bạn:</div>
              <div className="space-y-2">
                {completedAttempts.map((a: any, idx: number) => (
                  <div
                    key={a.id}
                    onClick={() => navigate(`/exam/result/${a.id}`)}
                    className="cursor-pointer flex items-center justify-between rounded-xl bg-[#f9fafb] border border-[#eaecf0] px-3.5 py-2.5 text-xs hover:bg-[#eef0fb]"
                  >
                    <div>
                      <div className="font-bold text-[#101828]">Lượt #{idx + 1} • {a.total_score} điểm</div>
                      <div className="text-[11px] text-[#667085]">
                        Thời gian làm: {formatDuration(a.duration_seconds)} • Nộp: {formatDateTime(a.submitted_at)}
                      </div>
                    </div>
                    <span className="font-extrabold text-[#1e3faf]">Xem chi tiết →</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // TAKING PHASE
  const answeredCount = questions.filter(isQuestionAnswered).length;
  const flaggedCount = Object.values(flagged).filter(Boolean).length;

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f6fb]">
      <header className="sticky top-0 z-40 bg-white border-b border-[#eaecf0] px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-9 w-9 rounded-xl bg-[#1e3faf] text-white flex items-center justify-center font-extrabold shrink-0">
            A
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-extrabold text-[#101828] truncate max-w-[260px] md:max-w-md">
              {exam?.title}
            </h1>
            <div className="text-[11px] text-[#667085]">
              Đã làm {answeredCount}/{questions.length} câu
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {exam?.anti_cheat_enabled && (
            <span
              className={`hidden sm:inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                violations > 0 ? 'bg-[#fef3f2] text-[#d92d20]' : 'bg-[#ecfdf3] text-[#067647]'
              }`}
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              Vi phạm: {violations}/{exam.max_violations}
            </span>
          )}

          <div
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-extrabold ${
              remainingSec < 300
                ? 'bg-[#fef3f2] text-[#d92d20] animate-pulse'
                : 'bg-[#eef0fb] text-[#1e3faf]'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>{formatDuration(remainingSec)}</span>
          </div>

          <button
            type="button"
            onClick={() => document.documentElement.requestFullscreen?.().catch(() => {})}
            className="hidden md:inline-flex rounded-xl border border-[#d0d5dd] p-2 text-[#475467] hover:bg-[#f4f6fb]"
            title="Toàn màn hình"
          >
            <Maximize2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1e3faf] px-4 py-2 text-xs md:text-sm font-extrabold text-white hover:bg-[#1a3695] shadow-sm"
          >
            <Send className="h-4 w-4" />
            Nộp bài
          </button>
        </div>
      </header>

      {cheatBanner && (
        <div className="bg-[#d92d20] text-white px-4 py-2 text-xs font-bold flex items-center justify-between">
          <span>{cheatBanner}</span>
          <button onClick={() => setCheatBanner('')} className="underline">
            Đã hiểu
          </button>
        </div>
      )}

      <div className="flex-1 max-w-[1440px] w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {exam?.mode === 'pdf' ? (
          <>
            <div className="lg:col-span-6 rounded-2xl bg-white border border-[#eaecf0] overflow-hidden shadow-sm flex flex-col min-h-[560px] lg:h-[calc(100vh-120px)]">
              <div className="px-4 py-2.5 bg-[#f9fafb] border-b border-[#eaecf0] flex items-center justify-between text-xs font-bold text-[#344054]">
                <span>Đề thi gốc (PDF)</span>
                <a href={exam.pdf_url} target="_blank" rel="noreferrer" className="text-[#1e3faf] underline">
                  Mở tab mới ↗
                </a>
              </div>
              <iframe src={exam.pdf_url} title="Đề thi PDF" className="w-full flex-1 border-0" />
            </div>

            <div className="lg:col-span-3 rounded-2xl bg-white border border-[#eaecf0] p-4 shadow-sm lg:h-[calc(100vh-120px)] overflow-y-auto space-y-2.5">
              <div className="text-xs font-extrabold uppercase text-[#1e3faf] pb-2 border-b border-[#f2f4f7]">
                Phiếu tô đáp án
              </div>
              {questions.map((q) => (
                <div
                  key={q.id}
                  id={`q-${q.id}`}
                  className="flex items-center justify-between rounded-xl border border-[#eaecf0] px-3 py-2 bg-[#f9fafb]"
                >
                  <span className="text-xs font-bold text-[#101828] w-12">Câu {q.displayIndex}</span>
                  <div className="flex gap-1.5 flex-1 justify-end">
                    {(q.options || []).map((opt: any) => {
                      const active = answers[String(q.id)] === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setAnswer(q.id, q.displayIndex, opt.id)}
                          className={`h-8 w-8 rounded-full text-xs font-extrabold transition ${
                            active
                              ? 'bg-[#1e3faf] text-white shadow-sm'
                              : 'bg-white border border-[#d0d5dd] text-[#344054] hover:border-[#1e3faf]'
                          }`}
                        >
                          {opt.id}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="lg:col-span-9 space-y-4">
            {questions.map((q) => (
              <div
                key={q.id}
                id={`q-${q.id}`}
                className="rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#f2f4f7]">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-[#eef0fb] px-2.5 py-1 text-xs font-extrabold text-[#1e3faf]">
                      Câu {q.displayIndex}
                    </span>
                    <span className="text-xs font-semibold text-[#667085]">({q.points} điểm)</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setFlagged((prev) => ({ ...prev, [q.id]: !prev[q.id] }))}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                      flagged[q.id]
                        ? 'bg-[#fff4e5] text-[#b54708]'
                        : 'text-[#667085] hover:bg-[#f4f6fb]'
                    }`}
                  >
                    <Flag className="h-3.5 w-3.5" />
                    {flagged[q.id] ? 'Đã đánh dấu' : 'Xem lại'}
                  </button>
                </div>

                <div className="mt-3 text-[15px] text-[#101828] leading-relaxed">
                  <MathText text={q.content} />
                </div>

                {q.type === 'mcq' && (
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt: any) => {
                      const selected = answers[String(q.id)] === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setAnswer(q.id, q.displayIndex, opt.id)}
                          className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                            selected
                              ? 'border-[#1e3faf] bg-[#f5f7ff] ring-1 ring-[#1e3faf]'
                              : 'border-[#eaecf0] bg-white hover:bg-[#f9fafb]'
                          }`}
                        >
                          <span
                            className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${
                              selected ? 'bg-[#1e3faf] text-white' : 'bg-[#f4f6fb] text-[#344054]'
                            }`}
                          >
                            {opt.id}
                          </span>
                          <span className="text-sm text-[#101828]">
                            <MathText text={opt.text} />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {q.type === 'multi' && (
                  <div className="mt-4 space-y-2">
                    {q.options.map((opt: any) => {
                      const arr: string[] = Array.isArray(answers[String(q.id)]) ? answers[String(q.id)] : [];
                      const selected = arr.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            const next = selected ? arr.filter((x) => x !== opt.id) : [...arr, opt.id];
                            setAnswer(q.id, q.displayIndex, next);
                          }}
                          className={`w-full flex items-center gap-3 rounded-xl border p-3 text-left ${
                            selected ? 'border-[#1e3faf] bg-[#f5f7ff]' : 'border-[#eaecf0]'
                          }`}
                        >
                          <input type="checkbox" readOnly checked={selected} className="h-4 w-4 accent-[#1e3faf]" />
                          <span className="font-bold text-xs">{opt.id}.</span>
                          <MathText text={opt.text} className="text-sm" />
                        </button>
                      );
                    })}
                  </div>
                )}

                {q.type === 'tf' && (
                  <div className="mt-4 space-y-2">
                    {q.options.map((opt: any) => {
                      const tfObj = answers[String(q.id)] || {};
                      const val = tfObj[opt.id];
                      return (
                        <div
                          key={opt.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-[#eaecf0] p-3"
                        >
                          <div className="text-sm text-[#101828]">
                            <strong className="text-[#1e3faf] mr-1.5">{opt.id})</strong>
                            <MathText text={opt.text} />
                          </div>
                          <div className="flex gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setAnswer(q.id, q.displayIndex, { ...tfObj, [opt.id]: true })}
                              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold ${
                                val === true
                                  ? 'bg-[#067647] text-white'
                                  : 'bg-[#f4f6fb] text-[#475467] hover:bg-[#ecfdf3]'
                              }`}
                            >
                              Đúng
                            </button>
                            <button
                              type="button"
                              onClick={() => setAnswer(q.id, q.displayIndex, { ...tfObj, [opt.id]: false })}
                              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold ${
                                val === false
                                  ? 'bg-[#d92d20] text-white'
                                  : 'bg-[#f4f6fb] text-[#475467] hover:bg-[#fef3f2]'
                              }`}
                            >
                              Sai
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {q.type === 'short' && (
                  <div className="mt-4">
                    <input
                      value={answers[String(q.id)] || ''}
                      onChange={(e) => setAnswer(q.id, q.displayIndex, e.target.value)}
                      placeholder="Nhập kết quả ngắn của bạn..."
                      className="w-full max-w-sm rounded-xl border border-[#d0d5dd] px-3.5 py-2.5 text-sm font-bold focus:border-[#1e3faf] focus:outline-none"
                    />
                  </div>
                )}

                {q.type === 'essay' && (
                  <div className="mt-4">
                    <textarea
                      rows={5}
                      value={answers[String(q.id)] || ''}
                      onChange={(e) => setAnswer(q.id, q.displayIndex, e.target.value)}
                      placeholder="Trình bày lời giải tự luận chi tiết tại đây..."
                      className="w-full rounded-xl border border-[#d0d5dd] p-3.5 text-sm focus:border-[#1e3faf] focus:outline-none"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="lg:col-span-3">
          <div className="sticky top-20 rounded-2xl bg-white border border-[#eaecf0] p-4 shadow-sm space-y-4">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#344054]">
              Bảng câu hỏi
            </div>

            <div className="grid grid-cols-5 gap-2">
              {questions.map((q) => {
                const done = isQuestionAnswered(q);
                const isFlag = flagged[q.id];
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => document.getElementById(`q-${q.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
                    className={`h-9 rounded-xl text-xs font-bold border transition ${
                      isFlag
                        ? 'bg-[#fff4e5] border-[#f79009] text-[#b54708]'
                        : done
                          ? 'bg-[#1e3faf] border-[#1e3faf] text-white'
                          : 'bg-white border-[#d0d5dd] text-[#344054] hover:border-[#1e3faf]'
                    }`}
                  >
                    {q.displayIndex}
                  </button>
                );
              })}
            </div>

            <div className="space-y-1.5 text-[11px] text-[#667085] pt-2 border-t border-[#f2f4f7]">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded bg-[#1e3faf]" /> Đã trả lời ({answeredCount})
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded bg-[#fff4e5] border border-[#f79009]" /> Đánh dấu xem lại ({flaggedCount})
              </div>
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded bg-white border border-[#d0d5dd]" /> Chưa làm ({questions.length - answeredCount})
              </div>
            </div>

            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="w-full rounded-xl bg-[#1e3faf] py-2.5 text-xs font-extrabold text-white hover:bg-[#1a3695]"
            >
              Nộp bài thi
            </button>
          </div>
        </div>
      </div>

      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl text-center">
            <CheckCircle2 className="h-12 w-12 text-[#1e3faf] mx-auto mb-3" />
            <h3 className="text-lg font-extrabold text-[#101828]">Xác nhận nộp bài?</h3>
            <p className="mt-1.5 text-xs text-[#475467]">
              Bạn đã trả lời <strong>{answeredCount}/{questions.length}</strong> câu hỏi.
              {questions.length - answeredCount > 0 && (
                <span className="text-[#d92d20] font-semibold">
                  {' '}Còn {questions.length - answeredCount} câu chưa làm.
                </span>
              )}
            </p>
            <div className="mt-5 flex gap-2 justify-center">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="rounded-xl border border-[#d0d5dd] px-4 py-2 text-xs font-bold text-[#344054]"
              >
                Làm tiếp
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleFinalSubmit(false)}
                className="rounded-xl bg-[#1e3faf] px-5 py-2 text-xs font-extrabold text-white hover:bg-[#1a3695] disabled:opacity-60"
              >
                {submitting ? 'Đang nộp...' : 'Đồng ý nộp bài'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
