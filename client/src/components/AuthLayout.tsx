import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const AuthLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { themeSettings, updateThemeSettings, language, setLanguage } = useAuth();
  const [langMenu, setLangMenu] = useState(false);

  const isDark = themeSettings.mode === 'dark';

  return (
    <div className="min-h-screen bg-[#f1f5f9] flex flex-col">
      {/* Top Azota Auth Header */}
      <header className="w-full px-5 md:px-10 py-4 flex items-center justify-between">
        <Link to="/login" className="inline-flex items-center gap-2 group">
          <svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
            <path
              d="M18 3L4 31H11.5L18 17.5L24.5 31H32L18 3Z"
              fill="#1E40AF"
            />
            <path d="M13 24.5H23L20.5 29.5H15.5L13 24.5Z" fill="#3B82F6" />
          </svg>
          <span className="text-xl font-extrabold tracking-tight text-[#1E40AF]">AZOTA</span>
        </Link>

        <div className="flex items-center gap-2.5">
          <div className="relative">
            <button
              type="button"
              onClick={() => setLangMenu(!langMenu)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-[#e2e8f0] px-3 py-1.5 text-xs font-bold text-[#334155] hover:bg-[#f8fafc]"
            >
              <span>{language === 'vi' ? '🇻🇳 VI' : '🇺🇸 EN'}</span>
            </button>
            {langMenu && (
              <div className="absolute right-0 mt-1.5 w-36 rounded-xl bg-white border border-[#e2e8f0] shadow-lg p-1 z-50 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setLanguage('vi');
                    setLangMenu(false);
                  }}
                  className="w-full text-left rounded-lg px-3 py-1.5 font-semibold hover:bg-[#f1f5f9]"
                >
                  🇻🇳 Tiếng Việt
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLanguage('en');
                    setLangMenu(false);
                  }}
                  className="w-full text-left rounded-lg px-3 py-1.5 font-semibold hover:bg-[#f1f5f9]"
                >
                  🇺🇸 English
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => updateThemeSettings({ mode: isDark ? 'light' : 'dark' })}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-[#e2e8f0] px-3 py-1.5 text-xs font-bold text-[#334155] hover:bg-[#f8fafc]"
          >
            {isDark ? <Sun className="h-3.5 w-3.5 text-amber-500" /> : <Moon className="h-3.5 w-3.5" />}
            <span>{isDark ? 'Chế độ sáng' : 'Chế độ tối'}</span>
          </button>
        </div>
      </header>

      {/* Centered Auth Card Container (.content-auth-layout) */}
      <main className="flex-1 flex flex-col items-center justify-start pt-6 md:pt-10 px-4 pb-12">
        <div className="w-full max-w-[500px] rounded-2xl bg-white border border-[#e2e8f0] p-6 md:p-8 shadow-sm">
          {children}
        </div>
      </main>
    </div>
  );
};
