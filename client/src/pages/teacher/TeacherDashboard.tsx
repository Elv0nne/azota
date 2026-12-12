import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BookCheck,
  Database,
  FileText,
  Plus,
  Users,
} from 'lucide-react';
import { api, formatDateTime } from '../../api';

export const TeacherDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api('/teacher/dashboard')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="py-12 text-center text-sm text-[#667085]">Đang tải bảng điều khiển...</div>;
  }

  const s = data?.stats || {};

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => navigate('/teacher/exams')}
          className="cursor-pointer rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm hover:border-[#1e3faf]/40 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#667085]">Đề thi đã tạo</span>
            <div className="h-9 w-9 rounded-xl bg-[#eef0fb] text-[#1e3faf] flex items-center justify-center">
              <FileText className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#101828]">{s.examCount ?? 0}</div>
        </div>

        <div
          onClick={() => navigate('/teacher/homeworks')}
          className="cursor-pointer rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm hover:border-[#1e3faf]/40 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#667085]">Bài tập về nhà</span>
            <div className="h-9 w-9 rounded-xl bg-[#fff4e5] text-[#b54708] flex items-center justify-center">
              <BookCheck className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#101828]">{s.hwCount ?? 0}</div>
        </div>

        <div
          onClick={() => navigate('/teacher/classes')}
          className="cursor-pointer rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm hover:border-[#1e3faf]/40 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#667085]">Lớp học / Học sinh</span>
            <div className="h-9 w-9 rounded-xl bg-[#ecfdf3] text-[#067647] flex items-center justify-center">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#101828]">
            {s.classCount ?? 0} <span className="text-sm font-medium text-[#667085]">({s.studentCount ?? 0} HS)</span>
          </div>
        </div>

        <div
          onClick={() => navigate('/teacher/question-bank')}
          className="cursor-pointer rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm hover:border-[#1e3faf]/40 transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#667085]">Ngân hàng câu hỏi</span>
            <div className="h-9 w-9 rounded-xl bg-[#eef0fb] text-[#2b3ba6] flex items-center justify-center">
              <Database className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#101828]">{s.bankCount ?? 0}</div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="rounded-2xl bg-gradient-to-r from-[#152b78] to-[#1e3faf] p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
        <div>
          <h2 className="text-lg font-extrabold">Tạo đề thi mới từ Word, PDF hoặc Ngân hàng câu hỏi</h2>
          <p className="text-xs text-white/80 mt-1">
            Hỗ trợ tự động nhận diện A/B/C/D, câu hỏi Đúng/Sai 4 ý chuẩn 2025, công thức Toán KaTeX và giám sát chống gian lận.
          </p>
        </div>
        <button
          onClick={() => navigate('/teacher/exams/new')}
          className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#1e3faf] hover:bg-[#f5f7ff] shrink-0"
        >
          <Plus className="h-4 w-4" />
          Tạo đề thi ngay
        </button>
      </div>

      {/* Two columns: Recent Exam Submissions & Pending Homework Grading */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm">
          <h3 className="text-base font-bold text-[#101828] mb-3">Lượt nộp bài thi gần đây</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#eaecf0] text-[11px] font-bold uppercase text-[#667085]">
                  <th className="py-2.5">Học sinh</th>
                  <th className="py-2.5">Đề thi</th>
                  <th className="py-2.5">Gian lận</th>
                  <th className="py-2.5 text-right">Điểm</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f2f4f7]">
                {(data?.recentSubmissions || []).map((sub: any) => (
                  <tr
                    key={sub.id}
                    onClick={() => navigate(`/teacher/exams/${sub.exam_id}/results`)}
                    className="cursor-pointer hover:bg-[#f9fafb]"
                  >
                    <td className="py-3">
                      <div className="font-bold text-[#101828] text-xs">{sub.student_name}</div>
                      <div className="text-[11px] text-[#667085]">{sub.student_class}</div>
                    </td>
                    <td className="py-3">
                      <div className="text-xs font-semibold text-[#101828] line-clamp-1">{sub.exam_title}</div>
                      <div className="text-[11px] text-[#667085]">{formatDateTime(sub.submitted_at)}</div>
                    </td>
                    <td className="py-3">
                      {sub.violations_count > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#fef3f2] px-2 py-0.5 text-[11px] font-bold text-[#d92d20]">
                          <AlertTriangle className="h-3 w-3" /> {sub.violations_count} lần
                        </span>
                      ) : (
                        <span className="text-xs text-[#067647] font-semibold">An toàn</span>
                      )}
                    </td>
                    <td className="py-3 text-right font-extrabold text-[#1e3faf]">{sub.total_score} đ</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm">
          <h3 className="text-base font-bold text-[#101828] mb-3">Bài tập chờ chấm</h3>
          {(data?.pendingGrading || []).length === 0 ? (
            <p className="text-xs text-[#667085]">Tất cả bài tập đã được chấm.</p>
          ) : (
            <div className="space-y-2.5">
              {data.pendingGrading.map((p: any) => (
                <div
                  key={p.id}
                  onClick={() => navigate(`/teacher/homeworks/${p.homework_id}/grade`)}
                  className="cursor-pointer rounded-xl border border-[#eaecf0] p-3 hover:border-[#1e3faf] hover:bg-[#f5f7ff] transition"
                >
                  <div className="text-xs font-bold text-[#101828]">{p.student_name}</div>
                  <div className="text-xs text-[#475467] line-clamp-1 mt-0.5">{p.homework_title}</div>
                  <div className="mt-1.5 text-[11px] font-bold text-[#1e3faf]">Chấm bài ngay →</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
