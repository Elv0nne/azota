import React from 'react';
import { Check, Monitor, Moon, Sun, X } from 'lucide-react';
import { AZOTA_COLOR_PRESETS, useAuth } from '../context/AuthContext';

interface ThemeModalProps {
  open: boolean;
  onClose: () => void;
}

export const ThemeModal: React.FC<ThemeModalProps> = ({ open, onClose }) => {
  const { themeSettings, updateThemeSettings } = useAuth();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-[#eaecf0] max-h-[90vh] overflow-y-auto space-y-5">
        <div className="flex items-center justify-between border-b border-[#f2f4f7] pb-3">
          <h3 className="text-base font-extrabold text-[#101828]">Bảng màu & Giao diện</h3>
          <button onClick={onClose} className="rounded-lg p-1 text-[#667085] hover:bg-[#f4f6fb]">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 8 Azota Color Presets */}
        <div>
          <label className="block text-xs font-bold text-[#344054] mb-2">Màu chủ đạo</label>
          <div className="grid grid-cols-4 gap-2">
            {AZOTA_COLOR_PRESETS.map((preset) => {
              const active = themeSettings.color === preset.hex;
              return (
                <button
                  key={preset.hex}
                  type="button"
                  onClick={() => updateThemeSettings({ color: preset.hex })}
                  className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-[11px] font-semibold transition ${
                    active ? 'border-[#1e3faf] bg-[#f5f7ff]' : 'border-[#eaecf0] hover:bg-[#f9fafb]'
                  }`}
                >
                  <span
                    className="h-6 w-6 rounded-full flex items-center justify-center text-white"
                    style={{ backgroundColor: preset.hex }}
                  >
                    {active && <Check className="h-3.5 w-3.5" />}
                  </span>
                  <span className="text-[#344054] truncate max-w-full">{preset.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Display Mode: Sáng / Tối / Hệ thống */}
        <div>
          <label className="block text-xs font-bold text-[#344054] mb-2">Chế độ hiển thị</label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'light', label: 'Sáng', icon: Sun },
              { id: 'dark', label: 'Tối', icon: Moon },
              { id: 'system', label: 'Hệ thống', icon: Monitor },
            ].map((m) => {
              const Icon = m.icon;
              const active = themeSettings.mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => updateThemeSettings({ mode: m.id as any })}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-bold ${
                    active
                      ? 'border-[#1e3faf] bg-[#eef0fb] text-[#1e3faf]'
                      : 'border-[#eaecf0] text-[#475467]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Border weight */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#344054] mb-1.5">Độ đậm viền</label>
            <div className="flex rounded-xl bg-[#f4f6fb] p-1 gap-1">
              {[
                { id: 'light', label: 'Nhẹ' },
                { id: 'medium', label: 'Vừa' },
                { id: 'strong', label: 'Đậm' },
              ].map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => updateThemeSettings({ borderWeight: b.id as any })}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-bold ${
                    themeSettings.borderWeight === b.id
                      ? 'bg-white text-[#1e3faf] shadow-sm'
                      : 'text-[#475467]'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#344054] mb-1.5">Cỡ chữ</label>
            <div className="flex rounded-xl bg-[#f4f6fb] p-1 gap-1">
              {[
                { id: 'small', label: 'Nhỏ' },
                { id: 'medium', label: 'Vừa' },
                { id: 'large', label: 'Lớn' },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => updateThemeSettings({ fontSize: s.id as any })}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-bold ${
                    themeSettings.fontSize === s.id
                      ? 'bg-white text-[#1e3faf] shadow-sm'
                      : 'text-[#475467]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Font Clarity & Content Width */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#344054] mb-1.5">Độ rõ chữ</label>
            <div className="flex rounded-xl bg-[#f4f6fb] p-1 gap-1">
              {[
                { id: 'normal', label: 'Thường' },
                { id: 'crisp', label: 'Rõ' },
              ].map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => updateThemeSettings({ fontClarity: c.id as any })}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-bold ${
                    themeSettings.fontClarity === c.id
                      ? 'bg-white text-[#1e3faf] shadow-sm'
                      : 'text-[#475467]'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#344054] mb-1.5">Độ rộng nội dung</label>
            <div className="flex rounded-xl bg-[#f4f6fb] p-1 gap-1">
              {[
                { id: 'contained', label: 'Vừa khung' },
                { id: 'full', label: 'Toàn màn' },
              ].map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => updateThemeSettings({ contentWidth: w.id as any })}
                  className={`flex-1 rounded-lg py-1.5 text-xs font-bold ${
                    themeSettings.contentWidth === w.id
                      ? 'bg-white text-[#1e3faf] shadow-sm'
                      : 'text-[#475467]'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Holiday theme toggle */}
        <label className="flex items-center justify-between rounded-xl border border-[#eaecf0] px-4 py-3 cursor-pointer">
          <div>
            <div className="text-xs font-bold text-[#101828]">Giao diện dịp lễ, Tết</div>
            <div className="text-[11px] text-[#667085]">Hiển thị lời chúc mùa lễ trên Trang chủ</div>
          </div>
          <input
            type="checkbox"
            checked={themeSettings.holidayTheme}
            onChange={(e) => updateThemeSettings({ holidayTheme: e.target.checked })}
            className="h-4 w-4 accent-[#1e3faf]"
          />
        </label>
      </div>
    </div>
  );
};
