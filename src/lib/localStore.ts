import { addMonths, getCurrentMonthKey } from './calculations';
import {
  DebtItem,
  PaymentCard,
  PaymentLog,
  UserProfile,
} from '../types/debt';

export interface LocalDatabaseState {
  profile: UserProfile;
  cards: PaymentCard[];
  debts: DebtItem[];
  paymentLogs: PaymentLog[];
}

const STORAGE_KEY = 'leadbank_monthly_debt_db_v1';

export function createSeedData(): LocalDatabaseState {
  const currentMonth = getCurrentMonthKey();
  const now = new Date().toISOString();
  const userId = 'local_user';

  const profile: UserProfile = {
    userId,
    email: 'personal@ledger.local',
    displayName: 'บัญชีการเงินส่วนตัว',
    monthlySalary: 30000,
    debtCeilingPct: 40,
    updatedAt: now,
  };

  const cards: PaymentCard[] = [
    {
      cardId: 'card_kbank',
      userId,
      name: 'KBank',
      provider: 'กสิกรไทย (KBank)',
      type: 'credit_card',
      billingDay: 15,
      dueDay: 5,
      colorKey: 'emerald',
    },
    {
      cardId: 'card_scb',
      userId,
      name: 'SCB',
      provider: 'ไทยพาณิชย์ (SCB)',
      type: 'credit_card',
      billingDay: 20,
      dueDay: 10,
      colorKey: 'purple',
    },
    {
      cardId: 'card_ktc',
      userId,
      name: 'KTC',
      provider: 'บัตรเครดิต KTC',
      type: 'credit_card',
      billingDay: 25,
      dueDay: 12,
      colorKey: 'rose',
    },
    {
      cardId: 'card_cash',
      userId,
      name: 'เงินสด/บัญชี',
      provider: 'บัญชีธนาคารหลัก',
      type: 'bank_account',
      billingDay: 1,
      dueDay: 28,
      colorKey: 'slate',
    },
  ];

  const debts: DebtItem[] = [
    {
      debtId: 'debt_yt',
      userId,
      category: 'fixed',
      title: 'YouTube Premium',
      cardId: 'card_kbank',
      interestType: 'zero',
      principalAmount: 0,
      annualInterestRate: 0,
      totalInstallments: 1,
      currentInstallment: 1,
      monthlyFixedAmount: 159,
      startMonth: addMonths(currentMonth, -3),
      status: 'active',
      createdAt: now,
    },
    {
      debtId: 'debt_ai',
      userId,
      category: 'fixed',
      title: 'AI Services',
      cardId: 'card_kbank',
      interestType: 'zero',
      principalAmount: 0,
      annualInterestRate: 0,
      totalInstallments: 1,
      currentInstallment: 1,
      monthlyFixedAmount: 700,
      startMonth: addMonths(currentMonth, -2),
      status: 'active',
      createdAt: now,
    },
    {
      debtId: 'debt_net',
      userId,
      category: 'fixed',
      title: 'ค่าเน็ตบ้านไฟเบอร์',
      cardId: 'card_cash',
      interestType: 'zero',
      principalAmount: 0,
      annualInterestRate: 0,
      totalInstallments: 1,
      currentInstallment: 1,
      monthlyFixedAmount: 699,
      startMonth: addMonths(currentMonth, -6),
      status: 'active',
      createdAt: now,
    },
    {
      debtId: 'debt_ins',
      userId,
      category: 'fixed',
      title: 'ประกันสุขภาพรายเดือน',
      cardId: 'card_scb',
      interestType: 'zero',
      principalAmount: 0,
      annualInterestRate: 0,
      totalInstallments: 1,
      currentInstallment: 1,
      monthlyFixedAmount: 1500,
      startMonth: addMonths(currentMonth, -5),
      status: 'active',
      createdAt: now,
    },
    {
      debtId: 'debt_ipad',
      userId,
      category: 'installment',
      title: 'ผ่อน iPad Air',
      cardId: 'card_kbank',
      interestType: 'zero',
      principalAmount: 24000,
      annualInterestRate: 0,
      totalInstallments: 12,
      currentInstallment: 9,
      monthlyFixedAmount: 0,
      startMonth: addMonths(currentMonth, -8),
      status: 'active',
      createdAt: now,
    },
    {
      debtId: 'debt_air',
      userId,
      category: 'installment',
      title: 'ผ่อนเครื่องปรับอากาศ',
      cardId: 'card_scb',
      interestType: 'flat',
      principalAmount: 25200,
      annualInterestRate: 5.5,
      totalInstallments: 12,
      currentInstallment: 4,
      monthlyFixedAmount: 0,
      startMonth: addMonths(currentMonth, -3),
      status: 'active',
      createdAt: now,
    },
    {
      debtId: 'debt_loan',
      userId,
      category: 'installment',
      title: 'สินเชื่อตกแต่งห้อง (ลดต้นลดดอก)',
      cardId: 'card_cash',
      interestType: 'reducing',
      principalAmount: 27600,
      annualInterestRate: 12,
      totalInstallments: 12,
      currentInstallment: 1,
      monthlyFixedAmount: 0,
      startMonth: currentMonth,
      status: 'active',
      createdAt: now,
    },
  ];

  const paymentLogs: PaymentLog[] = [
    {
      logId: 'log_seed_1',
      userId,
      debtId: 'debt_yt',
      debtTitle: 'YouTube Premium',
      billingMonth: currentMonth,
      amountPaid: 159,
      principalPart: 159,
      interestPart: 0,
      installmentNumber: 1,
      cardName: 'KBank',
      paidAt: now,
    },
    {
      logId: 'log_seed_2',
      userId,
      debtId: 'debt_net',
      debtTitle: 'ค่าเน็ตบ้านไฟเบอร์',
      billingMonth: currentMonth,
      amountPaid: 699,
      principalPart: 699,
      interestPart: 0,
      installmentNumber: 1,
      cardName: 'เงินสด/บัญชี',
      paidAt: now,
    },
  ];

  return { profile, cards, debts, paymentLogs };
}

export function createEmptyData(): LocalDatabaseState {
  const now = new Date().toISOString();
  return {
    profile: {
      userId: 'local_user',
      email: 'personal@ledger.local',
      displayName: 'บัญชีการเงินส่วนตัว',
      monthlySalary: 30000,
      debtCeilingPct: 40,
      updatedAt: now,
    },
    cards: [],
    debts: [],
    paymentLogs: [],
  };
}

export function loadLocalDatabase(): LocalDatabaseState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedData();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as LocalDatabaseState;
    if (!parsed || !parsed.profile) {
      const seed = createSeedData();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return {
      profile: parsed.profile,
      cards: Array.isArray(parsed.cards) ? parsed.cards : [],
      debts: Array.isArray(parsed.debts) ? parsed.debts : [],
      paymentLogs: Array.isArray(parsed.paymentLogs) ? parsed.paymentLogs : [],
    };
  } catch {
    return createSeedData();
  }
}

export function saveLocalDatabase(state: LocalDatabaseState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Failed to persist state:', err);
  }
}
