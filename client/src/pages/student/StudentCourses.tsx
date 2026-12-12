import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, ChevronDown, Sparkles, Zap } from 'lucide-react';
import { api } from '../../api';

const GRADE_SUBJECTS = [
  { id: 'Toán học', label: 'Toán' },
  { id: 'Tiếng Anh', label: 'Tiếng Anh' },
  { id: 'Vật Lý', label: 'Vật lí' },
  { id: 'Hóa Học', label: 'Hoá học' },
  { id: 'Lịch Sử', label: 'Lịch sử' },
  { id: 'Sinh Học', label: 'Sinh học' },
  { id: 'Địa Lí', label: 'Địa lí' },
  { id: 'Tin Học', label: 'Tin học' },
  { id: 'Công nghệ', label: 'Công nghệ' },
  { id: 'Giáo dục Kinh tế và Pháp luật', label: 'Giáo dục Kinh tế và Pháp luật' },
  { id: 'Giáo dục Quốc phòng và an ninh', label: 'Giáo dục Quốc phòng và an ninh' },
];

const LESSONS_BY_SUBJECT: Record<string, string[]> = {
  'Toán học': [
    'Bài 1: Tính đơn điệu và cực trị của hàm số',
    'Bài 2: Giá trị lớn nhất và giá trị nhỏ nhất',
    'Bài 3: Đường tiệm cận của đồ thị hàm số',
    'Bài 4: Khảo sát sự biến thiên và vẽ đồ thị hàm số',
    'Bài 5: Ứng dụng đạo hàm giải quyết bài toán thực tế',
    'Bài 6: Vectơ trong không gian',
    'Bài 7: Hệ trục tọa độ trong không gian Oxyz',
    'Bài 8: Nguyên hàm và bảng nguyên hàm cơ bản',
    'Bài 9: Tích phân và ứng dụng tính diện tích',
    'Bài 10: Phương trình mặt phẳng và đường thẳng',
  ],
  'Vật Lý': [
    'Bài 1: Dao động điều hòa',
    'Bài 2: Con lắc lò xo & Con lắc đơn',
    'Bài 3: Sóng cơ và sự truyền sóng',
    'Bài 4: Giao thoa sóng & Sóng dừng',
    'Bài 5: Dòng điện xoay chiều & Cộng hưởng điện',
    'Bài 6: Từ trường & Cảm ứng điện từ',
  ],
  'Hóa Học': [
    'Bài 1: Ester – Lipid',
    'Bài 2: Xà phòng và chất giặt rửa',
    'Bài 3: Carbohydrate – Glucose & Fructose',
    'Bài 4: Amine, Amino acid và Peptide',
    'Bài 5: Polymer và vật liệu Polymer',
    'Bài 6: Kim loại kiềm và kiềm thổ',
  ],
  'Tiếng Anh': [
    'Unit 1: Life stories we admire',
    'Unit 2: A multicultural world',
    'Unit 3: Green living',
    'Unit 4: Urbanisation & Globalisation',
    'Unit 5: The world of work',
    'Unit 6: Artificial Intelligence',
  ],
};

function getLessonsForSubject(subj: string): string[] {
  if (LESSONS_BY_SUBJECT[subj]) return LESSONS_BY_SUBJECT[subj];
  return [
    `Bài 1: Kiến thức nền tảng ${subj}`,
    `Bài 2: Chuyên đề trọng tâm 1 (${subj})`,
    `Bài 3: Chuyên đề trọng tâm 2 (${subj})`,
    `Bài 4: Luyện tập tổng hợp giữa kỳ`,
    `Bài 5: Ôn tập cuối học kỳ`,
  ];
}

