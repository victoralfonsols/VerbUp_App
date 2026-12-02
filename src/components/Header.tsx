import { UI_COPY } from '../i18n/translations';
import { ActiveTab, UILang } from '../types/grammar';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  lang: UILang;
  onStartPractice: () => void;
}

function VerbUpLogo() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="1"
        y="1"
        width="26"
        height="26"
        rx="7"
        className="fill-blue-700 dark:fill-blue-600"
      />
      <path
        d="M7.5 11.5L12.5 19.5L20.5 8.5"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16 8.5H20.5V13"
        stroke="#6EE7B7"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Header({ activeTab, onSelectTab, lang, onStartPractice }: HeaderProps) {
  const copy = UI_COPY[lang].nav;

  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'practice', label: copy.practice },
    { id: 'grammar', label: copy.grammar },
    { id: 'analytics', label: copy.analytics },
    { id: 'dataset', label: copy.dataset },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-6 py-3.5">
        {/* Zone 1: VerbUp Logo + Single-line Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('practice')}
          className="inline-flex items-center gap-2.5 font-display text-xl font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-sm"
        >
          <VerbUpLogo />
          <span>VerbUp</span>
        </button>

        {/* Zone 2: 5 single-line navigation links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-6">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-sm ${
                  isActive
                    ? 'text-blue-700 dark:text-blue-400'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[15px] h-0.5 bg-blue-700 dark:bg-blue-400"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onStartPractice}
            className="rounded-lg bg-blue-700 dark:bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:hover:bg-blue-500 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
          >
            {copy.cta}
          </button>
        </div>
      </div>

      {/* Mobile horizontal nav strip */}
      <nav
        aria-label="Mobile"
        className="flex md:hidden items-center gap-5 overflow-x-auto border-t border-slate-100 dark:border-slate-800 px-6 py-2.5"
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                isActive
                  ? 'text-blue-700 dark:text-blue-400 underline underline-offset-4'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
