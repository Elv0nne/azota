import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, GraduationCap, Lock, Mail, Sparkles, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LoginPage: React.FC = () => {
  const { login, switchRole } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const performLogin = async (em: string, pw: string, expectedRole?: 'teacher' | 'student') => {
    setError('');
    setLoading(true);
    try {
      let user = await login(em, pw);
      if (expectedRole && user.role !== expectedRole) {
        user = await switchRole(expectedRole);
      }
      navigate(user.role === 'teacher' ? '/teacher/dashboard' : '/student/home');
    } catch (err: any) {
      setError(err.message || 'Đăng nhập thất bại');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performLogin(email, password);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#152b78] via-[#1e3faf] to-[#3355bf] p-4">
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 rounded-3xl bg-white shadow-2xl overflow-hidden">
        {/* Left Branding Panel */}
        <div className="bg-[#f5f7ff] p-8 flex flex-col justify-between border-b md:border-b-0 md:border-r border-[#dbe3f6]">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="h-10 w-10 rounded-xl bg-[#1e3faf] text-white flex items-center justify-center font-extrabold text-xl">
                A
              </div>
              <span className="text-2xl font-extrabold text-[#1e3faf] tracking-tight">AZOTA</span>
            </div>
            <h2 className="mt-6 text-2xl font-extrabold text-[#101828] leading-snug">
              Nền tảng Tạo Đề Thi & Bài Tập Online Số 1 Việt Nam
            </h2>
            <p className="mt-3 text-sm text-[#475467] leading-relaxed">
              Tạo đề thi từ Word/PDF chỉ trong 1 phút, chấm điểm tự động chuẩn Bộ GD&ĐT 2025, giám sát chống gian lận thông minh và quản lý lớp học toàn diện.
            </p>
          </div>

          <div className="mt-8 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-[#1e3faf]">
              Đăng nhập nhanh tài khoản Demo
            </div>
            <button
              type="button"
              onClick={() => performLogin('giaovien@azota.vn', '123456', 'teacher')}
              disabled={loading}
              className="w-full flex items-center justify-between rounded-2xl bg-white border border-[#dbe3f6] px-4 py-3 text-left hover:border-[#1e3faf] hover:shadow-sm transition"
            >
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-[#eef0fb] text-[#1e3faf] flex items-center justify-center">
                  <UserCheck className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-[#101828]">Tài khoản Giáo viên</div>
                  <div className="text-xs text-[#667085]">giaovien@azota.vn / 123456</div>
                </div>
              </div>
              <span className="text-xs font-bold text-[#1e3faf]">Vào ngay →</span>
            </button>

            <button
              type="button"
              onClick={() => performLogin('hocsinh@azota.vn', '123456', 'student')}
              disabled={loading}
              className="w-full flex items-center justify-between rounded-2xl bg-white border border-[#dbe3f6] px-4 py-3 text-left hover:border-[#1e3faf] hover:shadow-sm transition"
            >
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-[#ecfdf3] text-[#067647] flex items-center justify-center">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-[#101828]">Tài khoản Học sinh</div>
                  <div className="text-xs text-[#667085]">hocsinh@azota.vn / 123456</div>
                </div>
              </div>
              <span className="text-xs font-bold text-[#067647]">Vào ngay →</span>
            </button>
          </div>
        </div>

        {/* Right Login Form */}
        <div className="p-8 flex flex-col justify-center">
          <h1 className="text-2xl font-extrabold text-[#101828]">Đăng nhập</h1>
          <p className="mt-1 text-sm text-[#667085]">Nhập thông tin tài khoản để tiếp tục</p>

          {error && (
            <div className="mt-4 rounded-xl bg-[#fef3f2] border border-[#fecdca] px-3.5 py-2.5 text-sm text-[#d92d20]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#344054] mb-1.5">Email</label>
              <div className="relative">
                <Mail className="h-4 w-4 text-[#98a2b3] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@azota.vn"
                  className="w-full rounded-xl border border-[#d0d5dd] pl-10 pr-4 py-2.5 text-sm focus:border-[#1e3faf] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#344054] mb-1.5">Mật khẩu</label>
              <div className="relative">
                <Lock className="h-4 w-4 text-[#98a2b3] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[#d0d5dd] pl-10 pr-10 py-2.5 text-sm focus:border-[#1e3faf] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#98a2b3] hover:text-[#475467]"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#1e3faf] py-3 text-sm font-bold text-white hover:bg-[#1a3695] shadow-md disabled:opacity-60 transition"
            >
              {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>
          </form>

          <div className="mt-6 flex items-center justify-between text-xs text-[#667085]">
            <span>Chưa có tài khoản?</span>
            <Link to="/register" className="font-bold text-[#1e3faf] hover:underline">
              Đăng ký ngay
            </Link>
          </div>

          <div className="mt-6 pt-5 border-t border-[#f2f4f7] flex items-center gap-2 text-xs text-[#667085]">
            <Sparkles className="h-4 w-4 text-[#1e3faf]" />
            <span>Hoặc truy cập trực tiếp đề thi mẫu:</span>
            <Link to="/exam/TOAN26" className="font-bold text-[#1e3faf] hover:underline">
              TOAN26
            </Link>
            <span>•</span>
            <Link to="/exam/LY12PD" className="font-bold text-[#1e3faf] hover:underline">
              LY12PD
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
