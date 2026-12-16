import React, { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useLanguage } from '../lib/i18n';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'primary' | 'danger';
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  tone = 'primary',
  onConfirm,
  onCancel,
}) => {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const resolvedConfirm = confirmLabel || (isEn ? 'Confirm' : 'ยืนยัน');
  const resolvedCancel = cancelLabel || (isEn ? 'Cancel' : 'ยกเลิก');

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#323654]/35 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="bg-white border border-[#DFE4F2] rounded-2xl max-w-md w-full p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 mb-3">
          <div className="flex items-center gap-2.5">
            {tone === 'danger' && <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />}
            <h3 id="confirm-dialog-title" className="text-base font-semibold text-[#323654]">
              {title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="text-[#636689] hover:text-[#323654] p-1 rounded-md transition-colors"
            aria-label={isEn ? 'Close dialog' : 'ปิดหน้าต่าง'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-[#56546C] leading-relaxed mb-5">{description}</p>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#EEF1F8]">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-[#323654] bg-white border border-[#DFE4F2] rounded-lg hover:bg-[#F4F6FB] transition-colors whitespace-nowrap shrink-0"
          >
            {resolvedCancel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              tone === 'danger'
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-[#323654] hover:bg-[#262942]'
            }`}
          >
            {resolvedConfirm}
          </button>
        </div>
      </div>
    </div>
  );
};
