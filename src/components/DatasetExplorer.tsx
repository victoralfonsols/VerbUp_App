import { useMemo, useState } from 'react';
import { Download, RotateCcw, Search, Trash2 } from 'lucide-react';
import { getCategoryLabel, getErrorLabel, UI_COPY } from '../i18n/translations';
import { AttemptRecord, UILang } from '../types/grammar';

interface DatasetExplorerProps {
  lang: UILang;
  activeStudent: string;
  attempts: AttemptRecord[];
  onSeedSample: () => Promise<void>;
  onResetProfile: () => Promise<void>;
}

export function DatasetExplorer({
  lang,
  activeStudent,
  attempts,
  onSeedSample,
  onResetProfile,
}: DatasetExplorerProps) {
  const copy = UI_COPY[lang].dataset;

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'errors' | 'correct'>('all');
  const [busy, setBusy] = useState(false);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...attempts]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .filter((row) => {
        if (statusFilter === 'errors' && row.isCorrect) return false;
        if (statusFilter === 'correct' && !row.isCorrect) return false;
        if (!q) return true;
        return (
          row.prompt.toLowerCase().includes(q) ||
          row.userAnswer.toLowerCase().includes(q) ||
          row.expectedAnswer.toLowerCase().includes(q) ||
          row.errorType.toLowerCase().includes(q) ||
          getCategoryLabel(row.category, lang).toLowerCase().includes(q)
        );
      });
  }, [attempts, query, statusFilter, lang]);

  const handleSeed = async () => {
    setBusy(true);
    try {
      await onSeedSample();
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    setBusy(true);
    try {
      await onResetProfile();
    } finally {
      setBusy(false);
    }
  };

  const csvUrl = `/api/export/csv?student=${encodeURIComponent(activeStudent)}`;
  const jsonUrl = `/api/export/json?student=${encodeURIComponent(activeStudent)}`;

  return (
    <section className="mx-auto max-w-[1280px] px-6 py-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            {copy.title}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            {copy.subtitle}
          </p>
        </div>

        {/* Export & Dataset Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={csvUrl}
            download
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-blue-600 px-3.5 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-blue-500 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{copy.exportCsv}</span>
          </a>
          <a
            href={jsonUrl}
            download
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
            <span>{copy.exportJson}</span>
          </a>
          <button
            type="button"
            disabled={busy}
            onClick={handleSeed}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/60 px-3.5 text-xs font-semibold text-blue-800 dark:text-blue-200 hover:bg-blue-100 dark:hover:bg-blue-900/60 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{copy.seedBtn}</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleReset}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-900/70 bg-white dark:bg-slate-900 px-3.5 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{copy.clearBtn}</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={copy.searchPlaceholder}
            className="h-9 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-9 pr-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 focus:bg-white dark:focus:bg-slate-900 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 p-1 self-start sm:self-auto">
          {(
            [
              { id: 'all', label: `${copy.filterAll} (${attempts.length})` },
              {
                id: 'errors',
                label: `${copy.filterErrors} (${attempts.filter((a) => !a.isCorrect).length})`,
              },
              {
                id: 'correct',
                label: `${copy.filterCorrect} (${attempts.filter((a) => a.isCorrect).length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                statusFilter === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* High-Density Telemetry Table */}
      <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 font-semibold">
                <th className="px-4 py-3 whitespace-nowrap">{copy.colTime}</th>
                <th className="px-4 py-3 whitespace-nowrap">{copy.colCategory}</th>
                <th className="px-4 py-3">{copy.colPrompt}</th>
                <th className="px-4 py-3 whitespace-nowrap">{copy.colUserAns}</th>
                <th className="px-4 py-3 whitespace-nowrap">{copy.colExpected}</th>
                <th className="px-4 py-3 whitespace-nowrap">{copy.colStatus}</th>
                <th className="px-4 py-3 whitespace-nowrap">{copy.colError}</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">{copy.colLatency}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
                  >
                    {lang === 'es'
                      ? 'No hay registros que coincidan con el filtro actual.'
                      : 'No telemetry records match the current filter.'}
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-2.5 font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                      {new Date(row.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      {getCategoryLabel(row.category, lang, true)}
                    </td>
                    <td
                      className="px-4 py-2.5 text-slate-700 dark:text-slate-300 max-w-xs truncate"
                      title={row.prompt}
                    >
                      {row.prompt}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-900 dark:text-slate-100 max-w-[180px] truncate">
                      {row.userAnswer}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-emerald-800 dark:text-emerald-400 max-w-[180px] truncate">
                      {row.expectedAnswer}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          row.isCorrect
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-red-700 dark:text-red-400'
                        }`}
                      >
                        {row.isCorrect ? copy.correctBadge : copy.errorBadge}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {row.errorType === 'NONE' ? '—' : getErrorLabel(row.errorType, lang)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap tabular-nums">
                      {row.responseTimeMs} ms
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
