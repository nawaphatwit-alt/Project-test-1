import React, { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { useLanguage } from '../lib/i18n';
import { CardColorKey, CardType, PaymentCard } from '../types/debt';

interface CardManagerModalProps {
  open: boolean;
  userId: string;
  cards: PaymentCard[];
  onSaveCards: (nextCards: PaymentCard[]) => void;
  onClose: () => void;
}

const PRESET_CARDS: {
  name: string;
  provider: string;
  type: CardType;
  colorKey: CardColorKey;
}[] = [
  { name: 'KBank', provider: 'กสิกรไทย (KBank)', type: 'credit_card', colorKey: 'emerald' },
  { name: 'SCB', provider: 'ไทยพาณิชย์ (SCB)', type: 'credit_card', colorKey: 'purple' },
  { name: 'KTC', provider: 'บัตรเครดิต KTC', type: 'credit_card', colorKey: 'rose' },
  { name: 'Citibank', provider: 'Citibank / UOB', type: 'credit_card', colorKey: 'sky' },
  { name: 'Cash / Bank', provider: 'บัญชีธนาคาร / เงินสด', type: 'bank_account', colorKey: 'slate' },
];

export const CardManagerModal: React.FC<CardManagerModalProps> = ({
  open,
  userId,
  cards,
  onSaveCards,
  onClose,
}) => {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const [name, setName] = useState('');
  const [provider, setProvider] = useState('');
  const [type, setType] = useState<CardType>('credit_card');
  const [billingDay, setBillingDay] = useState('15');
  const [dueDay, setDueDay] = useState('5');
  const [colorKey, setColorKey] = useState<CardColorKey>('sky');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [open, onClose]);

  if (!open) return null;

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(isEn ? 'Please enter a card or account name.' : 'กรุณาระบุชื่อบัตรหรือบัญชี');
      return;
    }
    const newCard: PaymentCard = {
      cardId: `card_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      userId,
      name: name.trim(),
      provider: provider.trim() || name.trim(),
      type,
      billingDay: Math.min(31, Math.max(1, Number(billingDay) || 1)),
      dueDay: Math.min(31, Math.max(1, Number(dueDay) || 25)),
      colorKey,
    };
    onSaveCards([...cards, newCard]);
    setName('');
    setProvider('');
  };

  const handleAddDefaultBundle = () => {
    const existingNames = new Set(cards.map((c) => c.name.toLowerCase()));
    const toAdd: PaymentCard[] = PRESET_CARDS.filter(
      (p) => !existingNames.has(p.name.toLowerCase())
    ).map((p, idx) => ({
      cardId: `card_${Date.now()}_${idx}`,
      userId,
      name: p.name === 'Cash / Bank' && !isEn ? 'เงินสด/บัญชี' : p.name,
      provider: p.provider,
      type: p.type,
      billingDay: 15,
      dueDay: 5,
      colorKey: p.colorKey,
    }));

    if (toAdd.length === 0) return;
    onSaveCards([...cards, ...toAdd]);
  };

  const handleDeleteCard = (card: PaymentCard) => {
    onSaveCards(cards.filter((c) => c.cardId !== card.cardId));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#323654]/35 backdrop-blur-[1px] p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="card-modal-title"
    >
      <div className="bg-white border border-[#DFE4F2] rounded-2xl max-w-lg w-full p-6 my-8 shadow-xl">
        <div className="flex items-center justify-between pb-4 border-b border-[#EEF1F8]">
          <div>
            <h2 id="card-modal-title" className="text-base font-semibold text-[#323654]">
              {isEn ? 'Manage Credit Cards & Accounts' : 'จัดการบัตรเครดิตและบัญชีตัดจ่าย'}
            </h2>
            <p className="text-xs text-[#636689] mt-0.5">
              {isEn
                ? 'Add or remove cards and bank accounts used to group monthly bills'
                : 'เพิ่มหรือแก้ไขบัตรเครดิตและบัญชีธนาคารที่ใช้แยกบิลรายเดือน'}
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

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#EEF1F8]">
          <span className="text-xs text-[#636689]">
            {isEn
              ? 'Add standard card bundle (KBank, SCB, KTC, Citibank, Cash)'
              : 'เพิ่มชุดบัตรมาตรฐาน (KBank, SCB, KTC, Citibank, เงินสด/บัญชี)'}
          </span>
          <button
            type="button"
            onClick={handleAddDefaultBundle}
            className="px-3 py-1.5 text-xs font-medium text-[#323654] bg-[#F4F6FB] border border-[#DFE4F2] rounded-lg hover:bg-[#E9EDF8] transition-colors whitespace-nowrap"
          >
            {isEn ? '+ Add Standard Set' : '+ เพิ่มชุดมาตรฐาน'}
          </button>
        </div>

        <div className="mt-4 max-h-48 overflow-y-auto divide-y divide-[#EEF1F8]">
          {cards.length === 0 ? (
            <p className="text-xs text-[#636689] py-4 text-center">
              {isEn
                ? 'No cards or accounts yet. Add one below or click "+ Add Standard Set".'
                : 'ยังไม่มีบัตรหรือบัญชีในระบบ กรุณาเพิ่มด้านล่างหรือกด "+ เพิ่มชุดมาตรฐาน"'}
            </p>
          ) : (
            cards.map((card) => (
              <div key={card.cardId} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium text-[#323654]">{card.name}</div>
                  <div className="text-xs text-[#636689]">
                    {card.type === 'credit_card'
                      ? isEn
                        ? 'Credit Card'
                        : 'บัตรเครดิต'
                      : isEn
                        ? 'Account / Cash'
                        : 'บัญชี / เงินสด'}{' '}
                    · {isEn ? `Statement Day ${card.billingDay}` : `สรุปยอดวันที่ ${card.billingDay}`} ·{' '}
                    {isEn ? `Due Day ${card.dueDay}` : `ครบกำหนดวันที่ ${card.dueDay}`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteCard(card)}
                  className="p-1.5 text-[#636689] hover:text-red-600 transition-colors rounded-md"
                  aria-label={isEn ? `Delete ${card.name}` : `ลบ ${card.name}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleAddCard} className="mt-5 pt-4 border-t border-[#EEF1F8] space-y-3">
          <div className="text-xs font-semibold text-[#323654]">
            {isEn ? 'Add New Card / Account' : 'เพิ่มบัตร / บัญชีใหม่'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={isEn ? 'Short name e.g. KBank Platinum' : 'ชื่อย่อ เช่น KBank Platinum'}
              className="px-3 py-2 text-sm border border-[#DFE4F2] rounded-lg focus:outline-none focus:border-[#323654]"
            />
            <select
              value={type}
              onChange={(e) => setType(e.target.value as CardType)}
              className="px-3 py-2 text-sm border border-[#DFE4F2] rounded-lg bg-white focus:outline-none focus:border-[#323654]"
            >
              <option value="credit_card">{isEn ? 'Credit Card' : 'บัตรเครดิต'}</option>
              <option value="bank_account">{isEn ? 'Bank Account' : 'บัญชีธนาคาร'}</option>
              <option value="cash">{isEn ? 'Cash' : 'เงินสด'}</option>
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] text-[#636689] mb-1">
                {isEn ? 'Billing Day' : 'วันตัดรอบบิล'}
              </label>
              <input
                type="number"
                min="1"
                max="31"
                value={billingDay}
                onChange={(e) => setBillingDay(e.target.value)}
                className="w-full px-3 py-1.5 text-sm font-mono-num border border-[#DFE4F2] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#636689] mb-1">
                {isEn ? 'Due Day' : 'วันครบกำหนด'}
              </label>
              <input
                type="number"
                min="1"
                max="31"
                value={dueDay}
                onChange={(e) => setDueDay(e.target.value)}
                className="w-full px-3 py-1.5 text-sm font-mono-num border border-[#DFE4F2] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#636689] mb-1">
                {isEn ? 'Card Color' : 'สีประจำบัตร'}
              </label>
              <select
                value={colorKey}
                onChange={(e) => setColorKey(e.target.value as CardColorKey)}
                className="w-full px-2.5 py-1.5 text-sm border border-[#DFE4F2] rounded-lg bg-white"
              >
                <option value="emerald">{isEn ? 'Green (KBank)' : 'เขียว (KBank)'}</option>
                <option value="purple">{isEn ? 'Purple (SCB)' : 'ม่วง (SCB)'}</option>
                <option value="rose">{isEn ? 'Red (KTC)' : 'แดง (KTC)'}</option>
                <option value="sky">{isEn ? 'Blue (Citi/BBL)' : 'ฟ้า (Citi/BBL)'}</option>
                <option value="amber">{isEn ? 'Amber' : 'ส้ม/เหลือง'}</option>
                <option value="slate">{isEn ? 'Slate (Cash)' : 'เทา (เงินสด)'}</option>
              </select>
            </div>
          </div>

          {error && <p className="text-xs text-red-600">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-[#323654] bg-white border border-[#DFE4F2] rounded-lg hover:bg-[#F4F6FB]"
            >
              {isEn ? 'Close' : 'ปิด'}
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#323654] hover:bg-[#262942] rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" />
              {isEn ? 'Add Card' : 'เพิ่มบัตร'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
