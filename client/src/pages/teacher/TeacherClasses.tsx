import React, { useEffect, useState } from 'react';
import { Plus, Trash2, UserPlus, Users, X } from 'lucide-react';
import { api } from '../../api';

export const TeacherClasses: React.FC = () => {
  const [classes, setClasses] = useState<any[]>([]);
  const [selectedClass, setSelectedClass] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [newClassModal, setNewClassModal] = useState(false);
  const [classForm, setClassForm] = useState({ name: '', grade: 'Khối 12', school_year: '2025-2026' });
  const [bulkText, setBulkText] = useState('');
  const [studentName, setStudentName] = useState('');
  const [studentCode, setStudentCode] = useState('');

  const loadClasses = async () => {
    const res = await api('/classes');
    setClasses(res.classes || []);
    if (res.classes?.length && !selectedClass) {
      selectClass(res.classes[0]);
    }
  };

  useEffect(() => {
    loadClasses();
  }, []);

  const selectClass = async (cls: any) => {
    setSelectedClass(cls);
    const res = await api(`/classes/${cls.id}`);
    setMembers(res.members || []);
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await api('/classes', { method: 'POST', body: JSON.stringify(classForm) });
    setNewClassModal(false);
    setClassForm({ name: '', grade: 'Khối 12', school_year: '2025-2026' });
    await loadClasses();
    if (res.classItem) selectClass(res.classItem);
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClass) return;
    const res = await api(`/classes/${selectedClass.id}/members`, {
      method: 'POST',
      body: JSON.stringify({ student_name: studentName, student_code: studentCode }),
    });
    setMembers(res.members || []);
    setStudentName('');
    setStudentCode('');
    loadClasses();
  };

  const handleBulkAdd = async () => {
    if (!selectedClass || !bulkText.trim()) return;
    const res = await api(`/classes/${selectedClass.id}/members`, {
      method: 'POST',
      body: JSON.stringify({ bulkText }),
    });
    setMembers(res.members || []);
    setBulkText('');
    loadClasses();
  };

  const handleRemoveMember = async (memberId: number) => {
    if (!selectedClass) return;
    await api(`/classes/${selectedClass.id}/members/${memberId}`, { method: 'DELETE' });
    selectClass(selectedClass);
    loadClasses();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-[#101828]">Quản lý Lớp học</h2>
          <p className="text-xs text-[#667085] mt-0.5">Tạo lớp, cấp mã tham gia cho học sinh và nhập danh sách nhanh</p>
        </div>
        <button
          onClick={() => setNewClassModal(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1e3faf] px-4 py-2 text-sm font-bold text-white hover:bg-[#1a3695]"
        >
          <Plus className="h-4 w-4" />
          Thêm lớp mới
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left class list */}
        <div className="space-y-2.5">
          {classes.map((c) => (
            <button
              key={c.id}
              onClick={() => selectClass(c)}
              className={`w-full text-left rounded-2xl border p-4 transition ${
                selectedClass?.id === c.id
                  ? 'border-[#1e3faf] bg-[#f5f7ff] shadow-sm'
                  : 'border-[#eaecf0] bg-white hover:bg-[#f9fafb]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-[#101828]">{c.name}</span>
                <span className="rounded-lg bg-white border border-[#dbe3f6] px-2 py-0.5 text-xs font-extrabold text-[#1e3faf]">
                  Mã: {c.join_code}
                </span>
              </div>
              <div className="mt-1 text-xs text-[#667085]">
                {c.grade} • {c.school_year} • {c.member_count} học sinh
              </div>
            </button>
          ))}
        </div>

        {/* Right roster */}
        <div className="lg:col-span-2 rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm space-y-5">
          {!selectedClass ? (
            <div className="py-12 text-center text-sm text-[#667085]">Chọn một lớp học để xem danh sách.</div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f2f4f7] pb-3">
                <div>
                  <h3 className="text-lg font-extrabold text-[#101828]">{selectedClass.name}</h3>
                  <p className="text-xs text-[#667085]">
                    Mã tham gia lớp: <strong className="text-[#1e3faf]">{selectedClass.join_code}</strong>
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#eef0fb] px-3 py-1 text-xs font-bold text-[#1e3faf]">
                  <Users className="h-3.5 w-3.5" /> {members.length} học sinh
                </span>
              </div>

              <form onSubmit={handleAddStudent} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Họ tên học sinh..."
                  className="rounded-xl border border-[#d0d5dd] px-3 py-2 text-sm"
                />
                <input
                  value={studentCode}
                  onChange={(e) => setStudentCode(e.target.value)}
                  placeholder="SBD / Mã HS (tùy chọn)"
                  className="rounded-xl border border-[#d0d5dd] px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1e3faf] px-4 py-2 text-xs font-bold text-white"
                >
                  <UserPlus className="h-4 w-4" />
                  Thêm học sinh
                </button>
              </form>

              <div className="rounded-xl bg-[#f9fafb] border border-[#eaecf0] p-3 space-y-2">
                <div className="text-xs font-bold text-[#344054]">Nhập nhanh nhiều học sinh (mỗi dòng: Họ tên, Mã HS)</div>
                <textarea
                  rows={2}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder="Nguyễn Văn An, 105220701&#10;Trần Thị Bình, 105220702"
                  className="w-full rounded-xl border border-[#d0d5dd] bg-white p-2 text-xs"
                />
                <button
                  type="button"
                  onClick={handleBulkAdd}
                  className="rounded-lg bg-[#eef0fb] px-3 py-1.5 text-xs font-bold text-[#1e3faf]"
                >
                  Thêm hàng loạt
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#eaecf0] text-[11px] font-bold uppercase text-[#667085]">
                      <th className="py-2">STT</th>
                      <th className="py-2">Họ và tên</th>
                      <th className="py-2">Mã HS</th>
                      <th className="py-2 text-right">Xóa</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f2f4f7]">
                    {members.map((m, idx) => (
                      <tr key={m.id}>
                        <td className="py-2.5 text-xs text-[#667085]">{idx + 1}</td>
                        <td className="py-2.5 font-semibold text-[#101828]">{m.student_name}</td>
                        <td className="py-2.5 text-xs text-[#475467]">{m.student_code}</td>
                        <td className="py-2.5 text-right">
                          <button
                            onClick={() => handleRemoveMember(m.id)}
                            className="text-[#d92d20] hover:bg-[#fef3f2] p-1 rounded-lg"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>

      {newClassModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-extrabold text-[#101828]">Tạo lớp học mới</h3>
              <button onClick={() => setNewClassModal(false)}>
                <X className="h-5 w-5 text-[#667085]" />
              </button>
            </div>
            <form onSubmit={handleCreateClass} className="space-y-3">
              <input
                required
                value={classForm.name}
                onChange={(e) => setClassForm({ ...classForm, name: e.target.value })}
                placeholder="Tên lớp (VD: Lớp 12A2)"
                className="w-full rounded-xl border border-[#d0d5dd] px-3 py-2 text-sm"
              />
              <input
                value={classForm.grade}
                onChange={(e) => setClassForm({ ...classForm, grade: e.target.value })}
                placeholder="Khối"
                className="w-full rounded-xl border border-[#d0d5dd] px-3 py-2 text-sm"
              />
              <input
                value={classForm.school_year}
                onChange={(e) => setClassForm({ ...classForm, school_year: e.target.value })}
                placeholder="Năm học"
                className="w-full rounded-xl border border-[#d0d5dd] px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-[#1e3faf] py-2.5 text-xs font-bold text-white"
              >
                Tạo lớp học
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
