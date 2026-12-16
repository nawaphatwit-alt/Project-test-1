import React, { useState } from 'react';
import { CalendarCheck2, CheckCircle2 } from 'lucide-react';
import { buildDebtFreeTimeline, formatBaht, formatThaiMonthShort } from '../lib/calculations';
import { useLanguage } from '../lib/i18n';
import { DebtItem } from '../types/debt';

interface DebtFreeTimelineProps {
  debts: DebtItem[];
  baseMonth: string;
}

export const DebtFreeTimeline: React.FC<DebtFreeTimelineProps> = ({ debts, baseMonth }) => {
  const { lang, currencyUnit } = useLanguage();
  const isEn = lang === 'en';
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const { milestones, finalDebtFreeMonth, monthlyProjection } = buildDebtFreeTimeline(
    debts,
    baseMonth,
    lang
  );

  const previewBars = monthlyProjection.slice(0, 12);
  const maxTotal = Math.max(1, ...previewBars.map((b) => b.total));
  const hoveredBar = hoveredIdx !== null ? previewBars[hoveredIdx] : null;

  return (
    <section className="bg-white border border-[#DFE4F2] rounded-2xl p-6 h-full flex flex-col justify-between">
      <div>
        <div className="flex items-baseline justify-between gap-4 mb-5">
          <div>
            <h2 className="text-base font-semibold text-[#323654]">
              {isEn ? 'Debt-Free Payoff Timeline' : 'ปฏิทินคาดการณ์วันหมดหนี้'}
            </h2>
            <p className="text-xs text-[#636689] mt-0.5">
              {isEn
                ? 'Projected payoff dates for active installment plans'
                : 'ไทม์ไลน์รายการผ่อนชำระที่จะครบกำหนดจบในอนาคต'}
            </p>
          </div>
          {finalDebtFreeMonth && (
            <span className="text-xs font-semibold text-emerald-700 whitespace-nowrap">
              {isEn
                ? `Installment-Free: ${formatThaiMonthShort(finalDebtFreeMonth, lang)}`
                : `ปลอดหนี้ผ่อน: ${formatThaiMonthShort(finalDebtFreeMonth, lang)}`}
            </span>
          )}
        </div>

        {milestones.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-[#CAD0E8] rounded-xl">
            <CalendarCheck2 className="w-8 h-8 text-[#BDC3DC] mx-auto mb-2" />
            <p className="text-sm font-medium text-[#323654]">
              {isEn ? 'No active installment plans' : 'ยังไม่มีรายการหนี้ผ่อนชำระที่กำลังดำเนินการ'}
            </p>
            <p className="text-xs text-[#636689] mt-1">
              {isEn
                ? 'Add an installment debt to calculate your projected payoff timeline automatically'
                : 'เมื่อเพิ่มรายการหนี้ผ่อนชำระ ระบบจะคำนวณวันหมดหนี้ให้อัตโนมัติ'}
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {previewBars.length > 0 && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#636689] mb-2">
                  <span>
                    {isEn ? 'Monthly Burden Burn-Down (12 Mo)' : 'ภาระหนี้ลดลงรายเดือน (12 เดือน)'}
                  </span>
                  <div className="flex items-center gap-3 text-[11px]">
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-xs bg-[#323654]" />
                      {isEn ? 'Installment' : 'ผ่อนชำระ'}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2 h-2 rounded-xs bg-[#BDC3DC]" />
                      {isEn ? 'Fixed' : 'Fix'}
                    </span>
                  </div>
                </div>

                {/* Hover readout */}
                <div className="h-6 mb-1 flex items-center justify-between text-xs">
                  {hoveredBar ? (
                    <>
                      <span className="font-semibold text-[#323654]">
                        {formatThaiMonthShort(hoveredBar.month, lang)}
                      </span>
                      <span className="font-mono-num text-[#323654]">
                        {isEn
                          ? `Total ${formatBaht(hoveredBar.total)} ${currencyUnit} (Inst. ${formatBaht(hoveredBar.installmentTotal)} + Fixed ${formatBaht(hoveredBar.fixedTotal)})`
                          : `รวม ${formatBaht(hoveredBar.total)} ${currencyUnit} (ผ่อน ${formatBaht(hoveredBar.installmentTotal)} + Fix ${formatBaht(hoveredBar.fixedTotal)})`}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-[11px] text-[#636689]">
                        {isEn ? 'Hover a bar to inspect monthly totals' : 'ชี้แท่งกราฟเพื่อดูยอดแต่ละเดือน'}
                      </span>
                      <span className="font-mono-num text-[11px] text-[#636689]">
                        {isEn
                          ? `Peak ${formatBaht(maxTotal)} ${currencyUnit}/mo`
                          : `สูงสุด ${formatBaht(maxTotal)} ${currencyUnit}/ด.`}
                      </span>
                    </>
                  )}
                </div>

                <div
                  className="grid grid-cols-12 gap-1.5 items-end h-28 pt-2 border-b border-[#DFE4F2]"
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  {previewBars.map((bar, idx) => {
                    const instH = Math.round((bar.installmentTotal / maxTotal) * 100);
                    const fixedH = Math.round((bar.fixedTotal / maxTotal) * 100);
                    const isHovered = hoveredIdx === idx;
                    return (
                      <div
                        key={bar.month}
                        onMouseEnter={() => setHoveredIdx(idx)}
                        className="flex flex-col items-center justify-end h-full cursor-pointer"
                      >
                        <div
                          className={`w-full flex flex-col justify-end rounded-t overflow-hidden transition-opacity ${
                            hoveredIdx !== null && !isHovered ? 'opacity-55' : 'opacity-100'
                          }`}
                          style={{ height: `${Math.max(4, instH + fixedH)}%` }}
                        >
                          {bar.installmentTotal > 0 && (
                            <div
                              className="w-full bg-[#323654]"
                              style={{
                                height: `${
                                  instH + fixedH > 0 ? (instH / (instH + fixedH)) * 100 : 0
                                }%`,
                              }}
                            />
                          )}
                          {bar.fixedTotal > 0 && (
                            <div
                              className="w-full bg-[#BDC3DC]"
                              style={{
                                height: `${
                                  instH + fixedH > 0 ? (fixedH / (instH + fixedH)) * 100 : 0
                                }%`,
                              }}
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="flex justify-between text-[11px] text-[#636689] mt-1.5 font-mono-num">
                  <span>{formatThaiMonthShort(previewBars[0].month, lang)}</span>
                  <span>
                    {formatThaiMonthShort(previewBars[previewBars.length - 1].month, lang)}
                  </span>
                </div>
              </div>
            )}

            <ol className="space-y-3 border-t border-[#EEF1F8] pt-4">
              {milestones.map((ms) => (
                <li key={ms.month} className="flex items-start justify-between gap-4 text-sm">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        ms.isDebtFreeInstallments ? 'text-emerald-600' : 'text-[#323654]'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="font-medium text-[#323654]">
                        {formatThaiMonthShort(ms.month, lang)}
                        <span className="text-[#BDC3DC] mx-1.5">·</span>
                        <span className="text-[#56546C]">{ms.label}</span>
                      </div>
                      <div className="text-xs text-[#636689] mt-0.5">
                        {ms.isDebtFreeInstallments
                          ? isEn
                            ? 'Installment debt reaches 0 THB (fixed bills only)'
                            : 'หนี้ผ่อนเป็น 0 บาท (เหลือเฉพาะ Fix รายเดือน)'
                          : isEn
                            ? `Remaining installments afterward: ${formatBaht(ms.remainingInstallmentTotal)} ${currencyUnit}/mo`
                            : `ยอดผ่อนคงเหลือหลังเดือนนี้ ${formatBaht(ms.remainingInstallmentTotal)} บ./ด.`}
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </section>
  );
};
