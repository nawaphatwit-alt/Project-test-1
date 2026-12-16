/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Database,
  LayoutDashboard,
  ListChecks,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wallet,
} from 'lucide-react';
import { AmortizationModal } from './components/AmortizationModal';
import { BrandLogo } from './components/BrandLogo';
import { CardManagerModal } from './components/CardManagerModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DebtFormModal } from './components/DebtFormModal';
import { DebtFreeTimeline } from './components/DebtFreeTimeline';
import { DebtTrajectoryChart } from './components/DebtTrajectoryChart';
import { HeadroomGauge } from './components/HeadroomGauge';
import { IntroGateScreen } from './components/IntroGateScreen';
import { LanguageToggle } from './components/LanguageToggle';
import { SheetsInspectorView } from './components/SheetsInspectorView';
import { SpendingMixChart } from './components/SpendingMixChart';
import {
  addMonths,
  calculateMonthlyCharges,
  formatBaht,
  formatThaiMonthFull,
  formatThaiMonthShort,
  getCurrentMonthKey,
  getDebtRatioStatus,
  getDebtTotalInterest,
  getInterestTypeLabel,
  getPayoffMonth,
  parseMonthKey,
  roundCurrency,
} from './lib/calculations';
import { PICKER_MONTHS, useLanguage } from './lib/i18n';
import {
  createEmptyData,
  createSeedData,
  loadLocalDatabase,
  LocalDatabaseState,
  saveLocalDatabase,
} from './lib/localStore';
import {
  DebtItem,
  MonthlyDebtCharge,
  PaymentCard,
  PaymentLog,
} from './types/debt';

type NavTab = 'overview' | 'debts' | 'cards' | 'sheets';
type BillFilter = 'all' | 'fixed' | 'installment' | 'unpaid' | 'paid';

interface PendingConfirm {
  title: string;
  description: string;
  confirmLabel: string;
  tone: 'primary' | 'danger';
  execute: () => void;
}

