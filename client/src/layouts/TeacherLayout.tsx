import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  BookCheck,
  ChevronDown,
  Database,
  FileText,
  LayoutDashboard,
  LogOut,
  Newspaper,
  Palette,
  Plus,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ThemeModal } from '../components/ThemeModal';

export const TeacherLayout: React.FC = () => {
  const { user, logout, switchRole, themeColor, themeSettings } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [themeModalOpen, setThemeModalOpen] = useState(false);

  const navItems = [
    { to: '/teacher/dashboard', label: 'Màn hình chính', icon: LayoutDashboard },
    { to: '/teacher/exams', label: 'Đề thi', icon: FileText },
    { to: '/teacher/homeworks', label: 'Bài tập', icon: BookCheck },
    { to: '/teacher/classes', label: 'Quản lý lớp', icon: Users },
    { to: '/teacher/question-bank', label: 'Ngân hàng câu hỏi', icon: Database },
    { to: '/teacher/analytics', label: 'Thống kê', icon: BarChart3 },
    { to: '/teacher/feed', label: 'Bảng tin', icon: Newspaper },
  ];

  const handleSwitchStudent = async () => {
    setMenuOpen(false);
    await switchRole('student');
    navigate('/student/home');
  };

  return (
    <div className="min-h-screen flex bg-[#f4f6fb]">
      <aside
        style={{ backgroundColor: themeColor }}
        className="hidden md:flex w-[96px] shrink-0 flex-col items-center justify-between py-4 text-white select-none sticky top-0 h-screen"
      >
        <div className="flex flex-col items-center w-full gap-1.5">
          <NavLink to="/teacher/dashboard" className="mb-3 flex flex-col items-center gap-1">
            <div className="h-11 w-11 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center border border-white/25 shadow-sm">
              <span className="text-xl font-extrabold">A</span>
            </div>
            <span className="text-[10px] font-bold tracking-wider opacity-95">GIÁO VIÊN</span>
          </NavLink>

          <nav className="w-full pl-2 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex flex-col items-center justify-center py-2 px-1 rounded-l-2xl transition-all ${
                      isActive
                        ? 'bg-[#f4f6fb] text-[#1e3faf] font-bold shadow-sm'
                        : 'text-white/85 hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  <Icon className="h-5 w-5" />
                  <span className="mt-1 text-[10px] leading-tight text-center px-1">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <button
          onClick={() => setThemeModalOpen(true)}
          className="flex flex-col items-center gap-1 rounded-xl px-3 py-2 text-white/85 hover:bg-white/10 transition"
        >
          <Palette className="h-5 w-5" />
          <span className="text-[10px]">Bảng màu</span>
        </button>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-8">
        <header className="sticky top-0 z-30 bg-[#f4f6fb]/90 backdrop-blur border-b border-[#eaecf0] px-4 md:px-7 py-3 flex items-center justify-between gap-3">
          <h1 className="text-base md:text-lg font-bold text-[#101828]">Không gian Giáo viên Azota</h1>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => navigate('/teacher/exams/new')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1e3faf] px-3.5 py-2 text-xs md:text-sm font-semibold text-white hover:bg-[#1a3695] shadow-sm"
            >
              <Plus className="h-4 w-4" />
              <span>Tạo đề thi</span>
            </button>

            <button
              onClick={() => navigate('/teacher/homeworks')}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-[#d0d5dd] bg-white px-3 py-2 text-xs font-semibold text-[#344054] hover:bg-[#f9fafb]"
            >
              <Plus className="h-3.5 w-3.5 text-[#1e3faf]" />
              <span>Giao bài tập</span>
            </button>

            <button className="rounded-full bg-white border border-[#eaecf0] p-2 text-[#475467]">
              <Bell className="h-4 w-4" />
            </button>

            <div className="relative">
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="flex items-center gap-2 rounded-full bg-white border border-[#eaecf0] pl-1.5 pr-3 py-1 hover:border-[#1e3faf]/40 transition"
              >
                <div
                  style={{ backgroundColor: user?.avatar_color || '#1e3faf' }}
                  className="h-8 w-8 rounded-full flex items-center justify-center text-white text-xs font-bold"
                >
                  {user?.name?.charAt(0).toUpperCase() || 'G'}
                </div>
                <div className="hidden sm:block text-left leading-tight">
                  <div className="text-xs font-bold text-[#101828] max-w-[140px] truncate">{user?.name}</div>
                  <div className="text-[11px] text-[#1e3faf] font-semibold">Giáo viên • {user?.student_code}</div>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-[#667085]" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white p-1.5 shadow-xl border border-[#eaecf0] z-50 text-sm">
                  <button
                    onClick={handleSwitchStudent}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-[#1e3faf] font-medium hover:bg-[#f5f7ff]"
                  >
                    <ArrowLeftRight className="h-4 w-4" />
                    Chuyển sang Học sinh
                  </button>
                  <div className="my-1 border-t border-[#f2f4f7]" />
                  <button
                    onClick={() => {
                      logout();
                      navigate('/login');
                    }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-[#d92d20] hover:bg-[#fef3f2]"
                  >
                    <LogOut className="h-4 w-4" />
                    Đăng xuất
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main
          className={`flex-1 px-4 md:px-7 pt-5 w-full mx-auto ${
            themeSettings.contentWidth === 'full' ? 'max-w-none' : 'max-w-[1360px]'
          }`}
        >
          <Outlet />
        </main>
      </div>

      <nav className="md:hidden fixed bottom-3 left-3 right-3 z-40 rounded-full bg-white/95 backdrop-blur shadow-xl border border-[#eaecf0] px-2 py-1.5 flex items-center justify-around">
        {navItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-1 rounded-full px-2.5 py-2 text-[11px] font-semibold ${
                  isActive ? 'bg-[#1e3faf] text-white' : 'text-[#475467]'
                }`
              }
            >
              <Icon className="h-4 w-4" />
            </NavLink>
          );
        })}
      </nav>

      <ThemeModal open={themeModalOpen} onClose={() => setThemeModalOpen(false)} />
    </div>
  );
};
