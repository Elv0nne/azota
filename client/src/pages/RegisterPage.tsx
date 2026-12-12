import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'student' | 'teacher'>('student');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await register(name, email, password, role);
      navigate(user.role === 'teacher' ? '/teacher/dashboard' : '/student/home');
    } catch (err: any) {
      setError(err.message || 'Đăng ký thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#152b78] via-[#1e3faf] to-[#3355bf] p-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-[#1e3faf] text-white flex items-center justify-center font-extrabold">
            A
          </div>
          <span className="text-xl font-extrabold text-[#1e3faf]">AZOTA</span>
        </div>

        <h1 className="mt-5 text-2xl font-extrabold text-[#101828]">Tạo tài khoản mới</h1>
        <p className="mt-1 text-sm text-[#667085]">Chọn vai trò để bắt đầu học tập hoặc giảng dạy</p>

        {error && (
          <div className="mt-4 rounded-xl bg-[#fef3f2] border border-[#fecdca] px-3.5 py-2.5 text-sm text-[#d92d20]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setRole('student')}
              className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3.5 transition ${
                role === 'student'
                  ? 'border-[#1e3faf] bg-[#f5f7ff] text-[#1e3faf]'
                  : 'border-[#eaecf0] text-[#475467]'
              }`}
            >
              <GraduationCap className="h-6 w-6" />
              <span className="text-xs font-bold">Tôi là Học sinh</span>
            </button>
            <button
              type="button"
              onClick={() => setRole('teacher')}
              className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3.5 transition ${
                role === 'teacher'
                  ? 'border-[#1e3faf] bg-[#f5f7ff] text-[#1e3faf]'
                  : 'border-[#eaecf0] text-[#475467]'
              }`}
            >
              <UserCheck className="h-6 w-6" />
              <span className="text-xs font-bold">Tôi là Giáo viên</span>
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#344054] mb-1">Họ và tên</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nguyễn Văn A"
              className="w-full rounded-xl border border-[#d0d5dd] px-3.5 py-2.5 text-sm focus:border-[#1e3faf] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#344054] mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@azota.vn"
              className="w-full rounded-xl border border-[#d0d5dd] px-3.5 py-2.5 text-sm focus:border-[#1e3faf] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#344054] mb-1">Mật khẩu</label>
            <input
              type="password"
              required
              minLength={4}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tối thiểu 4 ký tự"
              className="w-full rounded-xl border border-[#d0d5dd] px-3.5 py-2.5 text-sm focus:border-[#1e3faf] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#1e3faf] py-3 text-sm font-bold text-white hover:bg-[#1a3695] shadow-md disabled:opacity-60"
          >
            {loading ? 'Đang tạo tài khoản...' : 'Đăng ký'}
          </button>
        </form>

        <div className="mt-5 text-center text-xs text-[#667085]">
          Đã có tài khoản?{' '}
          <Link to="/login" className="font-bold text-[#1e3faf] hover:underline">
            Đăng nhập
          </Link>
        </div>
      </div>
    </div>
  );
};
