import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import {
  buildAmortizationSchedule,
  formatBaht,
  formatThaiMonthShort,
  getInterestTypeLabel,
} from '../lib/calculations';
import { useLanguage } from '../lib/i18n';
import { DebtItem } from '../types/debt';

interface AmortizationModalProps {
  debt: DebtItem | null;
  onClose: () => void;
}

export const AmortizationModal: React.FC<AmortizationModalProps> = ({ debt, onClose }) => {
  const { lang, currencyUnit } = useLanguage();
  const isEn = lang === 'en';

  useEffect(() => {
    if (!debt) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [debt, onClose]);

  if (!debt) return null;

  const rows = buildAmortizationSchedule(debt);
  const totalPayment = rows.reduce((s, r) => s + r.payment, 0);
  const totalInterest = rows.length > 0 ? rows[rows.length - 1].accumulatedInterest : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#323654]/35 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="amort-modal-title"
    >
      <div className="bg-white border border-[#DFE4F2] rounded-2xl max-w-3xl w-full max-h-[85vh] flex flex-col shadow-xl">
        <div className="px-6 py-4 border-b border-[#EEF1F8] flex items-center justify-between gap-4">
          <div>
            <h2 id="amort-modal-title" className="text-base font-semibold text-[#323654]">
              {isEn
                ? `Amortization Schedule · ${debt.title}`
                : `ตารางคำนวณเงินต้นและดอกเบี้ยรายงวด · ${debt.title}`}
            </h2>
            <p className="text-xs text-[#636689] mt-0.5">
              {isEn
                ? `Type: ${getInterestTypeLabel(debt.interestType, lang)} · Principal ${formatBaht(debt.principalAmount)} ${currencyUnit} · ${debt.annualInterestRate}%/yr · ${debt.totalInstallments} installments`
                : `ประเภท: ${getInterestTypeLabel(debt.interestType, lang)} · เงินต้น ${formatBaht(debt.principalAmount)} ${currencyUnit} · ดอกเบี้ย ${debt.annualInterestRate}% ต่อปี · ${debt.totalInstallments} งวด`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#636689] hover:text-[#323654] p-1 rounded-md"
            aria-label={isEn ? 'Close schedule' : 'ปิดตาราง'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-3 bg-[#F4F6FB] border-b border-[#DFE4F2] grid grid-cols-3 gap-4 text-xs">
          <div>
            <span className="text-[#636689]">{isEn ? 'Total Contract' : 'ยอดรวมทั้งสัญญา'}</span>
            <div className="font-mono-num text-sm font-semibold text-[#323654]">
              {formatBaht(totalPayment, true)} {currencyUnit}
            </div>
          </div>
          <div>
            <span className="text-[#636689]">{isEn ? 'Total Interest' : 'ดอกเบี้ยรวมทั้งหมด'}</span>
            <div className="font-mono-num text-sm font-semibold text-amber-700">
              {formatBaht(totalInterest, true)} {currencyUnit}
            </div>
          </div>
          <div>
            <span className="text-[#636689]">{isEn ? 'Final Installment' : 'งวดสุดท้าย'}</span>
            <div className="text-sm font-semibold text-emerald-700">
              {rows.length > 0 ? formatThaiMonthShort(rows[rows.length - 1].month, lang) : '—'}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-auto px-6 py-4">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#DFE4F2] text-xs text-[#636689] font-medium">
                <th className="py-2 pr-3">{isEn ? 'No.' : 'งวด'}</th>
                <th className="py-2 px-3">{isEn ? 'Month' : 'เดือน'}</th>
                <th className="py-2 px-3 text-right">
                  {isEn ? `Payment (${currencyUnit})` : 'ยอดจ่าย (บ.)'}
                </th>
                <th className="py-2 px-3 text-right">
                  {isEn ? `Principal (${currencyUnit})` : 'เงินต้น (บ.)'}
                </th>
                <th className="py-2 px-3 text-right">
                  {isEn ? `Interest (${currencyUnit})` : 'ดอกเบี้ย (บ.)'}
                </th>
                <th className="py-2 px-3 text-right">
                  {isEn ? 'Acc. Interest' : 'ดอกเบี้ยสะสม'}
                </th>
                <th className="py-2 pl-3 text-right">
                  {isEn ? 'Remaining Balance' : 'เงินต้นคงเหลือ'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF1F8] text-xs">
              {rows.map((r) => (
                <tr key={r.installment} className="hover:bg-[#F4F6FB]/70">
                  <td className="py-2.5 pr-3 font-mono-num text-[#323654]">
                    {r.installment}/{debt.totalInstallments}
                  </td>
                  <td className="py-2.5 px-3 text-[#56546C]">
                    {formatThaiMonthShort(r.month, lang)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-[#323654]">
                    {formatBaht(r.payment, true)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono-num text-[#56546C]">
                    {formatBaht(r.principal, true)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono-num text-amber-700">
                    {formatBaht(r.interest, true)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono-num text-[#636689]">
                    {formatBaht(r.accumulatedInterest, true)}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono-num text-[#323654]">
                    {formatBaht(r.remainingBalance, true)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
