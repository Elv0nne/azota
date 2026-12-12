import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';

interface ShareExamModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  code: string;
  path?: string;
}

export const ShareExamModal: React.FC<ShareExamModalProps> = ({ open, onClose, title, code, path }) => {
  const [copied, setCopied] = useState(false);
  if (!open) return null;

  const url = `${window.location.origin}${path || `/exam/${code}`}`;

  const copyText = (value: string) => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-[#eaecf0]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-[#101828]">Chia sẻ đề thi</h3>
            <p className="text-sm text-[#475467] mt-0.5 line-clamp-1">{title}</p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#667085] hover:bg-[#f4f6fb]"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 flex flex-col items-center rounded-xl bg-[#f5f7ff] p-5 border border-[#dbe3f6]">
          <div className="rounded-xl bg-white p-3 shadow-sm">
            <QRCodeSVG value={url} size={160} fgColor="#1e3faf" />
          </div>
          <div className="mt-3 text-center">
            <span className="text-xs font-medium text-[#475467]">Mã đề thi</span>
            <div className="mt-0.5 text-2xl font-extrabold tracking-widest text-[#1e3faf]">{code}</div>
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-xs font-semibold text-[#344054] mb-1.5">Đường dẫn làm bài</label>
          <div className="flex items-center gap-2">
            <input
              readOnly
              value={url}
              className="flex-1 rounded-xl border border-[#d0d5dd] bg-[#f9fafb] px-3 py-2 text-sm text-[#344054]"
            />
            <button
              onClick={() => copyText(url)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1e3faf] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#1a3695]"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Đã chép' : 'Sao chép'}
            </button>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <a
            href={path || `/exam/${code}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#d0d5dd] px-4 py-2 text-sm font-semibold text-[#344054] hover:bg-[#f4f6fb]"
          >
            <ExternalLink className="h-4 w-4" />
            Mở trang thi
          </a>
          <button
            onClick={onClose}
            className="rounded-xl bg-[#eef0fb] px-4 py-2 text-sm font-semibold text-[#1e3faf] hover:bg-[#dbe3f6]"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
