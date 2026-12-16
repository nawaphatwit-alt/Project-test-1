import {
  AmortizationRow,
  DebtItem,
  MonthlyDebtCharge,
  PaymentCard,
  PaymentLog,
  TimelineMilestone,
} from '../types/debt';

const THAI_SHORT_MONTHS = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

const THAI_FULL_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

const EN_SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const EN_FULL_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export type MonthLocale = 'th' | 'en';

export function getCurrentMonthKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function parseMonthKey(monthKey: string): { year: number; month: number } {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr) || new Date().getFullYear();
  const month = Number(mStr) || 1;
  return { year, month };
}

export function addMonths(monthKey: string, delta: number): string {
  const { year, month } = parseMonthKey(monthKey);
  const totalMonths = year * 12 + (month - 1) + delta;
  const newYear = Math.floor(totalMonths / 12);
  const newMonth = ((totalMonths % 12) + 12) % 12 + 1;
  return `${newYear}-${String(newMonth).padStart(2, '0')}`;
}

export function monthDiff(fromMonth: string, toMonth: string): number {
  const a = parseMonthKey(fromMonth);
  const b = parseMonthKey(toMonth);
  return (b.year - a.year) * 12 + (b.month - a.month);
}

export function formatThaiMonthShort(monthKey: string, lang: MonthLocale = 'th'): string {
  const { year, month } = parseMonthKey(monthKey);
  const mIdx = Math.max(0, Math.min(11, month - 1));
  const labels = lang === 'en' ? EN_SHORT_MONTHS : THAI_SHORT_MONTHS;
  return `${labels[mIdx]} ${year}`;
}

export function formatThaiMonthFull(monthKey: string, lang: MonthLocale = 'th'): string {
  const { year, month } = parseMonthKey(monthKey);
  const mIdx = Math.max(0, Math.min(11, month - 1));
  const labels = lang === 'en' ? EN_FULL_MONTHS : THAI_FULL_MONTHS;
  return `${labels[mIdx]} ${year}`;
}

