import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import { api, formatRelativeTime } from '../../api';

export const StudentNotifications: React.FC = () => {
  const navigate = useNavigate();
  const [category, setCategory] = useState<'all' | 'assignment' | 'feed' | 'score'>('all');
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCounts, setUnreadCounts] = useState<any>({ all: 0, assignment: 0, feed: 0, score: 0 });

  const load = async () => {
    const res = await api(
      `/notifications?category=${category}&unread=${onlyUnread ? '1' : '0'}`
    );
    setNotifications(res.notifications || []);
    setUnreadCounts(res.unreadCounts || { all: 0, assignment: 0, feed: 0, score: 0 });
  };

  useEffect(() => {
    load();
  }, [category, onlyUnread]);

  const handleReadAll = async () => {
    await api('/notifications/read-all', { method: 'PUT' });
    load();
  };

  const handleOpenNotif = async (n: any) => {
    if (!n.is_read) {
      await api(`/notifications/${n.id}/read`, { method: 'PUT' });
    }
    navigate(n.link || '/student/assignments');
  };

  const todayCutoff = new Date();
  todayCutoff.setHours(0, 0, 0, 0);
  const todayList = notifications.filter((n) => new Date(n.created_at) >= todayCutoff);
  const earlierList = notifications.filter((n) => new Date(n.created_at) < todayCutoff);

  const categories = [
    { id: 'all', label: 'Tất cả', count: unreadCounts.all },
    { id: 'assignment', label: 'Bài được giao', count: unreadCounts.assignment },
    { id: 'feed', label: 'Bảng tin', count: unreadCounts.feed },
    { id: 'score', label: 'Điểm số', count: unreadCounts.score },
  ];

  const renderGroup = (heading: string, list: any[]) => {
    if (list.length === 0) return null;
    return (
      <div className="space-y-2">
        <div className="text-xs font-extrabold uppercase tracking-wider text-[#667085] px-1">
          {heading}
        </div>
        <div className="rounded-2xl bg-white border border-[#eaecf0] divide-y divide-[#f2f4f7] shadow-sm">
          {list.map((n) => (
            <div
              key={n.id}
              onClick={() => handleOpenNotif(n)}
              className={`cursor-pointer p-4 flex items-center justify-between gap-3 hover:bg-[#f9fafb] transition ${
                !n.is_read ? 'bg-[#f5f7ff]/60' : ''
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-full bg-[#1e3faf] text-white flex items-center justify-center text-xs font-extrabold shrink-0">
                  {n.sender_name?.charAt(0) || 'A'}
                </div>
                <div>
                  <div className="text-sm font-semibold text-[#101828]">{n.message}</div>
                  <div className="text-xs text-[#667085] mt-0.5">
                    {n.class_name} • {formatRelativeTime(n.created_at)}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {!n.is_read && (
                  <span className="rounded-full bg-[#1e3faf] px-2 py-0.5 text-[10px] font-bold text-white">
                    Chưa đọc
                  </span>
                )}
                <span className="rounded-xl bg-[#eef0fb] px-3 py-1.5 text-xs font-bold text-[#1e3faf]">
                  Mở
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
      {/* Left category nav */}
      <div className="rounded-2xl bg-white border border-[#eaecf0] p-3 h-fit space-y-1 shadow-sm">
        <div className="px-3 py-2 text-[11px] font-extrabold uppercase text-[#667085]">
          Loại thông báo
        </div>
        {categories.map((c) => (
          <button
            key={c.id}
            onClick={() => setCategory(c.id as any)}
            className={`w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-xs font-bold transition ${
              category === c.id ? 'bg-[#eef0fb] text-[#1e3faf]' : 'text-[#475467] hover:bg-[#f4f6fb]'
            }`}
          >
            <span>{c.label}</span>
            {c.count > 0 && (
              <span className="rounded-full bg-[#f04438] px-2 py-0.5 text-[10px] text-white">
                {c.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Main Notification List */}
      <div className="md:col-span-3 space-y-4">
        <div className="rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#101828]">
              {categories.find((c) => c.id === category)?.label}
            </h2>
            <p className="text-xs text-[#667085]">
              {notifications.length} thông báo • {unreadCounts[category] || 0} chưa đọc
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setOnlyUnread(!onlyUnread)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-bold ${
                onlyUnread
                  ? 'border-[#1e3faf] bg-[#eef0fb] text-[#1e3faf]'
                  : 'border-[#d0d5dd] text-[#344054]'
              }`}
            >
              Chỉ chưa đọc
            </button>
            <button
              onClick={handleReadAll}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1e3faf] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#1a3695]"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Đọc tất cả
            </button>
          </div>
        </div>

        {notifications.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#eaecf0] p-12 text-center">
            <Bell className="h-10 w-10 text-[#8ea4e1] mx-auto mb-2" />
            <p className="text-sm font-bold text-[#101828]">Không có thông báo nào</p>
          </div>
        ) : (
          <div className="space-y-4">
            {renderGroup('Hôm nay', todayList)}
            {renderGroup('Trước đó', earlierList)}
          </div>
        )}
      </div>
    </div>
  );
};
