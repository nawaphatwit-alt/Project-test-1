import React, { useState } from 'react';
import { ArrowRight, CalendarClock, CreditCard, Gauge, PieChart } from 'lucide-react';
import { formatBaht } from '../lib/calculations';
import { useLanguage } from '../lib/i18n';
import { BrandLogo } from './BrandLogo';
import { LanguageToggle } from './LanguageToggle';

interface IntroGateScreenProps {
  monthlySalary: number;
  debtCeilingPct: number;
  debtCount: number;
  cardCount: number;
  onEnter: (updatedSalary?: number) => void;
}

export const IntroGateScreen: React.FC<IntroGateScreenProps> = ({
  monthlySalary,
  debtCeilingPct,
  debtCount,
  cardCount,
  onEnter,
}) => {
  const { lang, currencyUnit } = useLanguage();
  const isEn = lang === 'en';
  const [salaryInput, setSalaryInput] = useState(String(monthlySalary));
  const [isEntering, setIsEntering] = useState(false);

  const handleEnter = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEntering) return;
    setIsEntering(true);
    const numeric = Math.max(0, Number(salaryInput) || 0);
    window.setTimeout(() => {
      onEnter(numeric);
    }, 380);
  };

  return (
    <div className="min-h-screen bg-[#F4F6FB] text-[#323654] flex flex-col justify-between">
      <header className="border-b border-[#E2E7F4] bg-white/90 backdrop-blur-md">
        <div className="max-w-[1120px] mx-auto px-6 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <span className="font-display text-base font-bold tracking-tight text-[#323654] whitespace-nowrap">
              {isEn ? 'Monthly Debt Ledger' : 'แจ้งหนี้รายเดือน'}
            </span>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden sm:inline text-xs font-medium text-[#636689] whitespace-nowrap">
              Personal Business Ledger
            </span>
            <LanguageToggle />
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="max-w-[1000px] w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Hero Entry Card */}
          <section className="lg:col-span-7 bg-white border border-[#E2E7F4] rounded-2xl p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3.5 mb-6">
                <BrandLogo size="lg" />
                <div>
                  <p className="text-xs font-medium text-[#636689]">
                    {isEn ? 'Monthly Debt Management System' : 'ระบบบริหารจัดการหนี้สินรายเดือน'}
                  </p>
                  <h1 className="text-2xl sm:text-3xl font-bold text-[#323654] tracking-tight [text-wrap:balance]">
                    {isEn
                      ? 'Control Your Debt Ceiling & Plan Your Payoff Date'
                      : 'คุมเพดานหนี้และวางแผนวันหมดหนี้ในที่เดียว'}
                  </h1>
                </div>
              </div>

              <p className="text-[15px] text-[#56546C] leading-relaxed mb-6">
                {isEn
                  ? 'Track fixed monthly bills and installment plans (0%, reducing balance, flat rate), group statements by credit card, and monitor your headroom against monthly income.'
                  : 'ตรวจสอบยอด Fix รายเดือน รายการผ่อนชำระ (0%, ลดต้นลดดอก, ดอกเบี้ยคงที่) แยกบิลตามบัตรเครดิต และประเมิน Headroom เทียบรายได้ของคุณได้ทันที'}
              </p>

              {/* Quick Snapshot Numbers */}
              <div className="grid grid-cols-3 gap-4 py-4 px-4 bg-[#F4F6FB] border border-[#DFE4F2] rounded-xl mb-6">
                <div>
                  <div className="text-[11px] text-[#636689]">
                    {isEn ? 'Tracked Debts' : 'รายการหนี้ที่บันทึก'}
                  </div>
                  <div className="font-mono-num text-lg font-bold text-[#323654] mt-0.5">
                    {isEn ? `${debtCount} items` : `${debtCount} รายการ`}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#636689]">
                    {isEn ? 'Cards & Accounts' : 'บัตร & บัญชี'}
                  </div>
                  <div className="font-mono-num text-lg font-bold text-[#323654] mt-0.5">
                    {isEn ? `${cardCount} channels` : `${cardCount} ช่องทาง`}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-[#636689]">
                    {isEn ? 'Debt Ceiling' : 'เพดานที่ตั้งไว้'}
                  </div>
                  <div className="font-mono-num text-lg font-bold text-[#323654] mt-0.5">
                    {debtCeilingPct}%
                  </div>
                </div>
              </div>
            </div>

            <form onSubmit={handleEnter} className="pt-5 border-t border-[#EEF1F8] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                <div className="flex-1">
                  <label
                    htmlFor="intro-salary"
                    className="block text-xs font-medium text-[#323654] mb-1.5"
                  >
                    {isEn
                      ? 'Starting Monthly Income / Salary (THB/month)'
                      : 'รายได้ / เงินเดือนตั้งต้น (บาทต่อเดือน)'}
                  </label>
                  <input
                    id="intro-salary"
                    type="number"
                    min="0"
                    step="any"
                    value={salaryInput}
                    onChange={(e) => setSalaryInput(e.target.value)}
                    placeholder={isEn ? 'e.g. 30000' : 'เช่น 30000'}
                    className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-white border border-[#CAD0E8] rounded-xl focus:outline-none focus:border-[#323654]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isEntering}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 h-[42px] text-sm font-semibold text-white bg-[#323654] hover:bg-[#262942] rounded-xl transition-all whitespace-nowrap shrink-0 disabled:opacity-75"
                >
                  {isEntering ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      {isEn ? 'Opening Dashboard...' : 'กำลังเข้าสู่ระบบ...'}
                    </>
                  ) : (
                    <>
                      {isEn ? 'Enter Dashboard' : 'เข้าสู่แดชบอร์ด'}
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
              <p className="text-xs text-[#636689]">
                {isEn
                  ? `Auto-calculated debt ceiling: ${formatBaht((Number(salaryInput) || 0) * (debtCeilingPct / 100))} ${currencyUnit}/mo`
                  : `เพดานหนี้คำนวณอัตโนมัติ: ${formatBaht((Number(salaryInput) || 0) * (debtCeilingPct / 100))} ${currencyUnit}/เดือน`}
              </p>
            </form>
          </section>

          {/* Right Feature Overview Card */}
          <section className="lg:col-span-5 bg-white border border-[#E2E7F4] rounded-2xl p-8 flex flex-col justify-between">
            <div>
              <h2 className="text-sm font-semibold text-[#323654] mb-5">
                {isEn ? 'Dashboard Analytics Suite' : 'เครื่องมือวิเคราะห์ภายในแดชบอร์ด'}
              </h2>
              <ul className="space-y-5">
                <li className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-[#F4F6FB] border border-[#DFE4F2] flex items-center justify-center shrink-0">
                    <PieChart className="w-4 h-4 text-[#323654]" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#323654]">
                      {isEn ? 'Trajectory & Card Allocation Charts' : 'กราฟแนวโน้ม & สัดส่วนบัตร'}
                    </p>
                    <p className="text-xs text-[#636689] mt-0.5 leading-relaxed">
                      {isEn
                        ? 'Compare 6–12 month total debt against fixed bills and your ceiling line.'
                        : 'เปรียบเทียบยอดหนี้รวม 6–12 เดือนกับ Fix รายเดือนและเส้นเพดาน'}
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-[#F4F6FB] border border-[#DFE4F2] flex items-center justify-center shrink-0">
                    <CreditCard className="w-4 h-4 text-[#323654]" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#323654]">
                      {isEn ? 'Card Grouping & Payment Tracking' : 'แยกบิลตามบัตรและติ๊กจ่ายแล้ว'}
                    </p>
                    <p className="text-xs text-[#636689] mt-0.5 leading-relaxed">
                      {isEn
                        ? 'Filter monthly charges by card and record payment timestamps to Payment Logs.'
                        : 'กรองรายการรายเดือนตามบัตรเครดิต พร้อมบันทึกประวัติ Payment Logs'}
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-[#F4F6FB] border border-[#DFE4F2] flex items-center justify-center shrink-0">
                    <Gauge className="w-4 h-4 text-[#323654]" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#323654]">
                      {isEn ? 'Headroom Gauge (10% – 100%)' : 'เกจวัด Headroom (10% – 100%)'}
                    </p>
                    <p className="text-xs text-[#636689] mt-0.5 leading-relaxed">
                      {isEn
                        ? 'Adjust your debt ceiling slider in real time with an income allocation bar.'
                        : 'ปรับเพดานภาระหนี้แบบเรียลไทม์พร้อมแถบสัดส่วนรายได้'}
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-[#F4F6FB] border border-[#DFE4F2] flex items-center justify-center shrink-0">
                    <CalendarClock className="w-4 h-4 text-[#323654]" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#323654]">
                      {isEn ? 'Debt-Free Payoff Timeline' : 'ปฏิทินคาดการณ์วันหมดหนี้'}
                    </p>
                    <p className="text-xs text-[#636689] mt-0.5 leading-relaxed">
                      {isEn
                        ? 'See the exact month each installment finishes until installment load reaches zero.'
                        : 'ดูเดือนที่ผ่อนแต่ละรายการจบครบงวดจนหนี้ผ่อนเป็น 0 บาท'}
                    </p>
                  </div>
                </li>
              </ul>
            </div>

            <div className="pt-5 mt-6 border-t border-[#EEF1F8] flex flex-wrap items-center justify-between gap-2 text-xs text-[#636689]">
              <span>
                {isEn
                  ? 'Automatically saved locally on your device with CSV export.'
                  : 'จัดเก็บข้อมูลในอุปกรณ์ของคุณอัตโนมัติ พร้อมส่งออก CSV ได้ทุกเมื่อ'}
              </span>
              <a
                href="./monthly-debt-ledger.zip"
                download="monthly-debt-ledger.zip"
                className="font-semibold text-[#323654] hover:underline whitespace-nowrap"
              >
                {isEn ? 'Download Source (.zip)' : 'ดาวน์โหลดโค้ด (.zip)'}
              </a>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
