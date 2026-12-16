import React, { useMemo, useState } from 'react';
import {
  addMonths,
  buildDebtFreeTimeline,
  formatBaht,
  formatThaiMonthFull,
  formatThaiMonthShort,
} from '../lib/calculations';
import { useLanguage } from '../lib/i18n';
import { DebtItem } from '../types/debt';

interface DebtTrajectoryChartProps {
  debts: DebtItem[];
  baseMonth: string;
  ceilingAmount: number;
  currentFixedTotal: number;
  currentInstallmentTotal: number;
}

function createSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = (p0.x + p1.x) / 2;
    d += ` C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export const DebtTrajectoryChart: React.FC<DebtTrajectoryChartProps> = ({
  debts,
  baseMonth,
  ceilingAmount,
  currentFixedTotal,
  currentInstallmentTotal,
}) => {
  const { lang, currencyUnit } = useLanguage();
  const isEn = lang === 'en';
  const [horizon, setHorizon] = useState<6 | 12>(6);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const series = useMemo(() => {
    const { monthlyProjection } = buildDebtFreeTimeline(debts, baseMonth, lang);
    const items: {
      month: string;
      fixedTotal: number;
      installmentTotal: number;
      total: number;
    }[] = [];

    for (let i = 0; i < horizon; i++) {
      const m = addMonths(baseMonth, i);
      const found = monthlyProjection.find((p) => p.month === m);
      if (found) {
        items.push(found);
      } else {
        items.push({
          month: m,
          fixedTotal: currentFixedTotal,
          installmentTotal: i === 0 ? currentInstallmentTotal : 0,
          total: currentFixedTotal + (i === 0 ? currentInstallmentTotal : 0),
        });
      }
    }
    return items;
  }, [debts, baseMonth, horizon, currentFixedTotal, currentInstallmentTotal, lang]);

  const svgW = 640;
  const svgH = 232;
  const padLeft = 54;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 30;
  const plotW = svgW - padLeft - padRight;
  const plotH = svgH - padTop - padBottom;

  const maxDataVal = Math.max(
    1000,
    ceilingAmount > 0 ? ceilingAmount * 1.12 : 0,
    ...series.map((s) => s.total * 1.14)
  );

  const yFor = (val: number) => padTop + plotH - (val / maxDataVal) * plotH;
  const xFor = (idx: number) =>
    series.length <= 1 ? padLeft + plotW / 2 : padLeft + (idx / (series.length - 1)) * plotW;

  const totalPoints = series.map((s, i) => ({ x: xFor(i), y: yFor(s.total) }));
  const fixedPoints = series.map((s, i) => ({ x: xFor(i), y: yFor(s.fixedTotal) }));

  const totalLine = createSmoothPath(totalPoints);
  const totalArea =
    totalPoints.length > 0
      ? `${totalLine} L ${totalPoints[totalPoints.length - 1].x} ${padTop + plotH} L ${totalPoints[0].x} ${padTop + plotH} Z`
      : '';

  const fixedLine = createSmoothPath(fixedPoints);
  const fixedArea =
    fixedPoints.length > 0
      ? `${fixedLine} L ${fixedPoints[fixedPoints.length - 1].x} ${padTop + plotH} L ${fixedPoints[0].x} ${padTop + plotH} Z`
      : '';

  const ceilingY = ceilingAmount > 0 ? yFor(ceilingAmount) : null;
  const yTicks = [0, 0.5, 1].map((t) => ({
    val: Math.round(maxDataVal * t),
    y: yFor(maxDataVal * t),
  }));

  const activePoint = hoveredIdx !== null ? series[hoveredIdx] : null;
  const activeCoord = hoveredIdx !== null ? totalPoints[hoveredIdx] : null;

  return (
    <div className="flex flex-col justify-between h-full">
      <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
        <div>
          <h2 className="text-base font-semibold text-[#323654]">
            {isEn
              ? `Monthly Debt Trajectory · ${formatThaiMonthFull(baseMonth, lang)}`
              : `แนวโน้มภาระหนี้รายเดือน · ${formatThaiMonthFull(baseMonth, lang)}`}
          </h2>
          <p className="text-xs text-[#636689] mt-0.5">
            {isEn
              ? 'Compare total monthly debt, fixed bills, and your configured ceiling line'
              : 'เปรียบเทียบยอดหนี้รวม ภาระประจำ (Fix) และเส้นเพดานหนี้ที่ตั้งไว้'}
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-[#F4F6FB] border border-[#DFE4F2] rounded-xl shrink-0">
          <button
            type="button"
            onClick={() => setHorizon(6)}
            className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              horizon === 6
                ? 'bg-white text-[#323654] shadow-sm'
                : 'text-[#636689] hover:text-[#323654]'
            }`}
          >
            {isEn ? '6 Months' : '6 เดือน'}
          </button>
          <button
            type="button"
            onClick={() => setHorizon(12)}
            className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              horizon === 12
                ? 'bg-white text-[#323654] shadow-sm'
                : 'text-[#636689] hover:text-[#323654]'
            }`}
          >
            {isEn ? '12 Months' : '12 เดือน'}
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-3 pb-3 border-b border-[#EEF1F8]">
        <div className="flex flex-wrap items-center gap-5 text-xs text-[#636689]">
          <span className="inline-flex items-center gap-2">
            <span className="w-3.5 h-0.5 bg-[#323654] inline-block rounded-full" />
            {isEn ? 'Total Debt' : 'ยอดหนี้รวมทั้งหมด'}
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="w-3.5 h-0.5 bg-[#7C83B0] inline-block rounded-full" />
            {isEn ? 'Fixed Monthly' : 'Fix รายเดือน'}
          </span>
          {ceilingAmount > 0 && (
            <span className="inline-flex items-center gap-2">
              <span className="w-3.5 border-t-2 border-dashed border-amber-600 inline-block" />
              {isEn
                ? `Ceiling (${formatBaht(ceilingAmount)} ${currencyUnit})`
                : `เพดาน (${formatBaht(ceilingAmount)} ${currencyUnit})`}
            </span>
          )}
        </div>
        <span className="text-xs text-[#636689] font-mono-num">
          {isEn
            ? `Fixed ${formatBaht(currentFixedTotal)} ${currencyUnit} · Inst. ${formatBaht(currentInstallmentTotal)} ${currencyUnit}`
            : `Fix ${formatBaht(currentFixedTotal)} ${currencyUnit} · ผ่อน ${formatBaht(currentInstallmentTotal)} ${currencyUnit}`}
        </span>
      </div>

      <div className="relative flex-1 flex items-center">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full h-56 overflow-visible select-none"
          onMouseLeave={() => setHoveredIdx(null)}
          aria-label={isEn ? 'Monthly debt trajectory chart' : 'กราฟแนวโน้มภาระหนี้รายเดือน'}
        >
          <defs>
            <linearGradient id="lbTotalArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#323654" stopOpacity="0.20" />
              <stop offset="100%" stopColor="#BDC3DC" stopOpacity="0.01" />
            </linearGradient>
            <linearGradient id="lbFixedArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8B93C4" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#CAD0E8" stopOpacity="0.03" />
            </linearGradient>
          </defs>

          {yTicks.map((tick) => (
            <g key={tick.val}>
              <line
                x1={padLeft}
                y1={tick.y}
                x2={svgW - padRight}
                y2={tick.y}
                stroke="#EEF1F8"
                strokeWidth="1"
              />
              <text
                x={padLeft - 10}
                y={tick.y + 3.5}
                textAnchor="end"
                fontSize="10.5"
                fill="#636689"
                className="font-mono-num"
              >
                {tick.val >= 1000
                  ? `${(tick.val / 1000).toFixed(tick.val % 1000 === 0 ? 0 : 1)}k`
                  : tick.val}
              </text>
            </g>
          ))}

          {ceilingY !== null && ceilingY >= padTop && ceilingY <= padTop + plotH && (
            <line
              x1={padLeft}
              y1={ceilingY}
              x2={svgW - padRight}
              y2={ceilingY}
              stroke="#D97706"
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
          )}

          {totalArea && <path d={totalArea} fill="url(#lbTotalArea)" />}
          {fixedArea && <path d={fixedArea} fill="url(#lbFixedArea)" />}

          {fixedLine && (
            <path
              d={fixedLine}
              fill="none"
              stroke="#7C83B0"
              strokeWidth="2"
              strokeLinecap="round"
            />
          )}
          {totalLine && (
            <path
              d={totalLine}
              fill="none"
              stroke="#323654"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          )}

          {activeCoord && (
            <line
              x1={activeCoord.x}
              y1={padTop}
              x2={activeCoord.x}
              y2={padTop + plotH}
              stroke="#BDC3DC"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />
          )}

          {series.map((s, idx) => {
            const pt = totalPoints[idx];
            const isActive = hoveredIdx === idx;
            return (
              <g key={s.month}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isActive ? 5.5 : 3.5}
                  fill="#FFFFFF"
                  stroke="#323654"
                  strokeWidth={isActive ? 2.5 : 2}
                />
                {(horizon === 6 || idx % 2 === 0 || idx === series.length - 1) && (
                  <text
                    x={pt.x}
                    y={svgH - 6}
                    textAnchor="middle"
                    fontSize="10.5"
                    fill={isActive ? '#323654' : '#636689'}
                    fontWeight={isActive ? 600 : 400}
                  >
                    {formatThaiMonthShort(s.month, lang)}
                  </text>
                )}
                <rect
                  x={pt.x - plotW / (series.length * 2)}
                  y={padTop}
                  width={plotW / series.length}
                  height={plotH + padBottom}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                />
              </g>
            );
          })}
        </svg>

        {activePoint && activeCoord && (
          <div
            className="pointer-events-none absolute top-1 z-10 bg-[#323654] text-white rounded-xl px-3.5 py-2.5 text-xs shadow-lg min-w-[180px]"
            style={{
              left: `${Math.min(74, Math.max(10, (activeCoord.x / svgW) * 100))}%`,
              transform: 'translateX(-50%)',
            }}
          >
            <div className="font-semibold text-[#CAD0E8] mb-1">
              {formatThaiMonthShort(activePoint.month, lang)}
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#BDC3DC]">{isEn ? 'Total' : 'รวมทั้งหมด'}</span>
              <span className="font-mono-num font-semibold">
                {formatBaht(activePoint.total)} {currencyUnit}
              </span>
            </div>
            <div className="flex justify-between gap-4 mt-0.5">
              <span className="text-[#BDC3DC]">{isEn ? 'Installments' : 'หนี้ผ่อนชำระ'}</span>
              <span className="font-mono-num">
                {formatBaht(activePoint.installmentTotal)} {currencyUnit}
              </span>
            </div>
            <div className="flex justify-between gap-4 mt-0.5">
              <span className="text-[#BDC3DC]">{isEn ? 'Fixed Monthly' : 'Fix รายเดือน'}</span>
              <span className="font-mono-num">
                {formatBaht(activePoint.fixedTotal)} {currencyUnit}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