export default function App() {
  const { lang, currencyUnit } = useLanguage();
  const isEn = lang === 'en';
  const navItems: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] =
    useMemo(
      () => [
        { id: 'overview', label: isEn ? 'Account Overview' : 'ภาพรวมบัญชีหนี้', icon: LayoutDashboard },
        { id: 'debts', label: isEn ? 'Debts & Installments' : 'รายการหนี้ & ผ่อนชำระ', icon: ListChecks },
        { id: 'cards', label: isEn ? 'Cards & Accounts' : 'บัตร & บัญชีตัดจ่าย', icon: CreditCard },
        { id: 'sheets', label: isEn ? 'Logs & Database' : 'ประวัติ & ฐานข้อมูล', icon: Database },
      ],
      [isEn]
    );

  const [db, setDb] = useState<LocalDatabaseState>(() => loadLocalDatabase());
  const [hasEntered, setHasEntered] = useState(false);
  const [activeNav, setActiveNav] = useState<NavTab>('overview');
  const [isTabLoading, setIsTabLoading] = useState(false);
  const tabTimerRef = useRef<number | null>(null);

  const [activeMonth, setActiveMonth] = useState<string>(getCurrentMonthKey());
  const [isMonthPickerOpen, setIsMonthPickerOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState<number>(() => parseMonthKey(getCurrentMonthKey()).year);
  const monthPickerRef = useRef<HTMLDivElement | null>(null);

  const [billFilter, setBillFilter] = useState<BillFilter>('all');
  const [selectedCardFilter, setSelectedCardFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Salary inline editing
  const [isEditingSalary, setIsEditingSalary] = useState(false);
  const [salaryDraft, setSalaryDraft] = useState(() => String(db.profile.monthlySalary));

  // Modals
  const [isDebtModalOpen, setIsDebtModalOpen] = useState(false);
  const [editingDebt, setEditingDebt] = useState<DebtItem | null>(null);
  const [isCardModalOpen, setIsCardModalOpen] = useState(false);
  const [inspectingDebt, setInspectingDebt] = useState<DebtItem | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);

  useEffect(() => {
    return () => {
      if (tabTimerRef.current) window.clearTimeout(tabTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isMonthPickerOpen) return;
    setPickerYear(parseMonthKey(activeMonth).year);

    const handleClickOutside = (e: MouseEvent) => {
      if (monthPickerRef.current && !monthPickerRef.current.contains(e.target as Node)) {
        setIsMonthPickerOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsMonthPickerOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isMonthPickerOpen, activeMonth]);

  const handleSwitchNav = (nextTab: NavTab) => {
    if (nextTab === activeNav && !isTabLoading) return;
    if (tabTimerRef.current) window.clearTimeout(tabTimerRef.current);
    setActiveNav(nextTab);
    setIsTabLoading(true);
    tabTimerRef.current = window.setTimeout(() => {
      setIsTabLoading(false);
    }, 300);
  };

  const updateDb = (updater: (prev: LocalDatabaseState) => LocalDatabaseState) => {
    setDb((prev) => {
      const next = updater(prev);
      saveLocalDatabase(next);
      return next;
    });
  };

  const monthlyCharges = useMemo(
    () => calculateMonthlyCharges(db.debts, db.cards, db.paymentLogs, activeMonth),
    [db.debts, db.cards, db.paymentLogs, activeMonth]
  );

  const totals = useMemo(() => {
    const totalDue = roundCurrency(monthlyCharges.reduce((s, c) => s + c.monthlyPayment, 0));
    const totalPaid = roundCurrency(
      monthlyCharges.filter((c) => c.isPaid).reduce((s, c) => s + c.monthlyPayment, 0)
    );
    const totalUnpaid = roundCurrency(Math.max(0, totalDue - totalPaid));
    const fixedTotal = roundCurrency(
      monthlyCharges
        .filter((c) => c.debt.category === 'fixed')
        .reduce((s, c) => s + c.monthlyPayment, 0)
    );
    const installmentTotal = roundCurrency(
      monthlyCharges
        .filter((c) => c.debt.category === 'installment')
        .reduce((s, c) => s + c.monthlyPayment, 0)
    );
    const paidPct = totalDue > 0 ? Math.round((totalPaid / totalDue) * 100) : 0;
    return { totalDue, totalPaid, totalUnpaid, fixedTotal, installmentTotal, paidPct };
  }, [monthlyCharges]);

  const cardBreakdown = useMemo(() => {
    const groups = new Map<
      string,
      {
        cardId: string;
        name: string;
        provider: string;
        dueDay: number;
        colorKey: string;
        total: number;
        paid: number;
        count: number;
      }
    >();

    for (const card of db.cards) {
      groups.set(card.cardId, {
        cardId: card.cardId,
        name: card.name,
        provider: card.provider,
        dueDay: card.dueDay,
        colorKey: card.colorKey,
        total: 0,
        paid: 0,
        count: 0,
      });
    }

    for (const ch of monthlyCharges) {
      const key = ch.card?.cardId || 'unassigned';
      const existing = groups.get(key) || {
        cardId: key,
        name: ch.card?.name || (isEn ? 'Unassigned' : 'ไม่ระบุช่องทาง'),
        provider: ch.card?.provider || (isEn ? 'General' : 'ทั่วไป'),
        dueDay: ch.card?.dueDay || 25,
        colorKey: ch.card?.colorKey || 'slate',
        total: 0,
        paid: 0,
        count: 0,
      };
      existing.total = roundCurrency(existing.total + ch.monthlyPayment);
      if (ch.isPaid) existing.paid = roundCurrency(existing.paid + ch.monthlyPayment);
      existing.count += 1;
      groups.set(key, existing);
    }

    return Array.from(groups.values());
  }, [db.cards, monthlyCharges, isEn]);

  const filteredCharges = useMemo(() => {
    return monthlyCharges.filter((ch) => {
      if (selectedCardFilter !== 'all') {
        const cid = ch.card?.cardId || 'unassigned';
        if (cid !== selectedCardFilter) return false;
      }
      if (billFilter === 'fixed' && ch.debt.category !== 'fixed') return false;
      if (billFilter === 'installment' && ch.debt.category !== 'installment') return false;
      if (billFilter === 'unpaid' && ch.isPaid) return false;
      if (billFilter === 'paid' && !ch.isPaid) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const cardName = ch.card?.name?.toLowerCase() || '';
        if (!ch.debt.title.toLowerCase().includes(q) && !cardName.includes(q)) return false;
      }
      return true;
    });
  }, [monthlyCharges, selectedCardFilter, billFilter, searchQuery]);

  const ratioStatus = getDebtRatioStatus(
    totals.totalDue,
    db.profile.monthlySalary,
    db.profile.debtCeilingPct,
    lang
  );

  // Handlers
  const handleSaveSalary = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Math.max(0, Number(salaryDraft) || 0);
    updateDb((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        monthlySalary: numeric,
        updatedAt: new Date().toISOString(),
      },
    }));
    setIsEditingSalary(false);
  };

  const handleCeilingChange = (pct: number) => {
    const clamped = Math.min(100, Math.max(10, pct));
    updateDb((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        debtCeilingPct: clamped,
        updatedAt: new Date().toISOString(),
      },
    }));
  };

  const handleSaveDebt = (debt: DebtItem, isEdit: boolean) => {
    updateDb((prev) => ({
      ...prev,
      debts: isEdit
        ? prev.debts.map((d) => (d.debtId === debt.debtId ? debt : d))
        : [...prev.debts, debt],
    }));
    setIsDebtModalOpen(false);
    setEditingDebt(null);
  };

  const handleDeleteDebt = (debt: DebtItem) => {
    setPendingConfirm({
      title: isEn ? 'Delete Debt Item' : 'ลบรายการหนี้',
      description: isEn
        ? `Are you sure you want to remove "${debt.title}" from your debt ledger?`
        : `ต้องการลบ "${debt.title}" ออกจากรายการหนี้ใช่หรือไม่?`,
      confirmLabel: isEn ? 'Delete' : 'ลบรายการ',
      tone: 'danger',
      execute: () => {
        updateDb((prev) => ({
          ...prev,
          debts: prev.debts.filter((d) => d.debtId !== debt.debtId),
        }));
      },
    });
  };

  const handleTogglePaid = (charge: MonthlyDebtCharge) => {
    if (charge.isPaid && charge.paymentLog) {
      const targetId = charge.paymentLog.logId;
      updateDb((prev) => ({
        ...prev,
        paymentLogs: prev.paymentLogs.filter((l) => l.logId !== targetId),
      }));
      return;
    }

    const newLog: PaymentLog = {
      logId: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userId: db.profile.userId,
      debtId: charge.debt.debtId,
      debtTitle: charge.debt.title,
      billingMonth: activeMonth,
      amountPaid: charge.monthlyPayment,
      principalPart: charge.principalPart,
      interestPart: charge.interestPart,
      installmentNumber: charge.installmentNumber,
      cardName: charge.card?.name || (isEn ? 'Unassigned' : 'ไม่ระบุช่องทาง'),
      paidAt: new Date().toISOString(),
    };

    updateDb((prev) => ({
      ...prev,
      paymentLogs: [...prev.paymentLogs, newLog],
    }));
  };

  const handleSaveCards = (nextCards: PaymentCard[]) => {
    updateDb((prev) => ({
      ...prev,
      cards: nextCards,
    }));
  };

  const handleDeleteLog = (logId: string, label: string) => {
    setPendingConfirm({
      title: isEn ? 'Delete Payment Log' : 'ลบประวัติการชำระเงิน',
      description: isEn
        ? `Are you sure you want to remove "${label}" from Payment_Logs?`
        : `ต้องการลบประวัติการชำระ "${label}" ออกจาก Payment_Logs ใช่หรือไม่?`,
      confirmLabel: isEn ? 'Delete Log' : 'ลบประวัติ',
      tone: 'danger',
      execute: () => {
        updateDb((prev) => ({
          ...prev,
          paymentLogs: prev.paymentLogs.filter((l) => l.logId !== logId),
        }));
      },
    });
  };

  const handleResetSample = () => {
    setPendingConfirm({
      title: isEn ? 'Load Sample Data' : 'โหลดข้อมูลตัวอย่างใหม่',
      description: isEn
        ? 'Your current entries will be replaced with the default sample dataset (30,000 THB salary and sample installments).'
        : 'ข้อมูลปัจจุบันจะถูกแทนที่ด้วยชุดข้อมูลตัวอย่างมาตรฐาน (เงินเดือน 30,000 บ. และรายการผ่อนตัวอย่าง)',
      confirmLabel: isEn ? 'Load Sample' : 'โหลดข้อมูลตัวอย่าง',
      tone: 'primary',
      execute: () => {
        const seed = createSeedData();
        saveLocalDatabase(seed);
        setDb(seed);
        setSalaryDraft(String(seed.profile.monthlySalary));
      },
    });
  };

  const handleClearAll = () => {
    setPendingConfirm({
      title: isEn ? 'Clear All Data' : 'ล้างข้อมูลทั้งหมด',
      description: isEn
        ? 'All saved cards, debts, and payment logs will be cleared so you can start fresh.'
        : 'รายการบัตร รายการหนี้ และประวัติการจ่ายทั้งหมดจะถูกล้างออกเพื่อเริ่มต้นบันทึกใหม่จากศูนย์',
      confirmLabel: isEn ? 'Clear All' : 'ล้างข้อมูลทั้งหมด',
      tone: 'danger',
      execute: () => {
        const empty = createEmptyData();
        saveLocalDatabase(empty);
        setDb(empty);
        setSalaryDraft(String(empty.profile.monthlySalary));
      },
    });
  };

  const activeNavLabel =
    navItems.find((n) => n.id === activeNav)?.label ||
    (isEn ? 'Account Overview' : 'ภาพรวมบัญชีหนี้');

  if (!hasEntered) {
    return (
      <IntroGateScreen
        monthlySalary={db.profile.monthlySalary}
        debtCeilingPct={db.profile.debtCeilingPct}
        debtCount={db.debts.length}
        cardCount={db.cards.length}
        onEnter={(updatedSalary) => {
          if (typeof updatedSalary === 'number' && updatedSalary !== db.profile.monthlySalary) {
            updateDb((prev) => ({
              ...prev,
              profile: {
                ...prev.profile,
                monthlySalary: updatedSalary,
                updatedAt: new Date().toISOString(),
              },
            }));
            setSalaryDraft(String(updatedSalary));
          }
          setHasEntered(true);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F6FB] text-[#323654] flex">
      {/* Left Vertical Business Banking Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-[260px] shrink-0 bg-white border-r border-[#E2E7F4] justify-between sticky top-0 h-screen">
        <div>
          <div className="h-16 px-6 flex items-center border-b border-[#EEF1F8]">
            <div className="flex items-center gap-3">
              <BrandLogo size="sm" />
              <span className="font-display text-base font-bold tracking-tight text-[#323654] whitespace-nowrap">
                {isEn ? 'Monthly Debt' : 'แจ้งหนี้รายเดือน'}
              </span>
            </div>
          </div>

          <nav className="p-4 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSwitchNav(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                    active
                      ? 'bg-[#323654] text-white shadow-[0_6px_18px_-6px_rgba(50,54,84,0.45)]'
                      : 'text-[#636689] hover:bg-[#F4F6FB] hover:text-[#323654]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Financial Profile & Progress */}
        <div className="p-4 border-t border-[#EEF1F8] space-y-3">
          <div className="bg-[#F4F6FB] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#636689] inline-flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5" />
                {isEn ? 'Monthly Income' : 'รายได้ต่อเดือน'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setSalaryDraft(String(db.profile.monthlySalary));
                  setIsEditingSalary((v) => !v);
                }}
                className="text-xs font-medium text-[#323654] hover:underline"
              >
                {isEditingSalary ? (isEn ? 'Cancel' : 'ยกเลิก') : isEn ? 'Edit' : 'แก้ไข'}
              </button>
            </div>

            {isEditingSalary ? (
              <form onSubmit={handleSaveSalary} className="space-y-2">
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={salaryDraft}
                  onChange={(e) => setSalaryDraft(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm font-mono-num bg-white border border-[#CAD0E8] rounded-lg focus:outline-none focus:border-[#323654]"
                />
                <button
                  type="submit"
                  className="w-full py-1.5 text-xs font-semibold text-white bg-[#323654] hover:bg-[#262942] rounded-lg"
                >
                  {isEn ? 'Save Income' : 'บันทึกรายได้'}
                </button>
              </form>
            ) : (
              <div>
                <div className="font-mono-num text-lg font-bold text-[#323654]">
                  {formatBaht(db.profile.monthlySalary)} {currencyUnit}
                </div>
                <div className="text-xs text-[#636689] mt-0.5">
                  {isEn
                    ? `Ceiling ${db.profile.debtCeilingPct}% · ${formatBaht(ratioStatus.ceilingAmount)} ${currencyUnit}`
                    : `เพดาน ${db.profile.debtCeilingPct}% · ${formatBaht(ratioStatus.ceilingAmount)} ${currencyUnit}`}
                </div>
              </div>
            )}

            <div className="pt-2.5 border-t border-[#E2E7F4]">
              <div className="flex items-center justify-between text-[11px] text-[#636689] mb-1.5">
                <span>{isEn ? 'Paid Progress' : 'ความคืบหน้าการจ่ายเดือนนี้'}</span>
                <span className="font-mono-num font-semibold text-[#323654]">{totals.paidPct}%</span>
              </div>
              <div className="h-1.5 w-full bg-white rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#323654] rounded-full transition-all duration-300"
                  style={{ width: `${totals.paidPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <LanguageToggle compact />
            <button
              type="button"
              onClick={() => setHasEntered(false)}
              className="py-1.5 px-2 text-xs font-medium text-[#636689] hover:text-[#323654] transition-colors whitespace-nowrap"
            >
              {isEn ? 'Intro Screen' : 'กลับหน้าเริ่มต้น'}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Title — Month Switcher — Primary CTA */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-[#E2E7F4]">
          <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-6">
            <div className="flex items-center gap-3 min-w-0">
              <span className="lg:hidden font-display text-base font-bold text-[#323654] whitespace-nowrap">
                {isEn ? 'Monthly Debt' : 'แจ้งหนี้รายเดือน'}
              </span>
              <span className="hidden lg:inline text-[15px] font-semibold text-[#323654] whitespace-nowrap">
                {activeNavLabel}
              </span>
            </div>

            <div ref={monthPickerRef} className="relative inline-flex items-center border border-[#DFE4F2] rounded-xl bg-[#F4F6FB]">
              <button
                type="button"
                onClick={() => setActiveMonth((m) => addMonths(m, -1))}
                className="p-2 text-[#636689] hover:text-[#323654] transition-colors"
                aria-label={isEn ? 'Previous month' : 'เดือนก่อนหน้า'}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span
                role="button"
                tabIndex={0}
                onClick={() => setIsMonthPickerOpen((v) => !v)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setIsMonthPickerOpen((v) => !v);
                  }
                }}
                className="px-3.5 py-1.5 text-xs font-semibold text-[#323654] whitespace-nowrap inline-flex items-center gap-1.5 cursor-pointer hover:bg-white/70 rounded-lg transition-colors select-none"
                aria-expanded={isMonthPickerOpen}
                aria-label={isEn ? 'Select month and year' : 'เลือกเดือนและปี'}
              >
                <Calendar className="w-3.5 h-3.5 text-[#636689]" />
                {formatThaiMonthFull(activeMonth, lang)}
                <ChevronDown className={`w-3.5 h-3.5 text-[#636689] transition-transform ${isMonthPickerOpen ? 'rotate-180' : ''}`} />
              </span>
              <button
                type="button"
                onClick={() => setActiveMonth((m) => addMonths(m, 1))}
                className="p-2 text-[#636689] hover:text-[#323654] transition-colors"
                aria-label={isEn ? 'Next month' : 'เดือนถัดไป'}
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              {isMonthPickerOpen && (
                <div className="absolute left-1/2 -translate-x-1/2 top-full mt-2 w-72 bg-white border border-[#DFE4F2] rounded-2xl p-4 shadow-xl z-40">
                  <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#EEF1F8]">
                    <button
                      type="button"
                      onClick={() => setPickerYear((y) => y - 1)}
                      className="p-1.5 text-[#636689] hover:text-[#323654] rounded-lg hover:bg-[#F4F6FB]"
                      aria-label={isEn ? 'Previous year' : 'ปีก่อนหน้า'}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="font-mono-num text-sm font-bold text-[#323654]">
                      {pickerYear}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPickerYear((y) => y + 1)}
                      className="p-1.5 text-[#636689] hover:text-[#323654] rounded-lg hover:bg-[#F4F6FB]"
                      aria-label={isEn ? 'Next year' : 'ปีถัดไป'}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {PICKER_MONTHS[lang].map((label, idx) => {
                      const key = `${pickerYear}-${String(idx + 1).padStart(2, '0')}`;
                      const isSelected = activeMonth === key;
                      const isCurrent = getCurrentMonthKey() === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => {
                            setActiveMonth(key);
                            setIsMonthPickerOpen(false);
                          }}
                          className={`py-2 text-xs font-medium rounded-lg transition-colors ${
                            isSelected
                              ? 'bg-[#323654] text-white'
                              : isCurrent
                                ? 'bg-[#F4F6FB] text-[#323654] border border-[#CAD0E8]'
                                : 'text-[#56546C] hover:bg-[#F4F6FB] hover:text-[#323654]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-[#EEF1F8] flex justify-between items-center">
                    <button
                      type="button"
                      onClick={() => {
                        const cur = getCurrentMonthKey();
                        setActiveMonth(cur);
                        setPickerYear(parseMonthKey(cur).year);
                        setIsMonthPickerOpen(false);
                      }}
                      className="text-xs font-medium text-[#323654] hover:underline"
                    >
                      {isEn ? 'Current Month' : 'เดือนปัจจุบัน'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsMonthPickerOpen(false)}
                      className="text-xs text-[#636689] hover:text-[#323654]"
                    >
                      {isEn ? 'Close' : 'ปิด'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="shrink-0 flex items-center gap-2">
              <div className="lg:hidden">
                <LanguageToggle compact />
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingDebt(null);
                  setIsDebtModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#323654] hover:bg-[#262942] rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                {isEn ? 'Add Debt' : 'เพิ่มรายการหนี้'}
              </button>
            </div>
          </div>

          {/* Mobile Navigation Strip */}
          <div className="lg:hidden border-t border-[#EEF1F8] px-4 py-2 flex items-center gap-2 overflow-x-auto bg-white">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSwitchNav(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 ${
                  activeNav === item.id
                    ? 'bg-[#323654] text-white'
                    : 'text-[#636689] hover:text-[#323654]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </header>

        <main className="flex-1 max-w-[1200px] w-full mx-auto px-6 py-7 space-y-6">
          {isTabLoading ? (
            <div className="space-y-6 py-4" aria-busy="true" aria-label={isEn ? 'Loading view' : 'กำลังโหลดหน้า'}>
              <div className="flex items-center gap-3 text-sm font-medium text-[#636689]">
                <span className="w-4 h-4 border-2 border-[#CAD0E8] border-t-[#323654] rounded-full animate-spin" />
                <span>
                  {isEn ? `Loading ${activeNavLabel}...` : `กำลังโหลด${activeNavLabel}...`}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-28 bg-white border border-[#E2E7F4] rounded-2xl animate-pulse" />
                ))}
              </div>
              <div className="h-72 bg-white border border-[#E2E7F4] rounded-2xl animate-pulse" />
            </div>
          ) : (
            <>
              {activeNav === 'overview' && (
            <>
              {/* Mobile Quick Salary Bar */}
              <div className="lg:hidden bg-white border border-[#E2E7F4] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-[#636689]">
                    {isEn
                      ? `Monthly Income (Ceiling ${db.profile.debtCeilingPct}%)`
                      : `รายได้ต่อเดือน (เพดาน ${db.profile.debtCeilingPct}%)`}
                  </div>
                  <div className="font-mono-num text-base font-bold text-[#323654]">
                    {formatBaht(db.profile.monthlySalary)} {currencyUnit}
                  </div>
                </div>
                {isEditingSalary ? (
                  <form onSubmit={handleSaveSalary} className="flex gap-2">
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={salaryDraft}
                      onChange={(e) => setSalaryDraft(e.target.value)}
                      className="w-32 px-3 py-1.5 text-sm font-mono-num border border-[#CAD0E8] rounded-lg"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-[#323654] rounded-lg"
                    >
                      {isEn ? 'Save' : 'บันทึก'}
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSalaryDraft(String(db.profile.monthlySalary));
                      setIsEditingSalary(true);
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-[#323654] bg-[#F4F6FB] border border-[#DFE4F2] rounded-lg"
                  >
                    {isEn ? 'Edit Income' : 'แก้ไขเงินเดือน'}
                  </button>
                )}
              </div>

              {/* Row 1: 4-Column Banking KPI Strip */}
              <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-white border border-[#E2E7F4] rounded-2xl p-5 flex flex-col justify-between">
                  <div className="text-xs font-medium text-[#636689]">
                    {isEn ? 'Total Monthly Debt' : 'ยอดหนี้รวมเดือนนี้'}
                  </div>
                  <div className="font-mono-num text-2xl font-bold tracking-tight text-[#323654] mt-2">
                    {formatBaht(totals.totalDue, true)}{' '}
                    <span className="text-sm font-medium text-[#636689]">{currencyUnit}</span>
                  </div>
                  <div className="text-xs text-[#636689] mt-2">
                    {isEn ? `${monthlyCharges.length} bills · Ratio ` : `${monthlyCharges.length} รายการ · สัดส่วน `}
                    <span className="font-mono-num font-semibold text-[#323654]">
                      {db.profile.monthlySalary > 0 ? `${ratioStatus.ratioPct.toFixed(1)}%` : '—'}
                    </span>
                  </div>
                </div>

                <div className="bg-white border border-[#E2E7F4] rounded-2xl p-5 flex flex-col justify-between">
                  <div className="text-xs font-medium text-[#636689]">
                    {isEn ? 'Paid This Month' : 'จ่ายแล้วเดือนนี้'}
                  </div>
                  <div className="font-mono-num text-2xl font-bold tracking-tight text-emerald-700 mt-2">
                    {formatBaht(totals.totalPaid, true)}{' '}
                    <span className="text-sm font-medium text-emerald-700/70">{currencyUnit}</span>
                  </div>
                  <div className="text-xs text-[#636689] mt-2">
                    {isEn
                      ? `Paid ${monthlyCharges.filter((c) => c.isPaid).length} of ${monthlyCharges.length} (${totals.paidPct}%)`
                      : `ชำระแล้ว ${monthlyCharges.filter((c) => c.isPaid).length} จาก ${monthlyCharges.length} รายการ (${totals.paidPct}%)`}
                  </div>
                </div>

                <div className="bg-white border border-[#E2E7F4] rounded-2xl p-5 flex flex-col justify-between">
                  <div className="text-xs font-medium text-[#636689]">
                    {isEn ? 'Remaining Due' : 'คงเหลือที่ต้องจ่าย'}
                  </div>
                  <div className="font-mono-num text-2xl font-bold tracking-tight text-amber-700 mt-2">
                    {formatBaht(totals.totalUnpaid, true)}{' '}
                    <span className="text-sm font-medium text-amber-700/70">{currencyUnit}</span>
                  </div>
                  <div className="text-xs text-[#636689] mt-2">
                    {isEn
                      ? `${monthlyCharges.filter((c) => !c.isPaid).length} unpaid bills this month`
                      : `ค้างชำระ ${monthlyCharges.filter((c) => !c.isPaid).length} รายการในเดือนนี้`}
                  </div>
                </div>

                <div className="bg-white border border-[#E2E7F4] rounded-2xl p-5 flex flex-col justify-between">
                  <div className="text-xs font-medium text-[#636689]">
                    {ratioStatus.headroom >= 0
                      ? isEn
                        ? 'Remaining Headroom'
                        : 'Headroom คงเหลือ'
                      : isEn
                        ? 'Over Debt Ceiling'
                        : 'เกินเพดานที่ตั้งไว้'}
                  </div>
                  <div
                    className={`font-mono-num text-2xl font-bold tracking-tight mt-2 ${
                      ratioStatus.headroom >= 0 ? 'text-[#323654]' : 'text-red-700'
                    }`}
                  >
                    {ratioStatus.headroom >= 0
                      ? formatBaht(ratioStatus.headroom)
                      : `-${formatBaht(Math.abs(ratioStatus.headroom))}`}{' '}
                    <span className="text-sm font-medium text-[#636689]">{currencyUnit}</span>
                  </div>
                  <div className="text-xs text-[#636689] mt-2">
                    {isEn
                      ? `Ceiling ${db.profile.debtCeilingPct}% (${formatBaht(ratioStatus.ceilingAmount)} ${currencyUnit}) · ${ratioStatus.statusLabel}`
                      : `เพดาน ${db.profile.debtCeilingPct}% (${formatBaht(ratioStatus.ceilingAmount)} ${currencyUnit}) · ${ratioStatus.statusLabel}`}
                  </div>
                </div>
              </section>

              {/* Row 2: 2-Column Hero Analytics Split */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* Left 7 cols: Dedicated Interactive Debt Trajectory Chart */}
                <section className="lg:col-span-7 bg-white border border-[#E2E7F4] rounded-2xl p-6 flex flex-col">
                  <DebtTrajectoryChart
                    debts={db.debts}
                    baseMonth={activeMonth}
                    ceilingAmount={ratioStatus.ceilingAmount}
                    currentFixedTotal={totals.fixedTotal}
                    currentInstallmentTotal={totals.installmentTotal}
                  />
                </section>

                {/* Right 5 cols: Spending Mix Donut + Card Breakdown */}
                <section className="lg:col-span-5 bg-white border border-[#E2E7F4] rounded-2xl p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <div>
                        <h2 className="text-base font-semibold text-[#323654]">
                          {isEn ? 'Bills by Card & Account' : 'แยกบิลตามบัตร & บัญชี'}
                        </h2>
                        <p className="text-xs text-[#636689] mt-0.5">
                          {isEn
                            ? 'Click any slice or card row to filter bills'
                            : 'กดที่วงแหวนหรือรายการบัตรเพื่อกรองบิล'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsCardModalOpen(true)}
                        className="px-3 py-1.5 text-xs font-medium text-[#323654] bg-[#F4F6FB] border border-[#DFE4F2] rounded-lg hover:bg-[#E9EDF8] transition-colors whitespace-nowrap"
                      >
                        {isEn ? 'Manage Cards' : 'จัดการบัตร'}
                      </button>
                    </div>

                    {cardBreakdown.length === 0 ? (
                      <div className="py-10 text-center border border-dashed border-[#CAD0E8] rounded-xl">
                        <p className="text-xs text-[#636689] mb-3">
                          {isEn
                            ? 'No credit cards or accounts added yet'
                            : 'ยังไม่มีบัตรเครดิตหรือบัญชีธนาคาร'}
                        </p>
                        <button
                          type="button"
                          onClick={() => setIsCardModalOpen(true)}
                          className="px-3.5 py-2 text-xs font-semibold text-white bg-[#323654] rounded-lg"
                        >
                          {isEn ? '+ Add Card / Account' : '+ เพิ่มบัตร / บัญชี'}
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        <SpendingMixChart
                          slices={cardBreakdown}
                          totalDue={totals.totalDue}
                          selectedCardFilter={selectedCardFilter}
                          onSelectCard={setSelectedCardFilter}
                        />
                        {cardBreakdown.map((g) => {
                          const isSelected = selectedCardFilter === g.cardId;
                          const remaining = roundCurrency(g.total - g.paid);
                          const cardPaidPct = g.total > 0 ? Math.round((g.paid / g.total) * 100) : 0;
                          return (
                            <button
                              key={g.cardId}
                              type="button"
                              onClick={() =>
                                setSelectedCardFilter(isSelected ? 'all' : g.cardId)
                              }
                              className={`w-full text-left px-3.5 py-2.5 rounded-xl border transition-colors ${
                                isSelected
                                  ? 'border-[#323654] bg-[#F4F6FB]'
                                  : 'border-[#EEF1F8] bg-white hover:bg-[#F4F6FB]/70'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className="w-8 h-8 rounded-lg bg-[#F4F6FB] border border-[#DFE4F2] flex items-center justify-center shrink-0">
                                    <CreditCard className="w-4 h-4 text-[#323654]" />
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-sm font-semibold text-[#323654] truncate">
                                      {g.name}
                                    </div>
                                    <div className="text-[11px] text-[#636689]">
                                      {isEn
                                        ? `${g.count} items · Due Day ${g.dueDay}`
                                        : `${g.count} รายการ · ครบกำหนดวันที่ ${g.dueDay}`}
                                    </div>
                                  </div>
                                </div>
                                <div className="text-right shrink-0">
                                  <div className="font-mono-num text-sm font-bold text-[#323654]">
                                    {formatBaht(g.total, true)} {currencyUnit}
                                  </div>
                                  <div className="text-[11px] text-[#636689]">
                                    {g.total === 0
                                      ? isEn
                                        ? 'No balance'
                                        : 'ไม่มียอด'
                                      : remaining === 0
                                        ? isEn
                                          ? 'Paid in full'
                                          : 'ชำระครบแล้ว'
                                        : isEn
                                          ? `Due ${formatBaht(remaining)} ${currencyUnit}`
                                          : `ค้าง ${formatBaht(remaining)} ${currencyUnit}`}
                                  </div>
                                </div>
                              </div>
                              {g.total > 0 && (
                                <div className="mt-2 h-1 w-full bg-[#EEF1F8] rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-[#323654] rounded-full transition-all duration-300"
                                    style={{ width: `${cardPaidPct}%` }}
                                  />
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {selectedCardFilter !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setSelectedCardFilter('all')}
                      className="mt-3 text-xs font-medium text-[#323654] hover:underline self-start"
                    >
                      {isEn ? 'Clear card filter (Show all)' : 'ล้างตัวกรองบัตร (แสดงทั้งหมด)'}
                    </button>
                  )}
                </section>
              </div>

              {/* Row 3: Monthly Bills Ledger Table */}
              <section className="bg-white border border-[#E2E7F4] rounded-2xl p-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#EEF1F8]">
                  <div>
                    <h2 className="text-base font-semibold text-[#323654]">
                      {isEn
                        ? `Monthly Bills Due — ${formatThaiMonthFull(activeMonth, lang)}`
                        : `รายการที่ต้องชำระประจำเดือน ${formatThaiMonthFull(activeMonth, lang)}`}
                    </h2>
                    <p className="text-xs text-[#636689] mt-0.5">
                      {isEn
                        ? 'Principal and interest breakdown per installment with one-click payment logging'
                        : 'แสดงยอดเงินต้นและดอกเบี้ยรายงวด พร้อมปุ่มติ๊กจ่ายแล้ว (บันทึกลง Payment_Logs)'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-[#636689] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={isEn ? 'Search item or card...' : 'ค้นหารายการหรือบัตร...'}
                        className="pl-8 pr-3 py-1.5 text-xs border border-[#DFE4F2] rounded-xl focus:outline-none focus:border-[#323654] w-44 bg-[#F4F6FB]/60"
                      />
                    </div>

                    <div className="inline-flex items-center gap-1 p-1 bg-[#F4F6FB] border border-[#DFE4F2] rounded-xl">
                      {(
                        [
                          { id: 'all', label: isEn ? 'All' : 'ทั้งหมด' },
                          { id: 'fixed', label: isEn ? 'Fixed' : 'Fix รายเดือน' },
                          { id: 'installment', label: isEn ? 'Installment' : 'ผ่อนชำระ' },
                          { id: 'unpaid', label: isEn ? 'Unpaid' : 'ค้างจ่าย' },
                          { id: 'paid', label: isEn ? 'Paid' : 'จ่ายแล้ว' },
                        ] as const
                      ).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setBillFilter(f.id)}
                          className={`px-2.5 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                            billFilter === f.id
                              ? 'bg-white text-[#323654] shadow-sm'
                              : 'text-[#636689] hover:text-[#323654]'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {filteredCharges.length === 0 ? (
                  <div className="py-12 text-center">
                    <p className="text-sm font-medium text-[#323654]">
                      {monthlyCharges.length === 0
                        ? isEn
                          ? `No debt bills scheduled for ${formatThaiMonthShort(activeMonth, lang)}`
                          : `ยังไม่มีรายการหนี้สำหรับเดือน ${formatThaiMonthShort(activeMonth, lang)}`
                        : isEn
                          ? 'No matching bills found'
                          : 'ไม่พบรายการที่ตรงกับตัวกรอง'}
                    </p>
                    <p className="text-xs text-[#636689] mt-1 mb-5">
                      {isEn
                        ? 'Add a fixed monthly bill or installment plan to start calculating'
                        : 'เพิ่มรายการ Fix หนี้รายเดือน หรือหนี้ผ่อนชำระเพื่อเริ่มต้นคำนวณ'}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingDebt(null);
                        setIsDebtModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#323654] hover:bg-[#262942] rounded-xl"
                    >
                      <Plus className="w-4 h-4" />
                      {isEn ? 'Add New Debt' : 'เพิ่มรายการหนี้ใหม่'}
                    </button>
                  </div>
                ) : (
                  <div className="overflow-x-auto mt-2">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#DFE4F2] text-xs text-[#636689] font-medium">
                          <th className="py-3 pr-4">{isEn ? 'Item / Details' : 'รายการ / รายละเอียด'}</th>
                          <th className="py-3 px-4">{isEn ? 'Card / Account' : 'บัตร / ช่องทาง'}</th>
                          <th className="py-3 px-4 text-right">{isEn ? 'Term' : 'งวดที่'}</th>
                          <th className="py-3 px-4 text-right">
                            {isEn ? 'Principal + Interest' : 'เงินต้น + ดอกเบี้ย'}
                          </th>
                          <th className="py-3 px-4 text-right">
                            {isEn ? 'Monthly Due' : 'ยอดจ่ายเดือนนี้'}
                          </th>
                          <th className="py-3 pl-4 text-right">
                            {isEn ? 'Status / Actions' : 'สถานะ / จัดการ'}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EEF1F8] text-sm">
                        {filteredCharges.map((ch) => (
                          <tr
                            key={ch.debt.debtId}
                            className={`transition-colors ${
                              ch.isPaid ? 'bg-[#F4F6FB]/50' : 'hover:bg-[#F4F6FB]/70'
                            }`}
                          >
                            <td className="py-4 pr-4">
                              <div className="font-medium text-[#323654]">{ch.debt.title}</div>
                              <div className="text-xs text-[#636689] mt-0.5">
                                {ch.debt.category === 'fixed'
                                  ? isEn
                                    ? 'Fixed Monthly'
                                    : 'Fix รายเดือน'
                                  : isEn
                                    ? `Installment · ${getInterestTypeLabel(ch.debt.interestType, lang)}${
                                        ch.debt.annualInterestRate > 0
                                          ? ` (${ch.debt.annualInterestRate}%/yr)`
                                          : ''
                                      }`
                                    : `ผ่อนชำระ · ${getInterestTypeLabel(ch.debt.interestType, lang)}${
                                        ch.debt.annualInterestRate > 0
                                          ? ` (${ch.debt.annualInterestRate}%/ปี)`
                                          : ''
                                      }`}
                                {ch.payoffMonth && (
                                  <>
                                    <span className="mx-1.5">·</span>
                                    <span>
                                      {isEn
                                        ? `Ends ${formatThaiMonthShort(ch.payoffMonth, lang)}`
                                        : `หมดผ่อน ${formatThaiMonthShort(ch.payoffMonth, lang)}`}
                                    </span>
                                  </>
                                )}
                              </div>
                            </td>
                            <td className="py-4 px-4 text-xs font-medium text-[#56546C] whitespace-nowrap">
                              {ch.card?.name || (isEn ? 'Unassigned' : 'ไม่ระบุ')}
                            </td>
                            <td className="py-4 px-4 text-right font-mono-num text-xs text-[#56546C] whitespace-nowrap">
                              {ch.debt.category === 'fixed'
                                ? isEn
                                  ? 'Recurring'
                                  : 'ประจำ'
                                : `${ch.installmentNumber}/${ch.debt.totalInstallments}`}
                            </td>
                            <td className="py-4 px-4 text-right font-mono-num text-xs text-[#636689] whitespace-nowrap">
                              {formatBaht(ch.principalPart)} +{' '}
                              <span className={ch.interestPart > 0 ? 'text-amber-700' : ''}>
                                {formatBaht(ch.interestPart)}
                              </span>
                            </td>
                            <td className="py-4 px-4 text-right font-mono-num font-semibold text-[#323654] whitespace-nowrap">
                              {formatBaht(ch.monthlyPayment, true)} {currencyUnit}
                            </td>
                            <td className="py-4 pl-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleTogglePaid(ch)}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                                    ch.isPaid
                                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                                      : 'bg-white text-[#323654] border-[#CAD0E8] hover:bg-[#F4F6FB]'
                                  }`}
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  {ch.isPaid
                                    ? isEn
                                      ? 'Paid'
                                      : 'จ่ายแล้ว'
                                    : isEn
                                      ? 'Mark Paid'
                                      : 'ติ๊กจ่ายแล้ว'}
                                </button>
                                {ch.debt.category === 'installment' && (
                                  <button
                                    type="button"
                                    onClick={() => setInspectingDebt(ch.debt)}
                                    className="px-2.5 py-1.5 text-xs font-medium text-[#636689] hover:text-[#323654] transition-colors"
                                  >
                                    {isEn ? 'Schedule' : 'ตารางงวด'}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingDebt(ch.debt);
                                    setIsDebtModalOpen(true);
                                  }}
                                  className="p-1.5 text-[#636689] hover:text-[#323654] transition-colors"
                                  aria-label={isEn ? `Edit ${ch.debt.title}` : `แก้ไข ${ch.debt.title}`}
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteDebt(ch.debt)}
                                  className="p-1.5 text-[#636689] hover:text-red-600 transition-colors"
                                  aria-label={isEn ? `Delete ${ch.debt.title}` : `ลบ ${ch.debt.title}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* Row 4: Headroom Gauge & Debt-Free Timeline */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <div className="lg:col-span-7">
                  <HeadroomGauge
                    monthlySalary={db.profile.monthlySalary}
                    currentDebt={totals.totalDue}
                    fixedTotal={totals.fixedTotal}
                    installmentTotal={totals.installmentTotal}
                    ceilingPct={db.profile.debtCeilingPct}
                    onCeilingChange={handleCeilingChange}
                  />
                </div>
                <div className="lg:col-span-5">
                  <DebtFreeTimeline debts={db.debts} baseMonth={activeMonth} />
                </div>
              </div>
            </>
          )}

          {/* DEBTS VIEW */}
          {activeNav === 'debts' && (
            <section className="bg-white border border-[#E2E7F4] rounded-2xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#EEF1F8]">
                <div>
                  <h1 className="text-lg font-semibold text-[#323654]">
                    {isEn
                      ? `All Recorded Debts (${db.debts.length})`
                      : `รายการหนี้ทั้งหมดในระบบ (${db.debts.length})`}
                  </h1>
                  <p className="text-xs text-[#636689] mt-0.5">
                    {isEn
                      ? 'Manage fixed monthly bills and installment plans with full amortization schedules'
                      : 'จัดการทั้ง Fix หนี้รายเดือน และหนี้ผ่อนชำระ พร้อมดูตารางเงินต้น/ดอกเบี้ย'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingDebt(null);
                    setIsDebtModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#323654] hover:bg-[#262942] rounded-xl"
                >
                  <Plus className="w-4 h-4" />
                  {isEn ? 'Add New Debt' : 'เพิ่มรายการหนี้ใหม่'}
                </button>
              </div>

              {db.debts.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-sm font-medium text-[#323654]">
                    {isEn ? 'No debt items recorded yet' : 'ยังไม่มีรายการหนี้ที่บันทึกไว้'}
                  </p>
                  <p className="text-xs text-[#636689] mt-1">
                    {isEn
                      ? 'Click "+ Add New Debt" to begin planning'
                      : 'กด "+ เพิ่มรายการหนี้ใหม่" เพื่อเริ่มต้นวางแผน'}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto mt-4">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#DFE4F2] text-xs text-[#636689] font-medium">
                        <th className="py-2.5 pr-4">{isEn ? 'Item Name' : 'ชื่อรายการ'}</th>
                        <th className="py-2.5 px-4">{isEn ? 'Type / Interest' : 'ประเภท / ดอกเบี้ย'}</th>
                        <th className="py-2.5 px-4">{isEn ? 'Channel' : 'ช่องทาง'}</th>
                        <th className="py-2.5 px-4 text-right">
                          {isEn ? 'Principal / Monthly' : 'เงินต้น / รายเดือน'}
                        </th>
                        <th className="py-2.5 px-4 text-right">
                          {isEn ? 'Total Interest' : 'ดอกเบี้ยรวม'}
                        </th>
                        <th className="py-2.5 px-4">{isEn ? 'Start – Payoff' : 'เริ่ม – คาดว่าหมด'}</th>
                        <th className="py-2.5 pl-4 text-right">{isEn ? 'Actions' : 'จัดการ'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EEF1F8] text-sm">
                      {db.debts.map((debt) => {
                        const card = db.cards.find((c) => c.cardId === debt.cardId);
                        const payoff = getPayoffMonth(debt);
                        const totalInt = getDebtTotalInterest(debt);
                        return (
                          <tr key={debt.debtId} className="hover:bg-[#F4F6FB]/70">
                            <td className="py-3.5 pr-4 font-medium text-[#323654]">{debt.title}</td>
                            <td className="py-3.5 px-4 text-xs text-[#56546C]">
                              {debt.category === 'fixed'
                                ? isEn
                                  ? 'Fixed Monthly'
                                  : 'Fix รายเดือน'
                                : isEn
                                  ? `${getInterestTypeLabel(debt.interestType, lang)} (${debt.totalInstallments} terms)`
                                  : `${getInterestTypeLabel(debt.interestType, lang)} (${debt.totalInstallments} งวด)`}
                            </td>
                            <td className="py-3.5 px-4 text-xs text-[#56546C]">
                              {card?.name || (isEn ? 'Unassigned' : 'ไม่ระบุ')}
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono-num font-semibold text-[#323654]">
                              {formatBaht(
                                debt.category === 'fixed'
                                  ? debt.monthlyFixedAmount
                                  : debt.principalAmount
                              )}{' '}
                              {currencyUnit}
                            </td>
                            <td className="py-3.5 px-4 text-right font-mono-num text-xs text-amber-700">
                              {formatBaht(totalInt, true)} {currencyUnit}
                            </td>
                            <td className="py-3.5 px-4 text-xs text-[#636689]">
                              {formatThaiMonthShort(debt.startMonth, lang)}
                              {payoff
                                ? ` – ${formatThaiMonthShort(payoff, lang)}`
                                : isEn
                                  ? ' (Ongoing)'
                                  : ' (ต่อเนื่อง)'}
                            </td>
                            <td className="py-3.5 pl-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                {debt.category === 'installment' && (
                                  <button
                                    type="button"
                                    onClick={() => setInspectingDebt(debt)}
                                    className="text-xs font-medium text-[#323654] hover:underline"
                                  >
                                    {isEn ? 'Schedule' : 'ตารางงวด'}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingDebt(debt);
                                    setIsDebtModalOpen(true);
                                  }}
                                  className="p-1.5 text-[#636689] hover:text-[#323654]"
                                  aria-label={isEn ? `Edit ${debt.title}` : `แก้ไข ${debt.title}`}
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteDebt(debt)}
                                  className="p-1.5 text-[#636689] hover:text-red-600"
                                  aria-label={isEn ? `Delete ${debt.title}` : `ลบ ${debt.title}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* CARDS VIEW */}
          {activeNav === 'cards' && (
            <section className="bg-white border border-[#E2E7F4] rounded-2xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#EEF1F8]">
                <div>
                  <h1 className="text-lg font-semibold text-[#323654]">
                    {isEn
                      ? `Credit Cards & Payment Accounts (${db.cards.length})`
                      : `บัตรเครดิตและบัญชีตัดชำระ (${db.cards.length})`}
                  </h1>
                  <p className="text-xs text-[#636689] mt-0.5">
                    {isEn
                      ? 'Inspect total monthly spend per card and manage billing cycles'
                      : 'ดูยอดรวมต่อบัตรและจัดการรอบตัดบิลของแต่ละช่องทาง'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCardModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#323654] hover:bg-[#262942] rounded-xl"
                >
                  <Plus className="w-4 h-4" />
                  {isEn ? 'Add / Manage Cards' : 'เพิ่ม / จัดการบัตร'}
                </button>
              </div>

              {db.cards.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-sm font-medium text-[#323654]">
                    {isEn ? 'No cards or accounts yet' : 'ยังไม่มีข้อมูลบัตรหรือบัญชี'}
                  </p>
                  <p className="text-xs text-[#636689] mt-1 mb-4">
                    {isEn
                      ? 'Add credit cards (e.g. KBank, SCB, KTC, Citibank) or bank accounts to start'
                      : 'เพิ่มบัตรเครดิต (เช่น KBank, SCB, KTC, Citibank) หรือบัญชีธนาคารเพื่อใช้งาน'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsCardModalOpen(true)}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#323654] rounded-xl"
                  >
                    {isEn ? '+ Add Card / Account' : '+ เพิ่มบัตร / บัญชี'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-5">
                  {db.cards.map((card) => {
                    const activeForCard = monthlyCharges.filter(
                      (c) => c.card?.cardId === card.cardId
                    );
                    const sum = activeForCard.reduce((s, c) => s + c.monthlyPayment, 0);
                    return (
                      <div
                        key={card.cardId}
                        className="border border-[#E2E7F4] rounded-2xl p-5 flex flex-col justify-between bg-[#F4F6FB]/50"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-base font-bold text-[#323654]">{card.name}</span>
                            <span className="text-xs text-[#636689]">
                              {card.type === 'credit_card'
                                ? isEn
                                  ? 'Credit Card'
                                  : 'บัตรเครดิต'
                                : card.type === 'bank_account'
                                  ? isEn
                                    ? 'Bank Account'
                                    : 'บัญชีธนาคาร'
                                  : isEn
                                    ? 'Cash'
                                    : 'เงินสด'}
                            </span>
                          </div>
                          <p className="text-xs text-[#636689] mt-1.5">
                            {isEn
                              ? `Billing Day ${card.billingDay} · Due Day ${card.dueDay}`
                              : `ตัดรอบวันที่ ${card.billingDay} · ครบกำหนดวันที่ ${card.dueDay}`}
                          </p>
                        </div>

                        <div className="mt-5 pt-4 border-t border-[#DFE4F2] flex items-baseline justify-between">
                          <span className="text-xs text-[#636689]">
                            {isEn
                              ? `${formatThaiMonthShort(activeMonth, lang)} (${activeForCard.length} items)`
                              : `ยอดเดือน ${formatThaiMonthShort(activeMonth, lang)} (${activeForCard.length} รายการ)`}
                          </span>
                          <span className="font-mono-num text-lg font-bold text-[#323654]">
                            {formatBaht(sum, true)} {currencyUnit}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* TABLES & LOGS VIEW */}
          {activeNav === 'sheets' && (
            <SheetsInspectorView
              db={db}
              onDeleteLog={handleDeleteLog}
              onResetSample={handleResetSample}
              onClearAll={handleClearAll}
            />
          )}
            </>
          )}
        </main>
      </div>

      {/* Modals */}
      <DebtFormModal
        open={isDebtModalOpen}
        userId={db.profile.userId}
        activeMonth={activeMonth}
        cards={db.cards}
        editingDebt={editingDebt}
        onOpenCardManager={() => setIsCardModalOpen(true)}
        onSubmit={handleSaveDebt}
        onClose={() => {
          setIsDebtModalOpen(false);
          setEditingDebt(null);
        }}
      />
      <CardManagerModal
        open={isCardModalOpen}
        userId={db.profile.userId}
        cards={db.cards}
        onSaveCards={handleSaveCards}
        onClose={() => setIsCardModalOpen(false)}
      />
      <AmortizationModal
        debt={inspectingDebt}
        onClose={() => setInspectingDebt(null)}
      />
      <ConfirmDialog
        open={Boolean(pendingConfirm)}
        title={pendingConfirm?.title || ''}
        description={pendingConfirm?.description || ''}
        confirmLabel={pendingConfirm?.confirmLabel}
        tone={pendingConfirm?.tone}
        onConfirm={() => {
          pendingConfirm?.execute();
          setPendingConfirm(null);
        }}
        onCancel={() => setPendingConfirm(null)}
      />
    </div>
  );
}
