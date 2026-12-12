import React, { useEffect, useState } from 'react';
import { Send, Trash2 } from 'lucide-react';
import { api, formatDateTime } from '../../api';

export const TeacherFeedPage: React.FC = () => {
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [classId, setClassId] = useState<string>('');

  const load = async () => {
    const [fRes, cRes] = await Promise.all([api('/feed'), api('/classes')]);
    setAnnouncements(fRes.announcements || []);
    setClasses(cRes.classes || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handlePost = async (e: React.FormEvent) => {
    e.preventDefault();
    await api('/feed', {
      method: 'POST',
      body: JSON.stringify({
        class_id: classId ? Number(classId) : null,
        title,
        content,
      }),
    });
    setTitle('');
    setContent('');
    load();
  };

  const handleDelete = async (id: number) => {
    await api(`/feed/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-extrabold text-[#101828]">Bảng tin lớp học</h2>
        <p className="text-xs text-[#667085] mt-0.5">Đăng thông báo, nhắc lịch thi gửi tới học sinh</p>
      </div>

      <form onSubmit={handlePost} className="rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Tiêu đề thông báo..."
            className="sm:col-span-2 rounded-xl border border-[#d0d5dd] px-3 py-2 text-sm"
          />
          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className="rounded-xl border border-[#d0d5dd] px-3 py-2 text-xs font-bold"
          >
            <option value="">Tất cả các lớp</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <textarea
          required
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Nhập nội dung thông báo gửi học sinh..."
          className="w-full rounded-xl border border-[#d0d5dd] p-3 text-sm"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1e3faf] px-5 py-2 text-xs font-bold text-white"
        >
          <Send className="h-3.5 w-3.5" />
          Đăng thông báo
        </button>
      </form>

      <div className="space-y-3">
        {announcements.map((a) => (
          <div key={a.id} className="rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="rounded-full bg-[#eef0fb] px-2.5 py-0.5 text-[11px] font-bold text-[#1e3faf]">
                  {a.class_name || 'Toàn bộ lớp'}
                </span>
                <h3 className="mt-2 text-base font-bold text-[#101828]">{a.title}</h3>
              </div>
              <button onClick={() => handleDelete(a.id)} className="text-[#d92d20] p-1">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1.5 text-sm text-[#475467] whitespace-pre-wrap">{a.content}</p>
            <div className="mt-2 text-[11px] text-[#98a2b3]">{formatDateTime(a.created_at)}</div>
          </div>
        ))}
      </div>
    </div>
  );
};
