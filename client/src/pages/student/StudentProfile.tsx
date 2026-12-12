import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeftRight,
  Award,
  Calendar,
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  QrCode,
  RefreshCw,
  ShieldCheck,
  User,
  Users,
  X,
} from 'lucide-react';
import { api, formatDateTime } from '../../api';
import { useAuth } from '../../context/AuthContext';

export const StudentProfile: React.FC = () => {
  const { user, refreshUser, switchRole, dateFormat, setDateFormat } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<'overview' | 'scoreboard' | 'account' | 'password' | 'privacy'>(
    (searchParams.get('tab') as any) || 'overview'
  );

  const [scores, setScores] = useState<any[]>([]);
  const [stats, setStats] = useState<any>({ submittedCount: 0, totalAssigned: 0, accuracyPercent: 89, coursesCount: 0, classes: [] });
  const [copiedId, setCopiedId] = useState(false);
  const [classesModal, setClassesModal] = useState(false);

  // Account Info form
  const [form, setForm] = useState({
    name: user?.name || '',
    dob: user?.dob || '2008-05-14',
    gender: user?.gender || 'Nam',
    school: user?.school || 'THPT Chuyên Khoa học Tự nhiên',
    phone: user?.phone || '',
    parent_phone: user?.parent_phone || '',
  });
  const [msg, setMsg] = useState('');

  // Change password form
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showPw, setShowPw] = useState(false);

  // QR Login & Date Format modals
  const [qrModal, setQrModal] = useState(false);
  const [qrToken, setQrToken] = useState(() => `AZOTA-QR-${Date.now()}`);
  const [qrSeconds, setQrSeconds] = useState(600);
  const [unitModal, setUnitModal] = useState(false);

  useEffect(() => {
    api('/student/scoreboard').then((res) => setScores(res.scores || []));
    api('/student/profile-stats').then(setStats).catch(() => {});
  }, []);

  useEffect(() => {
    if (user) {
      setForm({
        name: user.name || '',
        dob: user.dob || '2008-05-14',
        gender: user.gender || 'Nam',
        school: user.school || '',
        phone: user.phone || '',
        parent_phone: user.parent_phone || '',
      });
    }
  }, [user]);

  useEffect(() => {
    if (!qrModal) return;
    const t = setInterval(() => {
      setQrSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [qrModal]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    await api('/auth/profile', { method: 'PUT', body: JSON.stringify(form) });
    await refreshUser();
    setMsg('Đã lưu thay đổi thông tin tài khoản!');
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setMsg('Xác nhận mật khẩu mới không khớp.');
      return;
    }
    try {
      await api('/auth/password', {
        method: 'PUT',
        body: JSON.stringify({
          currentPassword: pwForm.currentPassword,
          newPassword: pwForm.newPassword,
        }),
      });
      setMsg('Cập nhật mật khẩu thành công!');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err: any) {
      setMsg(err.message || 'Lỗi đổi mật khẩu');
    }
  };

  const handleSaveDateFormat = async (fmt: 'dd/mm/yyyy' | 'mm/dd/yyyy') => {
    setDateFormat(fmt);
    await api('/auth/profile', { method: 'PUT', body: JSON.stringify({ date_format: fmt }) });
    setUnitModal(false);
  };

  const handleBecomeTeacher = async () => {
    await switchRole('teacher');
    navigate('/teacher/dashboard');
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
      {/* Left sub-nav matching Azota Profile */}
      <div className="rounded-2xl bg-white border border-[#eaecf0] p-3 h-fit space-y-1 shadow-sm">
        <button
          onClick={() => { setMsg(''); setTab('overview'); }}
          className={`w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold ${
            tab === 'overview' ? 'bg-[#eef0fb] text-[#1e3faf]' : 'text-[#475467] hover:bg-[#f4f6fb]'
          }`}
        >
          <User className="h-4 w-4" /> Tổng quan
        </button>

        <div className="px-3 pt-3 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-[#98a2b3]">
          HỌC TẬP
        </div>
        <button
          onClick={() => { setMsg(''); setTab('scoreboard'); }}
          className={`w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold ${
            tab === 'scoreboard' ? 'bg-[#eef0fb] text-[#1e3faf]' : 'text-[#475467] hover:bg-[#f4f6fb]'
          }`}
        >
          <Award className="h-4 w-4" /> Bảng điểm
        </button>

        <div className="px-3 pt-3 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-[#98a2b3]">
          TÀI KHOẢN
        </div>
        <button
          onClick={() => { setMsg(''); setTab('account'); }}
          className={`w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold ${
            tab === 'account' ? 'bg-[#eef0fb] text-[#1e3faf]' : 'text-[#475467] hover:bg-[#f4f6fb]'
          }`}
        >
          <User className="h-4 w-4" /> Thông tin tài khoản
        </button>
        <button
          onClick={() => { setMsg(''); setTab('password'); }}
          className={`w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold ${
            tab === 'password' ? 'bg-[#eef0fb] text-[#1e3faf]' : 'text-[#475467] hover:bg-[#f4f6fb]'
          }`}
        >
          <KeyRound className="h-4 w-4" /> Đổi mật khẩu
        </button>
        <button
          onClick={() => {
            setQrToken(`AZOTA-QR-${user?.student_code}-${Date.now()}`);
            setQrSeconds(600);
            setQrModal(true);
          }}
          className="w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold text-[#475467] hover:bg-[#f4f6fb]"
        >
          <QrCode className="h-4 w-4" /> QR đăng nhập
        </button>
        <button
          onClick={() => setUnitModal(true)}
          className="w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold text-[#475467] hover:bg-[#f4f6fb]"
        >
          <Calendar className="h-4 w-4" /> Đơn vị đo
        </button>

        <div className="px-3 pt-3 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-[#98a2b3]">
          QUYỀN RIÊNG TƯ
        </div>
        <button
          onClick={() => { setMsg(''); setTab('privacy'); }}
          className={`w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-bold ${
            tab === 'privacy' ? 'bg-[#eef0fb] text-[#1e3faf]' : 'text-[#475467] hover:bg-[#f4f6fb]'
          }`}
        >
          <ShieldCheck className="h-4 w-4" /> Quyền riêng tư
        </button>
      </div>

      {/* Right Content */}
      <div className="md:col-span-3 space-y-5">
        {tab === 'overview' && (
          <>
            <div className="rounded-2xl bg-white border border-[#eaecf0] p-6 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div
                  style={{ backgroundColor: user?.avatar_color || '#1e3faf' }}
                  className="h-14 w-14 rounded-2xl text-white flex items-center justify-center text-xl font-extrabold"
                >
                  {user?.name?.charAt(0)}
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-[#101828]">{user?.name}</h2>
                  <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-[#667085]">
                    <span>{user?.email}</span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(user?.student_code || '');
                        setCopiedId(true);
                        setTimeout(() => setCopiedId(false), 1500);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#f4f6fb] px-2 py-0.5 font-bold text-[#344054]"
                    >
                      {copiedId ? <Check className="h-3 w-3 text-[#067647]" /> : <Copy className="h-3 w-3" />}
                      ID {user?.student_code}
                    </button>
                    <button
                      onClick={() => setClassesModal(true)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#eef0fb] px-2.5 py-0.5 font-bold text-[#1e3faf]"
                    >
                      <Users className="h-3 w-3" /> Xem {stats.classes?.length || 0} lớp
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* 3 Azota KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm">
                <div className="text-xs font-bold text-[#667085]">Bài đã nộp</div>
                <div className="mt-1 text-2xl font-extrabold text-[#101828]">
                  {stats.submittedCount} / {stats.totalAssigned}
                </div>
              </div>
              <div className="rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm">
                <div className="text-xs font-bold text-[#667085]">Câu trả lời đúng</div>
                <div className="mt-1 text-2xl font-extrabold text-[#067647]">{stats.accuracyPercent}%</div>
              </div>
              <div className="rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm">
                <div className="text-xs font-bold text-[#667085]">Khóa học</div>
                <div className="mt-1 text-2xl font-extrabold text-[#1e3faf]">{stats.coursesCount}</div>
              </div>
            </div>

            <div className="rounded-2xl bg-gradient-to-r from-[#eef0fb] to-[#dbe3f6] border border-[#c7d3f4] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-extrabold text-[#101828]">Trở thành giáo viên</h3>
                <p className="text-xs text-[#344054] mt-0.5">
                  Chuyển đổi không gian làm việc sang Giáo viên để tạo đề thi, giao bài tập và quản lý lớp học.
                </p>
              </div>
              <button
                onClick={handleBecomeTeacher}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1e3faf] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1a3695] shrink-0"
              >
                <ArrowLeftRight className="h-4 w-4" />
                Trở thành giáo viên
              </button>
            </div>
          </>
        )}

        {tab === 'scoreboard' && (
          <div className="rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm">
            <h3 className="text-base font-extrabold text-[#101828] mb-1">Bảng điểm</h3>
            <p className="text-xs text-[#667085] mb-4">Điểm của bạn theo từng lớp và môn học.</p>
            {scores.length === 0 ? (
              <p className="text-sm text-[#667085]">Chưa có dữ liệu điểm.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#eaecf0] text-xs font-bold text-[#667085]">
                      <th className="py-2.5">Bài thi / Bài tập</th>
                      <th className="py-2.5">Môn</th>
                      <th className="py-2.5">Ngày nộp</th>
                      <th className="py-2.5 text-right">Điểm</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f2f4f7]">
                    {scores.map((s, idx) => (
                      <tr key={idx}>
                        <td className="py-3 font-semibold text-[#101828]">{s.title}</td>
                        <td className="py-3 text-xs text-[#475467]">{s.subject}</td>
                        <td className="py-3 text-xs text-[#667085]">{formatDateTime(s.submitted_at, dateFormat)}</td>
                        <td className="py-3 text-right font-extrabold text-[#1e3faf]">
                          {s.score !== null && s.score !== undefined ? `${s.score} đ` : 'Chờ chấm'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === 'account' && (
          <form onSubmit={handleSaveProfile} className="rounded-2xl bg-white border border-[#eaecf0] p-6 shadow-sm space-y-5">
            <div>
              <h3 className="text-base font-extrabold text-[#101828]">Thông tin tài khoản</h3>
              <p className="text-xs text-[#667085]">Quản lý hồ sơ cá nhân, trường học và liên hệ phụ huynh</p>
            </div>
            {msg && <p className="text-xs font-bold text-[#067647]">{msg}</p>}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1">Họ và tên</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-[#d0d5dd] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1">Tên đăng nhập</label>
                <input
                  disabled
                  value={user?.username || user?.email?.split('@')[0] || ''}
                  className="w-full rounded-xl border border-[#eaecf0] bg-[#f9fafb] px-3.5 py-2 text-sm text-[#667085]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1">Ngày sinh</label>
                <input
                  type="date"
                  value={form.dob}
                  onChange={(e) => setForm({ ...form, dob: e.target.value })}
                  className="w-full rounded-xl border border-[#d0d5dd] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1">Giới tính</label>
                <div className="flex gap-3 pt-1.5">
                  {['Nam', 'Nữ'].map((g) => (
                    <label key={g} className="inline-flex items-center gap-2 text-sm cursor-pointer">
                      <input
                        type="radio"
                        checked={form.gender === g}
                        onChange={() => setForm({ ...form, gender: g })}
                        className="accent-[#1e3faf]"
                      />
                      {g}
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1">Trường học</label>
                <input
                  value={form.school}
                  onChange={(e) => setForm({ ...form, school: e.target.value })}
                  placeholder="Nhập tên trường..."
                  className="w-full rounded-xl border border-[#d0d5dd] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1">Email</label>
                <input
                  disabled
                  value={user?.email || ''}
                  className="w-full rounded-xl border border-[#eaecf0] bg-[#f9fafb] px-3.5 py-2 text-sm text-[#667085]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1">Số điện thoại</label>
                <input
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="Chưa cập nhật"
                  className="w-full rounded-xl border border-[#d0d5dd] px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1">Số điện thoại phụ huynh</label>
                <input
                  value={form.parent_phone}
                  onChange={(e) => setForm({ ...form, parent_phone: e.target.value })}
                  placeholder="Nhận thông báo bài tập và điểm"
                  className="w-full rounded-xl border border-[#d0d5dd] px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <button type="submit" className="rounded-xl bg-[#1e3faf] px-6 py-2.5 text-xs font-bold text-white">
              Lưu thay đổi
            </button>
          </form>
        )}

        {tab === 'password' && (
          <form onSubmit={handleChangePassword} className="rounded-2xl bg-white border border-[#eaecf0] p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#101828]">Đổi mật khẩu</h3>
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#1e3faf]"
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                {showPw ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              </button>
            </div>
            {msg && <p className="text-xs font-bold text-[#1e3faf]">{msg}</p>}
            <div>
              <label className="block text-xs font-bold text-[#344054] mb-1">Mật khẩu hiện tại</label>
              <input
                type={showPw ? 'text' : 'password'}
                required
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                className="w-full max-w-md rounded-xl border border-[#d0d5dd] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#344054] mb-1">Mật khẩu mới (tối thiểu 6 ký tự)</label>
              <input
                type={showPw ? 'text' : 'password'}
                required
                minLength={6}
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                className="w-full max-w-md rounded-xl border border-[#d0d5dd] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#344054] mb-1">Xác nhận mật khẩu mới</label>
              <input
                type={showPw ? 'text' : 'password'}
                required
                minLength={6}
                value={pwForm.confirmPassword}
                onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                className="w-full max-w-md rounded-xl border border-[#d0d5dd] px-3.5 py-2 text-sm"
              />
            </div>
            <button type="submit" className="rounded-xl bg-[#1e3faf] px-5 py-2.5 text-xs font-bold text-white">
              Cập nhật
            </button>
          </form>
        )}

        {tab === 'privacy' && (
          <div className="rounded-2xl bg-white border border-[#eaecf0] p-6 shadow-sm space-y-4">
            <h3 className="text-base font-extrabold text-[#101828]">Điều khoản sử dụng & Chính sách bảo mật</h3>
            <p className="text-xs text-[#475467]">
              Đã đồng ý lúc:{' '}
              <strong>{formatDateTime(user?.privacy_accepted_at || '2026-11-29T18:49:00Z', dateFormat)}</strong>
            </p>
            <div className="rounded-xl bg-[#f9fafb] border border-[#eaecf0] p-4 text-xs text-[#475467] leading-relaxed">
              Azota Clone cam kết bảo vệ dữ liệu học tập, điểm số và thông tin cá nhân của học sinh và giáo viên theo tiêu chuẩn an toàn thông tin giáo dục.
            </div>
          </div>
        )}
      </div>

      {/* Lớp học modal */}
      {classesModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#101828]">Lớp học đã tham gia</h3>
              <button onClick={() => setClassesModal(false)}>
                <X className="h-5 w-5 text-[#667085]" />
              </button>
            </div>
            <div className="space-y-2">
              {(stats.classes || []).map((c: any) => (
                <div key={c.id} className="rounded-xl bg-[#f5f7ff] px-3.5 py-2.5 text-xs font-bold text-[#101828]">
                  {c.name}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* QR đăng nhập Modal */}
      {qrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl text-center space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#101828]">QR đăng nhập</h3>
              <button onClick={() => setQrModal(false)}>
                <X className="h-5 w-5 text-[#667085]" />
              </button>
            </div>
            <p className="text-xs text-[#475467]">Quét mã để đăng nhập trên thiết bị khác</p>
            <div className="inline-block rounded-2xl bg-[#f5f7ff] p-4 border border-[#dbe3f6]">
              <QRCodeSVG value={qrToken} size={170} fgColor="#1e3faf" />
            </div>
            <div className="text-xs font-bold text-[#1e3faf]">Mã hết hạn sau {qrSeconds}s</div>
            <button
              onClick={() => {
                setQrToken(`AZOTA-QR-${user?.student_code}-${Date.now()}`);
                setQrSeconds(600);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#eef0fb] px-4 py-2 text-xs font-bold text-[#1e3faf]"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Làm mới
            </button>
            <div className="rounded-xl bg-[#fff4e5] border border-[#fedf89] p-3 text-[11px] text-[#b54708]">
              Không chia sẻ mã QR này cho bất kỳ ai để bảo vệ tài khoản của bạn.
            </div>
          </div>
        </div>
      )}

      {/* Đơn vị đo (Date format) Modal */}
      {unitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#101828]">Đơn vị đo (Định dạng ngày)</h3>
              <button onClick={() => setUnitModal(false)}>
                <X className="h-5 w-5 text-[#667085]" />
              </button>
            </div>
            <p className="text-xs text-[#667085]">Chọn cách viết ngày tháng năm trên mọi màn.</p>
            <div className="space-y-2">
              {(['dd/mm/yyyy', 'mm/dd/yyyy'] as const).map((fmt) => (
                <button
                  key={fmt}
                  onClick={() => handleSaveDateFormat(fmt)}
                  className={`w-full flex items-center justify-between rounded-xl border px-4 py-3 text-xs font-bold ${
                    dateFormat === fmt ? 'border-[#1e3faf] bg-[#f5f7ff] text-[#1e3faf]' : 'border-[#eaecf0]'
                  }`}
                >
                  <span>{fmt}</span>
                  <span>{fmt === 'dd/mm/yyyy' ? '12/12/2026 (Mặc định)' : '12/12/2026 (Mỹ)'}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
