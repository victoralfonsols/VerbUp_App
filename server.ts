import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { generateClassroomBaseline } from './src/data/questionBank.ts';
import { computeAnalytics } from './src/engine/grammarAnalyzer.ts';
import type { AttemptRecord } from './src/types/grammar.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const TELEMETRY_FILE = path.join(DATA_DIR, 'telemetry.json');
const PORT = Number(process.env.PORT) || 3000;

interface TelemetryStore {
  attempts: AttemptRecord[];
}

let memoryStore: TelemetryStore | null = null;

function ensureStore(): TelemetryStore {
  if (memoryStore) return memoryStore;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(TELEMETRY_FILE)) {
      const initial: TelemetryStore = {
        attempts: generateClassroomBaseline('Demo Student'),
      };
      fs.writeFileSync(TELEMETRY_FILE, JSON.stringify(initial, null, 2), 'utf-8');
      memoryStore = initial;
      return initial;
    }
    const raw = fs.readFileSync(TELEMETRY_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as TelemetryStore;
    memoryStore = Array.isArray(parsed.attempts) ? parsed : { attempts: [] };
    return memoryStore;
  } catch {
    memoryStore = { attempts: generateClassroomBaseline('Demo Student') };
    return memoryStore;
  }
}

function saveStore(store: TelemetryStore): void {
  memoryStore = store;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(TELEMETRY_FILE, JSON.stringify(store, null, 2), 'utf-8');
  } catch {
    // Keep operating with in-memory store if filesystem is read-only
  }
}

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Initialize telemetry store on startup
  ensureStore();

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.get('/api/students', (_req, res) => {
    const store = ensureStore();
    const names = Array.from(new Set(store.attempts.map((a) => a.studentName)));
    if (!names.includes('Demo Student')) names.unshift('Demo Student');
    if (!names.includes('Live Classroom')) names.push('Live Classroom');
    res.json({ students: names });
  });

  app.get('/api/attempts', (req, res) => {
    const store = ensureStore();
    const student = typeof req.query.student === 'string' ? req.query.student.trim() : '';
    const filtered =
      student && student !== 'ALL'
        ? store.attempts.filter((a) => a.studentName === student)
        : store.attempts;
    res.json({ attempts: filtered });
  });

  app.post('/api/attempts', (req, res) => {
    const payload = req.body as Partial<AttemptRecord>;
    if (
      !payload ||
      typeof payload.studentName !== 'string' ||
      typeof payload.questionId !== 'string' ||
      typeof payload.category !== 'string' ||
      typeof payload.userAnswer !== 'string' ||
      typeof payload.expectedAnswer !== 'string' ||
      typeof payload.isCorrect !== 'boolean'
    ) {
      res.status(400).json({ error: 'Invalid attempt payload' });
      return;
    }

    const record: AttemptRecord = {
      id:
        typeof payload.id === 'string' && payload.id.trim()
          ? payload.id
          : `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      studentName: payload.studentName.trim() || 'Live Classroom',
      questionId: payload.questionId,
      category: payload.category,
      exerciseType: payload.exerciseType ?? 'fill_blank',
      difficulty: payload.difficulty ?? 'A1',
      prompt: typeof payload.prompt === 'string' ? payload.prompt : '',
      userAnswer: payload.userAnswer,
      expectedAnswer: payload.expectedAnswer,
      isCorrect: payload.isCorrect,
      errorType: payload.errorType ?? 'NONE',
      responseTimeMs:
        typeof payload.responseTimeMs === 'number' && payload.responseTimeMs >= 0
          ? Math.round(payload.responseTimeMs)
          : 2500,
      usedHint: Boolean(payload.usedHint),
      timestamp:
        typeof payload.timestamp === 'string' ? payload.timestamp : new Date().toISOString(),
    };

    const store = ensureStore();
    store.attempts.push(record);
    saveStore(store);

    const studentAttempts = store.attempts.filter((a) => a.studentName === record.studentName);
    const analytics = computeAnalytics(studentAttempts, record.studentName);

    res.status(201).json({ attempt: record, analytics });
  });

  app.post('/api/attempts/seed', (req, res) => {
    const studentName =
      typeof req.body?.studentName === 'string' && req.body.studentName.trim()
        ? req.body.studentName.trim()
        : 'Demo Student';

    const store = ensureStore();
    // Remove existing attempts for that profile before seeding clean classroom sample
    store.attempts = store.attempts.filter((a) => a.studentName !== studentName);
    const seeded = generateClassroomBaseline(studentName);
    store.attempts.push(...seeded);
    saveStore(store);

    res.json({
      attempts: seeded,
      analytics: computeAnalytics(seeded, studentName),
    });
  });

  app.delete('/api/attempts', (req, res) => {
    const student = typeof req.query.student === 'string' ? req.query.student.trim() : '';
    const store = ensureStore();
    if (student && student !== 'ALL') {
      store.attempts = store.attempts.filter((a) => a.studentName !== student);
    } else {
      store.attempts = [];
    }
    saveStore(store);
    res.json({ ok: true });
  });

  app.get('/api/analytics', (req, res) => {
    const student =
      typeof req.query.student === 'string' && req.query.student.trim()
        ? req.query.student.trim()
        : 'Demo Student';
    const store = ensureStore();
    const studentAttempts =
      student === 'ALL'
        ? store.attempts
        : store.attempts.filter((a) => a.studentName === student);
    res.json({ analytics: computeAnalytics(studentAttempts, student) });
  });

  app.get('/api/export/csv', (req, res) => {
    const student = typeof req.query.student === 'string' ? req.query.student.trim() : '';
    const store = ensureStore();
    const rows =
      student && student !== 'ALL'
        ? store.attempts.filter((a) => a.studentName === student)
        : store.attempts;

    const headers = [
      'id',
      'timestamp',
      'student_name',
      'question_id',
      'category',
      'exercise_type',
      'difficulty',
      'prompt',
      'user_answer',
      'expected_answer',
      'is_correct',
      'error_type',
      'response_time_ms',
      'used_hint',
    ];

    const lines = [
      headers.join(','),
      ...rows.map((r) =>
        [
          escapeCsvCell(r.id),
          escapeCsvCell(r.timestamp),
          escapeCsvCell(r.studentName),
          escapeCsvCell(r.questionId),
          escapeCsvCell(r.category),
          escapeCsvCell(r.exerciseType),
          escapeCsvCell(r.difficulty),
          escapeCsvCell(r.prompt),
          escapeCsvCell(r.userAnswer),
          escapeCsvCell(r.expectedAnswer),
          escapeCsvCell(r.isCorrect),
          escapeCsvCell(r.errorType),
          escapeCsvCell(r.responseTimeMs),
          escapeCsvCell(r.usedHint),
        ].join(',')
      ),
    ];

    const csv = `\uFEFF${lines.join('\r\n')}`;
    const filename = `simple_present_telemetry_${(student || 'all').toLowerCase().replace(/\s+/g, '_')}.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csv);
  });

  app.get('/api/export/json', (req, res) => {
    const student = typeof req.query.student === 'string' ? req.query.student.trim() : '';
    const store = ensureStore();
    const rows =
      student && student !== 'ALL'
        ? store.attempts.filter((a) => a.studentName === student)
        : store.attempts;

    const filename = `simple_present_telemetry_${(student || 'all').toLowerCase().replace(/\s+/g, '_')}.json`;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(JSON.stringify({ exportedAt: new Date().toISOString(), count: rows.length, attempts: rows }, null, 2));
  });

  const httpServer = http.createServer(app);
  const disableHmr = process.env.DISABLE_HMR === 'true';

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : { server: httpServer },
      },
      plugins: disableHmr
        ? [
            {
              name: 'disable-vite-client-ws',
              transform(code, id) {
                if (id.includes('vite/dist/client/client.mjs')) {
                  return code.replace(
                    'transport.connect(createHMRHandler(handleMessage));',
                    '/* HMR WebSocket disabled via DISABLE_HMR */'
                  );
                }
              },
            },
          ]
        : [],
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`VerbUp server running on http://localhost:${PORT}`);
  });
}

startServer();
