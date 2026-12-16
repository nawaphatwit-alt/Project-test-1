import React, { useState } from 'react';
import { Download, RotateCcw, Trash2 } from 'lucide-react';
import { formatBaht, formatThaiMonthShort } from '../lib/calculations';
import { useLanguage } from '../lib/i18n';
import { LocalDatabaseState } from '../lib/localStore';

interface SheetsInspectorViewProps {
  db: LocalDatabaseState;
  onDeleteLog: (logId: string, label: string) => void;
  onResetSample: () => void;
  onClearAll: () => void;
}

type TableTabKey = 'Payment_Logs' | 'Debts' | 'Cards' | 'Users';

export const SheetsInspectorView: React.FC<SheetsInspectorViewProps> = ({
  db,
  onDeleteLog,
  onResetSample,
  onClearAll,
}) => {
  const { lang, currencyUnit } = useLanguage();
  const isEn = lang === 'en';
  const [activeTab, setActiveTab] = useState<TableTabKey>('Payment_Logs');

  const exportLogsCsv = () => {
    const header = [
      'log_id',
      'billing_month',
      'debt_title',
      'card_name',
      'installment_number',
      'amount_paid',
      'principal_part',
      'interest_part',
      'paid_at',
    ];
    const rows = db.paymentLogs.map((l) => [
      l.logId,
      l.billingMonth,
      `"${l.debtTitle.replace(/"/g, '""')}"`,
      `"${l.cardName.replace(/"/g, '""')}"`,
      l.installmentNumber,
      l.amountPaid,
      l.principalPart,
      l.interestPart,
      l.paidAt,
    ]);
    const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payment_logs_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <section className="bg-white border border-[#DFE4F2] rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#EEF1F8]">
          <div>
            <h2 className="text-lg font-semibold text-[#323654]">
              {isEn
                ? 'Payment History & 4-Table Database'
                : 'ประวัติการชำระเงิน & ตารางฐานข้อมูล 4 แท็บ'}
            </h2>
            <p className="text-xs text-[#636689] mt-1">
              {isEn
                ? 'Persisted locally in your browser (Users, Cards, Debts, Payment_Logs) with instant CSV export'
                : 'จัดเก็บข้อมูลในเบราว์เซอร์ของคุณทันที (Users, Cards, Debts, Payment_Logs) และส่งออก CSV ได้ตลอดเวลา'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onResetSample}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#323654] bg-white border border-[#DFE4F2] rounded-lg hover:bg-[#F4F6FB] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {isEn ? 'Load Sample Data' : 'โหลดข้อมูลตัวอย่าง'}
            </button>
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {isEn ? 'Clear All Data' : 'ล้างข้อมูลทั้งหมด'}
            </button>
            <a
              href="./monthly-debt-ledger.zip"
              download="monthly-debt-ledger.zip"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#323654] bg-[#F4F6FB] border border-[#DFE4F2] rounded-lg hover:bg-[#E9EDF8] transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              {isEn ? 'Download Source (.zip)' : 'ดาวน์โหลดโค้ด (.zip)'}
            </a>
            <button
              type="button"
              onClick={exportLogsCsv}
              disabled={db.paymentLogs.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#323654] hover:bg-[#262942] rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              {isEn ? 'Export CSV' : 'ส่งออก CSV'}
            </button>
          </div>
        </div>

        {/* 4-Tab Segmented Selector */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1 p-1 bg-[#F4F6FB] border border-[#DFE4F2] rounded-xl">
            {(
              [
                { key: 'Payment_Logs', label: `Payment_Logs (${db.paymentLogs.length})` },
                { key: 'Debts', label: `Debts (${db.debts.length})` },
                { key: 'Cards', label: `Cards (${db.cards.length})` },
                { key: 'Users', label: 'Users (1)' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  activeTab === tab.key
                    ? 'bg-white text-[#323654] shadow-sm'
                    : 'text-[#636689] hover:text-[#323654]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Data Table */}
        <div className="mt-5 overflow-x-auto">
          {activeTab === 'Payment_Logs' && (
            <>
              {db.paymentLogs.length === 0 ? (
                <div className="py-12 text-center border border-dashed border-[#CAD0E8] rounded-xl">
                  <p className="text-sm font-medium text-[#323654]">
                    {isEn ? 'No payment logs yet' : 'ยังไม่มีประวัติการชำระเงิน'}
                  </p>
                  <p className="text-xs text-[#636689] mt-1">
                    {isEn
                      ? 'Click "Mark Paid" on any monthly bill in the Overview to log payments here'
                      : 'เมื่อกดปุ่ม "ติ๊กจ่ายแล้ว" ในหน้าภาพรวม ระบบจะบันทึกลงตาราง Payment_Logs ทันที'}
                  </p>
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#DFE4F2] text-xs text-[#636689] font-medium">
                      <th className="py-2.5 pr-4">{isEn ? 'Month' : 'รอบเดือน'}</th>
                      <th className="py-2.5 px-4">{isEn ? 'Item' : 'รายการ'}</th>
                      <th className="py-2.5 px-4">{isEn ? 'Card / Account' : 'บัตร / ช่องทาง'}</th>
                      <th className="py-2.5 px-4 text-right">{isEn ? 'Term' : 'งวดที่'}</th>
                      <th className="py-2.5 px-4 text-right">{isEn ? 'Principal' : 'เงินต้น'}</th>
                      <th className="py-2.5 px-4 text-right">{isEn ? 'Interest' : 'ดอกเบี้ย'}</th>
                      <th className="py-2.5 px-4 text-right">
                        {isEn ? `Paid (${currencyUnit})` : 'ยอดชำระ (บ.)'}
                      </th>
                      <th className="py-2.5 px-4">{isEn ? 'Logged Date' : 'วันที่บันทึก'}</th>
                      <th className="py-2.5 pl-4 text-right">{isEn ? 'Action' : 'จัดการ'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF1F8] text-sm">
                    {[...db.paymentLogs]
                      .sort((a, b) => b.paidAt.localeCompare(a.paidAt))
                      .map((log) => (
                        <tr key={log.logId} className="hover:bg-[#F4F6FB]/70">
                          <td className="py-3 pr-4 text-xs font-medium text-[#323654] whitespace-nowrap">
                            {formatThaiMonthShort(log.billingMonth, lang)}
                          </td>
                          <td className="py-3 px-4 font-medium text-[#323654]">{log.debtTitle}</td>
                          <td className="py-3 px-4 text-xs text-[#636689]">{log.cardName || '—'}</td>
                          <td className="py-3 px-4 text-right font-mono-num text-xs text-[#636689]">
                            {log.installmentNumber}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num text-xs text-[#636689]">
                            {formatBaht(log.principalPart, true)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num text-xs text-amber-700">
                            {formatBaht(log.interestPart, true)}
                          </td>
                          <td className="py-3 px-4 text-right font-mono-num font-semibold text-emerald-700">
                            {formatBaht(log.amountPaid, true)}
                          </td>
                          <td className="py-3 px-4 text-xs text-[#636689] font-mono-num whitespace-nowrap">
                            {new Date(log.paidAt).toLocaleDateString(isEn ? 'en-US' : 'th-TH')}
                          </td>
                          <td className="py-3 pl-4 text-right">
                            <button
                              type="button"
                              onClick={() => onDeleteLog(log.logId, log.debtTitle)}
                              className="p-1.5 text-[#636689] hover:text-red-600 transition-colors rounded-md"
                              aria-label={isEn ? `Delete log ${log.debtTitle}` : `ลบประวัติ ${log.debtTitle}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              )}
            </>
          )}

          {activeTab === 'Debts' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DFE4F2] text-xs text-[#636689] font-medium">
                  <th className="py-2.5 pr-4">debt_id</th>
                  <th className="py-2.5 px-4">category</th>
                  <th className="py-2.5 px-4">title</th>
                  <th className="py-2.5 px-4">interest_type</th>
                  <th className="py-2.5 px-4 text-right">principal</th>
                  <th className="py-2.5 px-4 text-right">rate %</th>
                  <th className="py-2.5 px-4 text-right">installments</th>
                  <th className="py-2.5 pl-4">start_month</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1F8] text-xs">
                {db.debts.map((d) => (
                  <tr key={d.debtId}>
                    <td className="py-2.5 pr-4 font-mono-num text-[#636689]">{d.debtId}</td>
                    <td className="py-2.5 px-4 text-[#56546C]">{d.category}</td>
                    <td className="py-2.5 px-4 font-medium text-[#323654]">{d.title}</td>
                    <td className="py-2.5 px-4 text-[#56546C]">{d.interestType}</td>
                    <td className="py-2.5 px-4 text-right font-mono-num">
                      {formatBaht(d.category === 'fixed' ? d.monthlyFixedAmount : d.principalAmount)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-num">{d.annualInterestRate}%</td>
                    <td className="py-2.5 px-4 text-right font-mono-num">{d.totalInstallments}</td>
                    <td className="py-2.5 pl-4 font-mono-num text-[#636689]">{d.startMonth}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'Cards' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DFE4F2] text-xs text-[#636689] font-medium">
                  <th className="py-2.5 pr-4">card_id</th>
                  <th className="py-2.5 px-4">name</th>
                  <th className="py-2.5 px-4">type</th>
                  <th className="py-2.5 px-4 text-right">billing_day</th>
                  <th className="py-2.5 pl-4 text-right">due_day</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF1F8] text-xs">
                {db.cards.map((c) => (
                  <tr key={c.cardId}>
                    <td className="py-2.5 pr-4 font-mono-num text-[#636689]">{c.cardId}</td>
                    <td className="py-2.5 px-4 font-medium text-[#323654]">{c.name}</td>
                    <td className="py-2.5 px-4 text-[#56546C]">{c.type}</td>
                    <td className="py-2.5 px-4 text-right font-mono-num">{c.billingDay}</td>
                    <td className="py-2.5 pl-4 text-right font-mono-num">{c.dueDay}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'Users' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DFE4F2] text-xs text-[#636689] font-medium">
                  <th className="py-2.5 pr-4">user_id</th>
                  <th className="py-2.5 px-4">display_name</th>
                  <th className="py-2.5 px-4 text-right">monthly_salary</th>
                  <th className="py-2.5 px-4 text-right">debt_ceiling_pct</th>
                  <th className="py-2.5 pl-4">updated_at</th>
                </tr>
              </thead>
              <tbody className="text-xs">
                <tr>
                  <td className="py-2.5 pr-4 font-mono-num text-[#636689]">{db.profile.userId}</td>
                  <td className="py-2.5 px-4 font-medium text-[#323654]">{db.profile.displayName}</td>
                  <td className="py-2.5 px-4 text-right font-mono-num font-semibold">
                    {formatBaht(db.profile.monthlySalary)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono-num">
                    {db.profile.debtCeilingPct}%
                  </td>
                  <td className="py-2.5 pl-4 font-mono-num text-[#636689]">
                    {new Date(db.profile.updatedAt).toLocaleString(isEn ? 'en-US' : 'th-TH')}
                  </td>
                </tr>
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
};
