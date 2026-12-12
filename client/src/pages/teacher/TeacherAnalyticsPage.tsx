import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../../api';

export const TeacherAnalyticsPage: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    api('/teacher/analytics').then(setData);
  }, []);

  if (!data) return <div className="py-12 text-center text-sm text-[#667085]">Đang tải dữ liệu thống kê...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-[#101828]">Thống kê tổng hợp</h2>
        <p className="text-xs text-[#667085] mt-0.5">Phổ điểm toàn hệ thống và cảnh báo giám sát thi</p>
      </div>

      <div className="rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm">
        <h3 className="text-sm font-bold text-[#101828] mb-3">Phổ điểm chung các bài thi</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.distribution || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f2f4f7" />
              <XAxis dataKey="range" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" name="Số bài thi" fill="#1e3faf" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl bg-white border border-[#eaecf0] shadow-sm overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="bg-[#f9fafb] border-b border-[#eaecf0] text-[11px] font-bold uppercase text-[#667085]">
              <th className="py-3 px-4">Đề thi</th>
              <th className="py-3 px-4">Môn</th>
              <th className="py-3 px-4">Lượt nộp</th>
              <th className="py-3 px-4">Điểm TB</th>
              <th className="py-3 px-4">Cảnh báo gian lận</th>
              <th className="py-3 px-4 text-right">Chi tiết</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f2f4f7]">
            {(data.examStats || []).map((row: any) => (
              <tr key={row.id} className="hover:bg-[#f9fafb]">
                <td className="py-3 px-4 font-bold text-[#101828]">{row.title}</td>
                <td className="py-3 px-4 text-xs text-[#475467]">{row.subject}</td>
                <td className="py-3 px-4 font-semibold">{row.attempts}</td>
                <td className="py-3 px-4 font-extrabold text-[#1e3faf]">{row.avg_score ?? '—'}</td>
                <td className="py-3 px-4 text-xs text-[#d92d20] font-bold">{row.flagged_count || 0} bài</td>
                <td className="py-3 px-4 text-right">
                  <button
                    onClick={() => navigate(`/teacher/exams/${row.id}/results`)}
                    className="rounded-xl bg-[#eef0fb] px-3 py-1.5 text-xs font-bold text-[#1e3faf]"
                  >
                    Xem phân tích
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
