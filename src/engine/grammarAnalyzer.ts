import { ERROR_LABELS, getCategoryLabel } from '../i18n/translations.ts';
import type {
  AnalyticsSummary,
  AttemptRecord,
  BatchTrendPoint,
  CategoryMetric,
  ErrorBreakdown,
  ErrorType,
  EvaluationResult,
  PracticeRecommendation,
  Question,
  SkillCategory,
} from '../types/grammar.ts';

const ALL_CATEGORIES: SkillCategory[] = [
  'third_person_s',
  'auxiliaries_do_does',
  'negative_form',
  'interrogative_order',
  'verb_to_be',
  'frequency_adverbs',
];

function normalizeAnswer(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/\s+([?.!,])/g, '$1');
}

function stripPunctuation(raw: string): string {
  return normalizeAnswer(raw).replace(/[?.!,]+$/g, '');
}

/**
 * Deterministic linguistic parser that evaluates a user's Simple Present response
 * and classifies the exact grammatical root cause when an error occurs.
 */
export function evaluateAttempt(question: Question, rawUserAnswer: string): EvaluationResult {
  const userNorm = stripPunctuation(rawUserAnswer);
  const acceptedNorms = question.acceptedAnswers.map(stripPunctuation);

  if (acceptedNorms.includes(userNorm)) {
    return {
      isCorrect: true,
      errorType: 'NONE',
      diagnosisEs: question.explanationEs,
      diagnosisEn: question.explanationEn,
      ruleFormula: question.ruleFormula,
    };
  }

  let errorType: ErrorType = 'OTHER_MISMATCH';
  const base = (question.baseVerb ?? '').toLowerCase();

  // 1. Check To Be overgeneralization (e.g. "is work", "are live", "is have")
  if (
    /\b(am|is|are)\s+(work|works|live|lives|have|has|study|studies|play|plays|detect|update|crash)\b/.test(
      userNorm
    ) ||
    (question.category === 'verb_to_be' && /\b(do|does)\b/.test(userNorm))
  ) {
    errorType = 'TO_BE_OVERGENERALIZATION';
  }
  // 2. Check double conjugation after does / doesn't
  else if (
    /\b(does|doesn't|does not)\b/.test(userNorm) &&
    (userNorm.includes(`${base}s`) ||
      userNorm.includes(`${base}es`) ||
      /\b(likes|updates|crashes|detects|works|plays|studies|has)\b/.test(userNorm))
  ) {
    errorType = 'DOUBLE_CONJUGATION_AFTER_DOES';
  }
  // 3. Check Do / Does auxiliary mismatch
  else if (
    question.category === 'auxiliaries_do_does' ||
    question.category === 'negative_form' ||
    question.category === 'interrogative_order'
  ) {
    const expectsDoes = acceptedNorms.some((a) => /\b(does|doesn't|does not)\b/.test(a));
    const expectsDo = acceptedNorms.some((a) => /\b(do|don't|do not)\b/.test(a));

    if (
      (expectsDoes && /\b(do|don't|do not)\b/.test(userNorm)) ||
      (expectsDo && /\b(does|doesn't|does not)\b/.test(userNorm))
    ) {
      errorType = 'AUXILIARY_DO_DOES_MISMATCH';
    } else if (question.exerciseType === 'word_order' || question.category === 'interrogative_order') {
      errorType = 'WORD_ORDER_SYNTAX';
    }
  }

  // 4. Third person singular rules (-s omission vs -es/-ies spelling)
  if (errorType === 'OTHER_MISMATCH' && question.category === 'third_person_s') {
    if (userNorm === base) {
      errorType = '3RD_PERSON_MISSING_S';
    } else if (
      userNorm === `${base}s` ||
      userNorm === `${base}es` ||
      userNorm === `${base.replace(/y$/, '')}ies` ||
      userNorm === 'haves'
    ) {
      errorType = 'SPELLING_IES_ES_RULE';
    } else {
      errorType = '3RD_PERSON_MISSING_S';
    }
  }

  // 5. Frequency adverbs
  if (errorType === 'OTHER_MISMATCH' && question.category === 'frequency_adverbs') {
    if (/\b(doesn't|don't)\s+never\b/.test(userNorm) || /\b(always|usually|often|never)\b/.test(userNorm)) {
      errorType = 'ADVERB_PLACEMENT';
    } else {
      errorType = 'WORD_ORDER_SYNTAX';
    }
  }

  const errMeta = ERROR_LABELS[errorType];

  return {
    isCorrect: false,
    errorType,
    diagnosisEs: `${errMeta.fixTipEs} ${question.explanationEs}`,
    diagnosisEn: `${errMeta.fixTipEn} ${question.explanationEn}`,
    ruleFormula: question.ruleFormula,
  };
}

/**
 * Computes full Big Data learning analytics: KPIs, strengths, weaknesses,
 * failure taxonomy distribution, batch learning curve, and automated practice recommendations.
 */
export function computeAnalytics(attempts: AttemptRecord[], studentName: string): AnalyticsSummary {
  const sorted = [...attempts].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );

  const totalAttempts = sorted.length;
  const totalCorrect = sorted.filter((a) => a.isCorrect).length;
  const totalErrors = totalAttempts - totalCorrect;
  const overallAccuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

  const latencies = sorted.map((a) => a.responseTimeMs).sort((a, b) => a - b);
  const avgResponseMs =
    totalAttempts > 0 ? Math.round(latencies.reduce((acc, v) => acc + v, 0) / totalAttempts) : 0;
  const medianResponseMs =
    totalAttempts > 0 ? latencies[Math.floor(latencies.length / 2)] : 0;

  const hintUsageRate =
    totalAttempts > 0
      ? Math.round((sorted.filter((a) => a.usedHint).length / totalAttempts) * 100)
      : 0;

  // Streaks
  let currentStreak = 0;
  let bestStreak = 0;
  for (const item of sorted) {
    if (item.isCorrect) {
      currentStreak += 1;
      if (currentStreak > bestStreak) bestStreak = currentStreak;
    } else {
      currentStreak = 0;
    }
  }

  // Per-category metrics
  const categoryMetrics: CategoryMetric[] = ALL_CATEGORIES.map((category) => {
    const items = sorted.filter((a) => a.category === category);
    const count = items.length;
    if (count === 0) {
      return {
        category,
        attempts: 0,
        correct: 0,
        errors: 0,
        accuracy: 0,
        avgResponseMs: 0,
        hintRate: 0,
        trendDelta: 0,
        status: 'untested',
      };
    }

    const correct = items.filter((i) => i.isCorrect).length;
    const errors = count - correct;
    const accuracy = Math.round((correct / count) * 100);
    const avgMs = Math.round(items.reduce((acc, i) => acc + i.responseTimeMs, 0) / count);
    const hintRate = Math.round((items.filter((i) => i.usedHint).length / count) * 100);

    let trendDelta = 0;
    if (count >= 4) {
      const mid = Math.floor(count / 2);
      const firstHalf = items.slice(0, mid);
      const secondHalf = items.slice(mid);
      const acc1 = (firstHalf.filter((i) => i.isCorrect).length / firstHalf.length) * 100;
      const acc2 = (secondHalf.filter((i) => i.isCorrect).length / secondHalf.length) * 100;
      trendDelta = Math.round(acc2 - acc1);
    }

    let status: CategoryMetric['status'] = 'developing';
    if (accuracy >= 75 && count >= 2) {
      status = 'strong';
    } else if (accuracy < 65 || (errors >= 2 && accuracy < 75)) {
      status = 'weak';
    }

    return {
      category,
      attempts: count,
      correct,
      errors,
      accuracy,
      avgResponseMs: avgMs,
      hintRate,
      trendDelta,
      status,
    };
  });

  const strongCategories = categoryMetrics
    .filter((m) => m.status === 'strong')
    .sort((a, b) => b.accuracy - a.accuracy || b.attempts - a.attempts);

  const weakCategories = categoryMetrics
    .filter((m) => m.status === 'weak' || (m.status === 'developing' && m.errors > 0))
    .sort((a, b) => a.accuracy - b.accuracy || b.errors - a.errors);

  // Error taxonomy breakdown
  const errorAttempts = sorted.filter((a) => !a.isCorrect && a.errorType !== 'NONE');
  const errorGroups = new Map<ErrorType, AttemptRecord[]>();
  for (const err of errorAttempts) {
    const list = errorGroups.get(err.errorType) ?? [];
    list.push(err);
    errorGroups.set(err.errorType, list);
  }

  const errorBreakdown: ErrorBreakdown[] = Array.from(errorGroups.entries())
    .map(([errorType, list]) => {
      const latest = list[list.length - 1];
      return {
        errorType,
        count: list.length,
        percentageOfErrors:
          errorAttempts.length > 0 ? Math.round((list.length / errorAttempts.length) * 100) : 0,
        sampleMistake: latest
          ? {
              prompt: latest.prompt,
              userAnswer: latest.userAnswer,
              expectedAnswer: latest.expectedAnswer,
            }
          : undefined,
      };
    })
    .sort((a, b) => b.count - a.count);

  // Batch trend series (chunks of 4 attempts)
  const trendSeries: BatchTrendPoint[] = [];
  const batchSize = totalAttempts <= 12 ? 3 : 4;
  for (let i = 0; i < sorted.length; i += batchSize) {
    const slice = sorted.slice(i, i + batchSize);
    const acc = Math.round((slice.filter((s) => s.isCorrect).length / slice.length) * 100);
    const lat = Math.round(slice.reduce((acc, s) => acc + s.responseTimeMs, 0) / slice.length);
    trendSeries.push({
      batchLabel: `#${Math.floor(i / batchSize) + 1}`,
      accuracy: acc,
      avgLatencyMs: lat,
      count: slice.length,
    });
  }

  // Automated Recommendation Engine
  const recommendations: PracticeRecommendation[] = [];

  const sortedForRec = [...categoryMetrics]
    .filter((m) => m.attempts > 0 && m.accuracy < 85)
    .sort((a, b) => a.accuracy - b.accuracy || b.errors - a.errors);

  for (const metric of sortedForRec.slice(0, 3)) {
    const catErrors = errorAttempts.filter((e) => e.category === metric.category);
    const errorCounts = new Map<ErrorType, number>();
    for (const ce of catErrors) {
      errorCounts.set(ce.errorType, (errorCounts.get(ce.errorType) ?? 0) + 1);
    }
    const dominantError =
      Array.from(errorCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'OTHER_MISMATCH';

    const priority: PracticeRecommendation['priority'] =
      metric.accuracy < 55 ? 'high' : metric.accuracy < 75 ? 'medium' : 'low';

    const errMeta = ERROR_LABELS[dominantError];

    recommendations.push({
      id: `rec-${metric.category}`,
      category: metric.category,
      priority,
      accuracy: metric.accuracy,
      errorCount: metric.errors,
      dominantError,
      titleEs: `Reforzar ${getCategoryLabel(metric.category, 'es')}`,
      titleEn: `Reinforce ${getCategoryLabel(metric.category, 'en')}`,
      reasonEs: `Precisión actual de ${metric.accuracy}% (${metric.errors} fallos en ${metric.attempts} intentos). Patrón dominante: ${errMeta.es}.`,
      reasonEn: `Current accuracy is ${metric.accuracy}% (${metric.errors} failures across ${metric.attempts} attempts). Dominant pattern: ${errMeta.en}.`,
      actionTipEs: errMeta.fixTipEs,
      actionTipEn: errMeta.fixTipEn,
    });
  }

  // Recommend untested categories if fewer than 3 recommendations exist
  const untested = categoryMetrics.filter((m) => m.attempts === 0);
  for (const u of untested) {
    if (recommendations.length >= 3) break;
    recommendations.push({
      id: `rec-${u.category}`,
      category: u.category,
      priority: 'medium',
      accuracy: 0,
      errorCount: 0,
      dominantError: 'NONE',
      titleEs: `Explorar ${getCategoryLabel(u.category, 'es')}`,
      titleEn: `Explore ${getCategoryLabel(u.category, 'en')}`,
      reasonEs: 'Aún no registras intentos en esta competencia clave del Simple Present.',
      reasonEn: 'No attempts logged yet in this core Simple Present competency.',
      actionTipEs: 'Completa una serie de 4 ejercicios para medir tu dominio inicial.',
      actionTipEn: 'Complete a 4-question drill to establish your baseline.',
    });
  }

  let estimatedCEFR: AnalyticsSummary['estimatedCEFR'] = 'Pending';
  if (totalAttempts >= 5) {
    if (overallAccuracy >= 85) estimatedCEFR = 'B1';
    else if (overallAccuracy >= 65) estimatedCEFR = 'A2';
    else estimatedCEFR = 'A1';
  }

  return {
    studentName,
    totalAttempts,
    totalCorrect,
    totalErrors,
    overallAccuracy,
    avgResponseMs,
    medianResponseMs,
    currentStreak,
    bestStreak,
    hintUsageRate,
    estimatedCEFR,
    categoryMetrics,
    strongCategories,
    weakCategories,
    errorBreakdown,
    trendSeries,
    recommendations,
  };
}
