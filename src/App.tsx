import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { DatasetExplorer } from './components/DatasetExplorer';
import { GrammarLab } from './components/GrammarLab';
import { Header } from './components/Header';
import { PracticeArena } from './components/PracticeArena';
import { WorkspaceToolbar } from './components/WorkspaceToolbar';
import { generateClassroomBaseline } from './data/questionBank';
import { computeAnalytics } from './engine/grammarAnalyzer';
import { ActiveTab, AttemptRecord, SkillCategory, ThemeMode, UILang } from './types/grammar';

const STORAGE_KEY_PREFIX = 'verbup_attempts_v1_';
const LEGACY_STORAGE_KEY_PREFIX = 'presentlab_attempts_v1_';
const THEME_STORAGE_KEY = 'verbup_theme_v1';

function loadInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage issues
  }
  return 'light';
}

function loadLocalAttempts(student: string): AttemptRecord[] {
  try {
    const raw =
      localStorage.getItem(`${STORAGE_KEY_PREFIX}${student}`) ??
      localStorage.getItem(`${LEGACY_STORAGE_KEY_PREFIX}${student}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalAttempts(student: string, attempts: AttemptRecord[]): void {
  try {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}${student}`, JSON.stringify(attempts));
  } catch {
    // Ignore storage quota issues
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('practice');
  const [lang, setLang] = useState<UILang>('es');
  const [theme, setTheme] = useState<ThemeMode>(loadInitialTheme);
  const [students, setStudents] = useState<string[]>(['Demo Student', 'Live Classroom']);
  const [activeStudent, setActiveStudent] = useState<string>('Demo Student');
  const [attempts, setAttempts] = useState<AttemptRecord[]>([]);
  const [focusedCategory, setFocusedCategory] = useState<SkillCategory | 'all'>('all');
  const [loading, setLoading] = useState<boolean>(true);

  // Sync theme class onto <html> element
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const fetchStudentList = useCallback(async () => {
    try {
      const res = await fetch('/api/students');
      if (!res.ok) return;
      const data = (await res.json()) as { students?: string[] };
      if (Array.isArray(data.students) && data.students.length > 0) {
        setStudents((prev) => Array.from(new Set([...data.students!, ...prev])));
      }
    } catch {
      // Keep default profile list on offline fallback
    }
  }, []);

  const fetchAttempts = useCallback(async (studentName: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/attempts?student=${encodeURIComponent(studentName)}`);
      if (res.ok) {
        const data = (await res.json()) as { attempts?: AttemptRecord[] };
        if (Array.isArray(data.attempts)) {
          setAttempts(data.attempts);
          saveLocalAttempts(studentName, data.attempts);
          return;
        }
      }
      throw new Error('Fallback to local');
    } catch {
      const local = loadLocalAttempts(studentName);
      if (local.length > 0) {
        setAttempts(local);
      } else if (studentName === 'Demo Student') {
        const seeded = generateClassroomBaseline('Demo Student');
        setAttempts(seeded);
        saveLocalAttempts('Demo Student', seeded);
      } else {
        setAttempts([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStudentList();
  }, [fetchStudentList]);

  useEffect(() => {
    fetchAttempts(activeStudent);
  }, [activeStudent, fetchAttempts]);

  const analytics = useMemo(
    () => computeAnalytics(attempts, activeStudent),
    [attempts, activeStudent]
  );

  const handleAddStudent = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setStudents((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
    setActiveStudent(clean);
  };

  const handleSubmitAttempt = async (record: AttemptRecord) => {
    const nextAttempts = [...attempts, record];
    setAttempts(nextAttempts);
    saveLocalAttempts(activeStudent, nextAttempts);

    try {
      await fetch('/api/attempts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(record),
      });
    } catch {
      // Already saved locally
    }
  };

  const handleSeedSample = async () => {
    try {
      const res = await fetch('/api/attempts/seed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentName: activeStudent }),
      });
      if (res.ok) {
        const data = (await res.json()) as { attempts?: AttemptRecord[] };
        if (Array.isArray(data.attempts)) {
          setAttempts(data.attempts);
          saveLocalAttempts(activeStudent, data.attempts);
          return;
        }
      }
    } catch {
      // Fallback below
    }
    const localSeed = generateClassroomBaseline(activeStudent);
    setAttempts(localSeed);
    saveLocalAttempts(activeStudent, localSeed);
  };

  const handleResetProfile = async () => {
    setAttempts([]);
    saveLocalAttempts(activeStudent, []);
    try {
      await fetch(`/api/attempts?student=${encodeURIComponent(activeStudent)}`, {
        method: 'DELETE',
      });
    } catch {
      // Ignored
    }
  };

  const handlePracticeWeakness = (category: SkillCategory) => {
    setFocusedCategory(category);
    setActiveTab('practice');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        lang={lang}
        onStartPractice={() => setActiveTab('practice')}
      />

      <WorkspaceToolbar
        students={students}
        activeStudent={activeStudent}
        onSelectStudent={setActiveStudent}
        onAddStudent={handleAddStudent}
        lang={lang}
        onChangeLang={setLang}
        theme={theme}
        onChangeTheme={setTheme}
        totalAttempts={analytics.totalAttempts}
        overallAccuracy={analytics.overallAccuracy}
      />

      <main className="flex-1">
        {loading && attempts.length === 0 ? (
          <div className="mx-auto max-w-[1280px] px-6 py-12">
            <div className="h-64 animate-pulse rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900" />
          </div>
        ) : (
          <>
            {activeTab === 'practice' && (
              <PracticeArena
                lang={lang}
                activeStudent={activeStudent}
                analytics={analytics}
                attempts={attempts}
                focusedCategory={focusedCategory}
                onChangeFocusedCategory={setFocusedCategory}
                onSubmitAttempt={handleSubmitAttempt}
              />
            )}

            {activeTab === 'grammar' && <GrammarLab lang={lang} />}

            {activeTab === 'analytics' && (
              <AnalyticsDashboard
                lang={lang}
                analytics={analytics}
                onPracticeWeakness={handlePracticeWeakness}
                onGoPractice={() => setActiveTab('practice')}
                onLoadSample={handleSeedSample}
              />
            )}

            {activeTab === 'dataset' && (
              <DatasetExplorer
                lang={lang}
                activeStudent={activeStudent}
                attempts={attempts}
                onSeedSample={handleSeedSample}
                onResetProfile={handleResetProfile}
              />
            )}
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-4">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-2 px-6 text-xs text-slate-500 dark:text-slate-400">
          <span>VerbUp · Simple Present Learning & Analytics</span>
          <span>
            {lang === 'es'
              ? 'Proyecto interdisciplinario: Programación & Big Data'
              : 'Interdisciplinary Project: Programming & Big Data'}
          </span>
        </div>
      </footer>
    </div>
  );
}
