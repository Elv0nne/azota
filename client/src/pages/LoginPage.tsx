import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { AlertCircle, Eye, EyeOff, QrCode, RefreshCw, X } from 'lucide-react';
import { AuthLayout } from '../components/AuthLayout';
import { useAuth } from '../context/AuthContext';

export const LoginPage: React.FC = () => {
  const { login, switchRole } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [touched, setTouched] = useState({ username: false, password: false });
  const [toastError, setToastError] = useState('');
  const [loading, setLoading] = useState(false);

  // Modals: QR login, Forgot password, OAuth notice
  const [qrModal, setQrModal] = useState(false);
  const [qrCodeVal, setQrCodeVal] = useState(() => `AZOTA-LOGIN-${Date.now()}`);
  const [qrCountdown, setQrCountdown] = useState(600);
  const [forgotModal, setForgotModal] = useState(false);
  const [forgotInput, setForgotInput] = useState('');
  const [forgotMsg, setForgotMsg] = useState('');

  useEffect(() => {
    if (!qrModal) return;
    const t = setInterval(() => setQrCountdown((c) => (c > 0 ? c - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [qrModal]);

  const usernameErr =
    touched.username && !username.trim()
      ? 'Vui lòng nhập đúng số điện thoại, email hoặc username của bạn'
      : '';
  const passwordErr =
    touched.password && !password ? 'Vui lòng nhập mật khẩu.' : '';

  const performLogin = async (ident: string, pw: string, expectedRole?: 'teacher' | 'student') => {
    setToastError('');
    setLoading(true);
    try {
      let user = await login(ident, pw);
      if (expectedRole && user.role !== expectedRole) {
        user = await switchRole(expectedRole);
      }
      navigate(user.role === 'teacher' ? '/teacher/dashboard' : '/student/home');
    } catch (err: any) {
      setToastError(err.message || 'Tài khoản hoặc mật khẩu không chính xác');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ username: true, password: true });
    if (!username.trim() || !password) {
      setToastError('Vui lòng nhập đầy đủ thông tin');
      return;
    }
    performLogin(username, password);
  };

  return (
    <AuthLayout>
      {/* Top-center Azota red error toast */}
      {toastError && (
        <div className="mb-4 flex items-center gap-2 rounded-xl bg-[#fef2f2] border border-[#fecaca] px-3.5 py-2.5 text-xs font-semibold text-[#dc2626]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{toastError}</span>
        </div>
      )}

      <h2 className="text-2xl font-extrabold text-center text-[#1e293b]">Đăng nhập</h2>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
        <div>
          <input
            type="text"
            value={username}
            onBlur={() => setTouched((t) => ({ ...t, username: true }))}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Nhập số điện thoại, email hoặc username"
            className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-[#1e293b] placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-amber-500/35 focus:border-amber-500 ${
              usernameErr ? 'border-[#dc2626]' : 'border-[#cbd5e1]'
            }`}
          />
          {usernameErr && <p className="mt-1 text-xs font-medium text-[#dc2626]">{usernameErr}</p>}
        </div>

        <div>
          <div className="relative">
            <input
              type={showPass ? 'text' : 'password'}
              value={password}
              onBlur={() => setTouched((t) => ({ ...t, password: true }))}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mật khẩu"
              className={`w-full rounded-xl border pl-3.5 pr-10 py-2.5 text-sm text-[#1e293b] placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-amber-500/35 focus:border-amber-500 ${
                passwordErr ? 'border-[#dc2626]' : 'border-[#cbd5e1]'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPass(!showPass)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94a3b8] hover:text-[#475569]"
              aria-label="Hiện/ẩn mật khẩu"
            >
              {showPass ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </button>
          </div>
          {passwordErr && <p className="mt-1 text-xs font-medium text-[#dc2626]">{passwordErr}</p>}
        </div>

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setForgotMsg('');
              setForgotModal(true);
            }}
            className="text-xs font-semibold text-[#1E40AF] hover:underline"
          >
            Quên mật khẩu?
          </button>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-[#1E40AF] py-2.5 text-sm font-bold text-white hover:bg-[#1e3a8a] transition shadow-sm disabled:opacity-60"
        >
          {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </button>
      </form>

      <div className="mt-4 text-center text-xs text-[#475569]">
        Bạn chưa có tài khoản?{' '}
        <Link to="/register" className="font-bold text-[#1E40AF] hover:underline">
          Tạo một tài khoản mới
        </Link>
      </div>

      {/* Divider "Hoặc" */}
      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-[#e2e8f0]" />
        <span className="text-xs font-medium text-[#64748b]">Hoặc</span>
        <div className="h-px flex-1 bg-[#e2e8f0]" />
      </div>

      {/* 3 Equal-width outlined alternative login buttons: Google | Microsoft | Qrcode */}
      <div className="grid grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => performLogin('hocsinh@azota.vn', '123456', 'student')}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-[#cbd5e1] bg-white py-2 px-2 text-xs font-semibold text-[#334155] hover:bg-[#f8fafc] transition"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M23.7 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.6c-.3 1.5-1.1 2.8-2.4 3.6v3h3.9c2.3-2.1 3.6-5.2 3.6-8.7z" />
            <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.2 0-5.9-2.1-6.8-5H1.2v3.1C3.2 21.3 7.3 24 12 24z" />
            <path fill="#FBBC05" d="M5.2 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.2C.4 8.2 0 10.1 0 12s.4 3.8 1.2 5.4l4-3.1z" />
            <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4C17.9 1.2 15.2 0 12 0 7.3 0 3.2 2.7 1.2 6.6l4 3.1c.9-2.9 3.6-4.9 6.8-4.9z" />
          </svg>
          <span>Google</span>
        </button>

        <button
          type="button"
          onClick={() => performLogin('giaovien@azota.vn', '123456', 'teacher')}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-[#cbd5e1] bg-white py-2 px-2 text-xs font-semibold text-[#334155] hover:bg-[#f8fafc] transition"
        >
          <svg className="h-4 w-4" viewBox="0 0 21 21">
            <rect x="1" y="1" width="9" height="9" fill="#f25022" />
            <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
            <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
            <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
          </svg>
          <span>Microsoft</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setQrCodeVal(`AZOTA-LOGIN-${Date.now()}`);
            setQrCountdown(600);
            setQrModal(true);
          }}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-[#cbd5e1] bg-white py-2 px-2 text-xs font-semibold text-[#334155] hover:bg-[#f8fafc] transition"
        >
          <QrCode className="h-4 w-4 text-[#1E40AF]" />
          <span>Qrcode</span>
        </button>
      </div>

      {/* Quick Demo Buttons for instant evaluation */}
      <div className="mt-5 pt-4 border-t border-[#f1f5f9] space-y-2">
        <div className="text-[11px] font-bold uppercase tracking-wider text-[#64748b] text-center">
          Dùng thử nhanh tài khoản Demo
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => performLogin('giaovien@azota.vn', '123456', 'teacher')}
            className="rounded-xl bg-[#eef2ff] border border-[#c7d2fe] py-2 px-3 text-xs font-bold text-[#1E40AF] hover:bg-[#e0e7ff]"
          >
            Tài khoản Giáo viên
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => performLogin('hocsinh@azota.vn', '123456', 'student')}
            className="rounded-xl bg-[#ecfdf5] border border-[#a7f3d0] py-2 px-3 text-xs font-bold text-[#065f46] hover:bg-[#d1fae5]"
          >
            Tài khoản Học sinh
          </button>
        </div>
        <div className="text-center text-[11px] text-[#64748b] pt-1">
          Thi nhanh không cần đăng nhập:{' '}
          <Link to="/exam/TOAN26" className="font-bold text-[#1E40AF] hover:underline">
            TOAN26
          </Link>
          {' · '}
          <Link to="/exam/BAI9SU" className="font-bold text-[#1E40AF] hover:underline">
            BAI9SU
          </Link>
          {' · '}
          <Link to="/exam/LY12PD" className="font-bold text-[#1E40AF] hover:underline">
            LY12PD
          </Link>
        </div>
      </div>

      {/* QR Login Modal */}
      {qrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl text-center space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#1e293b]">Đăng nhập bằng Qrcode</h3>
              <button type="button" onClick={() => setQrModal(false)}>
                <X className="h-5 w-5 text-[#64748b]" />
              </button>
            </div>
            <p className="text-xs text-[#475569]">Mở ứng dụng Azota trên điện thoại để quét mã đăng nhập</p>
            <div className="inline-block rounded-2xl bg-[#f8fafc] p-4 border border-[#e2e8f0]">
              <QRCodeSVG value={qrCodeVal} size={170} fgColor="#1E40AF" />
            </div>
            <div className="text-xs font-bold text-[#1E40AF]">Mã hết hạn sau {qrCountdown}s</div>
            <button
              type="button"
              onClick={() => {
                setQrCodeVal(`AZOTA-LOGIN-${Date.now()}`);
                setQrCountdown(600);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#eef2ff] px-4 py-2 text-xs font-bold text-[#1E40AF]"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Làm mới mã QR
            </button>
          </div>
        </div>
      )}

      {/* Forgot Password Modal */}
      {forgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#1e293b]">Khôi phục mật khẩu</h3>
              <button type="button" onClick={() => setForgotModal(false)}>
                <X className="h-5 w-5 text-[#64748b]" />
              </button>
            </div>
            <p className="text-xs text-[#475569]">
              Nhập số điện thoại hoặc email đã đăng ký để nhận hướng dẫn đặt lại mật khẩu.
            </p>
            <input
              value={forgotInput}
              onChange={(e) => setForgotInput(e.target.value)}
              placeholder="Số điện thoại hoặc email"
              className="w-full rounded-xl border border-[#cbd5e1] px-3.5 py-2 text-sm focus:outline-none focus:border-amber-500"
            />
            {forgotMsg && <p className="text-xs font-semibold text-[#065f46]">{forgotMsg}</p>}
            <button
              type="button"
              onClick={() =>
                setForgotMsg(
                  forgotInput.trim()
                    ? `Đã gửi liên kết khôi phục tới "${forgotInput.trim()}". (Tài khoản Demo dùng mật khẩu: 123456)`
                    : 'Vui lòng nhập email hoặc số điện thoại.'
                )
              }
              className="w-full rounded-xl bg-[#1E40AF] py-2.5 text-xs font-bold text-white"
            >
              Gửi yêu cầu
            </button>
          </div>
        </div>
      )}
    </AuthLayout>
  );
};
