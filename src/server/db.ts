import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { PRESET_SELLERS, QUESTIONS } from '../shared/questions.ts';
import type {
  ActionPlanItem,
  QuestionAnswerPayload,
  QuestionEvaluationResult,
  QuestionValidationOverride,
  RetakeAuthorization,
  SubmissionRecord,
} from '../shared/types.ts';

const BLOBS_STORE_NAME = 'thermo-iso-avaliacoes';

function isNetlifyEnvironment(): boolean {
  return Boolean(
    process.env.NETLIFY ||
      process.env.NETLIFY_BLOBS_CONTEXT ||
      process.env.AWS_LAMBDA_FUNCTION_NAME ||
      (globalThis as Record<string, unknown>).netlifyBlobsContext
  );
}

export function normalizeSellerKey(sellerId: string, sellerName: string): string {
  if (sellerId && sellerId !== 'outro') {
    return sellerId.trim().toLowerCase();
  }
  return `custom:${sellerName
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')}`;
}

function getDefaultInitialPlans(now: string): ActionPlanItem[] {
  return [
    {
      id: 'plan-team-1',
      scope: 'team',
      sellerName: 'Todo o time (8 vendedores)',
      gapTopic: 'Construtivos: Moldura (resina elastomérica vs 1F), Shaft (vs drywall) e Monopainel',
      actionDescription:
        'Workshop técnico prático com amostras físicas de Moldura, Shaft e Monopainel + simulação de quebra de objeção ("EPS é isopor e pega fogo" — NBR 11752 Classe F) para elevar base técnica de ~3 para 6.',
      responsible: 'Gestor Comercial + Engenharia Thermo-Iso',
      deadline: '15 dias após fechamento da rodada',
      currentStage: 'nota_3',
      status: 'pendente',
      updatedAt: now,
    },
    {
      id: 'plan-team-2',
      scope: 'team',
      sellerName: 'Todo o time (8 vendedores)',
      gapTopic:
        'Recortados de Bataguassu: 7 linhas (Lajota, Placas, Colchão, Telha, IsoBaldrame, GeoSolution)',
      actionDescription:
        'Treinamento focado por vertical (Lajeiros, Perfiladoras de Telha e Colchoeiros) com matriz de aplicação, densidade e argumento de custo total vs substituto.',
      responsible: 'Gestor Comercial + Unidade Bataguassu',
      deadline: '25 dias após fechamento da rodada',
      currentStage: 'meta_6',
      status: 'pendente',
      updatedAt: now,
    },
    {
      id: 'plan-team-3',
      scope: 'team',
      sellerName: 'Todo o time (8 vendedores)',
      gapTopic:
        'Mercado e carteira: régua de 5 pontos (empresa, decisor + cargo, número com unidade, prazo concreto e próximo passo datado)',
      actionDescription:
        'Revisão semanal 1:1 de funil exigindo 100% dos lajeiros, telheiros e colchoeiros visitados, top 3 contas mapeadas com decisor e pelo menos 2 agendas confirmadas para visita da diretoria (meta nota 7–8).',
      responsible: 'Gestor Comercial + Vendedores Regionais',
      deadline: 'Reavaliação oficial em 45 dias',
      currentStage: 'meta_7_8',
      status: 'pendente',
      updatedAt: now,
    },
  ];
}

// ============================================================================
// DRIVER 1: BUILT-IN NODE:SQLITE (ZERO NATIVE BUILD / NO NODE-GYP)
// ============================================================================
let sqliteInstancePromise: Promise<DatabaseSync> | null = null;

function resolveDatabaseFilePath(): string {
  const baseDataDir = path.resolve(process.cwd(), 'data');
  const configured = process.env.DATABASE_PATH?.trim();
  if (!configured) {
    fs.mkdirSync(baseDataDir, { recursive: true });
    return path.join(baseDataDir, 'avaliacoes.db');
  }
  const resolved = path.resolve(process.cwd(), configured);
  fs.mkdirSync(path.dirname(resolved), { recursive: true });
  return resolved;
}

