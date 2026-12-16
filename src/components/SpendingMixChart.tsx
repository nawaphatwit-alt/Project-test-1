import React, { useState } from 'react';
import { formatBaht } from '../lib/calculations';
import { useLanguage } from '../lib/i18n';

export interface ChannelSlice {
  cardId: string;
  name: string;
  total: number;
  paid: number;
  count: number;
  dueDay: number;
  colorKey: string;
}

interface SpendingMixChartProps {
  slices: ChannelSlice[];
  totalDue: number;
  selectedCardFilter: string;
  onSelectCard: (cardId: string) => void;
}

const SLICE_PALETTE = [
  '#323654', // Deep Slate Indigo
  '#5A639C', // Muted Cobalt Indigo
  '#8690C4', // Periwinkle Blue
  '#BDC3DC', // Soft Steel Blue
  '#4A7C7E', // Muted Teal Slate
  '#7D8491', // Cool Neutral
];

export const SpendingMixChart: React.FC<SpendingMixChartProps> = ({
  slices,
  totalDue,
  selectedCardFilter,
  onSelectCard,
}) => {
  const { lang, currencyUnit } = useLanguage();
  const isEn = lang === 'en';
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);

  const nonZero = slices.filter((s) => s.total > 0);
  const size = 168;
  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;
  const segments = nonZero.map((slice, idx) => {
    const fraction = totalDue > 0 ? slice.total / totalDue : 0;
    const segLen = Math.max(0, fraction * circumference - 2.5);
    const offset = cumulativeOffset;
    cumulativeOffset += fraction * circumference;
    return {
      ...slice,
      pct: Math.round(fraction * 100),
      color: SLICE_PALETTE[idx % SLICE_PALETTE.length],
      dashArray: `${segLen} ${circumference}`,
      dashOffset: -offset,
    };
  });

  const activeSlice =
    segments.find((s) => s.cardId === (hoveredCardId || selectedCardFilter)) || null;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5 pb-4 mb-4 border-b border-[#EEF1F8]">
      <div className="relative w-[168px] h-[168px] shrink-0">
        <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full -rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#EEF1F8"
            strokeWidth={strokeWidth}
          />
          {segments.map((seg) => {
            const isHighlighted =
              hoveredCardId === seg.cardId || selectedCardFilter === seg.cardId;
            return (
              <circle
                key={seg.cardId}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={isHighlighted ? strokeWidth + 4 : strokeWidth}
                strokeDasharray={seg.dashArray}
                strokeDashoffset={seg.dashOffset}
                strokeLinecap="butt"
                className="cursor-pointer transition-all duration-150"
                onMouseEnter={() => setHoveredCardId(seg.cardId)}
                onMouseLeave={() => setHoveredCardId(null)}
                onClick={() =>
                  onSelectCard(selectedCardFilter === seg.cardId ? 'all' : seg.cardId)
                }
              />
            );
          })}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
          <span className="text-[11px] text-[#636689] truncate max-w-[100px]">
            {activeSlice ? activeSlice.name : isEn ? 'All Cards' : 'ยอดรวมทุกบัตร'}
          </span>
          <span className="font-mono-num text-sm font-bold text-[#323654] mt-0.5">
            {formatBaht(activeSlice ? activeSlice.total : totalDue)} {currencyUnit}
          </span>
          {activeSlice && (
            <span className="font-mono-num text-[11px] text-[#636689]">
              {activeSlice.pct}%
            </span>
          )}
        </div>
      </div>

      {/* Clean Legend Grid */}
      <div className="flex-1 w-full space-y-2">
        {segments.length === 0 ? (
          <p className="text-xs text-[#636689]">
            {isEn ? 'No charges billed this month' : 'ไม่มียอดเรียกเก็บในเดือนนี้'}
          </p>
        ) : (
          segments.map((seg) => {
            const isSelected = selectedCardFilter === seg.cardId;
            return (
              <button
                key={seg.cardId}
                type="button"
                onMouseEnter={() => setHoveredCardId(seg.cardId)}
                onMouseLeave={() => setHoveredCardId(null)}
                onClick={() => onSelectCard(isSelected ? 'all' : seg.cardId)}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                  isSelected
                    ? 'bg-[#F4F6FB] font-semibold text-[#323654]'
                    : 'hover:bg-[#F4F6FB]/70 text-[#56546C]'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="truncate">{seg.name}</span>
                </span>
                <span className="font-mono-num text-[#323654] shrink-0">
                  {seg.pct}% · {formatBaht(seg.total)} {currencyUnit}
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};
