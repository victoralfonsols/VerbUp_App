import { AlertTriangle, ArrowRight, CheckCircle2, TrendingDown, TrendingUp } from 'lucide-react';
import { getCategoryLabel, getErrorLabel, UI_COPY } from '../i18n/translations';
import { AnalyticsSummary, SkillCategory, UILang } from '../types/grammar';

interface AnalyticsDashboardProps {
  lang: UILang;
  analytics: AnalyticsSummary;
  onPracticeWeakness: (category: SkillCategory) => void;
  onGoPractice: () => void;
  onLoadSample: () => void;
}

export function AnalyticsDashboard({
  lang,
  analytics,
  onPracticeWeakness,
  onGoPractice,
  onLoadSample,
}: AnalyticsDashboardProps) {
  const copy = UI_COPY[lang].analytics;

  if (analytics.totalAttempts === 0) {
    return (
      <section className="mx-auto max-w-[1280px] px-6 py-12">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
          <h1 className="font-display text-2xl font-semibold text-slate-900 dark:text-slate-50">
            {copy.emptyTitle}
          </h1>
          <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600 dark:text-slate-400">
            {copy.emptyDesc}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onGoPractice}
              className="rounded-lg bg-blue-700 dark:bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 dark:hover:bg-blue-500 whitespace-nowrap shrink-0"
            >
              {copy.goPractice}
            </button>
            <button
              type="button"
              onClick={onLoadSample}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-5 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              {copy.loadSample}
            </button>
          </div>
        </div>
      </section>
    );
  }

  const chartW = 540;
  const chartH = 190;
  const padL = 36;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const trendPoints = analytics.trendSeries.map((pt, idx) => {
    const x =
      analytics.trendSeries.length === 1
        ? padL + innerW / 2
        : padL + (idx / (analytics.trendSeries.length - 1)) * innerW;
    const y = padT + innerH - (pt.accuracy / 100) * innerH;
    return { ...pt, x, y };
  });

  const polylineD = trendPoints.map((p) => `${p.x},${p.y}`).join(' ');
  const areaD =
    trendPoints.length > 0
      ? `M ${trendPoints[0].x},${padT + innerH} ` +
        trendPoints.map((p) => `L ${p.x},${p.y}`).join(' ') +
        ` L ${trendPoints[trendPoints.length - 1].x},${padT + innerH} Z`
      : '';

  return (
    <section className="mx-auto max-w-[1280px] px-6 py-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          {copy.title}
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
          {copy.subtitle}
        </p>
      </div>

      {/* 4-Column KPI Strip */}
      <dl className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {copy.kpiAttempts}
          </dt>
          <dd className="mt-2 flex items-baseline gap-2.5">
            <span className="font-mono text-2xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
              {analytics.totalAttempts}
            </span>
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
              {analytics.overallAccuracy}% OK
            </span>
          </dd>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {copy.kpiErrors}
          </dt>
          <dd className="mt-2 flex items-baseline gap-2.5">
            <span className="font-mono text-2xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
              {analytics.totalErrors}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {analytics.totalAttempts > 0
                ? `${Math.round((analytics.totalErrors / analytics.totalAttempts) * 100)}%`
                : '0%'}
            </span>
          </dd>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {copy.kpiLatency}
          </dt>
          <dd className="mt-2 flex items-baseline gap-2.5">
            <span className="font-mono text-2xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
              {(analytics.avgResponseMs / 1000).toFixed(2)}s
            </span>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              med {(analytics.medianResponseMs / 1000).toFixed(1)}s
            </span>
          </dd>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {copy.kpiLevel}
          </dt>
          <dd className="mt-2 flex items-baseline gap-2.5">
            <span className="font-mono text-2xl font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
              {analytics.estimatedCEFR}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              max streak {analytics.bestStreak}
            </span>
          </dd>
        </div>
      </dl>

      {/* Strengths vs Weaknesses Diagnostic Split */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Strong Points */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3.5">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
                {copy.strengthsTitle}
              </h2>
            </div>
            <span className="font-mono text-xs text-emerald-700 dark:text-emerald-400 tabular-nums">
              {analytics.strongCategories.length}/6
            </span>
          </div>

          {analytics.strongCategories.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">{copy.noStrengths}</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {analytics.strongCategories.map((cat) => (
                <li key={cat.category} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {getCategoryLabel(cat.category, lang)}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {cat.correct}/{cat.attempts} {lang === 'es' ? 'aciertos' : 'correct'} ·{' '}
                      {(cat.avgResponseMs / 1000).toFixed(1)}s avg
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono text-base font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      {cat.accuracy}%
                    </span>
                    <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                      {copy.statusStrong}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Weak Points */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3.5">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-red-700 dark:text-red-400" />
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
                {copy.weaknessesTitle}
              </h2>
            </div>
            <span className="font-mono text-xs text-red-700 dark:text-red-400 tabular-nums">
              {analytics.weakCategories.length}/6
            </span>
          </div>

          {analytics.weakCategories.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">{copy.noWeaknesses}</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {analytics.weakCategories.map((cat) => (
                <li key={cat.category} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {getCategoryLabel(cat.category, lang)}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {cat.errors} {lang === 'es' ? 'fallos de' : 'failures out of'} {cat.attempts}{' '}
                      · {(cat.avgResponseMs / 1000).toFixed(1)}s avg
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <span
                        className={`font-mono text-base font-semibold tabular-nums ${
                          cat.status === 'weak'
                            ? 'text-red-700 dark:text-red-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {cat.accuracy}%
                      </span>
                      <p
                        className={`text-[11px] font-medium ${
                          cat.status === 'weak'
                            ? 'text-red-700 dark:text-red-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {cat.status === 'weak' ? copy.statusWeak : copy.statusDeveloping}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onPracticeWeakness(cat.category)}
                      className="rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:border-blue-200 dark:hover:border-blue-800 hover:text-blue-800 dark:hover:text-blue-300 whitespace-nowrap"
                    >
                      {lang === 'es' ? 'Practicar' : 'Drill'}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Data Visualizations Row */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Skill Mastery Horizontal Benchmark */}
        <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
            {copy.masteryChartTitle}
          </h2>
          <div className="mt-5 space-y-4">
            {analytics.categoryMetrics.map((m) => {
              const barColor =
                m.attempts === 0
                  ? 'bg-slate-200 dark:bg-slate-700'
                  : m.accuracy >= 75
                    ? 'bg-emerald-600 dark:bg-emerald-500'
                    : m.accuracy >= 60
                      ? 'bg-amber-500'
                      : 'bg-red-600 dark:bg-red-500';
              return (
                <div key={m.category}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {getCategoryLabel(m.category, lang)}
                    </span>
                    <span className="flex items-center gap-2 font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                      {m.trendDelta !== 0 && (
                        <span
                          className={`inline-flex items-center gap-0.5 ${
                            m.trendDelta > 0
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-red-700 dark:text-red-400'
                          }`}
                        >
                          {m.trendDelta > 0 ? (
                            <TrendingUp className="h-3 w-3" />
                          ) : (
                            <TrendingDown className="h-3 w-3" />
                          )}
                          {m.trendDelta > 0 ? `+${m.trendDelta}%` : `${m.trendDelta}%`}
                        </span>
                      )}
                      <span>
                        {m.attempts > 0 ? `${m.accuracy}% (${m.attempts})` : '— (0)'}
                      </span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${m.attempts > 0 ? Math.max(m.accuracy, 4) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Learning Curve SVG */}
        <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
            {copy.trendChartTitle}
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {lang === 'es'
              ? 'Evolución de precisión (%) y latencia promedio por ventanas de intentos.'
              : 'Accuracy (%) and mean response latency across chronological attempt batches.'}
          </p>

          <div className="mt-4 w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-auto min-w-[360px]"
              role="img"
              aria-label={copy.trendChartTitle}
            >
              {[0, 25, 50, 75, 100].map((val) => {
                const y = padT + innerH - (val / 100) * innerH;
                return (
                  <g key={val}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={chartW - padR}
                      y2={y}
                      className="stroke-slate-200 dark:stroke-slate-800"
                      strokeDasharray={val === 0 ? undefined : '3 3'}
                    />
                    <text
                      x={padL - 8}
                      y={y + 3}
                      textAnchor="end"
                      className="fill-slate-400 dark:fill-slate-500 font-mono text-[10px]"
                    >
                      {val}%
                    </text>
                  </g>
                );
              })}

              {areaD && <path d={areaD} className="fill-blue-600/10 dark:fill-blue-500/15" />}
              {trendPoints.length > 1 && (
                <polyline
                  fill="none"
                  className="stroke-blue-700 dark:stroke-blue-400"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={polylineD}
                />
              )}

              {trendPoints.map((pt, i) => (
                <g key={i}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="4.5"
                    className="fill-blue-700 dark:fill-blue-400 stroke-white dark:stroke-slate-900"
                    strokeWidth="2"
                  />
                  <text
                    x={pt.x}
                    y={pt.y - 10}
                    textAnchor="middle"
                    className="fill-slate-800 dark:fill-slate-200 font-mono text-[10px] font-semibold"
                  >
                    {pt.accuracy}%
                  </text>
                  <text
                    x={pt.x}
                    y={chartH - 8}
                    textAnchor="middle"
                    className="fill-slate-500 dark:fill-slate-400 font-mono text-[10px]"
                  >
                    {pt.batchLabel} ({(pt.avgLatencyMs / 1000).toFixed(1)}s)
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>
      </div>

      {/* Error Taxonomy Breakdown + Recommendations */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Failure Taxonomy */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
            {copy.errorChartTitle}
          </h2>
          {analytics.errorBreakdown.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
              {lang === 'es'
                ? 'Aún no hay fallos clasificados en este perfil.'
                : 'No classified failures recorded in this profile yet.'}
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {analytics.errorBreakdown.map((err) => (
                <div
                  key={err.errorType}
                  className="border-b border-slate-100 dark:border-slate-800 pb-3.5 last:border-none last:pb-0"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {getErrorLabel(err.errorType, lang)}
                    </span>
                    <span className="font-mono font-semibold text-red-700 dark:text-red-400 tabular-nums shrink-0">
                      {err.count} ({err.percentageOfErrors}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-red-600 dark:bg-red-500"
                      style={{ width: `${err.percentageOfErrors}%` }}
                    />
                  </div>
                  {err.sampleMistake && (
                    <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
                      "{err.sampleMistake.userAnswer}" → "{err.sampleMistake.expectedAnswer}"
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Automated Practice Recommendations */}
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
            {copy.recsTitle}
          </h2>
          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {analytics.recommendations.length === 0 ? (
              <p className="py-4 text-sm text-emerald-700 dark:text-emerald-400 font-medium">
                {lang === 'es'
                  ? 'Excelente desempeño: todas tus categorías superan el 85% de precisión.'
                  : 'Strong consistency: all categories currently exceed 85% accuracy.'}
              </p>
            ) : (
              analytics.recommendations.map((rec, index) => (
                <div key={rec.id} className="py-4 first:pt-1 last:pb-1">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono font-semibold text-slate-400 dark:text-slate-500">
                          0{index + 1}.
                        </span>
                        <span
                          className={`font-semibold ${
                            rec.priority === 'high'
                              ? 'text-red-700 dark:text-red-400'
                              : rec.priority === 'medium'
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-blue-700 dark:text-blue-400'
                          }`}
                        >
                          {rec.priority === 'high'
                            ? lang === 'es'
                              ? 'Prioridad Alta'
                              : 'High Priority'
                            : rec.priority === 'medium'
                              ? lang === 'es'
                                ? 'Prioridad Media'
                                : 'Medium Priority'
                              : lang === 'es'
                                ? 'Refuerzo'
                                : 'Reinforcement'}
                        </span>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                          ·
                        </span>
                        <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                          {rec.accuracy}%
                        </span>
                      </div>

                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {lang === 'es' ? rec.titleEs : rec.titleEn}
                      </h3>
                      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        {lang === 'es' ? rec.reasonEs : rec.reasonEn}
                      </p>
                      <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                        {lang === 'es' ? rec.actionTipEs : rec.actionTipEn}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onPracticeWeakness(rec.category)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-blue-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 dark:hover:bg-blue-500 whitespace-nowrap shrink-0"
                    >
                      <span>{copy.practiceNowBtn}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
