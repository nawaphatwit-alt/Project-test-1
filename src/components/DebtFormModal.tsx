import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import {
  addMonths,
  buildAmortizationSchedule,
  formatBaht,
  formatThaiMonthShort,
  getCurrentMonthKey,
  getPayoffMonth,
  monthDiff,
} from '../lib/calculations';
import { useLanguage } from '../lib/i18n';
import {
  DebtCategory,
  DebtItem,
  InterestType,
  PaymentCard,
} from '../types/debt';

interface DebtFormModalProps {
  open: boolean;
  userId: string;
  activeMonth: string;
  cards: PaymentCard[];
  editingDebt: DebtItem | null;
  onOpenCardManager: () => void;
  onSubmit: (debt: DebtItem, isEdit: boolean) => void;
  onClose: () => void;
}

export const DebtFormModal: React.FC<DebtFormModalProps> = ({
  open,
  userId,
  activeMonth,
  cards,
  editingDebt,
  onOpenCardManager,
  onSubmit,
  onClose,
}) => {
  const { lang, currencyUnit } = useLanguage();
  const isEn = lang === 'en';

  const FIXED_PRESETS = [
    { label: 'YouTube Premium', amount: 159 },
    { label: 'AI Services', amount: 700 },
    { label: isEn ? 'Fiber Internet' : 'ค่าเน็ต', amount: 699 },
    { label: isEn ? 'Health Insurance' : 'ประกัน', amount: 1500 },
  ];

  const [category, setCategory] = useState<DebtCategory>('fixed');
  const [title, setTitle] = useState('');
  const [cardId, setCardId] = useState('');
  const [monthlyFixedAmount, setMonthlyFixedAmount] = useState('500');
  const [interestType, setInterestType] = useState<InterestType>('zero');
  const [principalAmount, setPrincipalAmount] = useState('24000');
  const [annualInterestRate, setAnnualInterestRate] = useState('0');
  const [totalInstallments, setTotalInstallments] = useState('12');
  const [currentInstallment, setCurrentInstallment] = useState('1');
  const [startMonth, setStartMonth] = useState(activeMonth || getCurrentMonthKey());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingDebt) {
      setCategory(editingDebt.category);
      setTitle(editingDebt.title);
      setCardId(editingDebt.cardId || cards[0]?.cardId || '');
      setMonthlyFixedAmount(String(editingDebt.monthlyFixedAmount || 0));
      setInterestType(editingDebt.interestType);
      setPrincipalAmount(String(editingDebt.principalAmount || 0));
      setAnnualInterestRate(String(editingDebt.annualInterestRate || 0));
      setTotalInstallments(String(editingDebt.totalInstallments || 12));
      const instAtActive =
        editingDebt.category === 'installment'
          ? Math.min(
              editingDebt.totalInstallments,
              Math.max(1, monthDiff(editingDebt.startMonth, activeMonth) + 1)
            )
          : 1;
      setCurrentInstallment(String(instAtActive));
      setStartMonth(editingDebt.startMonth);
    } else {
      setCategory('fixed');
      setTitle('');
      setCardId(cards[0]?.cardId || '');
      setMonthlyFixedAmount('699');
      setInterestType('zero');
      setPrincipalAmount('24000');
      setAnnualInterestRate('0');
      setTotalInstallments('12');
      setCurrentInstallment('1');
      setStartMonth(activeMonth);
    }
  }, [open, editingDebt, cards, activeMonth]);

  useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [open, onClose]);

  const previewDebt = useMemo<DebtItem>(() => {
    const totalInst = Math.max(1, Math.round(Number(totalInstallments) || 1));
    const curInst = Math.min(totalInst, Math.max(1, Math.round(Number(currentInstallment) || 1)));
    const computedStart =
      category === 'installment' ? addMonths(activeMonth, -(curInst - 1)) : startMonth;

    return {
      debtId: editingDebt?.debtId || 'preview',
      userId,
      category,
      title: title.trim() || (isEn ? 'New Item' : 'รายการใหม่'),
      cardId,
      interestType: category === 'fixed' ? 'zero' : interestType,
      principalAmount: Math.max(0, Number(principalAmount) || 0),
      annualInterestRate:
        category === 'fixed' || interestType === 'zero'
          ? 0
          : Math.max(0, Number(annualInterestRate) || 0),
      totalInstallments: category === 'fixed' ? 1 : totalInst,
      currentInstallment: category === 'fixed' ? 1 : curInst,
      monthlyFixedAmount: Math.max(0, Number(monthlyFixedAmount) || 0),
      startMonth: computedStart,
      status: 'active',
      createdAt: editingDebt?.createdAt || new Date().toISOString(),
    };
  }, [
    category,
    title,
    cardId,
    interestType,
    principalAmount,
    annualInterestRate,
    totalInstallments,
    currentInstallment,
    startMonth,
    activeMonth,
    editingDebt,
    userId,
    monthlyFixedAmount,
    isEn,
  ]);

  const previewStats = useMemo(() => {
    const schedule = buildAmortizationSchedule(previewDebt);
    const curIdx = Math.min(schedule.length - 1, Math.max(0, previewDebt.currentInstallment - 1));
    const currentRow = schedule[curIdx];
    const totalInterest = schedule.length > 0 ? schedule[schedule.length - 1].accumulatedInterest : 0;
    const payoffMonth = getPayoffMonth(previewDebt);
    return { currentRow, totalInterest, payoffMonth };
  }, [previewDebt]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError(
        isEn ? 'Please enter a debt or expense title.' : 'กรุณาระบุชื่อรายการหนี้หรือค่าใช้จ่าย'
      );
      return;
    }
    if (cards.length > 0 && !cardId) {
      setError(
        isEn
          ? 'Please select a payment card or account.'
          : 'กรุณาเลือกบัตรเครดิตหรือบัญชีที่ใช้ตัดชำระ'
      );
      return;
    }
    if (category === 'fixed' && (Number(monthlyFixedAmount) <= 0 || Number.isNaN(Number(monthlyFixedAmount)))) {
      setError(
        isEn
          ? 'Please enter a monthly amount greater than 0.'
          : 'กรุณาระบุยอดจ่ายรายเดือนที่มากกว่า 0 บาท'
      );
      return;
    }
    if (category === 'installment') {
      if (Number(principalAmount) <= 0 || Number.isNaN(Number(principalAmount))) {
        setError(
          isEn ? 'Please enter a principal greater than 0.' : 'กรุณาระบุยอดเงินต้นที่มากกว่า 0 บาท'
        );
        return;
      }
      const tot = Number(totalInstallments);
      const cur = Number(currentInstallment);
      if (tot < 1 || tot > 120) {
        setError(
          isEn
            ? 'Total installments must be between 1 and 120.'
            : 'จำนวนงวดทั้งหมดควรอยู่ระหว่าง 1 – 120 งวด'
        );
        return;
      }
      if (cur < 1 || cur > tot) {
        setError(
          isEn
            ? 'Current installment must be between 1 and total installments.'
            : 'งวดปัจจุบันต้องอยู่ระหว่าง 1 ถึงจำนวนงวดทั้งหมด'
        );
        return;
      }
    }

    const finalDebt: DebtItem = {
      ...previewDebt,
      debtId: editingDebt?.debtId || `debt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    };
    onSubmit(finalDebt, Boolean(editingDebt));
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#323654]/35 backdrop-blur-[1px] p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="debt-form-title"
    >
      <div className="bg-white border border-[#DFE4F2] rounded-2xl max-w-xl w-full p-6 my-8 shadow-xl">
        <div className="flex items-center justify-between pb-4 border-b border-[#EEF1F8]">
          <div>
            <h2 id="debt-form-title" className="text-base font-semibold text-[#323654]">
              {editingDebt
                ? isEn
                  ? 'Edit Debt Item'
                  : 'แก้ไขรายการหนี้'
                : isEn
                  ? 'Add Debt / Monthly Expense'
                  : 'เพิ่มรายการหนี้ / รายจ่ายรายเดือน'}
            </h2>
            <p className="text-xs text-[#636689] mt-0.5">
              {isEn
                ? 'Installment payments and interest are calculated automatically'
                : 'ระบบจะคำนวณยอดจ่ายรายงวดและดอกเบี้ยอัตโนมัติทันที'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#636689] hover:text-[#323654] p-1 rounded-md transition-colors"
            aria-label={isEn ? 'Close modal' : 'ปิดหน้าต่าง'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div>
            <span className="block text-xs font-medium text-[#323654] mb-2">
              {isEn ? 'Entry Type (2A / 2B)' : 'ประเภทรายการ (2A / 2B)'}
            </span>
            <div className="grid grid-cols-2 gap-2 p-1 bg-[#F4F6FB] border border-[#DFE4F2] rounded-xl">
              <button
                type="button"
                onClick={() => setCategory('fixed')}
                className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  category === 'fixed'
                    ? 'bg-white text-[#323654] shadow-sm'
                    : 'text-[#636689] hover:text-[#323654]'
                }`}
              >
                {isEn ? '2A. Fixed Monthly Bill' : '2A. Fix หนี้รายเดือน (ประจำ)'}
              </button>
              <button
                type="button"
                onClick={() => setCategory('installment')}
                className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  category === 'installment'
                    ? 'bg-white text-[#323654] shadow-sm'
                    : 'text-[#636689] hover:text-[#323654]'
                }`}
              >
                {isEn ? '2B. Installment Plan' : '2B. หนี้ผ่อนชำระ (งวด)'}
              </button>
            </div>
          </div>

          {category === 'fixed' && !editingDebt && (
            <div>
              <span className="block text-xs text-[#636689] mb-2">
                {isEn
                  ? 'Quick Presets (Subscriptions / Utilities)'
                  : 'เลือกเทมเพลตด่วน (Subscriptions / ค่าบริการ)'}
              </span>
              <div className="flex flex-wrap gap-2">
                {FIXED_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setTitle(preset.label);
                      setMonthlyFixedAmount(String(preset.amount));
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-[#323654] bg-[#F4F6FB] border border-[#DFE4F2] rounded-lg hover:bg-[#E9EDF8] transition-colors whitespace-nowrap"
                  >
                    {preset.label} · {preset.amount} {currencyUnit}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="debt-title" className="block text-xs font-medium text-[#323654] mb-1.5">
                {isEn ? 'Item Name' : 'ชื่อรายการ'}
              </label>
              <input
                id="debt-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  category === 'fixed'
                    ? isEn
                      ? 'e.g. Internet, YouTube Premium'
                      : 'เช่น ค่าเน็ต, YouTube Premium'
                    : isEn
                      ? 'e.g. iPad Installment, Air Conditioner'
                      : 'เช่น ผ่อน iPad, ผ่อนแอร์'
                }
                className="w-full px-3 py-2 text-sm border border-[#DFE4F2] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#323654]/15 focus:border-[#323654]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="debt-card" className="text-xs font-medium text-[#323654]">
                  {isEn ? 'Card / Payment Account' : 'บัตรเครดิต / ช่องทางตัดจ่าย'}
                </label>
                <button
                  type="button"
                  onClick={onOpenCardManager}
                  className="text-xs font-medium text-[#323654] hover:underline whitespace-nowrap"
                >
                  {isEn ? '+ Manage Cards' : '+ จัดการบัตร'}
                </button>
              </div>
              {cards.length > 0 ? (
                <select
                  id="debt-card"
                  value={cardId}
                  onChange={(e) => setCardId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#DFE4F2] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#323654]/15 focus:border-[#323654]"
                >
                  {cards.map((c) => (
                    <option key={c.cardId} value={c.cardId}>
                      {c.name} (
                      {c.type === 'credit_card'
                        ? isEn
                          ? 'Credit Card'
                          : 'บัตรเครดิต'
                        : isEn
                          ? 'Account / Cash'
                          : 'บัญชี/เงินสด'}
                      )
                    </option>
                  ))}
                </select>
              ) : (
                <button
                  type="button"
                  onClick={onOpenCardManager}
                  className="w-full px-3 py-2 text-sm text-left text-amber-800 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100/70 transition-colors"
                >
                  {isEn
                    ? 'No cards/accounts yet — click to add one'
                    : 'ยังไม่มีบัตร/บัญชี — กดเพื่อเพิ่มบัตรก่อน'}
                </button>
              )}
            </div>
          </div>

          {category === 'fixed' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="fixed-amount" className="block text-xs font-medium text-[#323654] mb-1.5">
                  {isEn ? `Monthly Fixed Amount (${currencyUnit})` : 'ยอดจ่ายประจำต่อเดือน (บาท)'}
                </label>
                <input
                  id="fixed-amount"
                  type="number"
                  min="1"
                  step="any"
                  value={monthlyFixedAmount}
                  onChange={(e) => setMonthlyFixedAmount(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-num border border-[#DFE4F2] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#323654]/15 focus:border-[#323654]"
                />
              </div>
              <div>
                <label htmlFor="fixed-start" className="block text-xs font-medium text-[#323654] mb-1.5">
                  {isEn ? 'Effective Starting Month' : 'เริ่มมีผลตั้งแต่เดือน'}
                </label>
                <input
                  id="fixed-start"
                  type="month"
                  value={startMonth}
                  onChange={(e) => setStartMonth(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-num border border-[#DFE4F2] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#323654]/15 focus:border-[#323654]"
                />
              </div>
            </div>
          ) : (
            <>
              <div>
                <span className="block text-xs font-medium text-[#323654] mb-2">
                  {isEn ? 'Interest Calculation Method' : 'เลือกชนิดดอกเบี้ย'}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      {
                        key: 'zero',
                        label: isEn ? '0% Installment' : '0% (ผ่อน 0% หารงวด)',
                      },
                      {
                        key: 'reducing',
                        label: isEn ? 'Reducing Balance (PMT)' : 'ลดต้นลดดอก (Reducing)',
                      },
                      {
                        key: 'flat',
                        label: isEn ? 'Flat Interest Rate' : 'ดอกเบี้ยคงที่ (Flat Rate)',
                      },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        setInterestType(opt.key);
                        if (opt.key === 'zero') setAnnualInterestRate('0');
                        else if (annualInterestRate === '0') setAnnualInterestRate('12');
                      }}
                      className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors ${
                        interestType === opt.key
                          ? 'border-[#323654] bg-[#F4F6FB] text-[#323654]'
                          : 'border-[#DFE4F2] bg-white text-[#636689] hover:bg-[#F4F6FB]/50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="col-span-2 sm:col-span-1">
                  <label htmlFor="inst-principal" className="block text-xs font-medium text-[#323654] mb-1.5">
                    {isEn ? `Principal (${currencyUnit})` : 'ยอดเงินต้น (บาท)'}
                  </label>
                  <input
                    id="inst-principal"
                    type="number"
                    min="1"
                    step="any"
                    value={principalAmount}
                    onChange={(e) => setPrincipalAmount(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-num border border-[#DFE4F2] rounded-lg focus:outline-none focus:border-[#323654]"
                  />
                </div>
                <div>
                  <label htmlFor="inst-rate" className="block text-xs font-medium text-[#323654] mb-1.5">
                    {isEn ? 'Rate (% / yr)' : 'ดอกเบี้ย (% ต่อปี)'}
                  </label>
                  <input
                    id="inst-rate"
                    type="number"
                    min="0"
                    step="0.01"
                    disabled={interestType === 'zero'}
                    value={interestType === 'zero' ? '0' : annualInterestRate}
                    onChange={(e) => setAnnualInterestRate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-num border border-[#DFE4F2] rounded-lg disabled:bg-[#F4F6FB] disabled:text-[#636689] focus:outline-none focus:border-[#323654]"
                  />
                </div>
                <div>
                  <label htmlFor="inst-current" className="block text-xs font-medium text-[#323654] mb-1.5">
                    {isEn ? 'Current Term' : 'งวดเดือนนี้'}
                  </label>
                  <input
                    id="inst-current"
                    type="number"
                    min="1"
                    max="120"
                    value={currentInstallment}
                    onChange={(e) => setCurrentInstallment(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-num border border-[#DFE4F2] rounded-lg focus:outline-none focus:border-[#323654]"
                  />
                </div>
                <div>
                  <label htmlFor="inst-total" className="block text-xs font-medium text-[#323654] mb-1.5">
                    {isEn ? 'Total Terms' : 'ทั้งหมด (งวด)'}
                  </label>
                  <input
                    id="inst-total"
                    type="number"
                    min="1"
                    max="120"
                    value={totalInstallments}
                    onChange={(e) => setTotalInstallments(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-num border border-[#DFE4F2] rounded-lg focus:outline-none focus:border-[#323654]"
                  />
                </div>
              </div>
            </>
          )}

          <div className="bg-[#F4F6FB] border border-[#DFE4F2] rounded-xl p-4">
            <div className="text-xs font-semibold text-[#323654] mb-2.5">
              {isEn
                ? `Auto Calculation Preview (${formatThaiMonthShort(activeMonth, lang)})`
                : `ผลคำนวณยอดจ่าย & ดอกเบี้ยอัตโนมัติ (งวดเดือน ${formatThaiMonthShort(activeMonth, lang)})`}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-[#636689] block">
                  {isEn ? 'Monthly Payment' : 'ยอดชำระเดือนนี้'}
                </span>
                <span className="font-mono-num text-sm font-semibold text-[#323654] mt-0.5 block">
                  {formatBaht(previewStats.currentRow?.payment || 0, true)} {currencyUnit}
                </span>
              </div>
              <div>
                <span className="text-[#636689] block">
                  {isEn ? 'Principal + Interest' : 'เงินต้น + ดอกเบี้ย'}
                </span>
                <span className="font-mono-num text-sm font-medium text-[#323654] mt-0.5 block">
                  {formatBaht(previewStats.currentRow?.principal || 0)} +{' '}
                  {formatBaht(previewStats.currentRow?.interest || 0)} {currencyUnit}
                </span>
              </div>
              <div>
                <span className="text-[#636689] block">
                  {isEn ? 'Total Interest' : 'ดอกเบี้ยสะสมทั้งสัญญา'}
                </span>
                <span className="font-mono-num text-sm font-medium text-[#323654] mt-0.5 block">
                  {formatBaht(previewStats.totalInterest, true)} {currencyUnit}
                </span>
              </div>
              <div>
                <span className="text-[#636689] block">
                  {isEn ? 'Projected Payoff' : 'คาดการณ์หมดผ่อน'}
                </span>
                <span className="font-medium text-emerald-700 mt-0.5 block">
                  {previewStats.payoffMonth
                    ? formatThaiMonthShort(previewStats.payoffMonth, lang)
                    : isEn
                      ? 'Recurring'
                      : 'รายจ่ายประจำ'}
                </span>
              </div>
            </div>
          </div>

          {error && (
            <p className="text-xs font-medium text-red-600" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#EEF1F8]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#323654] bg-white border border-[#DFE4F2] rounded-lg hover:bg-[#F4F6FB] transition-colors"
            >
              {isEn ? 'Cancel' : 'ยกเลิก'}
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-medium text-white bg-[#323654] hover:bg-[#262942] rounded-lg transition-colors"
            >
              {editingDebt
                ? isEn
                  ? 'Save Changes'
                  : 'บันทึกการแก้ไข'
                : isEn
                  ? 'Add Debt Item'
                  : 'เพิ่มรายการหนี้'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
