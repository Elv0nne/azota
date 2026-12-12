import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Eye, EyeOff, MessageSquarePlus, Users } from 'lucide-react';
import { api, formatDateTime } from '../../api';

export const StudentFeed: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [teachers, setTeachers] = useState<any[]>([]);
  const [showHidden, setShowHidden] = useState(false);
  const [selectedTeacherId, setSelectedTeacherId] = useState<number | null>(
    searchParams.get('teacherId') ? Number(searchParams.get('teacherId')) : null
  );
  const [teacherDetail, setTeacherDetail] = useState<any>(null);
  const [postCategory, setPostCategory] = useState<'all' | 'announcement' | 'qa'>('all');
  const [viewCalendar, setViewCalendar] = useState(false);
  const [calMonth, setCalMonth] = useState(() => new Date());

  // Q&A composer
  const [qaTitle, setQaTitle] = useState('');
  const [qaContent, setQaContent] = useState('');

  const loadTeachers = async () => {
    const res = await api('/feed/teachers');
    setTeachers(res.teachers || []);
  };

  const loadTeacherFeed = async (tid: number, cat: string) => {
    const res = await api(`/feed/teacher/${tid}?category=${cat}`);
    setTeacherDetail(res);
  };

  useEffect(() => {
    loadTeachers();
  }, []);

  useEffect(() => {
    if (selectedTeacherId) {
      loadTeacherFeed(selectedTeacherId, postCategory);
    }
  }, [selectedTeacherId, postCategory]);

  const toggleHideTeacher = async (tid: number, isHidden: boolean) => {
    await api(`/feed/teachers/${tid}/hide`, { method: isHidden ? 'DELETE' : 'POST' });
    loadTeachers();
  };

  const handlePostQa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeacherId || !qaTitle.trim() || !qaContent.trim()) return;
    await api(`/feed/teacher/${selectedTeacherId}/qa`, {
      method: 'POST',
      body: JSON.stringify({ title: qaTitle, content: qaContent }),
    });
    setQaTitle('');
    setQaContent('');
    loadTeacherFeed(selectedTeacherId, postCategory);
  };

  if (selectedTeacherId && teacherDetail) {
    const { teacher, posts, events } = teacherDetail;
    const year = calMonth.getFullYear();
    const month = calMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayMon = (new Date(year, month, 1).getDay() + 6) % 7; // Mon=0..Sun=6
    const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
    const monthEvents = (events || []).filter((ev: any) => ev.event_date?.startsWith(monthPrefix));

    return (
      <div className="space-y-5">
        <button
          onClick={() => {
            setSelectedTeacherId(null);
            setViewCalendar(false);
          }}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1e3faf] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Quay lại danh sách giáo viên
        </button>

        {/* Teacher Community Header */}
        <div className="rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              style={{ backgroundColor: teacher.avatar_color || '#1e3faf' }}
              className="h-12 w-12 rounded-2xl text-white flex items-center justify-center font-extrabold text-lg"
            >
              {teacher.name?.charAt(0)}
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#101828]">{teacher.name}</h2>
              <p className="text-xs text-[#667085]">
                {teacher.class_names} • {teacher.student_count} học viên
              </p>
            </div>
          </div>

          <button
            onClick={() => setViewCalendar(!viewCalendar)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold border transition ${
              viewCalendar
                ? 'bg-[#1e3faf] text-white border-[#1e3faf]'
                : 'bg-[#f5f7ff] text-[#1e3faf] border-[#dbe3f6]'
            }`}
          >
            <Calendar className="h-4 w-4" />
            {viewCalendar ? 'Xem Bảng tin' : 'Lịch sự kiện'}
          </button>
        </div>

        {viewCalendar ? (
          /* Teacher Event Calendar Grid (T2 - CN) */
          <div className="rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCalMonth(new Date(year, month - 1, 1))}
                  className="rounded-lg border border-[#d0d5dd] px-3 py-1 text-xs font-bold"
                >
                  Tháng trước
                </button>
                <span className="text-sm font-extrabold text-[#101828] px-2">
                  Tháng {month + 1}/{year} ({monthEvents.length} buổi)
                </span>
                <button
                  onClick={() => setCalMonth(new Date(year, month + 1, 1))}
                  className="rounded-lg border border-[#d0d5dd] px-3 py-1 text-xs font-bold"
                >
                  Tháng sau
                </button>
              </div>

              <div className="flex items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#1e3faf]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#1e3faf]" /> Live lý thuyết
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#067647]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#067647]" /> Live chữa đề
                </span>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center">
              {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => (
                <div key={d} className="py-1.5 text-xs font-extrabold text-[#667085]">
                  {d}
                </div>
              ))}
              {Array.from({ length: firstDayMon }).map((_, i) => (
                <div key={`empty-${i}`} className="min-h-[76px] rounded-xl bg-[#f9fafb]" />
              ))}
              {Array.from({ length: daysInMonth }, (_, idx) => {
                const day = idx + 1;
                const dateKey = `${monthPrefix}-${String(day).padStart(2, '0')}`;
                const dayEvents = monthEvents.filter((ev: any) => ev.event_date === dateKey);
                return (
                  <div
                    key={day}
                    className="min-h-[76px] rounded-xl border border-[#eaecf0] p-1.5 text-left flex flex-col gap-1"
                  >
                    <span className="text-[11px] font-bold text-[#344054]">{day}</span>
                    {dayEvents.map((ev: any) => (
                      <div
                        key={ev.id}
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold leading-tight ${
                          ev.event_type === 'review'
                            ? 'bg-[#ecfdf3] text-[#067647]'
                            : 'bg-[#eef0fb] text-[#1e3faf]'
                        }`}
                      >
                        {ev.start_time} {ev.title}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Teacher Feed Posts + Q&A */
          <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
            <div className="rounded-2xl bg-white border border-[#eaecf0] p-3 h-fit space-y-1 shadow-sm">
              <div className="px-3 py-1.5 text-[11px] font-extrabold uppercase text-[#667085]">
                Loại bài
              </div>
              {[
                { id: 'all', label: 'Tất cả' },
                { id: 'announcement', label: 'Thông báo' },
                { id: 'qa', label: 'Hỏi đáp' },
              ].map((c) => (
                <button
                  key={c.id}
                  onClick={() => setPostCategory(c.id as any)}
                  className={`w-full text-left rounded-xl px-3 py-2 text-xs font-bold ${
                    postCategory === c.id ? 'bg-[#eef0fb] text-[#1e3faf]' : 'text-[#475467] hover:bg-[#f4f6fb]'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <div className="md:col-span-3 space-y-4">
              {/* Student Q&A Composer */}
              <form onSubmit={handlePostQa} className="rounded-2xl bg-white border border-[#eaecf0] p-4 shadow-sm space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#1e3faf]">
                  <MessageSquarePlus className="h-4 w-4" />
                  Đặt câu hỏi thảo luận với {teacher.name}
                </div>
                <input
                  required
                  value={qaTitle}
                  onChange={(e) => setQaTitle(e.target.value)}
                  placeholder="Tiêu đề câu hỏi..."
                  className="w-full rounded-xl border border-[#d0d5dd] px-3 py-2 text-xs"
                />
                <textarea
                  required
                  rows={2}
                  value={qaContent}
                  onChange={(e) => setQaContent(e.target.value)}
                  placeholder="Nội dung thắc mắc về bài học hoặc đề thi..."
                  className="w-full rounded-xl border border-[#d0d5dd] p-2.5 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#1e3faf] px-4 py-1.5 text-xs font-bold text-white"
                >
                  Gửi câu hỏi
                </button>
              </form>

              {posts.length === 0 ? (
                <div className="rounded-2xl bg-white border border-[#eaecf0] p-10 text-center text-xs text-[#667085]">
                  Chưa có bài viết nào trong mục này.
                </div>
              ) : (
                posts.map((p: any) => (
                  <div key={p.id} className="rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#101828]">
                        {p.author_name || p.teacher_name}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          p.category === 'qa'
                            ? 'bg-[#fff4e5] text-[#b54708]'
                            : 'bg-[#eef0fb] text-[#1e3faf]'
                        }`}
                      >
                        {p.category === 'qa' ? 'Hỏi đáp' : 'Thông báo'}
                      </span>
                    </div>
                    <h4 className="mt-2 text-sm font-extrabold text-[#101828]">{p.title}</h4>
                    <p className="mt-1 text-xs text-[#475467] whitespace-pre-wrap">{p.content}</p>
                    <div className="mt-2 text-[11px] text-[#98a2b3]">{formatDateTime(p.created_at)}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  const activeTeachers = teachers.filter((t) => !t.isHidden);
  const hiddenTeachers = teachers.filter((t) => t.isHidden);
  const displayed = showHidden ? hiddenTeachers : activeTeachers;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#101828]">Bảng tin</h2>
          <p className="text-xs text-[#667085] mt-0.5">
            {activeTeachers.length} giáo viên • Chọn giáo viên để xem bảng tin lớp & lịch sự kiện
          </p>
        </div>

        <button
          onClick={() => setShowHidden(!showHidden)}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold ${
            showHidden
              ? 'border-[#1e3faf] bg-[#eef0fb] text-[#1e3faf]'
              : 'border-[#d0d5dd] bg-white text-[#475467]'
          }`}
        >
          {showHidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          {showHidden ? `Quay lại Bảng tin` : `Đã ẩn (${hiddenTeachers.length})`}
        </button>
      </div>

      {displayed.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#eaecf0] p-12 text-center text-xs text-[#667085]">
          {showHidden
            ? 'Chưa có cộng đồng giáo viên nào bị ẩn.'
            : 'Chưa có giáo viên nào trong danh sách Bảng tin.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayed.map((t) => (
            <div
              key={t.teacher_id}
              className="rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    style={{ backgroundColor: t.avatar_color || '#1e3faf' }}
                    className="h-11 w-11 rounded-2xl text-white flex items-center justify-center font-extrabold"
                  >
                    {t.teacher_name?.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-[#101828]">{t.teacher_name}</h3>
                    <p className="text-xs text-[#667085] line-clamp-1">{t.class_names}</p>
                    <p className="text-[11px] text-[#667085] mt-0.5 inline-flex items-center gap-1">
                      <Users className="h-3 w-3" /> {t.student_count} học viên • {t.post_count} bài
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => toggleHideTeacher(t.teacher_id, t.isHidden)}
                  className="text-xs font-semibold text-[#667085] hover:text-[#d92d20]"
                >
                  {t.isHidden ? 'Hiện lại' : 'Ẩn'}
                </button>
              </div>

              <button
                onClick={() => setSelectedTeacherId(t.teacher_id)}
                className="w-full rounded-xl bg-[#eef0fb] py-2 text-xs font-bold text-[#1e3faf] hover:bg-[#dbe3f6]"
              >
                Xem bảng tin lớp →
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
