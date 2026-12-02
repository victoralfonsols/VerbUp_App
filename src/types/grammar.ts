export type UILang = 'es' | 'en';

export type ThemeMode = 'light' | 'dark';

export type ActiveTab =
  | 'practice'
  | 'grammar'
  | 'analytics'
  | 'dataset';

export type SkillCategory =
  | 'third_person_s'
  | 'auxiliaries_do_does'
  | 'negative_form'
  | 'interrogative_order'
  | 'verb_to_be'
  | 'frequency_adverbs';

export type ErrorType =
  | 'NONE'
  | '3RD_PERSON_MISSING_S'
  | 'SPELLING_IES_ES_RULE'
  | 'AUXILIARY_DO_DOES_MISMATCH'
  | 'DOUBLE_CONJUGATION_AFTER_DOES'
  | 'TO_BE_OVERGENERALIZATION'
  | 'ADVERB_PLACEMENT'
  | 'WORD_ORDER_SYNTAX'
  | 'OTHER_MISMATCH';

export type ExerciseType = 'fill_blank' | 'multiple_choice' | 'word_order';

export interface Question {
  id: string;
  category: SkillCategory;
  exerciseType: ExerciseType;
  difficulty: 'A1' | 'A2' | 'B1';
  subject: string;
  baseVerb?: string;
  prompt: string;
  contextHintEs: string;
  contextHintEn: string;
  acceptedAnswers: string[];
  displayAnswer: string;
  options?: string[];
  tokens?: string[];
  ruleFormula: string;
  explanationEs: string;
  explanationEn: string;
}

export interface AttemptRecord {
  id: string;
  studentName: string;
  questionId: string;
  category: SkillCategory;
  exerciseType: ExerciseType;
  difficulty: 'A1' | 'A2' | 'B1';
  prompt: string;
  userAnswer: string;
  expectedAnswer: string;
  isCorrect: boolean;
  errorType: ErrorType;
  responseTimeMs: number;
  usedHint: boolean;
  timestamp: string;
}

export interface EvaluationResult {
  isCorrect: boolean;
  errorType: ErrorType;
  diagnosisEs: string;
  diagnosisEn: string;
  ruleFormula: string;
}

export interface CategoryMetric {
  category: SkillCategory;
  attempts: number;
  correct: number;
  errors: number;
  accuracy: number;
  avgResponseMs: number;
  hintRate: number;
  trendDelta: number;
  status: 'strong' | 'developing' | 'weak' | 'untested';
}

export interface ErrorBreakdown {
  errorType: ErrorType;
  count: number;
  percentageOfErrors: number;
  sampleMistake?: {
    prompt: string;
    userAnswer: string;
    expectedAnswer: string;
  };
}

export interface BatchTrendPoint {
  batchLabel: string;
  accuracy: number;
  avgLatencyMs: number;
  count: number;
}

export interface PracticeRecommendation {
  id: string;
  category: SkillCategory;
  priority: 'high' | 'medium' | 'low';
  accuracy: number;
  errorCount: number;
  dominantError: ErrorType;
  titleEs: string;
  titleEn: string;
  reasonEs: string;
  reasonEn: string;
  actionTipEs: string;
  actionTipEn: string;
}

export interface AnalyticsSummary {
  studentName: string;
  totalAttempts: number;
  totalCorrect: number;
  totalErrors: number;
  overallAccuracy: number;
  avgResponseMs: number;
  medianResponseMs: number;
  currentStreak: number;
  bestStreak: number;
  hintUsageRate: number;
  estimatedCEFR: 'A1' | 'A2' | 'B1' | 'Pending';
  categoryMetrics: CategoryMetric[];
  strongCategories: CategoryMetric[];
  weakCategories: CategoryMetric[];
  errorBreakdown: ErrorBreakdown[];
  trendSeries: BatchTrendPoint[];
  recommendations: PracticeRecommendation[];
}
