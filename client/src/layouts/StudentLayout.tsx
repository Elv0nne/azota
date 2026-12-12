import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowLeftRight,
  Bell,
  BookOpen,
  ChevronDown,
  ClipboardList,
  Home,
  LogOut,
  Newspaper,
  Palette,
  RefreshCw,
  Search,
  User as UserIcon,
} from 'lucide-react';
import { api, formatRelativeTime } from '../api';
import { useAuth } from '../context/AuthContext';
import { ThemeModal } from '../components/ThemeModal';
import { GlobalSearchModal } from '../components/GlobalSearchModal';

export const StudentLayout: React.FC<{ pendingCount?: number }> = ({ pendingCount = 0 }) => {
  const { user, logout, switchRole, themeColor, themeSettings, language, setLanguage } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = async () => {
    try {
      const res = await api('/notifications');
      setNotifications(res.notifications || []);
      setUnreadCount(res.unreadCounts?.all || 0);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  // Ctrl+K Global Search shortcut
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const navItems = [
    { to: '/student/home', label: language === 'en' ? 'Home' : 'Trang chủ', icon: Home },
    { to: '/student/assignments', label: language === 'en' ? 'Assigned' : 'Được giao', icon: ClipboardList, badge: pendingCount },
    { to: '/student/courses', label: language === 'en' ? 'Courses' : 'Khóa học', icon: BookOpen },
    { to: '/student/feed', label: language === 'en' ? 'Feed' : 'Bảng tin', icon: Newspaper },
  ];

  const handleReadAll = async () => {
    await api('/notifications/read-all', { method: 'PUT' });
    loadNotifications();
  };

  const handleSwitchTeacher = async () => {
    setMenuOpen(false);
    await switchRole('teacher');
    navigate('/teacher/dashboard');
  };

  return (
    <div className="min-h-screen flex bg-[#f4f6fb]">
      {/* Desktop Azota Royal-Blue Left Rail */}
      <aside
        style={{ backgroundColor: themeColor }}
        className="hidden md:flex w-[88px] shrink-0 flex-col items-center justify-between py-4 text-white select-none sticky top-0 h-screen"
      >
        <div className="flex flex-col items-center w-full gap-2">
          <NavLink to="/student/home" className="mb-3 flex flex-col items-center gap-1 group">
            <div className="h-11 w-11 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center border border-white/25 shadow-sm group-hover:bg-white/25 transition">
              <span className="text-xl font-extrabold tracking-tight">A</span>
            </div>
            <span className="text-[11px] font-bold tracking-wider opacity-95">AZOTA</span>
          </NavLink>

          <nav className="w-full pl-2 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `relative flex flex-col items-center justify-center py-2.5 px-1 rounded-l-2xl transition-all ${
                      isActive
                        ? 'bg-[#f4f6fb] text-[#1e3faf] font-bold shadow-sm'
                        : 'text-white/85 hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  <div className="relative">
                    <Icon className="h-5 w-5" />
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="absolute -right-2.5 -top-1.5 min-w-[18px] h-[18px] rounded-full bg-[#f04438] px-1 text-[10px] font-bold text-white flex items-center justify-center border-2 border-current">
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <span className="mt-1 text-[11px] leading-tight text-center">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bảng màu */}
        <button
          onClick={() => setThemeModalOpen(true)}
          className="flex flex-col items-center gap-1 rounded-xl px-3 py-2 text-white/85 hover:bg-white/10 transition"
          title="Bảng màu"
        >
          <Palette className="h-5 w-5" />
          <span className="text-[10px]">{language === 'en' ? 'Theme' : 'Bảng màu'}</span>
        </button>
      </aside>

      {/* Main Content Panel */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-6">
        <header className="sticky top-0 z-30 bg-[#f4f6fb]/90 backdrop-blur border-b border-[#eaecf0] px-4 md:px-7 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 flex-1">
            <button
              onClick={() => navigate(-1)}
              className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-[#eaecf0] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#475467] hover:bg-[#f9fafb]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Quay lại
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex-1 max-w-md flex items-center justify-between rounded-full border border-[#d0d5dd] bg-white px-3.5 py-2 text-sm text-[#98a2b3] hover:border-[#1e3faf] transition"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="h-4 w-4 text-[#667085]" />
                <span className="truncate">Tìm bài, khóa học, giáo viên...</span>
              </span>
              <kbd className="hidden sm:inline-block rounded bg-[#f4f6fb] px-1.5 py-0.5 text-[10px] font-bold text-[#667085]">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Language Switcher */}
            <div className="relative">
              <button
                onClick={() => setLangOpen(!langOpen)}
                className="rounded-full border border-[#d0d5dd] bg-white px-2.5 py-1.5 text-xs font-bold text-[#344054] hover:bg-[#f9fafb]"
              >
                {language.toUpperCase()}
              </button>
              {langOpen && (
                <div className="absolute right-0 mt-2 w-40 rounded-2xl bg-white p-1.5 shadow-xl border border-[#eaecf0] z-50 text-xs">
                  <button
                    onClick={() => {
                      setLanguage('vi');
                      setLangOpen(false);
                    }}
                    className={`w-full text-left rounded-xl px-3 py-2 font-semibold ${
                      language === 'vi' ? 'bg-[#eef0fb] text-[#1e3faf]' : 'text-[#344054]'
                    }`}
                  >
                    Tiếng Việt (VI)
                  </button>
                  <button
                    onClick={() => {
                      setLanguage('en');
                      setLangOpen(false);
                    }}
                    className={`w-full text-left rounded-xl px-3 py-2 font-semibold ${
                      language === 'en' ? 'bg-[#eef0fb] text-[#1e3faf]' : 'text-[#344054]'
                    }`}
                  >
                    English (EN)
                  </button>
                </div>
              )}
            </div>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen(!notifOpen);
                  if (!notifOpen) loadNotifications();
                }}
                className="relative rounded-full bg-white border border-[#eaecf0] p-2 text-[#475467] hover:bg-[#eef0fb] hover:text-[#1e3faf]"
                aria-label="Thông báo"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-[#f04438] text-[10px] font-bold text-white flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-white p-3 shadow-xl border border-[#eaecf0] z-50">
                  <div className="flex items-center justify-between pb-2 border-b border-[#f2f4f7]">
                    <span className="text-xs font-extrabold text-[#101828]">Thông báo</span>
                    <button onClick={handleReadAll} className="text-[11px] font-bold text-[#1e3faf] hover:underline">
                      Đọc tất cả
                    </button>
                  </div>
                  <div className="divide-y divide-[#f2f4f7] text-xs max-h-64 overflow-y-auto">
                    {notifications.slice(0, 5).map((n) => (
                      <div
                        key={n.id}
                        onClick={async () => {
                          setNotifOpen(false);
                          if (!n.is_read) await api(`/notifications/${n.id}/read`, { method: 'PUT' });
                          loadNotifications();
                          navigate(n.link || '/student/assignments');
                        }}
                        className="py-2.5 flex items-start gap-2.5 cursor-pointer hover:bg-[#f9fafb] rounded-lg px-1"
                      >
                        <div className="h-7 w-7 rounded-full bg-[#eef0fb] text-[#1e3faf] font-bold flex items-center justify-center shrink-0">
                          {n.sender_name?.charAt(0) || 'A'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-[#101828] line-clamp-2">{n.message}</p>
                          <p className="text-[11px] text-[#667085] mt-0.5">
                            {n.class_name} • {formatRelativeTime(n.created_at)}
                          </p>
                        </div>
                        {!n.is_read && <span className="h-2 w-2 rounded-full bg-[#1e3faf] mt-1.5 shrink-0" />}
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={() => {
                      setNotifOpen(false);
                      navigate('/student/notifications');
                    }}
                    className="mt-2 w-full rounded-xl bg-[#f5f7ff] py-2 text-xs font-bold text-[#1e3faf] hover:bg-[#eef0fb]"
                  >
                    Xem tất cả thông báo
                  </button>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                className="flex items-center gap-2 rounded-full bg-white border border-[#eaecf0] pl-1.5 pr-3 py-1 hover:border-[#1e3faf]/40 transition"
              >
                <div
                  style={{ backgroundColor: user?.avatar_color || '#1e3faf' }}
                  className="h-8 w-8 rounded-full flex items-center justify-center text-white text-xs font-bold"
                >
                  {user?.name?.charAt(0).toUpperCase() || 'H'}
                </div>
                <div className="hidden sm:block text-left leading-tight">
                  <div className="text-xs font-bold text-[#101828] max-w-[130px] truncate">{user?.name}</div>
                  <div className="text-[11px] text-[#667085]">Học sinh • {user?.student_code}</div>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-[#667085]" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white p-1.5 shadow-xl border border-[#eaecf0] z-50 text-sm">
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      navigate('/student/profile');
                    }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-[#344054] hover:bg-[#f4f6fb]"
                  >
                    <UserIcon className="h-4 w-4 text-[#1e3faf]" />
                    Trang cá nhân
                  </button>
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      window.location.reload();
                    }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-[#344054] hover:bg-[#f4f6fb]"
                  >
                    <RefreshCw className="h-4 w-4 text-[#667085]" />
                    Refresh
                  </button>
                  <button
                    onClick={handleSwitchTeacher}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-[#1e3faf] font-medium hover:bg-[#f5f7ff]"
                  >
                    <ArrowLeftRight className="h-4 w-4" />
                    Trở thành giáo viên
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

      {/* Mobile Floating Pill Bottom Nav */}
      <nav className="md:hidden fixed bottom-3 left-3 right-3 z-40 rounded-full bg-white/95 backdrop-blur shadow-xl border border-[#eaecf0] px-2 py-1.5 flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                  isActive ? 'bg-[#1e3faf] text-white' : 'text-[#475467]'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <ThemeModal open={themeModalOpen} onClose={() => setThemeModalOpen(false)} />
      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
};
