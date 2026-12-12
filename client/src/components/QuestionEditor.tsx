import React from 'react';
import { Trash2 } from 'lucide-react';
import { MathText } from './MathText';

export interface QuestionDraft {
  id?: number;
  type: 'mcq' | 'multi' | 'tf' | 'short' | 'essay';
  content: string;
  options: { id: string; text: string }[];
  correctAnswer: any;
  explanation: string;
  points: number;
}

interface QuestionEditorProps {
  index: number;
  question: QuestionDraft;
  onChange: (updated: QuestionDraft) => void;
  onRemove?: () => void;
}

export const QuestionEditor: React.FC<QuestionEditorProps> = ({
  index,
  question,
  onChange,
  onRemove,
}) => {
  const handleTypeChange = (nextType: QuestionDraft['type']) => {
    let options = question.options;
    let correctAnswer = question.correctAnswer;
    if (nextType === 'mcq' || nextType === 'multi') {
      if (!options || options.length < 2) {
        options = [
          { id: 'A', text: '' },
          { id: 'B', text: '' },
          { id: 'C', text: '' },
          { id: 'D', text: '' },
        ];
      }
      correctAnswer = nextType === 'mcq' ? 'A' : ['A'];
    } else if (nextType === 'tf') {
      options = [
        { id: 'a', text: 'Mệnh đề a' },
        { id: 'b', text: 'Mệnh đề b' },
        { id: 'c', text: 'Mệnh đề c' },
        { id: 'd', text: 'Mệnh đề d' },
      ];
      correctAnswer = { a: true, b: false, c: true, d: false };
    } else {
      options = [];
      correctAnswer = '';
    }
    onChange({ ...question, type: nextType, options, correctAnswer });
  };

  return (
    <div className="rounded-2xl border border-[#eaecf0] bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f2f4f7] pb-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-7 items-center rounded-lg bg-[#eef0fb] px-2.5 text-xs font-bold text-[#1e3faf]">
            Câu {index + 1}
          </span>
          <select
            value={question.type}
            onChange={(e) => handleTypeChange(e.target.value as QuestionDraft['type'])}
            className="rounded-lg border border-[#d0d5dd] bg-white px-2.5 py-1.5 text-xs font-medium text-[#344054]"
          >
            <option value="mcq">Trắc nghiệm (1 đáp án)</option>
            <option value="multi">Trắc nghiệm (Nhiều đáp án)</option>
            <option value="tf">Đúng / Sai (4 ý - Chuẩn 2025)</option>
            <option value="short">Trả lời ngắn</option>
            <option value="essay">Tự luận</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-[#475467]">Điểm:</label>
          <input
            type="number"
            step="0.25"
            min="0.25"
            value={question.points}
            onChange={(e) => onChange({ ...question, points: Number(e.target.value) || 1 })}
            className="w-20 rounded-lg border border-[#d0d5dd] px-2.5 py-1 text-xs font-semibold text-[#101828]"
          />
          {onRemove && (
            <button
              type="button"
              onClick={onRemove}
              className="rounded-lg p-1.5 text-[#d92d20] hover:bg-[#fef3f2]"
              title="Xóa câu hỏi"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
        <div>
          <label className="block text-xs font-semibold text-[#344054] mb-1">
            Nội dung câu hỏi (Hỗ trợ LaTeX $...$)
          </label>
          <textarea
            rows={3}
            value={question.content}
            onChange={(e) => onChange({ ...question, content: e.target.value })}
            placeholder="Nhập đề bài câu hỏi..."
            className="w-full rounded-xl border border-[#d0d5dd] px-3 py-2 text-sm focus:border-[#1e3faf] focus:outline-none"
          />
        </div>
        <div className="rounded-xl bg-[#f9fafb] border border-[#eaecf0] p-3">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[#667085] mb-1">
            Xem trước công thức
          </div>
          <div className="text-sm text-[#101828]">
            <MathText text={question.content || 'Nội dung xem trước...'} />
          </div>
        </div>
      </div>

      {(question.type === 'mcq' || question.type === 'multi') && (
        <div className="mt-4 space-y-2">
          <div className="text-xs font-semibold text-[#344054]">Đáp án (Tích chọn đáp án đúng)</div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {question.options.map((opt, oIdx) => {
              const isSelected =
                question.type === 'mcq'
                  ? question.correctAnswer === opt.id
                  : Array.isArray(question.correctAnswer) && question.correctAnswer.includes(opt.id);

              return (
                <div
                  key={opt.id}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 ${
                    isSelected ? 'border-[#067647] bg-[#ecfdf3]' : 'border-[#eaecf0] bg-white'
                  }`}
                >
                  <input
                    type={question.type === 'mcq' ? 'radio' : 'checkbox'}
                    name={`correct-${index}`}
                    checked={isSelected}
                    onChange={() => {
                      if (question.type === 'mcq') {
                        onChange({ ...question, correctAnswer: opt.id });
                      } else {
                        const prev = Array.isArray(question.correctAnswer) ? question.correctAnswer : [];
                        const next = prev.includes(opt.id)
                          ? prev.filter((x: string) => x !== opt.id)
                          : [...prev, opt.id];
                        onChange({ ...question, correctAnswer: next });
                      }
                    }}
                    className="h-4 w-4 accent-[#067647]"
                  />
                  <span className="text-xs font-bold text-[#1e3faf] w-4">{opt.id}.</span>
                  <input
                    value={opt.text}
                    onChange={(e) => {
                      const nextOpts = [...question.options];
                      nextOpts[oIdx] = { ...opt, text: e.target.value };
                      onChange({ ...question, options: nextOpts });
                    }}
                    placeholder={`Phương án ${opt.id}`}
                    className="flex-1 bg-transparent text-sm focus:outline-none"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {question.type === 'tf' && (
        <div className="mt-4 space-y-2">
          <div className="text-xs font-semibold text-[#344054]">Các mệnh đề Đúng / Sai (a, b, c, d)</div>
          {question.options.map((opt, oIdx) => {
            const val = Boolean(question.correctAnswer?.[opt.id]);
            return (
              <div key={opt.id} className="flex flex-wrap items-center gap-2 rounded-xl border border-[#eaecf0] p-2.5">
                <span className="text-xs font-bold text-[#1e3faf]">{opt.id})</span>
                <input
                  value={opt.text}
                  onChange={(e) => {
                    const nextOpts = [...question.options];
                    nextOpts[oIdx] = { ...opt, text: e.target.value };
                    onChange({ ...question, options: nextOpts });
                  }}
                  className="flex-1 min-w-[200px] text-sm focus:outline-none"
                />
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...question,
                        correctAnswer: { ...(question.correctAnswer || {}), [opt.id]: true },
                      })
                    }
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      val ? 'bg-[#067647] text-white' : 'bg-[#f4f6fb] text-[#475467]'
                    }`}
                  >
                    Đúng
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...question,
                        correctAnswer: { ...(question.correctAnswer || {}), [opt.id]: false },
                      })
                    }
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      !val ? 'bg-[#d92d20] text-white' : 'bg-[#f4f6fb] text-[#475467]'
                    }`}
                  >
                    Sai
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {question.type === 'short' && (
        <div className="mt-4">
          <label className="block text-xs font-semibold text-[#344054] mb-1">Đáp án ngắn chính xác</label>
          <input
            value={question.correctAnswer || ''}
            onChange={(e) => onChange({ ...question, correctAnswer: e.target.value })}
            placeholder="Ví dụ: 4/3 hoặc 2.48"
            className="w-full max-w-sm rounded-xl border border-[#d0d5dd] px-3 py-2 text-sm"
          />
        </div>
      )}

      <div className="mt-3">
        <label className="block text-xs font-semibold text-[#344054] mb-1">Lời giải chi tiết (hiển thị sau khi nộp)</label>
        <input
          value={question.explanation}
          onChange={(e) => onChange({ ...question, explanation: e.target.value })}
          placeholder="Nhập hướng dẫn giải (tùy chọn)..."
          className="w-full rounded-xl border border-[#d0d5dd] px-3 py-1.5 text-sm"
        />
      </div>
    </div>
  );
};