export function formatBaht(amount: number, showDecimals = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(Math.round(showDecimals ? safe * 100 : safe) / (showDecimals ? 100 : 1));
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function buildAmortizationSchedule(debt: DebtItem): AmortizationRow[] {
  if (debt.category === 'fixed') {
    return [
      {
        installment: 1,
        month: debt.startMonth,
        payment: roundCurrency(debt.monthlyFixedAmount),
        principal: roundCurrency(debt.monthlyFixedAmount),
        interest: 0,
        accumulatedInterest: 0,
        remainingBalance: 0,
      },
    ];
  }

  const principal = Math.max(0, debt.principalAmount);
  const n = Math.max(1, Math.round(debt.totalInstallments));
  const annualRate = Math.max(0, debt.annualInterestRate);
  const rows: AmortizationRow[] = [];

  if (debt.interestType === 'zero' || annualRate === 0) {
    const basePrincipal = roundCurrency(principal / n);
    let remaining = principal;
    for (let i = 1; i <= n; i++) {
      const payment = i === n ? roundCurrency(remaining) : basePrincipal;
      remaining = Math.max(0, roundCurrency(remaining - payment));
      rows.push({
        installment: i,
        month: addMonths(debt.startMonth, i - 1),
        payment,
        principal: payment,
        interest: 0,
        accumulatedInterest: 0,
        remainingBalance: remaining,
      });
    }
    return rows;
  }

  if (debt.interestType === 'flat') {
    const totalInterest = roundCurrency(principal * (annualRate / 100) * (n / 12));
    const basePrincipal = roundCurrency(principal / n);
    const baseInterest = roundCurrency(totalInterest / n);
    let remaining = principal;
    let accInterest = 0;

    for (let i = 1; i <= n; i++) {
      const prinPart = i === n ? roundCurrency(remaining) : basePrincipal;
      const intPart =
        i === n ? roundCurrency(Math.max(0, totalInterest - accInterest)) : baseInterest;
      accInterest = roundCurrency(accInterest + intPart);
      remaining = Math.max(0, roundCurrency(remaining - prinPart));
      rows.push({
        installment: i,
        month: addMonths(debt.startMonth, i - 1),
        payment: roundCurrency(prinPart + intPart),
        principal: prinPart,
        interest: intPart,
        accumulatedInterest: accInterest,
        remainingBalance: remaining,
      });
    }
    return rows;
  }

  // Reducing rate (Effective Interest Rate / PMT)
  const monthlyRate = annualRate / 100 / 12;
  const factor = Math.pow(1 + monthlyRate, n);
  const pmt = roundCurrency((principal * (monthlyRate * factor)) / (factor - 1));
  let remaining = principal;
  let accInterest = 0;

  for (let i = 1; i <= n; i++) {
    const interest = roundCurrency(remaining * monthlyRate);
    let prinPart = roundCurrency(pmt - interest);
    let payment = pmt;

    if (i === n || prinPart >= remaining) {
      prinPart = roundCurrency(remaining);
      payment = roundCurrency(prinPart + interest);
    }

    accInterest = roundCurrency(accInterest + interest);
    remaining = Math.max(0, roundCurrency(remaining - prinPart));

    rows.push({
      installment: i,
      month: addMonths(debt.startMonth, i - 1),
      payment,
      principal: prinPart,
      interest,
      accumulatedInterest: accInterest,
      remainingBalance: remaining,
    });
  }

  return rows;
}

export function getDebtTotalInterest(debt: DebtItem): number {
  const schedule = buildAmortizationSchedule(debt);
  return schedule.length > 0 ? schedule[schedule.length - 1].accumulatedInterest : 0;
}

export function getPayoffMonth(debt: DebtItem): string | null {
  if (debt.category === 'fixed') return null;
  const n = Math.max(1, Math.round(debt.totalInstallments));
  return addMonths(debt.startMonth, n - 1);
}

export function calculateMonthlyCharges(
  debts: DebtItem[],
  cards: PaymentCard[],
  paymentLogs: PaymentLog[],
  billingMonth: string
): MonthlyDebtCharge[] {
  const cardMap = new Map(cards.map((c) => [c.cardId, c]));
  const logMap = new Map(
    paymentLogs
      .filter((log) => log.billingMonth === billingMonth)
      .map((log) => [log.debtId, log])
  );

  const charges: MonthlyDebtCharge[] = [];

  for (const debt of debts) {
    if (debt.status === 'completed') continue;

    if (debt.category === 'fixed') {
      // Fixed recurring bills apply from startMonth onward
      if (monthDiff(debt.startMonth, billingMonth) < 0) continue;
      const log = logMap.get(debt.debtId);
      charges.push({
        debt,
        card: cardMap.get(debt.cardId),
        billingMonth,
        installmentNumber: 1,
        monthlyPayment: roundCurrency(debt.monthlyFixedAmount),
        principalPart: roundCurrency(debt.monthlyFixedAmount),
        interestPart: 0,
        accumulatedInterest: 0,
        remainingPrincipalAfter: 0,
        totalPayableRemaining: roundCurrency(debt.monthlyFixedAmount),
        payoffMonth: null,
        isPaid: Boolean(log),
        paymentLog: log,
      });
      continue;
    }

    // Installment debt
    const installmentIndex = monthDiff(debt.startMonth, billingMonth) + 1;
    if (installmentIndex < 1 || installmentIndex > debt.totalInstallments) {
      continue;
    }

    const schedule = buildAmortizationSchedule(debt);
    const row = schedule[installmentIndex - 1];
    if (!row) continue;

    const totalRemaining = schedule
      .slice(installmentIndex - 1)
      .reduce((sum, item) => sum + item.payment, 0);

    const log = logMap.get(debt.debtId);

    charges.push({
      debt,
      card: cardMap.get(debt.cardId),
      billingMonth,
      installmentNumber: installmentIndex,
      monthlyPayment: row.payment,
      principalPart: row.principal,
      interestPart: row.interest,
      accumulatedInterest: row.accumulatedInterest,
      remainingPrincipalAfter: row.remainingBalance,
      totalPayableRemaining: roundCurrency(totalRemaining),
      payoffMonth: getPayoffMonth(debt),
      isPaid: Boolean(log),
      paymentLog: log,
    });
  }

  // Sort unpaid first, then by highest payment
  return charges.sort((a, b) => {
    if (a.isPaid !== b.isPaid) return a.isPaid ? 1 : -1;
    return b.monthlyPayment - a.monthlyPayment;
  });
}

export function buildDebtFreeTimeline(
  debts: DebtItem[],
  baseMonth: string,
  lang: MonthLocale = 'th'
): {
  milestones: TimelineMilestone[];
  finalDebtFreeMonth: string | null;
  monthlyProjection: { month: string; installmentTotal: number; fixedTotal: number; total: number }[];
} {
  const activeDebts = debts.filter((d) => d.status !== 'completed');
  const installmentDebts = activeDebts.filter((d) => d.category === 'installment');
  const fixedDebts = activeDebts.filter((d) => d.category === 'fixed');

  if (installmentDebts.length === 0) {
    return {
      milestones: [],
      finalDebtFreeMonth: null,
      monthlyProjection: [],
    };
  }

  let maxHorizon = 0;
  for (const debt of installmentDebts) {
    const payoff = getPayoffMonth(debt);
    if (payoff) {
      const diff = monthDiff(baseMonth, payoff);
      if (diff > maxHorizon) maxHorizon = diff;
    }
  }

  maxHorizon = Math.min(Math.max(maxHorizon, 0), 60);

  const schedules = new Map<string, AmortizationRow[]>();
  for (const debt of installmentDebts) {
    schedules.set(debt.debtId, buildAmortizationSchedule(debt));
  }

  const fixedBaseTotal = fixedDebts.reduce((sum, d) => sum + d.monthlyFixedAmount, 0);
  const monthlyProjection: {
    month: string;
    installmentTotal: number;
    fixedTotal: number;
    total: number;
  }[] = [];
  const milestones: TimelineMilestone[] = [];

  let finalDebtFreeMonth: string | null = null;

  for (let offset = 0; offset <= maxHorizon + 1; offset++) {
    const m = addMonths(baseMonth, offset);
    let instTotal = 0;
    const completedHere: { debtId: string; title: string }[] = [];

    for (const debt of installmentDebts) {
      const idx = monthDiff(debt.startMonth, m) + 1;
      const sched = schedules.get(debt.debtId) || [];
      if (idx >= 1 && idx <= debt.totalInstallments && sched[idx - 1]) {
        instTotal += sched[idx - 1].payment;
      }
      // Month right after the last installment = finished! Or show payoff on the last installment month
      const payoff = getPayoffMonth(debt);
      if (payoff === m) {
        completedHere.push({ debtId: debt.debtId, title: debt.title });
      }
    }

    instTotal = roundCurrency(instTotal);
    const fixedTotal = roundCurrency(fixedBaseTotal);

    if (offset <= maxHorizon) {
      monthlyProjection.push({
        month: m,
        installmentTotal: instTotal,
        fixedTotal,
        total: roundCurrency(instTotal + fixedTotal),
      });
    }

    if (completedHere.length > 0) {
      // Calculate installment load AFTER this month finishes
      const nextMonth = addMonths(m, 1);
      let afterInstallmentTotal = 0;
      for (const debt of installmentDebts) {
        const idx = monthDiff(debt.startMonth, nextMonth) + 1;
        const sched = schedules.get(debt.debtId) || [];
        if (idx >= 1 && idx <= debt.totalInstallments && sched[idx - 1]) {
          afterInstallmentTotal += sched[idx - 1].payment;
        }
      }
      afterInstallmentTotal = roundCurrency(afterInstallmentTotal);
      const isZero = afterInstallmentTotal === 0;
      if (isZero) {
        finalDebtFreeMonth = m;
      }

      milestones.push({
        month: m,
        label: completedHere
          .map((c) => (lang === 'en' ? `Paid off ${c.title}` : `หมดผ่อน ${c.title}`))
          .join(' · '),
        completedDebts: completedHere,
        remainingInstallmentTotal: afterInstallmentTotal,
        remainingFixedTotal: fixedTotal,
        isDebtFreeInstallments: isZero,
      });
    }
  }

  return {
    milestones,
    finalDebtFreeMonth,
    monthlyProjection,
  };
}

export function getInterestTypeLabel(
  type: DebtItem['interestType'],
  lang: MonthLocale = 'th'
): string {
  switch (type) {
    case 'zero':
      return lang === 'en' ? '0% Installment' : '0% หารงวด';
    case 'reducing':
      return lang === 'en' ? 'Reducing Balance' : 'ลดต้นลดดอก';
    case 'flat':
      return lang === 'en' ? 'Flat Rate' : 'ดอกเบี้ยคงที่';
  }
}

export function getDebtRatioStatus(
  debtAmount: number,
  salary: number,
  ceilingPct: number,
  lang: MonthLocale = 'th'
): {
  ratioPct: number;
  ceilingAmount: number;
  headroom: number;
  statusKey: 'safe' | 'standard' | 'tight' | 'over';
  statusLabel: string;
} {
  const safeSalary = Math.max(0, salary);
  const ceilingAmount = roundCurrency(safeSalary * (ceilingPct / 100));
  const headroom = roundCurrency(ceilingAmount - debtAmount);
  const ratioPct = safeSalary > 0 ? roundCurrency((debtAmount / safeSalary) * 100) : 0;

  if (safeSalary === 0) {
    return {
      ratioPct: 0,
      ceilingAmount: 0,
      headroom: 0,
      statusKey: 'standard',
      statusLabel: lang === 'en' ? 'Salary not set' : 'ยังไม่ได้ตั้งเงินเดือน',
    };
  }

  if (debtAmount > ceilingAmount) {
    return {
      ratioPct,
      ceilingAmount,
      headroom,
      statusKey: 'over',
      statusLabel: lang === 'en' ? 'Over Ceiling' : 'เกินเพดานที่กำหนด',
    };
  }
  if (ratioPct <= 30) {
    return {
      ratioPct,
      ceilingAmount,
      headroom,
      statusKey: 'safe',
      statusLabel: lang === 'en' ? 'Safe' : 'ปลอดภัย',
    };
  }
  if (ratioPct <= ceilingPct * 0.85) {
    return {
      ratioPct,
      ceilingAmount,
      headroom,
      statusKey: 'standard',
      statusLabel: lang === 'en' ? 'Standard' : 'มาตรฐาน',
    };
  }
  return {
    ratioPct,
    ceilingAmount,
    headroom,
    statusKey: 'tight',
    statusLabel: lang === 'en' ? 'Near Ceiling' : 'ใกล้เต็มเพดาน',
  };
}
