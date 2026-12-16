import React from 'react';
import { Languages } from 'lucide-react';
import { useLanguage } from '../lib/i18n';

interface LanguageToggleProps {
  compact?: boolean;
}

export const LanguageToggle: React.FC<LanguageToggleProps> = ({ compact = false }) => {
  const { lang, setLang } = useLanguage();

  return (
    <div
      className="inline-flex items-center gap-0.5 p-0.5 bg-[#F4F6FB] border border-[#DFE4F2] rounded-xl shrink-0"
      role="group"
      aria-label={lang === 'en' ? 'Select language' : 'เลือกภาษา'}
    >
      {!compact && <Languages className="w-3.5 h-3.5 text-[#636689] ml-2 mr-1 shrink-0" />}
      <button
        type="button"
        onClick={() => setLang('th')}
        className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
          lang === 'th'
            ? 'bg-white text-[#323654] shadow-sm'
            : 'text-[#636689] hover:text-[#323654]'
        }`}
      >
        ไทย
      </button>
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
          lang === 'en'
            ? 'bg-white text-[#323654] shadow-sm'
            : 'text-[#636689] hover:text-[#323654]'
        }`}
      >
        EN
      </button>
    </div>
  );
};
