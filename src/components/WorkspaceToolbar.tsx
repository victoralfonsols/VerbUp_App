import { useState } from 'react';
import { Moon, Sun, UserPlus } from 'lucide-react';
import { UI_COPY } from '../i18n/translations';
import { ThemeMode, UILang } from '../types/grammar';

interface WorkspaceToolbarProps {
  students: string[];
  activeStudent: string;
  onSelectStudent: (name: string) => void;
  onAddStudent: (name: string) => void;
  lang: UILang;
  onChangeLang: (lang: UILang) => void;
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  totalAttempts: number;
  overallAccuracy: number;
}

export function WorkspaceToolbar({
  students,
  activeStudent,
  onSelectStudent,
  onAddStudent,
  lang,
  onChangeLang,
  theme,
  onChangeTheme,
  totalAttempts,
  overallAccuracy,
}: WorkspaceToolbarProps) {
  const copy = UI_COPY[lang].toolbar;
  const [newName, setNewName] = useState('');
  const [adding, setAdding] = useState(false);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onAddStudent(trimmed);
    setNewName('');
    setAdding(false);
  };

  return (
    <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-6 py-2.5">
        <div className="flex flex-wrap items-center gap-3">
          <label
            htmlFor="student-profile-select"
            className="text-xs font-medium text-slate-600 dark:text-slate-400"
          >
            {copy.studentLabel}
          </label>
          <select
            id="student-profile-select"
            value={activeStudent}
            onChange={(e) => onSelectStudent(e.target.value)}
            className="h-9 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600"
          >
            {students.map((student) => (
              <option key={student} value={student}>
                {student}
              </option>
            ))}
          </select>

          {!adding ? (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <UserPlus className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
              <span>{copy.addStudentBtn}</span>
            </button>
          ) : (
            <form onSubmit={handleCreate} className="flex items-center gap-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={copy.addStudentPlaceholder}
                className="h-9 w-40 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                autoFocus
              />
              <button
                type="submit"
                className="h-9 rounded-md bg-slate-900 dark:bg-blue-600 px-3 text-xs font-medium text-white hover:bg-slate-800 dark:hover:bg-blue-500 whitespace-nowrap shrink-0"
              >
                {copy.addStudentBtn}
              </button>
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="h-9 px-2 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              >
                ×
              </button>
            </form>
          )}

          {/* Unboxed clean metadata with typographic separator */}
          <div className="hidden sm:flex items-center gap-2 pl-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span>
              {totalAttempts} {copy.attemptsUnit}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {overallAccuracy}% {copy.accuracyUnit}
            </span>
          </div>
        </div>

        {/* Interactive segmented controls: Theme + UI Language */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Light / Dark Mode Switch */}
          <div className="inline-flex items-center rounded-lg bg-slate-200/75 dark:bg-slate-800 p-0.5">
            <button
              type="button"
              onClick={() => onChangeTheme('light')}
              aria-pressed={theme === 'light'}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                theme === 'light'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Sun className="h-3.5 w-3.5" />
              <span>{copy.themeLight}</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeTheme('dark')}
              aria-pressed={theme === 'dark'}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                theme === 'dark'
                  ? 'bg-slate-900 text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              <span>{copy.themeDark}</span>
            </button>
          </div>

          {/* Language Switch */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400 hidden lg:inline">
              {copy.languageLabel}
            </span>
            <div className="inline-flex items-center rounded-lg bg-slate-200/75 dark:bg-slate-800 p-0.5">
              <button
                type="button"
                onClick={() => onChangeLang('es')}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  lang === 'es'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                ES
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  lang === 'en'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                EN
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
