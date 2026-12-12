import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, clearToken, getToken, setToken } from '../api';

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'teacher' | 'student';
  student_code: string;
  avatar_color: string;
  username?: string;
  dob?: string;
  gender?: string;
  school?: string;
  phone?: string;
  parent_phone?: string;
  date_format?: string;
  privacy_accepted_at?: string;
}

export interface ThemeSettings {
  color: string;
  mode: 'light' | 'dark' | 'system';
  borderWeight: 'light' | 'medium' | 'strong';
  fontSize: 'small' | 'medium' | 'large';
  fontClarity: 'normal' | 'crisp';
  holidayTheme: boolean;
  contentWidth: 'full' | 'contained';
}

export const AZOTA_COLOR_PRESETS = [
  { name: 'Mực xanh', hex: '#1e3faf' },
  { name: 'Biển đêm', hex: '#0f2d5c' },
  { name: 'Rừng thông', hex: '#14532d' },
  { name: 'Hồ thu', hex: '#0e7490' },
  { name: 'Rượu vang', hex: '#881337' },
  { name: 'Mận chín', hex: '#6b21a8' },
  { name: 'Cà phê', hex: '#78350f' },
  { name: 'Than chì', hex: '#334155' },
];

const DEFAULT_THEME: ThemeSettings = {
  color: '#1e3faf',
  mode: 'light',
  borderWeight: 'light',
  fontSize: 'medium',
  fontClarity: 'normal',
  holidayTheme: true,
  contentWidth: 'contained',
};

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  themeColor: string;
  setThemeColor: (hex: string) => void;
  themeSettings: ThemeSettings;
  updateThemeSettings: (patch: Partial<ThemeSettings>) => void;
  language: 'vi' | 'en';
  setLanguage: (lang: 'vi' | 'en') => void;
  dateFormat: 'dd/mm/yyyy' | 'mm/dd/yyyy';
  setDateFormat: (fmt: 'dd/mm/yyyy' | 'mm/dd/yyyy') => void;
  login: (email: string, password: string) => Promise<User>;
  register: (
    name: string,
    email: string,
    password: string,
    role: 'teacher' | 'student',
    extra?: { birthYear?: number; parentEmail?: string }
  ) => Promise<User>;
  logout: () => void;
  switchRole: (targetRole?: 'teacher' | 'student') => Promise<User>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [language, setLanguageState] = useState<'vi' | 'en'>(
    () => (localStorage.getItem('azota_lang') as 'vi' | 'en') || 'vi'
  );
  const [dateFormat, setDateFormatState] = useState<'dd/mm/yyyy' | 'mm/dd/yyyy'>(
    () => (localStorage.getItem('azota_date_format') as 'dd/mm/yyyy' | 'mm/dd/yyyy') || 'dd/mm/yyyy'
  );
  const [themeSettings, setThemeSettings] = useState<ThemeSettings>(() => {
    try {
      const saved = localStorage.getItem('azota_theme_settings');
      if (saved) return { ...DEFAULT_THEME, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return DEFAULT_THEME;
  });

  const updateThemeSettings = (patch: Partial<ThemeSettings>) => {
    setThemeSettings((prev) => {
      const next = { ...prev, ...patch };
      localStorage.setItem('azota_theme_settings', JSON.stringify(next));
      return next;
    });
  };

  const setThemeColor = (hex: string) => updateThemeSettings({ color: hex });

  const setLanguage = (lang: 'vi' | 'en') => {
    setLanguageState(lang);
    localStorage.setItem('azota_lang', lang);
  };

  const setDateFormat = (fmt: 'dd/mm/yyyy' | 'mm/dd/yyyy') => {
    setDateFormatState(fmt);
    localStorage.setItem('azota_date_format', fmt);
  };

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--azota-primary', themeSettings.color);

    const fontMap = { small: '14px', medium: '15px', large: '17px' };
    root.style.setProperty('--azota-font-size', fontMap[themeSettings.fontSize]);

    const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    const isDark =
      themeSettings.mode === 'dark' || (themeSettings.mode === 'system' && prefersDark);
    root.classList.toggle('dark', isDark);

    root.classList.remove('azota-border-light', 'azota-border-medium', 'azota-border-strong');
    root.classList.add(`azota-border-${themeSettings.borderWeight}`);

    root.classList.toggle('azota-clarity-crisp', themeSettings.fontClarity === 'crisp');
  }, [themeSettings]);

  const refreshUser = async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api<{ user: User }>('/auth/me');
      setUser(res.user);
      if (res.user.date_format === 'mm/dd/yyyy' || res.user.date_format === 'dd/mm/yyyy') {
        setDateFormat(res.user.date_format);
      }
    } catch {
      clearToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const register = async (
    name: string,
    email: string,
    password: string,
    role: 'teacher' | 'student',
    extra?: { birthYear?: number; parentEmail?: string }
  ) => {
    const res = await api<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, role, ...extra }),
    });
    setToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const logout = () => {
    clearToken();
    setUser(null);
  };

  const switchRole = async (targetRole?: 'teacher' | 'student') => {
    const res = await api<{ user: User }>('/auth/switch-role', {
      method: 'POST',
      body: JSON.stringify({ targetRole }),
    });
    setUser(res.user);
    return res.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        themeColor: themeSettings.color,
        setThemeColor,
        themeSettings,
        updateThemeSettings,
        language,
        setLanguage,
        dateFormat,
        setDateFormat,
        login,
        register,
        logout,
        switchRole,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