async function getSqliteDb(): Promise<DatabaseSync> {
  if (!sqliteInstancePromise) {
    sqliteInstancePromise = (async () => {
      const { DatabaseSync } = await import('node:sqlite');
      const dbPath = resolveDatabaseFilePath();
      const db = new DatabaseSync(dbPath);
      db.exec('PRAGMA journal_mode = WAL;');
      db.exec('PRAGMA foreign_keys = ON;');

      db.exec(`
        CREATE TABLE IF NOT EXISTS submissions (
          id TEXT PRIMARY KEY,
          seller_id TEXT NOT NULL,
          seller_name TEXT NOT NULL,
          region TEXT NOT NULL,
          is_custom_seller INTEGER NOT NULL DEFAULT 0,
          started_at TEXT NOT NULL,
          submitted_at TEXT NOT NULL,
          duration_seconds INTEGER NOT NULL DEFAULT 0,
          answers_json TEXT NOT NULL,
          evaluation_json TEXT NOT NULL,
          score_construtivos REAL NOT NULL,
          score_recortados REAL NOT NULL,
          score_mercado REAL NOT NULL,
          score_geral REAL NOT NULL,
          manager_notes TEXT NOT NULL DEFAULT '',
          is_test_simulation INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS retake_authorizations (
          seller_key TEXT PRIMARY KEY,
          seller_name TEXT NOT NULL,
          authorized_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS action_plans (
          id TEXT PRIMARY KEY,
          scope TEXT NOT NULL,
          seller_name TEXT NOT NULL DEFAULT '',
          gap_topic TEXT NOT NULL,
          action_description TEXT NOT NULL,
          responsible TEXT NOT NULL,
          deadline TEXT NOT NULL,
          current_stage TEXT NOT NULL DEFAULT 'nota_3',
          status TEXT NOT NULL DEFAULT 'pendente',
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS question_validations (
          question_id TEXT PRIMARY KEY,
          validated_expected_answer TEXT NOT NULL,
          validated_by_manager INTEGER NOT NULL DEFAULT 0,
          manager_note TEXT NOT NULL DEFAULT '',
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS manager_auth (
          id INTEGER PRIMARY KEY CHECK (id = 1),
          password_hash TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS app_meta (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        );
      `);

      // Safe schema migration for existing DBs without is_test_simulation column
      const cols = db.prepare('PRAGMA table_info(submissions)').all() as Array<{ name: string }>;
      if (!cols.some((c) => c.name === 'is_test_simulation')) {
        db.exec('ALTER TABLE submissions ADD COLUMN is_test_simulation INTEGER NOT NULL DEFAULT 0;');
      }

      const existingPlansCount = db
        .prepare('SELECT COUNT(*) as total FROM action_plans')
        .get() as { total: number };

      if (Number(existingPlansCount.total) === 0) {
        const now = new Date().toISOString();
        const initialPlans = getDefaultInitialPlans(now);
        const insertPlan = db.prepare(`
          INSERT INTO action_plans (id, scope, seller_name, gap_topic, action_description, responsible, deadline, current_stage, status, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);
        db.exec('BEGIN');
        try {
          for (const item of initialPlans) {
            insertPlan.run(
              item.id,
              item.scope,
              item.sellerName,
              item.gapTopic,
              item.actionDescription,
              item.responsible,
              item.deadline,
              item.currentStage,
              item.status,
              item.updatedAt
            );
          }
          db.exec('COMMIT');
        } catch (err) {
          db.exec('ROLLBACK');
          throw err;
        }
      }

      const insertValidation = db.prepare(`
        INSERT OR IGNORE INTO question_validations (question_id, validated_expected_answer, validated_by_manager, manager_note, updated_at)
        VALUES (?, ?, 0, ?, ?)
      `);
      const nowIso = new Date().toISOString();
      for (const q of QUESTIONS) {
        if (q.needsValidation) {
          insertValidation.run(q.id, q.expectedAnswer, q.validationNote || '', nowIso);
        }
      }

      return db;
    })();
  }
  return sqliteInstancePromise;
}

// ============================================================================
// DRIVER 2: NETLIFY BLOBS (PERSISTENT STORAGE ON NETLIFY SERVERLESS)
// ============================================================================
let blobsSeeded = false;

async function getNetlifyStore() {
  const { getStore } = await import('@netlify/blobs');
  const store = getStore(BLOBS_STORE_NAME);
  if (!blobsSeeded) {
    const marker = (await store.get('meta/seeded_v1', { type: 'json' })) as {
      seeded?: boolean;
    } | null;
    if (!marker?.seeded) {
      const now = new Date().toISOString();
      const initialPlans = getDefaultInitialPlans(now);
      for (const plan of initialPlans) {
        await store.setJSON(`action_plans/${plan.id}`, plan);
      }
      for (const q of QUESTIONS) {
        if (q.needsValidation) {
          const item: QuestionValidationOverride = {
            questionId: q.id,
            validatedExpectedAnswer: q.expectedAnswer,
            validatedByManager: false,
            managerNote: q.validationNote || '',
            updatedAt: now,
          };
          await store.setJSON(`question_validations/${q.id}`, item);
        }
      }
      await store.setJSON('meta/seeded_v1', { seeded: true, seededAt: now });
    }
    blobsSeeded = true;
  }
  return store;
}

function mapSubmissionRow(row: {
  id: string;
  seller_id: string;
  seller_name: string;
  region: string;
  is_custom_seller: number;
  started_at: string;
  submitted_at: string;
  duration_seconds: number;
  answers_json: string;
  evaluation_json: string;
  score_construtivos: number;
  score_recortados: number;
  score_mercado: number;
  score_geral: number;
  manager_notes: string;
  is_test_simulation?: number;
}): SubmissionRecord {
  return {
    id: row.id,
    sellerId: row.seller_id,
    sellerName: row.seller_name,
    region: row.region,
    isCustomSeller: Boolean(row.is_custom_seller),
    startedAt: row.started_at,
    submittedAt: row.submitted_at,
    durationSeconds: row.duration_seconds,
    answers: JSON.parse(row.answers_json) as Record<string, QuestionAnswerPayload>,
    evaluations: JSON.parse(row.evaluation_json) as QuestionEvaluationResult[],
    scoreConstrutivos: row.score_construtivos,
    scoreRecortados: row.score_recortados,
    scoreMercado: row.score_mercado,
    scoreGeral: row.score_geral,
    managerNotes: row.manager_notes || '',
    isTestSimulation: Boolean(row.is_test_simulation),
  };
}

// ============================================================================
// UNIFIED ASYNC REPOSITORY API
// ============================================================================
export async function getOrCreateSessionSecret(): Promise<string> {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }

  if (isNetlifyEnvironment()) {
    const store = await getNetlifyStore();
    const existing = (await store.get('meta/session_secret', { type: 'json' })) as {
      value?: string;
    } | null;
    if (existing?.value && existing.value.length >= 32) {
      return existing.value;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    await store.setJSON('meta/session_secret', { value: generated });
    return generated;
  }

  const db = await getSqliteDb();
  const row = db
    .prepare('SELECT value FROM app_meta WHERE key = ?')
    .get('session_secret') as { value: string } | undefined;
  if (row?.value && row.value.length >= 32) {
    return row.value;
  }
  const generated = crypto.randomBytes(32).toString('hex');
  db.prepare(
    'INSERT INTO app_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO NOTHING'
  ).run('session_secret', generated);
  const finalRow = db
    .prepare('SELECT value FROM app_meta WHERE key = ?')
    .get('session_secret') as { value: string };
  return finalRow.value;
}

export async function getManagerAuthRow(): Promise<
  { password_hash: string; updated_at: string } | undefined
> {
  if (isNetlifyEnvironment()) {
    const store = await getNetlifyStore();
    const row = (await store.get('meta/manager_auth', { type: 'json' })) as {
      password_hash?: string;
      updated_at?: string;
    } | null;
    if (!row?.password_hash) return undefined;
    return {
      password_hash: row.password_hash,
      updated_at: row.updated_at || new Date().toISOString(),
    };
  }

  const db = await getSqliteDb();
  return db
    .prepare('SELECT password_hash, updated_at FROM manager_auth WHERE id = 1')
    .get() as { password_hash: string; updated_at: string } | undefined;
}

export async function saveManagerPasswordHash(passwordHash: string): Promise<void> {
  const now = new Date().toISOString();
  if (isNetlifyEnvironment()) {
    const store = await getNetlifyStore();
    await store.setJSON('meta/manager_auth', {
      password_hash: passwordHash,
      updated_at: now,
    });
    return;
  }

  const db = await getSqliteDb();
  db.prepare(`
    INSERT INTO manager_auth (id, password_hash, updated_at)
    VALUES (1, ?, ?)
    ON CONFLICT(id) DO UPDATE SET password_hash = excluded.password_hash, updated_at = excluded.updated_at
  `).run(passwordHash, now);
}

export async function getQuestionValidationOverrides(): Promise<
  Record<string, QuestionValidationOverride>
> {
  if (isNetlifyEnvironment()) {
    const store = await getNetlifyStore();
    const { blobs } = await store.list({ prefix: 'question_validations/' });
    const entries = await Promise.all(
      blobs.map(
        (b) => store.get(b.key, { type: 'json' }) as Promise<QuestionValidationOverride | null>
      )
    );
    const map: Record<string, QuestionValidationOverride> = {};
    for (const item of entries) {
      if (item?.questionId) {
        map[item.questionId] = item;
      }
    }
    return map;
  }

  const db = await getSqliteDb();
  const rows = db
    .prepare(
      'SELECT question_id, validated_expected_answer, validated_by_manager, manager_note, updated_at FROM question_validations'
    )
    .all() as Array<{
    question_id: string;
    validated_expected_answer: string;
    validated_by_manager: number;
    manager_note: string;
    updated_at: string;
  }>;

  const map: Record<string, QuestionValidationOverride> = {};
  for (const r of rows) {
    map[r.question_id] = {
      questionId: r.question_id,
      validatedExpectedAnswer: r.validated_expected_answer,
      validatedByManager: Boolean(r.validated_by_manager),
      managerNote: r.manager_note,
      updatedAt: r.updated_at,
    };
  }
  return map;
}

export async function upsertQuestionValidation(override: {
  questionId: string;
  validatedExpectedAnswer: string;
  validatedByManager: boolean;
  managerNote: string;
}): Promise<QuestionValidationOverride> {
  const updatedAt = new Date().toISOString();
  const saved: QuestionValidationOverride = {
    questionId: override.questionId,
    validatedExpectedAnswer: override.validatedExpectedAnswer,
    validatedByManager: override.validatedByManager,
    managerNote: override.managerNote,
    updatedAt,
  };

  if (isNetlifyEnvironment()) {
    const store = await getNetlifyStore();
    await store.setJSON(`question_validations/${override.questionId}`, saved);
    return saved;
  }

  const db = await getSqliteDb();
  db.prepare(`
    INSERT INTO question_validations (question_id, validated_expected_answer, validated_by_manager, manager_note, updated_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(question_id) DO UPDATE SET
      validated_expected_answer = excluded.validated_expected_answer,
      validated_by_manager = excluded.validated_by_manager,
      manager_note = excluded.manager_note,
      updated_at = excluded.updated_at
  `).run(
    override.questionId,
    override.validatedExpectedAnswer,
    override.validatedByManager ? 1 : 0,
    override.managerNote,
    updatedAt
  );

  return saved;
}

export async function insertSubmission(record: SubmissionRecord): Promise<void> {
  if (isNetlifyEnvironment()) {
    const store = await getNetlifyStore();
    await store.setJSON(`submissions/${record.id}`, {
      ...record,
      isTestSimulation: Boolean(record.isTestSimulation),
    });
    return;
  }

  const db = await getSqliteDb();
  db.prepare(`
    INSERT INTO submissions (
      id, seller_id, seller_name, region, is_custom_seller,
      started_at, submitted_at, duration_seconds,
      answers_json, evaluation_json,
      score_construtivos, score_recortados, score_mercado, score_geral,
      manager_notes, is_test_simulation
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    record.id,
    record.sellerId,
    record.sellerName,
    record.region,
    record.isCustomSeller ? 1 : 0,
    record.startedAt,
    record.submittedAt,
    record.durationSeconds,
    JSON.stringify(record.answers),
    JSON.stringify(record.evaluations),
    record.scoreConstrutivos,
    record.scoreRecortados,
    record.scoreMercado,
    record.scoreGeral,
    record.managerNotes,
    record.isTestSimulation ? 1 : 0
  );
}

export async function listSubmissions(): Promise<SubmissionRecord[]> {
  if (isNetlifyEnvironment()) {
    const store = await getNetlifyStore();
    const { blobs } = await store.list({ prefix: 'submissions/' });
    const items = await Promise.all(
      blobs.map((b) => store.get(b.key, { type: 'json' }) as Promise<SubmissionRecord | null>)
    );
    return items
      .filter((item): item is SubmissionRecord => Boolean(item && item.id))
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  }

  const db = await getSqliteDb();
  const rows = db
    .prepare('SELECT * FROM submissions ORDER BY submitted_at DESC')
    .all() as Parameters<typeof mapSubmissionRow>[0][];
  return rows.map(mapSubmissionRow);
}

export async function getSubmissionById(id: string): Promise<SubmissionRecord | null> {
  if (isNetlifyEnvironment()) {
    const store = await getNetlifyStore();
    const item = (await store.get(`submissions/${id}`, {
      type: 'json',
    })) as SubmissionRecord | null;
    return item || null;
  }

  const db = await getSqliteDb();
  const row = db
    .prepare('SELECT * FROM submissions WHERE id = ?')
    .get(id) as Parameters<typeof mapSubmissionRow>[0] | undefined;
  return row ? mapSubmissionRow(row) : null;
}

export async function updateSubmissionCalibration(
  id: string,
  evaluations: QuestionEvaluationResult[],
  scores: {
    scoreConstrutivos: number;
    scoreRecortados: number;
    scoreMercado: number;
    scoreGeral: number;
  },
  managerNotes: string,
  isTestSimulation?: boolean
): Promise<SubmissionRecord | null> {
  if (isNetlifyEnvironment()) {
    const existing = await getSubmissionById(id);
    if (!existing) return null;
    const updated: SubmissionRecord = {
      ...existing,
      evaluations,
      scoreConstrutivos: scores.scoreConstrutivos,
      scoreRecortados: scores.scoreRecortados,
      scoreMercado: scores.scoreMercado,
      scoreGeral: scores.scoreGeral,
      managerNotes,
      isTestSimulation:
        typeof isTestSimulation === 'boolean'
          ? isTestSimulation
          : Boolean(existing.isTestSimulation),
      status: 'calibrated',
    };
    const store = await getNetlifyStore();
    await store.setJSON(`submissions/${id}`, updated);
    return updated;
  }

  const db = await getSqliteDb();
  const existing = await getSubmissionById(id);
  if (!existing) return null;
  const nextIsTest =
    typeof isTestSimulation === 'boolean' ? isTestSimulation : Boolean(existing.isTestSimulation);

  const info = db
    .prepare(`
      UPDATE submissions
      SET evaluation_json = ?,
          score_construtivos = ?,
          score_recortados = ?,
          score_mercado = ?,
          score_geral = ?,
          manager_notes = ?,
          is_test_simulation = ?
      WHERE id = ?
    `)
    .run(
      JSON.stringify(evaluations),
      scores.scoreConstrutivos,
      scores.scoreRecortados,
      scores.scoreMercado,
      scores.scoreGeral,
      managerNotes,
      nextIsTest ? 1 : 0,
      id
    );
  if (Number(info.changes) === 0) return null;
  return getSubmissionById(id);
}

export async function deleteSubmissionById(id: string): Promise<boolean> {
  if (isNetlifyEnvironment()) {
    const existing = await getSubmissionById(id);
    if (!existing) return false;
    const store = await getNetlifyStore();
    await store.delete(`submissions/${id}`);
    return true;
  }

  const db = await getSqliteDb();
  const info = db.prepare('DELETE FROM submissions WHERE id = ?').run(id);
  return Number(info.changes) > 0;
}

// ============================================================================
// RETAKE AUTHORIZATIONS & DUPLICATE SUBMISSION LOCK
// ============================================================================
export async function listRetakeAuthorizations(): Promise<RetakeAuthorization[]> {
  if (isNetlifyEnvironment()) {
    const store = await getNetlifyStore();
    const { blobs } = await store.list({ prefix: 'retake_authorizations/' });
    const items = await Promise.all(
      blobs.map((b) => store.get(b.key, { type: 'json' }) as Promise<RetakeAuthorization | null>)
    );
    return items.filter((item): item is RetakeAuthorization => Boolean(item && item.sellerKey));
  }

  const db = await getSqliteDb();
  const rows = db
    .prepare('SELECT seller_key, seller_name, authorized_at FROM retake_authorizations')
    .all() as Array<{ seller_key: string; seller_name: string; authorized_at: string }>;
  return rows.map((r) => ({
    sellerKey: r.seller_key,
    sellerName: r.seller_name,
    authorizedAt: r.authorized_at,
  }));
}

export async function authorizeSellerRetake(
  sellerKey: string,
  sellerName: string
): Promise<RetakeAuthorization> {
  const item: RetakeAuthorization = {
    sellerKey,
    sellerName,
    authorizedAt: new Date().toISOString(),
  };

  if (isNetlifyEnvironment()) {
    const store = await getNetlifyStore();
    await store.setJSON(`retake_authorizations/${encodeURIComponent(sellerKey)}`, item);
    return item;
  }

  const db = await getSqliteDb();
  db.prepare(`
    INSERT INTO retake_authorizations (seller_key, seller_name, authorized_at)
    VALUES (?, ?, ?)
    ON CONFLICT(seller_key) DO UPDATE SET
      seller_name = excluded.seller_name,
      authorized_at = excluded.authorized_at
  `).run(sellerKey, sellerName, item.authorizedAt);
  return item;
}

export async function consumeSellerRetake(sellerKey: string): Promise<void> {
  if (isNetlifyEnvironment()) {
    const store = await getNetlifyStore();
    await store.delete(`retake_authorizations/${encodeURIComponent(sellerKey)}`);
    return;
  }

  const db = await getSqliteDb();
  db.prepare('DELETE FROM retake_authorizations WHERE seller_key = ?').run(sellerKey);
}

export async function isSellerLocked(sellerId: string, sellerName: string): Promise<boolean> {
  const key = normalizeSellerKey(sellerId, sellerName);
  const [subs, retakes] = await Promise.all([listSubmissions(), listRetakeAuthorizations()]);
  if (retakes.some((r) => r.sellerKey === key)) {
    return false;
  }
  return subs.some((s) => {
    if (s.isTestSimulation) return false;
    return normalizeSellerKey(s.sellerId, s.sellerName) === key;
  });
}

export async function getLockedPresetSellerIds(): Promise<string[]> {
  const [subs, retakes] = await Promise.all([listSubmissions(), listRetakeAuthorizations()]);
  const retakeSet = new Set(retakes.map((r) => r.sellerKey));
  const presetIds = new Set(
    PRESET_SELLERS.filter((s) => !s.isCustomOption).map((s) => s.id)
  );
  const locked = new Set<string>();
  for (const sub of subs) {
    if (sub.isTestSimulation) continue;
    if (presetIds.has(sub.sellerId) && !retakeSet.has(sub.sellerId)) {
      locked.add(sub.sellerId);
    }
  }
  return Array.from(locked);
}

// ============================================================================
// ACTION PLANS
// ============================================================================
export async function listActionPlans(): Promise<ActionPlanItem[]> {
  if (isNetlifyEnvironment()) {
    const store = await getNetlifyStore();
    const { blobs } = await store.list({ prefix: 'action_plans/' });
    const items = await Promise.all(
      blobs.map((b) => store.get(b.key, { type: 'json' }) as Promise<ActionPlanItem | null>)
    );
    return items
      .filter((item): item is ActionPlanItem => Boolean(item && item.id))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  const db = await getSqliteDb();
  const rows = db
    .prepare('SELECT * FROM action_plans ORDER BY updated_at DESC')
    .all() as Array<{
    id: string;
    scope: string;
    seller_name: string;
    gap_topic: string;
    action_description: string;
    responsible: string;
    deadline: string;
    current_stage: 'nota_3' | 'meta_6' | 'meta_7_8';
    status: 'pendente' | 'em_andamento' | 'concluido';
    updated_at: string;
  }>;
  return rows.map((r) => ({
    id: r.id,
    scope: r.scope,
    sellerName: r.seller_name,
    gapTopic: r.gap_topic,
    actionDescription: r.action_description,
    responsible: r.responsible,
    deadline: r.deadline,
    currentStage: r.current_stage,
    status: r.status,
    updatedAt: r.updated_at,
  }));
}

export async function upsertActionPlan(input: {
  id?: string;
  scope: string;
  sellerName: string;
  gapTopic: string;
  actionDescription: string;
  responsible: string;
  deadline: string;
  currentStage: 'nota_3' | 'meta_6' | 'meta_7_8';
  status: 'pendente' | 'em_andamento' | 'concluido';
}): Promise<ActionPlanItem> {
  const id = input.id && input.id.trim() ? input.id.trim() : `plan-${crypto.randomUUID()}`;
  const updatedAt = new Date().toISOString();
  const saved: ActionPlanItem = {
    id,
    scope: input.scope,
    sellerName: input.sellerName,
    gapTopic: input.gapTopic,
    actionDescription: input.actionDescription,
    responsible: input.responsible,
    deadline: input.deadline,
    currentStage: input.currentStage,
    status: input.status,
    updatedAt,
  };

  if (isNetlifyEnvironment()) {
    const store = await getNetlifyStore();
    await store.setJSON(`action_plans/${id}`, saved);
    return saved;
  }

  const db = await getSqliteDb();
  db.prepare(`
    INSERT INTO action_plans (id, scope, seller_name, gap_topic, action_description, responsible, deadline, current_stage, status, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      scope = excluded.scope,
      seller_name = excluded.seller_name,
      gap_topic = excluded.gap_topic,
      action_description = excluded.action_description,
      responsible = excluded.responsible,
      deadline = excluded.deadline,
      current_stage = excluded.current_stage,
      status = excluded.status,
      updated_at = excluded.updated_at
  `).run(
    id,
    input.scope,
    input.sellerName,
    input.gapTopic,
    input.actionDescription,
    input.responsible,
    input.deadline,
    input.currentStage,
    input.status,
    updatedAt
  );
  return saved;
}

export async function deleteActionPlan(id: string): Promise<boolean> {
  if (isNetlifyEnvironment()) {
    const store = await getNetlifyStore();
    const existing = await store.get(`action_plans/${id}`, { type: 'json' });
    if (!existing) return false;
    await store.delete(`action_plans/${id}`);
    return true;
  }

  const db = await getSqliteDb();
  const info = db.prepare('DELETE FROM action_plans WHERE id = ?').run(id);
  return Number(info.changes) > 0;
}
