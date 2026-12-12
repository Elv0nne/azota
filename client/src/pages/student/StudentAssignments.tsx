import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Archive,
  BookOpen,
  CheckCircle2,
  FileText,
  Filter,
  MoreVertical,
  Paperclip,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { api, formatDateTime } from '../../api';

const AZOTA_SUBJECTS = [
  'Tất cả môn',
  'Toán học',
  'Vật Lý',
  'Hóa Học',
  'Tiếng Anh',
  'Lịch Sử',
  'Ngữ Văn',
  'Sinh Học',
  'Địa Lí',
  'Tin Học',
  'Giáo dục công dân',
  'Công nghệ',
];

export const StudentAssignments: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [status, setStatus] = useState(searchParams.get('status') || 'all');
  const [classId, setClassId] = useState(searchParams.get('classId') || '0');
  const [subject, setSubject] = useState('all');
  const [kind, setKind] = useState<'all' | 'exam' | 'homework'>('all');
  const [search, setSearch] = useState(searchParams.get('q') || '');

  const [assignments, setAssignments] = useState<any[]>([]);
  const [counts, setCounts] = useState<any>({ all: 0, today: 0, overdue: 0, todo: 0, done: 0 });
  const [archivedCount, setArchivedCount] = useState(0);
  const [joinedClasses, setJoinedClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [visibleLimit, setVisibleLimit] = useState(20);

  // Dialogs: Chọn lớp, Bộ lọc, Đã lưu trữ, 3-dot row menu
  const [classModalOpen, setClassModalOpen] = useState(false);
  const [classSearch, setClassSearch] = useState('');
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [archiveModalOpen, setArchiveModalOpen] = useState(false);
  const [archivedList, setArchivedList] = useState<any[]>([]);
  const [openRowMenu, setOpenRowMenu] = useState<string | null>(null);

  // Homework modal
  const [hwDetail, setHwDetail] = useState<any>(null);
  const [hwText, setHwText] = useState('');
  const [hwFiles, setHwFiles] = useState<string[]>([]);
  const [hwSubmitting, setHwSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        status,
        classId,
        subject,
        kind,
        search,
      }).toString();
      const res = await api(`/student/assignments?${qs}`);
      setAssignments(res.assignments || []);
      setCounts(res.counts || { all: 0, today: 0, overdue: 0, todo: 0, done: 0 });
      setArchivedCount(res.archivedCount || 0);
      setJoinedClasses(res.joinedClasses || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [status, classId, subject, kind, search]);

  useEffect(() => {
    const openHw = searchParams.get('openHw');
    if (openHw) {
      openHomeworkModal(Number(openHw));
    }
  }, []);

  const openArchiveModal = async () => {
    const res = await api('/student/assignments?archived=1');
    setArchivedList(res.assignments || []);
    setArchiveModalOpen(true);
  };

  const handleArchiveItem = async (uid: string) => {
    setOpenRowMenu(null);
    await api('/student/assignments/archive', {
      method: 'POST',
      body: JSON.stringify({ item_uid: uid }),
    });
    load();
  };

  const handleRestoreItem = async (uid: string) => {
    await api(`/student/assignments/archive/${encodeURIComponent(uid)}`, { method: 'DELETE' });
    const res = await api('/student/assignments?archived=1');
    setArchivedList(res.assignments || []);
    load();
  };

  const openHomeworkModal = async (hwId: number) => {
    const res = await api(`/homeworks/${hwId}`);
    const existing = res.submissions?.[0];
    setHwDetail(res);
    setHwText(existing?.content || '');
    setHwFiles(existing?.attachment_urls || []);
  };

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const fd = new FormData();
    Array.from(e.target.files).forEach((f) => fd.append('files', f));
    const res = await api<{ urls: string[] }>('/homeworks/upload', { method: 'POST', body: fd });
    setHwFiles((prev) => [...prev, ...res.urls]);
  };

  const handleSubmitHw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hwDetail) return;
    setHwSubmitting(true);
    try {
      await api(`/homeworks/${hwDetail.homework.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({ content: hwText, attachment_urls: hwFiles }),
      });
      setHwDetail(null);
      setSearchParams({});
      load();
    } finally {
      setHwSubmitting(false);
    }
  };

  const tabs = [
    { key: 'all', label: 'Tất cả', count: counts.all },
    { key: 'today', label: 'Hôm nay', count: counts.today },
    { key: 'overdue', label: 'Quá hạn', count: counts.overdue },
    { key: 'todo', label: 'Cần làm', count: counts.todo },
    { key: 'done', label: 'Đã xong', count: counts.done },
  ];

  const activeFilterCount = (subject !== 'all' ? 1 : 0) + (kind !== 'all' ? 1 : 0);
  const selectedClassName =
    classId === '0' ? 'Tất cả' : joinedClasses.find((c) => String(c.id) === classId)?.name || 'Tất cả';

  // Group assignments chronologically by assigned date matching Azota
  const visibleItems = assignments.slice(0, visibleLimit);
  const groups: { label: string; items: any[] }[] = [];
  const todayStr = new Date().toLocaleDateString('vi-VN');
  for (const item of visibleItems) {
    const d = new Date(item.created_at);
    const dStr = d.toLocaleDateString('vi-VN');
    const label =
      dStr === todayStr
        ? 'Ngày giao hôm nay'
        : `Ngày giao ${d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}`;
    const existing = groups.find((g) => g.label === label);
    if (existing) existing.items.push(item);
    else groups.push({ label, items: [item] });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#101828]">Được giao</h2>
          <p className="text-xs text-[#667085] mt-0.5">
            {counts.all} bài • {counts.overdue} bài quá hạn
          </p>
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Lọc theo tên bài, mã đề, giáo viên..."
          className="rounded-xl border border-[#d0d5dd] bg-white px-3.5 py-2 text-sm focus:border-[#1e3faf] focus:outline-none sm:w-72"
        />
      </div>

      {/* Status Tabs + Chọn lớp + Bộ lọc + Đã lưu trữ */}
      <div className="rounded-2xl bg-white border border-[#eaecf0] p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setStatus(t.key)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  status === t.key
                    ? 'bg-[#1e3faf] text-white'
                    : 'bg-[#f4f6fb] text-[#475467] hover:bg-[#eef0fb]'
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`rounded-full px-1.5 text-[10px] ${
                    status === t.key ? 'bg-white/20 text-white' : 'bg-white text-[#344054]'
                  }`}
                >
                  {t.count}
                </span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setClassModalOpen(true)}
              className="rounded-xl border border-[#d0d5dd] bg-white px-3 py-1.5 text-xs font-bold text-[#344054] hover:bg-[#f9fafb]"
            >
              Lớp: {selectedClassName}
            </button>

            <button
              onClick={() => setFilterModalOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                activeFilterCount > 0
                  ? 'border-[#1e3faf] bg-[#eef0fb] text-[#1e3faf]'
                  : 'border-[#d0d5dd] bg-white text-[#344054]'
              }`}
            >
              <Filter className="h-3.5 w-3.5" />
              Bộ lọc{activeFilterCount > 0 ? ` · ${activeFilterCount}` : ''}
            </button>

            <button
              onClick={openArchiveModal}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#d0d5dd] bg-white px-3 py-1.5 text-xs font-semibold text-[#475467] hover:bg-[#f9fafb]"
            >
              <Archive className="h-3.5 w-3.5" />
              Đã lưu trữ, {archivedCount} bài
            </button>
          </div>
        </div>
      </div>

      {/* Grouped-by-date Table */}
      <div className="rounded-2xl bg-white border border-[#eaecf0] shadow-sm overflow-visible">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#eaecf0] bg-[#f9fafb] text-[11px] font-bold uppercase tracking-wider text-[#667085]">
                <th className="py-3 px-4">Bài</th>
                <th className="py-3 px-4">Giáo viên</th>
                <th className="py-3 px-4">Trạng thái</th>
                <th className="py-3 px-4">Điểm</th>
                <th className="py-3 px-4 text-right">Tùy chọn</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f2f4f7] text-sm">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#667085]">
                    Đang tải danh sách...
                  </td>
                </tr>
              ) : groups.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#667085]">
                    Không có bài nào phù hợp với bộ lọc.
                  </td>
                </tr>
              ) : (
                groups.map((grp) => (
                  <React.Fragment key={grp.label}>
                    <tr className="bg-[#f9fafb]">
                      <td colSpan={5} className="py-2 px-4 text-xs font-bold text-[#475467]">
                        {grp.label} · {grp.items.length} bài
                      </td>
                    </tr>
                    {grp.items.map((item) => (
                      <tr key={item.uid} className="hover:bg-[#f9fafb] transition">
                        <td className="py-3.5 px-4">
                          <div className="flex items-start gap-3">
                            <div
                              className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                                item.kind === 'exam'
                                  ? 'bg-[#eef0fb] text-[#1e3faf]'
                                  : 'bg-[#fff4e5] text-[#b54708]'
                              }`}
                            >
                              {item.kind === 'exam' ? (
                                <FileText className="h-4 w-4" />
                              ) : (
                                <BookOpen className="h-4 w-4" />
                              )}
                            </div>
                            <div>
                              <div className="font-bold text-[#101828]">{item.title}</div>
                              <div className="text-xs text-[#667085] mt-0.5 flex flex-wrap items-center gap-1.5">
                                <span>{item.kind === 'exam' ? 'Đề thi' : 'Bài tập'}</span>
                                <span>• {item.class_name}</span>
                                {item.duration_minutes && <span>• {item.duration_minutes} phút</span>}
                                {item.question_count && <span>• {item.question_count} câu</span>}
                                {item.kind === 'exam' && (
                                  <span>• {item.my_attempts || 0}/{item.max_attempts || 3} lượt</span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-[#101828] text-xs">{item.teacher_name}</div>
                          <div className="text-[11px] text-[#667085]">{item.subject}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          {item.statusCategory === 'done' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#ecfdf3] px-2.5 py-1 text-xs font-bold text-[#067647]">
                              <CheckCircle2 className="h-3.5 w-3.5" />{' '}
                              {item.kind === 'exam' ? 'Đã thi' : 'Đã nộp'}
                            </span>
                          ) : item.statusCategory === 'overdue' ? (
                            <span className="inline-flex rounded-full bg-[#fef3f2] px-2.5 py-1 text-xs font-bold text-[#d92d20]">
                              Quá hạn
                            </span>
                          ) : (
                            <span className="inline-flex rounded-full bg-[#fff4e5] px-2.5 py-1 text-xs font-bold text-[#b54708]">
                              Chưa làm
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 font-extrabold text-[#101828]">
                          {item.score !== null && item.score !== undefined ? `${item.score} điểm` : '—'}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5 relative">
                            {item.kind === 'exam' ? (
                              <>
                                {item.submission_id && (
                                  <button
                                    onClick={() => navigate(`/exam/result/${item.submission_id}`)}
                                    className="rounded-xl border border-[#d0d5dd] px-3 py-1.5 text-xs font-semibold text-[#344054] hover:bg-[#f4f6fb]"
                                  >
                                    Xem bài
                                  </button>
                                )}
                                <button
                                  onClick={() => navigate(`/exam/${item.code}`)}
                                  className="rounded-xl bg-[#1e3faf] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1a3695]"
                                >
                                  {item.statusCategory === 'done' ? 'Thi lại' : 'Làm bài'}
                                </button>
                              </>
                            ) : (
                              <button
                                onClick={() => openHomeworkModal(item.id)}
                                className="rounded-xl bg-[#1e3faf] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1a3695]"
                              >
                                {item.statusCategory === 'done' ? 'Xem / Nộp lại' : 'Nộp bài'}
                              </button>
                            )}

                            <button
                              onClick={() =>
                                setOpenRowMenu(openRowMenu === item.uid ? null : item.uid)
                              }
                              className="rounded-lg p-1.5 text-[#667085] hover:bg-[#f4f6fb]"
                              aria-label="Tùy chọn"
                            >
                              <MoreVertical className="h-4 w-4" />
                            </button>

                            {openRowMenu === item.uid && (
                              <div className="absolute right-0 top-9 z-40 w-52 rounded-xl bg-white p-1.5 shadow-xl border border-[#eaecf0] text-left">
                                <button
                                  onClick={() => handleArchiveItem(item.uid)}
                                  className="w-full rounded-lg px-3 py-2 text-xs font-semibold text-[#344054] hover:bg-[#f4f6fb]"
                                >
                                  <div className="flex items-center gap-2">
                                    <Archive className="h-3.5 w-3.5 text-[#1e3faf]" />
                                    <span>Lưu trữ bài</span>
                                  </div>
                                  <div className="text-[10px] text-[#667085] mt-0.5">
                                    Ẩn khỏi Được giao, khôi phục được bất cứ lúc nào
                                  </div>
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>

        {assignments.length > visibleLimit && (
          <div className="p-3 border-t border-[#f2f4f7] text-center">
            <button
              onClick={() => setVisibleLimit((v) => v + 20)}
              className="rounded-xl border border-[#d0d5dd] px-4 py-1.5 text-xs font-bold text-[#344054] hover:bg-[#f9fafb]"
            >
              Xem thêm bài cũ hơn
            </button>
          </div>
        )}
      </div>

      {/* Modal Chọn lớp */}
      {classModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#101828]">Chọn lớp</h3>
              <button onClick={() => setClassModalOpen(false)}>
                <X className="h-5 w-5 text-[#667085]" />
              </button>
            </div>
            <input
              value={classSearch}
              onChange={(e) => setClassSearch(e.target.value)}
              placeholder="Tìm theo tên lớp..."
              className="w-full rounded-xl border border-[#d0d5dd] px-3 py-2 text-sm"
            />
            <div className="space-y-1 max-h-60 overflow-y-auto">
              <button
                onClick={() => {
                  setClassId('0');
                  setClassModalOpen(false);
                }}
                className={`w-full text-left rounded-xl px-3 py-2 text-xs font-bold ${
                  classId === '0' ? 'bg-[#eef0fb] text-[#1e3faf]' : 'hover:bg-[#f4f6fb]'
                }`}
              >
                Tất cả lớp
              </button>
              {joinedClasses
                .filter((c) => c.name.toLowerCase().includes(classSearch.toLowerCase()))
                .map((c) => (
                  <button
                    key={c.id}
                    onClick={() => {
                      setClassId(String(c.id));
                      setClassModalOpen(false);
                    }}
                    className={`w-full text-left rounded-xl px-3 py-2 text-xs font-bold ${
                      classId === String(c.id) ? 'bg-[#eef0fb] text-[#1e3faf]' : 'hover:bg-[#f4f6fb]'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal Bộ lọc */}
      {filterModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#101828]">Bộ lọc</h3>
              <button onClick={() => setFilterModalOpen(false)}>
                <X className="h-5 w-5 text-[#667085]" />
              </button>
            </div>

            <div>
              <div className="text-xs font-bold text-[#344054] mb-2">Loại</div>
              <div className="flex gap-2">
                {[
                  { id: 'all', label: 'Tất cả' },
                  { id: 'exam', label: 'Đề thi' },
                  { id: 'homework', label: 'Bài tập' },
                ].map((k) => (
                  <button
                    key={k.id}
                    onClick={() => setKind(k.id as any)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
                      kind === k.id
                        ? 'bg-[#1e3faf] text-white'
                        : 'bg-[#f4f6fb] text-[#475467] hover:bg-[#eef0fb]'
                    }`}
                  >
                    {k.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-bold text-[#344054] mb-2">Môn</div>
              <div className="flex flex-wrap gap-1.5">
                {AZOTA_SUBJECTS.map((s) => {
                  const val = s === 'Tất cả môn' ? 'all' : s;
                  return (
                    <button
                      key={s}
                      onClick={() => setSubject(val)}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                        subject === val
                          ? 'bg-[#1e3faf] text-white'
                          : 'bg-[#f4f6fb] text-[#475467] hover:bg-[#eef0fb]'
                      }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-between pt-2 border-t border-[#f2f4f7]">
              <button
                disabled={activeFilterCount === 0}
                onClick={() => {
                  setSubject('all');
                  setKind('all');
                }}
                className="text-xs font-bold text-[#d92d20] disabled:opacity-40"
              >
                Đặt lại
              </button>
              <button
                onClick={() => setFilterModalOpen(false)}
                className="rounded-xl bg-[#1e3faf] px-5 py-2 text-xs font-bold text-white"
              >
                Áp dụng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Bài đã lưu trữ */}
      {archiveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[#101828]">Bài đã lưu trữ</h3>
              <button onClick={() => setArchiveModalOpen(false)}>
                <X className="h-5 w-5 text-[#667085]" />
              </button>
            </div>
            {archivedList.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#667085]">
                Không có bài nào đang ẩn. Bấm biểu tượng 3 chấm ở mỗi bài để lưu trữ.
              </div>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {archivedList.map((item) => (
                  <div
                    key={item.uid}
                    className="flex items-center justify-between rounded-xl border border-[#eaecf0] p-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-[#101828]">{item.title}</div>
                      <div className="text-[11px] text-[#667085]">{item.teacher_name}</div>
                    </div>
                    <button
                      onClick={() => handleRestoreItem(item.uid)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#eef0fb] px-3 py-1.5 text-xs font-bold text-[#1e3faf]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Khôi phục
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Homework Submission Modal */}
      {hwDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
          <div className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-[#1e3faf]">{hwDetail.homework.subject}</span>
                <h3 className="text-lg font-extrabold text-[#101828]">{hwDetail.homework.title}</h3>
              </div>
              <button onClick={() => setHwDetail(null)} className="text-[#667085]">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-3 rounded-xl bg-[#f9fafb] border border-[#eaecf0] p-3.5 text-sm text-[#344054] whitespace-pre-wrap">
              {hwDetail.homework.description || 'Không có mô tả chi tiết.'}
            </div>

            {hwDetail.submissions?.[0]?.status === 'graded' && (
              <div className="mt-3 rounded-xl bg-[#ecfdf3] border border-[#abefc6] p-3.5 text-sm">
                <div className="font-bold text-[#067647]">
                  Điểm giáo viên chấm: {hwDetail.submissions[0].score}/10
                </div>
                {hwDetail.submissions[0].teacher_comment && (
                  <p className="text-xs text-[#067647] mt-1">
                    Nhận xét: {hwDetail.submissions[0].teacher_comment}
                  </p>
                )}
              </div>
            )}

            <form onSubmit={handleSubmitHw} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1">Lời giải / Nội dung bài làm</label>
                <textarea
                  rows={5}
                  value={hwText}
                  onChange={(e) => setHwText(e.target.value)}
                  placeholder="Nhập câu trả lời của bạn..."
                  className="w-full rounded-xl border border-[#d0d5dd] p-3 text-sm focus:border-[#1e3faf] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#344054] mb-1">Đính kèm ảnh / tệp bài làm</label>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-[#1e3faf] bg-[#f5f7ff] px-4 py-2 text-xs font-bold text-[#1e3faf] hover:bg-[#eef0fb]">
                  <Upload className="h-4 w-4" />
                  <span>Chọn tệp hoặc ảnh</span>
                  <input type="file" multiple className="hidden" onChange={handleUploadFiles} />
                </label>

                {hwFiles.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {hwFiles.map((url, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-1.5 rounded-lg bg-[#f4f6fb] px-2.5 py-1 text-xs text-[#344054]"
                      >
                        <Paperclip className="h-3.5 w-3.5" />
                        <a href={url} target="_blank" rel="noreferrer" className="underline">
                          Tệp {idx + 1}
                        </a>
                        <button
                          type="button"
                          onClick={() => setHwFiles((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-[#d92d20]"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setHwDetail(null)}
                  className="rounded-xl border border-[#d0d5dd] px-4 py-2 text-xs font-semibold"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={hwSubmitting}
                  className="rounded-xl bg-[#1e3faf] px-5 py-2 text-xs font-bold text-white hover:bg-[#1a3695] disabled:opacity-60"
                >
                  {hwSubmitting ? 'Đang nộp...' : 'Nộp bài tập'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
