import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ChevronRight,
  Eye,
  EyeOff,
  GraduationCap,
  Pencil,
  Presentation,
  User,
} from 'lucide-react';
import { AuthLayout } from '../components/AuthLayout';
import { useAuth } from '../context/AuthContext';

const CURRENT_YEAR = new Date().getFullYear();
const BIRTH_YEARS = Array.from({ length: 96 }, (_, i) => 2021 - i);

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  // Azota 3-Step Age-Gated Flow: 1 (Birth year) -> 2 (Role select if >=16) -> 3 (Form)
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [birthYear, setBirthYear] = useState<number | ''>('');
  const [yearError, setYearError] = useState('');

  const [role, setRole] = useState<'student' | 'teacher'>('student');
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [showPass, setShowPass] = useState(false);

  const [touched, setTouched] = useState({ name: false, identifier: false, password: false, parentEmail: false });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const age = birthYear ? CURRENT_YEAR - Number(birthYear) : 0;
  const isUnder16 = Boolean(birthYear && age < 16);

  const handleStep1Next = (e: React.FormEvent) => {
    e.preventDefault();
    if (!birthYear) {
      setYearError('Vui lòng chọn năm sinh');
      return;
    }
    setYearError('');
    if (CURRENT_YEAR - Number(birthYear) < 16) {
      setRole('student');
      setStep(3);
    } else {
      setStep(2);
    }
  };

  const nameErr = touched.name && !name.trim() ? 'Vui lòng nhập họ và tên.' : '';
  const identErr =
    touched.identifier && !identifier.trim() ? 'Vui lòng nhập đúng số điện thoại hoặc email' : '';
  const passErr = touched.password && !password ? 'Vui lòng nhập mật khẩu.' : '';
  const parentErr =
    isUnder16 && touched.parentEmail && parentEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(parentEmail.trim())
      ? 'Email phụ huynh không đúng định dạng'
      : '';

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ name: true, identifier: true, password: true, parentEmail: true });
    setError('');
    if (!name.trim() || !identifier.trim() || !password) {
      setError('Vui lòng nhập đầy đủ thông tin');
      return;
    }
    if (password.length < 4) {
      setError('Mật khẩu phải có ít nhất 4 ký tự.');
      return;
    }
    if (isUnder16 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(parentEmail.trim())) {
      setError('Vui lòng nhập đúng email của cha mẹ / người giám hộ.');
      return;
    }
    setLoading(true);
    try {
      const user = await register(name, identifier, password, isUnder16 ? 'student' : role, {
        birthYear: birthYear ? Number(birthYear) : undefined,
        parentEmail: isUnder16 ? parentEmail.trim() : undefined,
      });
      navigate(user.role === 'teacher' ? '/teacher/dashboard' : '/student/home');
    } catch (err: any) {
      setError(err.message || 'Đăng ký thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <h2 className="text-2xl font-extrabold text-center text-[#1e293b]">Đăng ký</h2>

      {/* STEP 1/2: Birth Year Gate */}
      {step === 1 && (
        <form onSubmit={handleStep1Next} className="mt-5 space-y-4">
          <div>
            <div className="grid grid-cols-2 gap-2">
              <div className="h-1.5 rounded-full bg-[#1E40AF]" />
              <div className="h-1.5 rounded-full bg-[#e2e8f0]" />
            </div>
            <div className="mt-1.5 text-[11px] font-semibold text-[#64748b]">Bước 1/2 · Năm sinh</div>
          </div>

          <div>
            <h3 className="text-base font-bold text-[#1e293b]">Bạn sinh năm nào?</h3>
            <p className="mt-1 text-xs text-[#64748b] leading-relaxed">
              Azota dùng năm sinh để tính tuổi và áp dụng đúng chính sách bảo vệ dữ liệu cá nhân của trẻ em.
            </p>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#334155] mb-1.5">Năm sinh</label>
            <select
              value={birthYear}
              onChange={(e) => {
                setBirthYear(e.target.value ? Number(e.target.value) : '');
                setYearError('');
              }}
              className="w-full rounded-xl border border-[#cbd5e1] bg-white px-3.5 py-2.5 text-sm text-[#1e293b] focus:outline-none focus:border-amber-500"
            >
              <option value="" disabled>
                Chọn năm sinh
              </option>
              {BIRTH_YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            {yearError && (
              <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-[#dc2626]">
                <AlertCircle className="h-3.5 w-3.5" />
                {yearError}
              </div>
            )}
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-[#1E40AF] py-2.5 text-sm font-bold text-white hover:bg-[#1e3a8a] transition"
          >
            Tiếp tục
          </button>

          <div className="text-center text-xs text-[#475569] pt-1">
            Bạn đã có tài khoản?{' '}
            <Link to="/login" className="font-bold text-[#1E40AF] hover:underline">
              Đăng nhập
            </Link>
          </div>
        </form>
      )}

      {/* STEP 2/2: Role Selection (age >= 16) */}
      {step === 2 && (
        <div className="mt-5 space-y-4">
          <div>
            <div className="grid grid-cols-2 gap-2">
              <div className="h-1.5 rounded-full bg-[#1E40AF]" />
              <div className="h-1.5 rounded-full bg-[#1E40AF]" />
            </div>
            <div className="mt-1.5 text-[11px] font-semibold text-[#64748b]">Bước 2/2 · Chọn vai trò</div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#1e293b]">Bạn là ai?</h3>
              <p className="text-xs text-[#64748b]">Chọn vai trò để tạo tài khoản phù hợp.</p>
            </div>

            <div className="inline-flex items-center gap-2 rounded-full bg-[#f1f5f9] px-3 py-1 text-xs font-semibold text-[#334155]">
              <span>
                Năm sinh: {birthYear} · {age} tuổi
              </span>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1 rounded-full bg-white border border-[#e2e8f0] px-2 py-0.5 text-[11px] font-bold text-[#1E40AF]"
              >
                <Pencil className="h-2.5 w-2.5" /> Đổi
              </button>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <button
              type="button"
              onClick={() => {
                setRole('student');
                setStep(3);
              }}
              className="w-full flex items-center justify-between rounded-2xl border border-[#e2e8f0] bg-white p-4 text-left hover:border-[#1E40AF] hover:bg-[#f8fafc] transition"
            >
              <div className="flex items-center gap-3.5">
                <div className="h-11 w-11 rounded-xl bg-[#eef2ff] text-[#1E40AF] flex items-center justify-center shrink-0">
                  <GraduationCap className="h-6 w-6" />
                </div>
                <div>
                  <div className="text-sm font-bold text-[#1e293b]">Tôi là học sinh</div>
                  <div className="text-xs text-[#64748b]">Làm bài, thi và xem kết quả trong lớp</div>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-[#94a3b8]" />
            </button>

            <button
              type="button"
              onClick={() => {
                setRole('teacher');
                setStep(3);
              }}
              className="w-full flex items-center justify-between rounded-2xl border border-[#e2e8f0] bg-white p-4 text-left hover:border-[#1E40AF] hover:bg-[#f8fafc] transition"
            >
              <div className="flex items-center gap-3.5">
                <div className="h-11 w-11 rounded-xl bg-[#ecfdf5] text-[#059669] flex items-center justify-center shrink-0">
                  <Presentation className="h-6 w-6" />
                </div>
                <div>
                  <div className="text-sm font-bold text-[#1e293b]">Tôi là giáo viên</div>
                  <div className="text-xs text-[#64748b]">Tạo đề, giao bài và chấm điểm</div>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-[#94a3b8]" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Registration Form */}
      {step === 3 && (
        <div className="mt-4 space-y-4">
          {/* Centered Age Pill */}
          <div className="flex justify-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#f1f5f9] px-3 py-1 text-xs font-semibold text-[#334155]">
              <span>
                Năm sinh: {birthYear} · {age} tuổi
              </span>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1 rounded-full bg-white border border-[#e2e8f0] px-2 py-0.5 text-[11px] font-bold text-[#1E40AF]"
              >
                <Pencil className="h-2.5 w-2.5" /> Đổi
              </button>
            </div>
          </div>

          {/* Role Tabs with primary-blue bottom underline */}
          <div className="flex border-b border-[#e2e8f0]">
            <button
              type="button"
              onClick={() => setRole('student')}
              className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 text-xs font-bold border-b-2 transition ${
                role === 'student'
                  ? 'border-[#1E40AF] text-[#1E40AF]'
                  : 'border-transparent text-[#64748b] hover:text-[#334155]'
              }`}
            >
              <GraduationCap className="h-4 w-4" />
              Học sinh
            </button>
            {!isUnder16 && (
              <button
                type="button"
                onClick={() => setRole('teacher')}
                className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 text-xs font-bold border-b-2 transition ${
                  role === 'teacher'
                    ? 'border-[#1E40AF] text-[#1E40AF]'
                    : 'border-transparent text-[#64748b] hover:text-[#334155]'
                }`}
              >
                <User className="h-4 w-4" />
                Giáo viên
              </button>
            )}
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-xl bg-[#fef2f2] border border-[#fecaca] px-3.5 py-2.5 text-xs font-semibold text-[#dc2626]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleRegisterSubmit} className="space-y-3.5" noValidate>
            <div>
              <input
                value={name}
                onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                onChange={(e) => setName(e.target.value)}
                placeholder="Họ tên"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/35 focus:border-amber-500 ${
                  nameErr ? 'border-[#dc2626]' : 'border-[#cbd5e1]'
                }`}
              />
              {nameErr && <p className="mt-1 text-xs font-medium text-[#dc2626]">{nameErr}</p>}
            </div>

            <div>
              <input
                value={identifier}
                onBlur={() => setTouched((t) => ({ ...t, identifier: true }))}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Nhập số điện thoại hoặc email"
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/35 focus:border-amber-500 ${
                  identErr ? 'border-[#dc2626]' : 'border-[#cbd5e1]'
                }`}
              />
              {identErr && <p className="mt-1 text-xs font-medium text-[#dc2626]">{identErr}</p>}
            </div>

            <div>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mật khẩu"
                  className={`w-full rounded-xl border pl-3.5 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/35 focus:border-amber-500 ${
                    passErr ? 'border-[#dc2626]' : 'border-[#cbd5e1]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94a3b8]"
                >
                  {showPass ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </button>
              </div>
              {passErr && <p className="mt-1 text-xs font-medium text-[#dc2626]">{passErr}</p>}
            </div>

            {isUnder16 && (
              <div className="space-y-2.5">
                <div className="rounded-xl bg-[#ffedd5] border border-[#fed7aa] p-3 text-xs text-[#c2410c] leading-relaxed">
                  Bạn dưới 16 tuổi nên cần cha mẹ hoặc người giám hộ xác nhận. Azota sẽ gửi đường dẫn xác nhận tới email bên dưới. Trong lúc chờ, bạn vẫn làm bài, thi và xem kết quả bình thường.
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#334155] mb-1">
                    Email của cha mẹ / người giám hộ
                  </label>
                  <input
                    type="email"
                    value={parentEmail}
                    onBlur={() => setTouched((t) => ({ ...t, parentEmail: true }))}
                    onChange={(e) => setParentEmail(e.target.value)}
                    placeholder="Nhập email phụ huynh"
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/35 focus:border-amber-500 ${
                      parentErr ? 'border-[#dc2626]' : 'border-[#cbd5e1]'
                    }`}
                  />
                  {parentErr && <p className="mt-1 text-xs font-medium text-[#dc2626]">{parentErr}</p>}
                </div>
              </div>
            )}

            {/* Passive Terms & Privacy Notice (No Checkbox, matching Azota) */}
            <p className="text-[11px] text-[#64748b] leading-relaxed">
              Bằng cách ấn vào nút &quot;Đăng ký&quot; Tôi đồng ý với{' '}
              <span className="font-semibold text-[#1E40AF]">Điều Khoản Sử Dụng</span> và{' '}
              <span className="font-semibold text-[#1E40AF]">Chính Sách Bảo Mật</span> của AZOTA.
            </p>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#1E40AF] py-2.5 text-sm font-bold text-white hover:bg-[#1e3a8a] transition disabled:opacity-60"
            >
              {loading ? 'Đang đăng ký...' : 'Đăng ký'}
            </button>
          </form>

          <div className="text-center text-xs text-[#475569]">
            Bạn đã có tài khoản?{' '}
            <Link to="/login" className="font-bold text-[#1E40AF] hover:underline">
              Đăng nhập
            </Link>
          </div>

          <div className="my-3 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#e2e8f0]" />
            <span className="text-xs font-medium text-[#64748b]">Hoặc</span>
            <div className="h-px flex-1 bg-[#e2e8f0]" />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="flex items-center justify-center gap-2 rounded-xl border border-[#cbd5e1] bg-white py-2 text-xs font-semibold text-[#334155] hover:bg-[#f8fafc]"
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
              onClick={() => navigate('/login')}
              className="flex items-center justify-center gap-2 rounded-xl border border-[#cbd5e1] bg-white py-2 text-xs font-semibold text-[#334155] hover:bg-[#f8fafc]"
            >
              <svg className="h-4 w-4" viewBox="0 0 21 21">
                <rect x="1" y="1" width="9" height="9" fill="#f25022" />
                <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
                <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
                <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
              </svg>
              <span>Microsoft</span>
            </button>
          </div>
        </div>
      )}
    </AuthLayout>
  );
};
