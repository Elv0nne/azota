import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, FileText, Search, User, X } from 'lucide-react';
import { api } from '../api';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
}

const EXAM_CHIPS = [
  'TOAN26',
  'ENG15P',
  'LY12PD',
  'Ôn cuối kì',
  'Kiểm tra 15 phút',
];

const COURSE_CHIPS = [
  'Toán học',
  'Vật Lý',
  'Hóa Học',
  'Tiếng Anh',
];

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({ open, onClose }) => {
  const navigate = useNavigate();
  const [tab, setTab] = useState<'exam' | 'teacher' | 'course'>('exam');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [recent, setRecent] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('azota_recent_search') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => {
      api(`/search?type=${tab}&q=${encodeURIComponent(query)}`)
        .then((res) => setResults(res.results || []))
        .catch(() => setResults([]));
    }, 150);
    return () => clearTimeout(t);
  }, [open, tab, query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const saveRecent = (text: string) => {
    if (!text.trim()) return;
    const next = [text, ...recent.filter((x) => x !== text)].slice(0, 5);
    setRecent(next);
    localStorage.setItem('azota_recent_search', JSON.stringify(next));
  };

  const placeholder =
    tab === 'teacher'
      ? 'Tìm theo tên giáo viên, email...'
      : tab === 'course'
        ? 'Tên môn học, khoá tự luyện...'
        : 'Mã/Link đề, tên đề thi, mục đích ôn...';

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 pt-16 p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-[#eaecf0] overflow-hidden">
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#f2f4f7]">
          <Search className="h-5 w-5 text-[#1e3faf]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            className="flex-1 text-sm text-[#101828] focus:outline-none bg-transparent"
          />
          <button onClick={onClose} className="rounded-lg p-1 text-[#667085] hover:bg-[#f4f6fb]">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 px-4 py-2.5 bg-[#f9fafb] border-b border-[#f2f4f7]">
          <span className="text-[11px] font-bold text-[#667085] mr-1">Tìm theo:</span>
          {[
            { id: 'exam', label: 'Đề thi', icon: FileText },
            { id: 'teacher', label: 'Giáo viên', icon: User },
            { id: 'course', label: 'Khóa học', icon: BookOpen },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id as any)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition ${
                  tab === t.id
                    ? 'bg-[#1e3faf] text-white'
                    : 'bg-white border border-[#eaecf0] text-[#475467]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Suggestions + Results */}
        <div className="p-4 max-h-[60vh] overflow-y-auto space-y-4">
          {!query && (
            <div className="space-y-3">
              {recent.length > 0 && (
                <div>
                  <div className="text-[11px] font-bold uppercase text-[#667085] mb-1.5">
                    Tìm kiếm gần đây
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {recent.map((r) => (
                      <button
                        key={r}
                        onClick={() => setQuery(r)}
                        className="rounded-full bg-[#f4f6fb] px-3 py-1 text-xs font-semibold text-[#344054] hover:bg-[#eef0fb]"
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="text-[11px] font-bold uppercase text-[#667085] mb-1.5">
                  {tab === 'exam'
                    ? 'Ôn luyện cho mục đích nào?'
                    : tab === 'course'
                      ? 'Bạn cần học gì?'
                      : 'Gợi ý tìm giáo viên'}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(tab === 'exam' ? EXAM_CHIPS : tab === 'course' ? COURSE_CHIPS : ['Minh Anh']).map(
                    (chip) => (
                      <button
                        key={chip}
                        onClick={() => setQuery(chip)}
                        className="rounded-full bg-[#f5f7ff] border border-[#dbe3f6] px-3 py-1 text-xs font-semibold text-[#1e3faf] hover:bg-[#eef0fb]"
                      >
                        {chip}
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Result List */}
          <div className="space-y-1.5">
            {results.map((item, idx) => (
              <button
                key={idx}
                onClick={() => {
                  saveRecent(query || item.title || item.name);
                  onClose();
                  if (tab === 'exam') navigate(`/exam/${item.code}`);
                  else if (tab === 'teacher') navigate(`/student/feed?teacherId=${item.id}`);
                  else navigate(`/student/courses?tab=self&subject=${encodeURIComponent(item.id)}`);
                }}
                className="w-full flex items-center justify-between rounded-xl border border-[#eaecf0] px-3.5 py-2.5 text-left hover:border-[#1e3faf] hover:bg-[#f5f7ff] transition"
              >
                <div>
                  <div className="text-sm font-bold text-[#101828]">
                    {item.title || item.name}
                  </div>
                  <div className="text-xs text-[#667085] mt-0.5">
                    {tab === 'exam' && `${item.code} • ${item.subject} • ${item.duration_minutes} phút • ${item.teacher_name}`}
                    {tab === 'teacher' && `${item.email} • ${item.class_count} lớp học`}
                    {tab === 'course' && `${item.lessons} bài học SGK • Tạo đề tự luyện`}
                  </div>
                </div>
                <span className="text-xs font-bold text-[#1e3faf]">Mở →</span>
              </button>
            ))}
            {results.length === 0 && query && (
              <p className="text-center text-xs text-[#667085] py-6">
                Không tìm thấy kết quả phù hợp cho "{query}"
              </p>
            )}
          </div>
        </div>

        <div className="px-4 py-2 bg-[#f9fafb] border-t border-[#f2f4f7] text-[11px] text-[#667085] flex justify-between">
          <span>↑↓ chọn · Enter mở · Esc đóng</span>
          <span>Ctrl + K</span>
        </div>
      </div>
    </div>
  );
};
