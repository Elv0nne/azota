import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookCheck, CheckCircle2, Plus, Trash2, X } from 'lucide-react';
import { api, formatDateTime } from '../../api';

export const TeacherHomeworks: React.FC = () => {
  const navigate = useNavigate();
  const [homeworks, setHomeworks] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Toán học');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [selectedClasses, setSelectedClasses] = useState<number[]>([]);

  const load = async () => {
    setLoading(true);
    try {
      const [hwRes, clsRes] = await Promise.all([api('/homeworks'), api('/classes')]);
      setHomeworks(hwRes.homeworks || []);
      setClasses(clsRes.classes || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await api('/homeworks', {
      method: 'POST',
      body: JSON.stringify({
        title,
        subject,
        description,
        due_date: dueDate ? new Date(dueDate).toISOString() : '',
        class_ids: selectedClasses,
      }),
    });
    setCreateOpen(false);
    setTitle('');
    setDescription('');
    setDueDate('');
    setSelectedClasses([]);
    load();
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Xóa bài tập này?')) return;
    await api(`/homeworks/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#101828]">Quản lý Bài tập</h2>
          <p className="text-xs text-[#667085] mt-0.5">Giao bài tập về nhà và chấm bài trực tiếp trên trình duyệt</p>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1e3faf] px-4 py-2 text-sm font-bold text-white hover:bg-[#1a3695]"
        >
          <Plus className="h-4 w-4" />
          Giao bài tập mới
        </button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#667085]">Đang tải bài tập...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {homeworks.map((hw) => (
            <div
              key={hw.id}
              className="rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-lg bg-[#fff4e5] px-2.5 py-1 text-xs font-extrabold text-[#b54708]">
                    {hw.code}
                  </span>
                  <span className="text-xs font-semibold text-[#667085]">{hw.subject}</span>
                </div>
                <h3 className="mt-3 text-base font-bold text-[#101828] line-clamp-2">{hw.title}</h3>
                <p className="mt-1 text-xs text-[#475467] line-clamp-2">{hw.description}</p>
                <div className="mt-3 text-[11px] text-[#667085]">
                  Đã nộp: <strong className="text-[#101828]">{hw.submission_count}</strong> • Đã chấm:{' '}
                  <strong className="text-[#067647]">{hw.graded_count}</strong>
                </div>
                {hw.due_date && (
                  <div className="text-[11px] text-[#667085] mt-0.5">Hạn nộp: {formatDateTime(hw.due_date)}</div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-[#f2f4f7] flex items-center justify-between">
                <button
                  onClick={() => navigate(`/teacher/homeworks/${hw.id}/grade`)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#eef0fb] px-3.5 py-1.5 text-xs font-bold text-[#1e3faf] hover:bg-[#dbe3f6]"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Chấm bài ({hw.submission_count})
                </button>
                <button
                  onClick={() => handleDelete(hw.id)}
                  className="rounded-lg p-1.5 text-[#d92d20] hover:bg-[#fef3f2]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-extrabold text-[#101828]">Tạo Bài tập mới</h3>
              <button onClick={() => setCreateOpen(false)} className="text-[#667085]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1">Tiêu đề bài tập *</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-[#d0d5dd] px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#344054] mb-1">Môn học</label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full rounded-xl border border-[#d0d5dd] px-3 py-2 text-sm"
                  >
                    <option value="Toán học">Toán học</option>
                    <option value="Vật Lý">Vật Lý</option>
                    <option value="Hóa Học">Hóa Học</option>
                    <option value="Tiếng Anh">Tiếng Anh</option>
                    <option value="Lịch Sử">Lịch Sử</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#344054] mb-1">Hạn nộp</label>
                  <input
                    type="datetime-local"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full rounded-xl border border-[#d0d5dd] px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1">Hướng dẫn / Nội dung</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-[#d0d5dd] p-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1">Giao cho lớp</label>
                <div className="flex flex-wrap gap-2">
                  {classes.map((c) => (
                    <label key={c.id} className="inline-flex items-center gap-1.5 rounded-lg border border-[#eaecf0] px-2.5 py-1 text-xs">
                      <input
                        type="checkbox"
                        checked={selectedClasses.includes(c.id)}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedClasses([...selectedClasses, c.id]);
                          else setSelectedClasses(selectedClasses.filter((x) => x !== c.id));
                        }}
                      />
                      {c.name}
                    </label>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-[#d0d5dd] px-4 py-2 text-xs font-semibold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#1e3faf] px-5 py-2 text-xs font-bold text-white"
                >
                  Giao bài tập
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
