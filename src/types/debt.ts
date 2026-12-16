export type CardType = 'credit_card' | 'bank_account' | 'cash';

export type CardColorKey = 'emerald' | 'purple' | 'rose' | 'sky' | 'slate' | 'amber';

export interface UserProfile {
  userId: string;
  email: string;
  displayName: string;
  monthlySalary: number;
  debtCeilingPct: number; // 10 - 100
  updatedAt: string;
}

export interface PaymentCard {
  cardId: string;
  userId: string;
  name: string;
  provider: string;
  type: CardType;
  billingDay: number;
  dueDay: number;
  colorKey: CardColorKey;
}

export type DebtCategory = 'fixed' | 'installment';
export type InterestType = 'zero' | 'reducing' | 'flat';
export type DebtStatus = 'active' | 'completed';

export interface DebtItem {
  debtId: string;
  userId: string;
  category: DebtCategory;
  title: string;
  cardId: string;
  interestType: InterestType;
  principalAmount: number;
  annualInterestRate: number;
  totalInstallments: number;
  currentInstallment: number;
  monthlyFixedAmount: number;
  startMonth: string; // YYYY-MM (month of installment #1 or start month for fixed)
  status: DebtStatus;
  createdAt: string;
}

export interface PaymentLog {
  logId: string;
  userId: string;
  debtId: string;
  debtTitle: string;
  billingMonth: string; // YYYY-MM
  amountPaid: number;
  principalPart: number;
  interestPart: number;
  installmentNumber: number;
  cardName: string;
  paidAt: string;
}

export interface MonthlyDebtCharge {
  debt: DebtItem;
  card?: PaymentCard;
  billingMonth: string;
  installmentNumber: number; // 1..totalInstallments for installment; 1 for fixed
  monthlyPayment: number;
  principalPart: number;
  interestPart: number;
  accumulatedInterest: number;
  remainingPrincipalAfter: number;
  totalPayableRemaining: number;
  payoffMonth: string | null; // YYYY-MM for installments
  isPaid: boolean;
  paymentLog?: PaymentLog;
}

export interface AmortizationRow {
  installment: number;
  month: string;
  payment: number;
  principal: number;
  interest: number;
  accumulatedInterest: number;
  remainingBalance: number;
}

export interface TimelineMilestone {
  month: string;
  label: string;
  completedDebts: { debtId: string; title: string }[];
  remainingInstallmentTotal: number;
  remainingFixedTotal: number;
  isDebtFreeInstallments: boolean;
}

export interface SheetDatabaseState {
  spreadsheetId: string;
  spreadsheetUrl: string;
  profile: UserProfile;
  cards: PaymentCard[];
  debts: DebtItem[];
  paymentLogs: PaymentLog[];
}
