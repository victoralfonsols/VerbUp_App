import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  Target,
} from 'lucide-react';
import { QUESTION_BANK } from '../data/questionBank';
import { evaluateAttempt } from '../engine/grammarAnalyzer';
import { getCategoryLabel, getErrorLabel, UI_COPY } from '../i18n/translations';
import {
  AnalyticsSummary,
  AttemptRecord,
  EvaluationResult,
  Question,
  SkillCategory,
  UILang,
} from '../types/grammar';

interface PracticeArenaProps {
  lang: UILang;
  activeStudent: string;
  analytics: AnalyticsSummary;
  attempts: AttemptRecord[];
  focusedCategory: SkillCategory | 'all';
  onChangeFocusedCategory: (cat: SkillCategory | 'all') => void;
  onSubmitAttempt: (record: AttemptRecord) => Promise<void>;
}

const CATEGORIES: Array<SkillCategory | 'all'> = [
  'all',
  'third_person_s',
  'auxiliaries_do_does',
  'negative_form',
  'interrogative_order',
  'verb_to_be',
  'frequency_adverbs',
];

export function PracticeArena({
  lang,
  activeStudent,
  analytics,
  attempts,
  focusedCategory,
  onChangeFocusedCategory,
  onSubmitAttempt,
}: PracticeArenaProps) {
  const copy = UI_COPY[lang].practice;

  const [questionIndex, setQuestionIndex] = useState(0);
  const [textInput, setTextInput] = useState('');
  const [selectedOption, setSelectedOption] = useState('');
  const [orderedTokens, setOrderedTokens] = useState<string[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [usedHintInQuestion, setUsedHintInQuestion] = useState(false);
  const [feedback, setFeedback] = useState<EvaluationResult | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const startTimeRef = useRef<number>(Date.now());

  const weakestCategory = analytics.recommendations[0]?.category ?? 'third_person_s';

  const pool = useMemo(() => {
    if (focusedCategory === 'all') return QUESTION_BANK;
    return QUESTION_BANK.filter((q) => q.category === focusedCategory);
  }, [focusedCategory]);

  const currentQuestion: Question = pool[questionIndex % pool.length] ?? QUESTION_BANK[0];

  useEffect(() => {
    setTextInput('');
    setSelectedOption('');
    setOrderedTokens([]);
    setShowHint(false);
    setUsedHintInQuestion(false);
    setFeedback(null);
    startTimeRef.current = Date.now();
  }, [currentQuestion.id, focusedCategory]);

  useEffect(() => {
    setQuestionIndex(0);
  }, [focusedCategory]);

  const remainingTokens = useMemo(() => {
    if (!currentQuestion.tokens) return [];
    const usedCounts = new Map<string, number>();
    for (const t of orderedTokens) {
      usedCounts.set(t, (usedCounts.get(t) ?? 0) + 1);
    }
    const available: string[] = [];
    const seenCounts = new Map<string, number>();
    for (const t of currentQuestion.tokens) {
      const seen = seenCounts.get(t) ?? 0;
      const used = usedCounts.get(t) ?? 0;
      if (seen >= used) {
        available.push(t);
      }
      seenCounts.set(t, seen + 1);
    }
    return available;
  }, [currentQuestion.tokens, orderedTokens]);

  const getUserAnswerString = (): string => {
    if (currentQuestion.exerciseType === 'fill_blank') return textInput.trim();
    if (currentQuestion.exerciseType === 'multiple_choice') return selectedOption;
    return orderedTokens.join(' ').trim();
  };

  const canSubmit = !feedback && !submitting && getUserAnswerString().length > 0;

  const handleToggleHint = () => {
    if (!showHint) setUsedHintInQuestion(true);
    setShowHint((prev) => !prev);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!canSubmit) return;

    const rawAnswer = getUserAnswerString();
    const responseTimeMs = Math.max(400, Date.now() - startTimeRef.current);
    const evaluation = evaluateAttempt(currentQuestion, rawAnswer);

    setFeedback(evaluation);
    setSubmitting(true);

    const record: AttemptRecord = {
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      studentName: activeStudent,
      questionId: currentQuestion.id,
      category: currentQuestion.category,
      exerciseType: currentQuestion.exerciseType,
      difficulty: currentQuestion.difficulty,
      prompt: currentQuestion.prompt,
      userAnswer: rawAnswer,
      expectedAnswer: currentQuestion.displayAnswer,
      isCorrect: evaluation.isCorrect,
      errorType: evaluation.errorType,
      responseTimeMs,
      usedHint: usedHintInQuestion,
      timestamp: new Date().toISOString(),
    };

    try {
      await onSubmitAttempt(record);
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    setQuestionIndex((prev) => (prev + 1) % pool.length);
  };

  const recentAttempts = useMemo(() => {
    return [...attempts]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 5);
  }, [attempts]);

  const exerciseTypeLabel =
    currentQuestion.exerciseType === 'fill_blank'
      ? copy.typeFill
      : currentQuestion.exerciseType === 'multiple_choice'
        ? copy.typeChoice
        : copy.typeOrder;

  return (
    <section className="mx-auto max-w-[1280px] px-6 py-8">
      {/* Page Title & Adaptive Trigger */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            {copy.title}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            {copy.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onChangeFocusedCategory(weakestCategory)}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/60 px-4 text-xs font-semibold text-blue-800 dark:text-blue-200 transition-colors hover:bg-blue-100 dark:hover:bg-blue-900/60 whitespace-nowrap shrink-0"
        >
          <Target className="h-4 w-4 text-blue-700 dark:text-blue-400" />
          <span>
            {copy.recommendedDrill}: {getCategoryLabel(weakestCategory, lang, true)}
          </span>
        </button>
      </div>

      {/* Category Filter Segmented Bar */}
      <div className="mt-6 flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1.5">
        {CATEGORIES.map((cat) => {
          const active = focusedCategory === cat;
          const label = cat === 'all' ? copy.allTopics : getCategoryLabel(cat, lang, true);
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onChangeFocusedCategory(cat)}
              className={`rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-slate-900 dark:bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Two-Zone Sandbox Split: 65% Stage / 35% Telemetry Deck */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Zone: Active Exercise Stage */}
        <div className="lg:col-span-8">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
            {/* Unboxed metadata header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
                  {copy.questionLabel} {(questionIndex % pool.length) + 1}/{pool.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>{getCategoryLabel(currentQuestion.category, lang)}</span>
                <span aria-hidden="true">·</span>
                <span>{exerciseTypeLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">
                  {copy.difficultyLabel} {currentQuestion.difficulty}
                </span>
              </div>

              <button
                type="button"
                onClick={handleToggleHint}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 whitespace-nowrap shrink-0"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>{showHint ? copy.hideHint : copy.showHint}</span>
              </button>
            </div>

            {/* Optional Hint Disclosure */}
            {showHint && (
              <div className="mt-4 rounded-lg border border-blue-100 dark:border-blue-900/60 bg-blue-50/60 dark:bg-blue-950/40 px-4 py-3 text-xs text-slate-700 dark:text-slate-300">
                <span className="font-semibold text-blue-900 dark:text-blue-200">
                  {copy.ruleLabel}{' '}
                </span>
                <span className="font-mono text-blue-800 dark:text-blue-300">
                  {currentQuestion.ruleFormula}
                </span>
                <p className="mt-1 text-slate-600 dark:text-slate-400">
                  {lang === 'es' ? currentQuestion.contextHintEs : currentQuestion.contextHintEn}
                </p>
              </div>
            )}

            {/* Question Prompt */}
            <form onSubmit={handleSubmit} className="mt-6">
              <h2 className="font-display text-xl sm:text-2xl font-semibold leading-snug text-slate-900 dark:text-slate-50">
                {currentQuestion.prompt}
              </h2>

              {/* Exercise Mechanic 1: Fill in the blank */}
              {currentQuestion.exerciseType === 'fill_blank' && (
                <div className="mt-6">
                  <input
                    type="text"
                    value={textInput}
                    disabled={Boolean(feedback)}
                    onChange={(e) => setTextInput(e.target.value)}
                    placeholder={copy.inputPlaceholder}
                    autoComplete="off"
                    spellCheck={false}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-3.5 font-mono text-base text-slate-900 dark:text-slate-100 placeholder:font-sans placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-600 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 disabled:opacity-75"
                  />
                </div>
              )}

              {/* Exercise Mechanic 2: Multiple Choice */}
              {currentQuestion.exerciseType === 'multiple_choice' && currentQuestion.options && (
                <div className="mt-6 grid grid-cols-1 gap-2.5">
                  {currentQuestion.options.map((opt, idx) => {
                    const isSelected = selectedOption === opt;
                    const isCorrectOption =
                      feedback &&
                      currentQuestion.acceptedAnswers.some(
                        (a) => a.toLowerCase() === opt.toLowerCase()
                      );
                    const isWrongSelected = feedback && isSelected && !feedback.isCorrect;

                    let stateStyle =
                      'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800/70';
                    if (isCorrectOption) {
                      stateStyle =
                        'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-200 font-medium';
                    } else if (isWrongSelected) {
                      stateStyle =
                        'border-red-400 dark:border-red-500 bg-red-50 dark:bg-red-950/50 text-red-950 dark:text-red-200';
                    } else if (isSelected) {
                      stateStyle =
                        'border-blue-600 dark:border-blue-500 bg-blue-50 dark:bg-blue-950/50 text-blue-950 dark:text-blue-100 font-medium';
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={Boolean(feedback)}
                        onClick={() => setSelectedOption(opt)}
                        className={`flex w-full items-center gap-3 rounded-lg border px-4 py-3.5 text-left text-sm transition-colors ${stateStyle}`}
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-current/20 font-mono text-xs">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Exercise Mechanic 3: Word Order Token Builder */}
              {currentQuestion.exerciseType === 'word_order' && currentQuestion.tokens && (
                <div className="mt-6 space-y-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">{copy.orderHint}</p>

                  {/* Assembled Sentence Drop Zone */}
                  <div className="min-h-[60px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 flex flex-wrap items-center gap-2">
                    {orderedTokens.length === 0 ? (
                      <span className="text-xs text-slate-400 dark:text-slate-500">...</span>
                    ) : (
                      orderedTokens.map((tok, i) => (
                        <button
                          key={`${tok}-${i}`}
                          type="button"
                          disabled={Boolean(feedback)}
                          onClick={() =>
                            setOrderedTokens((prev) => prev.filter((_, idx) => idx !== i))
                          }
                          className="rounded-md border border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm font-medium text-slate-900 dark:text-slate-100 hover:bg-red-50 dark:hover:bg-red-950/50 hover:border-red-200 dark:hover:border-red-800"
                        >
                          {tok}
                        </button>
                      ))
                    )}
                  </div>

                  {/* Available Token Bank */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2">
                      {remainingTokens.map((tok, i) => (
                        <button
                          key={`${tok}-rem-${i}`}
                          type="button"
                          disabled={Boolean(feedback)}
                          onClick={() => setOrderedTokens((prev) => [...prev, tok])}
                          className="rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 transition-colors hover:border-blue-400 hover:text-blue-700 dark:hover:text-blue-300"
                        >
                          {tok}
                        </button>
                      ))}
                    </div>
                    {orderedTokens.length > 0 && !feedback && (
                      <button
                        type="button"
                        onClick={() => setOrderedTokens([])}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>{copy.clearOrder}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Action Controls */}
              <div className="mt-7 flex items-center justify-between gap-4">
                {!feedback ? (
                  <button
                    type="submit"
                    disabled={!canSubmit}
                    className="inline-flex h-11 items-center justify-center rounded-lg bg-blue-700 dark:bg-blue-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-blue-800 dark:hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-600 whitespace-nowrap shrink-0"
                  >
                    {copy.submit}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex h-11 items-center gap-2 rounded-lg bg-slate-900 dark:bg-blue-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:hover:bg-blue-500 whitespace-nowrap shrink-0"
                  >
                    <span>{copy.next}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </form>

            {/* Immediate Linguistic Diagnostic Panel */}
            {feedback && (
              <div
                className={`mt-6 rounded-xl border p-5 ${
                  feedback.isCorrect
                    ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/35'
                    : 'border-red-200 dark:border-red-800/70 bg-red-50/70 dark:bg-red-950/35'
                }`}
              >
                <div className="flex items-start gap-3">
                  {feedback.isCorrect ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-700 dark:text-red-400" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-sm font-semibold ${
                        feedback.isCorrect
                          ? 'text-emerald-900 dark:text-emerald-200'
                          : 'text-red-900 dark:text-red-200'
                      }`}
                    >
                      {feedback.isCorrect ? copy.correctTitle : copy.incorrectTitle}
                    </p>

                    {!feedback.isCorrect && (
                      <div className="mt-2 space-y-1 text-xs text-slate-800 dark:text-slate-200">
                        <p>
                          <span className="font-medium text-slate-600 dark:text-slate-400">
                            {copy.expectedLabel}{' '}
                          </span>
                          <span className="font-mono font-semibold text-emerald-800 dark:text-emerald-300">
                            {currentQuestion.displayAnswer}
                          </span>
                        </p>
                        <p>
                          <span className="font-medium text-slate-600 dark:text-slate-400">
                            {copy.errorTagLabel}{' '}
                          </span>
                          <span className="font-semibold text-red-800 dark:text-red-300">
                            {getErrorLabel(feedback.errorType, lang)}
                          </span>
                        </p>
                      </div>
                    )}

                    <p className="mt-2.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      {lang === 'es' ? feedback.diagnosisEs : feedback.diagnosisEn}
                    </p>

                    <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
                      <span className="font-medium">{copy.ruleLabel} </span>
                      <span className="font-mono text-slate-900 dark:text-slate-100">
                        {feedback.ruleFormula}
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Zone: Live Session Telemetry & Recent Attempts */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
              {copy.sessionTitle}
            </h3>

            <dl className="mt-4 grid grid-cols-3 gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">{copy.accuracy}</dt>
                <dd className="mt-1 font-mono text-xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
                  {analytics.overallAccuracy}%
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">{copy.streak}</dt>
                <dd className="mt-1 font-mono text-xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
                  {analytics.currentStreak}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">{copy.avgSpeed}</dt>
                <dd className="mt-1 font-mono text-xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
                  {analytics.avgResponseMs > 0
                    ? `${(analytics.avgResponseMs / 1000).toFixed(1)}s`
                    : '—'}
                </dd>
              </div>
            </dl>

            <h4 className="mt-5 text-xs font-semibold text-slate-700 dark:text-slate-300">
              {copy.recentLog}
            </h4>

            {recentAttempts.length === 0 ? (
              <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {copy.noAttemptsYet}
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                {recentAttempts.map((att) => (
                  <li key={att.id} className="py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                        {getCategoryLabel(att.category, lang, true)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                          att.isCorrect
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-red-700 dark:text-red-400'
                        }`}
                      >
                        {att.isCorrect ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <AlertTriangle className="h-3.5 w-3.5" />
                        )}
                        <span>{att.isCorrect ? 'OK' : 'Error'}</span>
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="truncate font-mono">{att.userAnswer}</span>
                      <span className="font-mono tabular-nums shrink-0">
                        {(att.responseTimeMs / 1000).toFixed(1)}s
                      </span>
                    </div>
                    {!att.isCorrect && (
                      <p className="mt-0.5 text-[11px] text-red-700 dark:text-red-400">
                        {getErrorLabel(att.errorType, lang)}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
