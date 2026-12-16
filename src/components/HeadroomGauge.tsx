import React from 'react';
import { formatBaht, getDebtRatioStatus } from '../lib/calculations';
import { useLanguage } from '../lib/i18n';

interface HeadroomGaugeProps {
  monthlySalary: number;
  currentDebt: number;
  fixedTotal: number;
  installmentTotal: number;
  ceilingPct: number;
  onCeilingChange: (pct: number) => void;
}

export const HeadroomGauge: React.FC<HeadroomGaugeProps> = ({
  monthlySalary,
  currentDebt,
  fixedTotal,
  installmentTotal,
  ceilingPct,
  onCeilingChange,
}) => {
  const { lang, currencyUnit } = useLanguage();
  const isEn = lang === 'en';
  const { ratioPct, ceilingAmount, headroom, statusKey, statusLabel } = getDebtRatioStatus(
    currentDebt,
    monthlySalary,
    ceilingPct,
    lang
  );

  const maxScale = 100;
  const clampedRatio = Math.min(maxScale, Math.max(0, ratioPct));
  const clampedCeiling = Math.min(maxScale, Math.max(10, ceilingPct));

  const needleRotateDeg = -90 + (clampedRatio / maxScale) * 180;
  const ceilingAngle = -180 + (clampedCeiling / maxScale) * 180;

  const polarToCartesian = (cx: number, cy: number, r: number, angleDeg: number) => {
    const rad = (angleDeg * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad),
    };
  };

  const describeArc = (cx: number, cy: number, r: number, startAngle: number, endAngle: number) => {
    const start = polarToCartesian(cx, cy, r, startAngle);
    const end = polarToCartesian(cx, cy, r, endAngle);
    const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
    return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y}`;
  };

  const cx = 140;
  const cy = 128;
  const radius = 94;

  const greenEndAngle = -180 + (30 / maxScale) * 180;
  const amberEndAngle = ceilingAngle;

  const ceilingOuter = polarToCartesian(cx, cy, radius + 13, ceilingAngle);
  const ceilingInner = polarToCartesian(cx, cy, radius - 13, ceilingAngle);

  const ticks = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((pct) => {
    const ang = -180 + (pct / maxScale) * 180;
    return {
      pct,
      p1: polarToCartesian(cx, cy, radius - 17, ang),
      p2: polarToCartesian(cx, cy, radius - 22, ang),
    };
  });

  const statusColorClass =
    statusKey === 'safe'
      ? 'text-emerald-700'
      : statusKey === 'standard'
        ? 'text-[#323654]'
        : statusKey === 'tight'
          ? 'text-amber-700'
          : 'text-red-700';

  const fixedShare = monthlySalary > 0 ? Math.min(100, (fixedTotal / monthlySalary) * 100) : 0;
  const instShare =
    monthlySalary > 0 ? Math.min(Math.max(0, 100 - fixedShare), (installmentTotal / monthlySalary) * 100) : 0;
  const ceilingShare = ceilingPct;

  return (
    <section className="bg-white border border-[#DFE4F2] rounded-2xl p-6 h-full flex flex-col justify-between">
      <div className="flex flex-wrap items-baseline justify-between gap-4 mb-4">
        <div>
          <h2 className="text-base font-semibold text-[#323654]">
            {isEn ? 'Adjustable Debt Ceiling & Headroom' : 'ประเมิน Headroom เทียบเพดานหนี้ที่ปรับได้'}
          </h2>
          <p className="text-xs text-[#636689] mt-0.5">
            {isEn
              ? 'Measure this month’s debt-to-income ratio against your configured ceiling'
              : 'วัดสัดส่วนภาระหนี้เดือนนี้เทียบกับรายได้และเพดานหนี้สูงสุดของคุณ'}
          </p>
        </div>
        <span className={`text-xs font-semibold ${statusColorClass}`}>
          {isEn ? `Status: ${statusLabel}` : `สถานะ: ${statusLabel}`}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {/* Precision Semicircle SVG Gauge */}
        <div className="md:col-span-5 flex flex-col items-center">
          <svg
            viewBox="0 0 280 154"
            className="w-full max-w-[265px]"
            aria-label={
              isEn
                ? `Debt ratio gauge ${ratioPct}% vs ${ceilingPct}% ceiling`
                : `เกจวัดภาระหนี้ ${ratioPct}% เทียบเพดาน ${ceilingPct}%`
            }
          >
            <path
              d={describeArc(cx, cy, radius, -180, 0)}
              fill="none"
              stroke="#EEF1F8"
              strokeWidth="18"
              strokeLinecap="butt"
            />
            <path
              d={describeArc(cx, cy, radius, -180, Math.min(greenEndAngle, amberEndAngle))}
              fill="none"
              stroke="#16A34A"
              strokeWidth="18"
              strokeLinecap="butt"
              opacity="0.88"
            />
            {ceilingPct > 30 && (
              <path
                d={describeArc(cx, cy, radius, greenEndAngle, amberEndAngle)}
                fill="none"
                stroke="#D97706"
                strokeWidth="18"
                strokeLinecap="butt"
                opacity="0.88"
              />
            )}
            {ceilingPct < 100 && (
              <path
                d={describeArc(cx, cy, radius, amberEndAngle, 0)}
                fill="none"
                stroke="#DC2626"
                strokeWidth="18"
                strokeLinecap="butt"
                opacity="0.85"
              />
            )}

            {ticks.map((t) => (
              <line
                key={t.pct}
                x1={t.p1.x}
                y1={t.p1.y}
                x2={t.p2.x}
                y2={t.p2.y}
                stroke="#BDC3DC"
                strokeWidth="1.5"
              />
            ))}

            <line
              x1={ceilingInner.x}
              y1={ceilingInner.y}
              x2={ceilingOuter.x}
              y2={ceilingOuter.y}
              stroke="#323654"
              strokeWidth="2.5"
              strokeLinecap="round"
            />

            <g
              style={{
                transform: `rotate(${needleRotateDeg}deg)`,
                transformOrigin: `${cx}px ${cy}px`,
                transition: 'transform 350ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              <line
                x1={cx}
                y1={cy}
                x2={cx}
                y2={cy - (radius - 16)}
                stroke="#323654"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            </g>
            <circle cx={cx} cy={cy} r="6.5" fill="#323654" />
            <circle cx={cx} cy={cy} r="2.5" fill="#FFFFFF" />

            <text x="34" y="146" fontSize="10.5" fill="#636689" textAnchor="middle" className="font-mono-num">
              0%
            </text>
            <text x="140" y="18" fontSize="10.5" fill="#636689" textAnchor="middle" className="font-mono-num">
              50%
            </text>
            <text x="246" y="146" fontSize="10.5" fill="#636689" textAnchor="middle" className="font-mono-num">
              100%
            </text>
          </svg>

          <div className="text-center -mt-1">
            <div className="font-mono-num text-2xl font-bold text-[#323654]">
              {monthlySalary > 0 ? `${ratioPct.toFixed(1)}%` : '—'}
            </div>
            <div className="text-xs text-[#636689]">
              {isEn ? 'Debt-to-Income Ratio' : 'ภาระหนี้ต่อรายได้ต่อเดือน'}
            </div>
          </div>
        </div>

        {/* Metrics, Composition Bar & Adjustable Slider */}
        <div className="md:col-span-7 space-y-5">
          <div className="grid grid-cols-3 gap-4 pb-4 border-b border-[#EEF1F8]">
            <div>
              <div className="text-xs text-[#636689]">
                {isEn ? `Ceiling (${ceilingPct}%)` : `เพดาน (${ceilingPct}%)`}
              </div>
              <div className="font-mono-num text-base font-semibold text-[#323654] mt-1">
                {formatBaht(ceilingAmount)} {currencyUnit}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#636689]">
                {isEn ? 'Current Debt' : 'หนี้เดือนนี้'}
              </div>
              <div className="font-mono-num text-base font-semibold text-[#323654] mt-1">
                {formatBaht(currentDebt)} {currencyUnit}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#636689]">
                {headroom >= 0
                  ? isEn
                    ? 'Headroom Left'
                    : 'Headroom คงเหลือ'
                  : isEn
                    ? 'Over Ceiling'
                    : 'เกินเพดานอยู่'}
              </div>
              <div
                className={`font-mono-num text-base font-semibold mt-1 ${
                  headroom >= 0 ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {headroom >= 0 ? formatBaht(headroom) : `-${formatBaht(Math.abs(headroom))}`}{' '}
                {currencyUnit}
              </div>
            </div>
          </div>

          {/* Salary Allocation Bar */}
          <div>
            <div className="flex items-center justify-between text-[11px] text-[#636689] mb-1.5">
              <span>
                {isEn
                  ? `Monthly Income Allocation (Fixed + Installment vs ${ceilingPct}% ceiling)`
                  : `สัดส่วนการใช้รายได้ต่อเดือน (Fix + ผ่อน เทียบเพดาน ${ceilingPct}%)`}
              </span>
              <span className="font-mono-num text-[#323654]">
                {formatBaht(monthlySalary)} {currencyUnit}
              </span>
            </div>
            <div className="relative h-3 bg-[#F4F6FB] border border-[#DFE4F2] rounded-full overflow-hidden flex">
              <div
                className="h-full bg-[#7C83B0] transition-all duration-300"
                style={{ width: `${fixedShare}%` }}
                title={
                  isEn
                    ? `Fixed Monthly: ${formatBaht(fixedTotal)} ${currencyUnit}`
                    : `Fix รายเดือน: ${formatBaht(fixedTotal)} ${currencyUnit}`
                }
              />
              <div
                className="h-full bg-[#323654] transition-all duration-300"
                style={{ width: `${instShare}%` }}
                title={
                  isEn
                    ? `Installments: ${formatBaht(installmentTotal)} ${currencyUnit}`
                    : `หนี้ผ่อนชำระ: ${formatBaht(installmentTotal)} ${currencyUnit}`
                }
              />
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-amber-600 z-10"
                style={{ left: `${ceilingShare}%` }}
                title={isEn ? `Ceiling ${ceilingPct}%` : `เพดาน ${ceilingPct}%`}
              />
            </div>
            <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#636689] mt-1.5">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-xs bg-[#7C83B0]" />
                {isEn
                  ? `Fixed (${fixedShare.toFixed(0)}%)`
                  : `Fix รายเดือน (${fixedShare.toFixed(0)}%)`}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-xs bg-[#323654]" />
                {isEn
                  ? `Installment (${instShare.toFixed(0)}%)`
                  : `หนี้ผ่อน (${instShare.toFixed(0)}%)`}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-0.5 bg-amber-600" />
                {isEn ? `Ceiling ${ceilingPct}%` : `เพดาน ${ceilingPct}%`}
              </span>
            </div>
          </div>

          {/* Adjustable Ceiling Slider */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label htmlFor="headroom-ceiling-slider" className="text-xs font-medium text-[#323654]">
                {isEn ? 'Adjust Debt Ceiling (10% – 100%)' : 'ปรับเพดานหนี้ (10% – 100%)'}
              </label>
              <span className="font-mono-num text-xs font-semibold text-[#323654]">
                {ceilingPct}% ({formatBaht(ceilingAmount)} {currencyUnit})
              </span>
            </div>
            <input
              id="headroom-ceiling-slider"
              type="range"
              min={10}
              max={100}
              step={1}
              value={ceilingPct}
              onChange={(e) => onCeilingChange(Number(e.target.value))}
              className="w-full accent-[#323654] cursor-pointer h-2 bg-[#E6EAF5] rounded-lg"
            />
            <div className="flex justify-between text-[11px] text-[#636689] mt-1.5 font-mono-num">
              <span>10%</span>
              <span className="text-emerald-700 font-sans">
                {isEn ? '30% Safe' : '30% ปลอดภัย'}
              </span>
              <span className="text-[#323654] font-sans">
                {isEn ? '40% Standard' : '40% มาตรฐาน'}
              </span>
              <span className="text-amber-700 font-sans">
                {isEn ? '60% Tight' : '60% ตึงตัว'}
              </span>
              <span>100%</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