export const StudentCourses: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'learning' | 'completed' | 'self'>(
    searchParams.get('tab') === 'self' ? 'self' : 'self'
  );
  const [grade, setGrade] = useState('Khối 12');
  const [pickingGrade, setPickingGrade] = useState(false);

  // Step 2: Lesson picker for selected subject
  const [selectedSubject, setSelectedSubject] = useState<string | null>(
    searchParams.get('subject') || null
  );
  const [selectedLessons, setSelectedLessons] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);

  const lessons = selectedSubject ? getLessonsForSubject(selectedSubject) : [];

  const toggleAllLessons = () => {
    if (selectedLessons.length === lessons.length) setSelectedLessons([]);
    else setSelectedLessons([...lessons]);
  };

  const handleGenerateFromLessons = async () => {
    if (!selectedSubject || selectedLessons.length === 0) return;
    setCreating(true);
    try {
      const res = await api<{ code: string }>('/exams/practice', {
        method: 'POST',
        body: JSON.stringify({
          subject: selectedSubject,
          grade,
          lessons: selectedLessons,
          count: Math.min(15, Math.max(5, selectedLessons.length * 2)),
        }),
      });
      navigate(`/exam/${res.code}`);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#101828]">Khóa học</h2>
          <p className="text-xs text-[#667085] mt-0.5">0 khóa đang học • 11 môn học Tự luyện theo sách giáo khoa</p>
        </div>
      </div>

      {/* Tabs: Đang học, Đã học xong, Tự luyện */}
      <div className="flex gap-2">
        {[
          { key: 'learning', label: 'Đang học (0)' },
          { key: 'completed', label: 'Đã học xong (0)' },
          { key: 'self', label: 'Tự luyện' },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => {
              setTab(t.key as any);
              setSelectedSubject(null);
            }}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
              tab === t.key ? 'bg-[#1e3faf] text-white' : 'bg-white border border-[#eaecf0] text-[#475467]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'self' ? (
        selectedSubject ? (
          /* Step 2: Textbook Lesson Picker ("Chọn bài muốn luyện tập") */
          <div className="space-y-4">
            <button
              onClick={() => {
                setSelectedSubject(null);
                setSelectedLessons([]);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1e3faf] hover:underline"
            >
              <ArrowLeft className="h-4 w-4" /> Quay lại danh sách 11 môn
            </button>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2 rounded-2xl bg-white border border-[#eaecf0] p-6 shadow-sm space-y-4">
                <div>
                  <span className="text-xs font-bold text-[#1e3faf]">
                    {selectedSubject} · {grade}
                  </span>
                  <h3 className="mt-1 text-lg font-extrabold text-[#101828]">Chọn bài muốn luyện tập</h3>
                  <p className="text-xs text-[#667085] mt-1">
                    Mục lục sách {selectedSubject} ({grade}) - Kết nối tri thức. Chọn một hoặc nhiều bài, Azota sinh đề ôn tập ngay.
                  </p>
                </div>

                <label className="flex items-center gap-2.5 rounded-xl bg-[#f5f7ff] border border-[#dbe3f6] px-4 py-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedLessons.length === lessons.length && lessons.length > 0}
                    onChange={toggleAllLessons}
                    className="h-4 w-4 accent-[#1e3faf]"
                  />
                  <span className="text-xs font-extrabold text-[#1e3faf]">
                    Chọn tất cả ({lessons.length} bài)
                  </span>
                </label>

                <div className="divide-y divide-[#f2f4f7]">
                  {lessons.map((lesson) => {
                    const checked = selectedLessons.includes(lesson);
                    return (
                      <label
                        key={lesson}
                        className="flex items-center gap-3 py-3 px-2 cursor-pointer hover:bg-[#f9fafb] rounded-lg"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            if (checked) setSelectedLessons(selectedLessons.filter((l) => l !== lesson));
                            else setSelectedLessons([...selectedLessons, lesson]);
                          }}
                          className="h-4 w-4 accent-[#1e3faf]"
                        />
                        <span className="text-sm font-medium text-[#101828]">{lesson}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Right Summary Panel */}
              <div className="rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm h-fit sticky top-20 space-y-4">
                <h4 className="text-sm font-extrabold text-[#101828]">Bộ đề sắp tạo</h4>
                {selectedLessons.length === 0 ? (
                  <p className="text-xs text-[#667085]">
                    Chưa chọn bài nào — Chọn ít nhất một bài để tạo bộ đề.
                  </p>
                ) : (
                  <div className="space-y-2 text-xs text-[#344054]">
                    <div>
                      Môn: <strong>{selectedSubject}</strong> ({grade})
                    </div>
                    <div>
                      Đã chọn: <strong className="text-[#1e3faf]">{selectedLessons.length} bài học</strong>
                    </div>
                  </div>
                )}

                <button
                  disabled={selectedLessons.length === 0 || creating}
                  onClick={handleGenerateFromLessons}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#1e3faf] py-3 text-xs font-bold text-white hover:bg-[#1a3695] disabled:opacity-40"
                >
                  <Zap className="h-4 w-4" />
                  {creating ? 'Đang sinh đề...' : 'Tạo đề ngay'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Step 1: Grade Picker + 11 Subject Grid */
          <div className="space-y-4">
            <div className="rounded-2xl bg-white border border-[#eaecf0] p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-extrabold text-[#101828]">
                    Môn đang luyện · {GRADE_SUBJECTS.length}
                  </h3>
                  <p className="text-xs text-[#667085]">11 môn học · đề sinh theo sách giáo khoa</p>
                </div>

                <button
                  onClick={() => setPickingGrade(!pickingGrade)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#eef0fb] px-3.5 py-2 text-xs font-bold text-[#1e3faf] hover:bg-[#dbe3f6]"
                >
                  Đổi khối, đang chọn {grade}
                  <ChevronDown className="h-4 w-4" />
                </button>
              </div>

              {pickingGrade && (
                <div className="rounded-xl bg-[#f5f7ff] border border-[#dbe3f6] p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-xs font-extrabold text-[#101828]">Bạn đang học lớp mấy?</div>
                      <div className="text-[11px] text-[#667085]">
                        Chọn một lần để Azota hiện đúng môn học và mục lục sách giáo khoa của bạn
                      </div>
                    </div>
                    <button
                      onClick={() => setPickingGrade(false)}
                      className="text-xs font-bold text-[#667085]"
                    >
                      Hủy
                    </button>
                  </div>
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                    {Array.from({ length: 12 }, (_, i) => `Khối ${i + 1}`).map((g) => (
                      <button
                        key={g}
                        onClick={() => {
                          setGrade(g);
                          setPickingGrade(false);
                        }}
                        className={`rounded-xl py-2 text-xs font-bold transition ${
                          grade === g
                            ? 'bg-[#1e3faf] text-white'
                            : 'bg-white border border-[#eaecf0] text-[#344054] hover:border-[#1e3faf]'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {GRADE_SUBJECTS.map((subj) => (
                  <button
                    key={subj.id}
                    onClick={() => {
                      setSelectedSubject(subj.id);
                      setSelectedLessons([]);
                    }}
                    className="flex items-center justify-between rounded-2xl border border-[#eaecf0] p-4 text-left hover:border-[#1e3faf] hover:bg-[#f5f7ff] transition"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-[#eef0fb] text-[#1e3faf] flex items-center justify-center shrink-0">
                        <Sparkles className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="text-sm font-bold text-[#101828]">{subj.label}</div>
                        <div className="text-[11px] text-[#667085]">{grade} · Kết nối tri thức</div>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#1e3faf]">Chọn bài →</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )
      ) : (
        <div className="rounded-2xl bg-white border border-[#eaecf0] p-12 text-center shadow-sm">
          <BookOpen className="h-12 w-12 text-[#8ea4e1] mx-auto mb-3" />
          <h3 className="text-base font-bold text-[#101828]">
            Chưa có khóa học nào trong mục {tab === 'learning' ? 'Đang học' : 'Đã học xong'}
          </h3>
          <p className="text-xs text-[#667085] mt-1">
            Khóa học được giao hoặc bạn tham gia sẽ hiện ở đây. Chuyển sang tab <strong>Tự luyện</strong> để tạo đề ôn tập miễn phí.
          </p>
        </div>
      )}
    </div>
  );
};
