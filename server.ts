import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import {
  claimInitialManagerPassword,
  getManagerAuthStatus,
  issueManagerToken,
  requireManagerAuth,
  updateManagerPassword,
  verifyManagerCredentials,
} from './src/server/auth.ts';
import {
  deleteActionPlan,
  deleteSubmissionById,
  getQuestionValidationOverrides,
  getSubmissionById,
  insertSubmission,
  listActionPlans,
  listSubmissions,
  updateSubmissionCalibration,
  upsertActionPlan,
  upsertQuestionValidation,
} from './src/server/db.ts';
import { BLOCK_CONFIG, PRESET_SELLERS, QUESTIONS } from './src/shared/questions.ts';
import { evaluateSubmission, recalculateScores } from './src/shared/scoring.ts';
import type { QuestionAnswerPayload, SubmissionRecord } from './src/shared/types.ts';

dotenv.config();

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public exam metadata (deliberately strips correctOptionId / expectedAnswer before submission)
  app.get('/api/exam-meta', (_req, res) => {
    const publicQuestions = QUESTIONS.map((q) => ({
      id: q.id,
      block: q.block,
      order: q.order,
      topicTag: q.topicTag,
      title: q.title,
      prompt: q.prompt,
      type: q.type,
      needsValidation: Boolean(q.needsValidation),
      options: q.options,
      rubricCriteria: q.rubricCriteria,
      openPlaceholder: q.openPlaceholder,
      structuredFields: q.structuredFields,
      repeatGroup: q.repeatGroup,
    }));

    res.json({
      sellers: PRESET_SELLERS,
      blocks: BLOCK_CONFIG,
      questions: publicQuestions,
    });
  });

  // Submit completed assessment from a salesperson
  app.post('/api/submissions', (req, res) => {
    const body = req.body as {
      sellerId?: unknown;
      sellerName?: unknown;
      region?: unknown;
      startedAt?: unknown;
      durationSeconds?: unknown;
      answers?: unknown;
    };

    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Corpo da requisição inválido.' });
      return;
    }

    const sellerId = typeof body.sellerId === 'string' ? body.sellerId.trim().slice(0, 64) : '';
    const preset = PRESET_SELLERS.find((s) => s.id === sellerId);
    if (!preset) {
      res.status(400).json({ error: 'Selecione um vendedor válido na lista.' });
      return;
    }

    const isCustomSeller = Boolean(preset.isCustomOption);
    const sellerName = isCustomSeller
      ? typeof body.sellerName === 'string'
        ? body.sellerName.trim().slice(0, 100)
        : ''
      : preset.name;
    const region = isCustomSeller
      ? typeof body.region === 'string'
        ? body.region.trim().slice(0, 100)
        : ''
      : preset.region;

    if (!sellerName || sellerName.length < 2) {
      res.status(400).json({ error: 'Informe o nome completo do vendedor.' });
      return;
    }
    if (!region || region.length < 2) {
      res.status(400).json({ error: 'Informe a região de atuação.' });
      return;
    }

    const rawAnswers =
      body.answers && typeof body.answers === 'object' && !Array.isArray(body.answers)
        ? (body.answers as Record<string, QuestionAnswerPayload>)
        : {};

    const sanitizedAnswers: Record<string, QuestionAnswerPayload> = {};
    for (const q of QUESTIONS) {
      const incoming = rawAnswers[q.id];
      if (!incoming || typeof incoming !== 'object') continue;
      const entry: QuestionAnswerPayload = { questionId: q.id };
      if (typeof incoming.selectedOptionId === 'string') {
        const opt = incoming.selectedOptionId.trim().toUpperCase();
        if (opt === 'A' || opt === 'B' || opt === 'C' || opt === 'D') {
          entry.selectedOptionId = opt;
        }
      }
      if (typeof incoming.openText === 'string') {
        entry.openText = incoming.openText.trim().slice(0, 4000);
      }
      if (
        incoming.structuredData &&
        typeof incoming.structuredData === 'object' &&
        !Array.isArray(incoming.structuredData)
      ) {
        const cleanData: Record<string, string | number> = {};
        for (const [k, v] of Object.entries(incoming.structuredData)) {
          if (typeof v === 'number' && Number.isFinite(v)) {
            cleanData[k.slice(0, 64)] = v;
          } else if (typeof v === 'string') {
            cleanData[k.slice(0, 64)] = v.trim().slice(0, 1200);
          }
        }
        entry.structuredData = cleanData;
      }
      if (Array.isArray(incoming.structuredRows)) {
        entry.structuredRows = incoming.structuredRows.slice(0, 12).map((row) => {
          const cleanRow: Record<string, string | number> = {};
          if (row && typeof row === 'object' && !Array.isArray(row)) {
            for (const [k, v] of Object.entries(row)) {
              if (typeof v === 'number' && Number.isFinite(v)) {
                cleanRow[k.slice(0, 64)] = v;
              } else if (typeof v === 'string') {
                cleanRow[k.slice(0, 64)] = v.trim().slice(0, 800);
              }
            }
          }
          return cleanRow;
        });
      }
      sanitizedAnswers[q.id] = entry;
    }

    const overrides = getQuestionValidationOverrides();
    const result = evaluateSubmission(sanitizedAnswers, overrides);

    const submittedAt = new Date().toISOString();
    const startedAt =
      typeof body.startedAt === 'string' && body.startedAt.trim()
        ? body.startedAt.trim().slice(0, 40)
        : submittedAt;
    const durationSeconds =
      typeof body.durationSeconds === 'number' &&
      Number.isFinite(body.durationSeconds) &&
      body.durationSeconds >= 0 &&
      body.durationSeconds <= 86400
        ? Math.round(body.durationSeconds)
        : 0;

    const record: SubmissionRecord = {
      id: crypto.randomUUID(),
      sellerId: preset.id,
      sellerName,
      region,
      isCustomSeller,
      startedAt,
      submittedAt,
      durationSeconds,
      answers: sanitizedAnswers,
      evaluations: result.evaluations,
      scoreConstrutivos: result.scoreConstrutivos,
      scoreRecortados: result.scoreRecortados,
      scoreMercado: result.scoreMercado,
      scoreGeral: result.scoreGeral,
      managerNotes: '',
    };

    insertSubmission(record);
    res.status(201).json({ submission: record });
  });

  // Manager authentication routes
  app.get('/api/manager/auth-status', (_req, res) => {
    res.json(getManagerAuthStatus());
  });

  app.post('/api/manager/setup', (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const claimed = claimInitialManagerPassword(password);
    if (!claimed.ok) {
      res.status(409).json({ error: claimed.error });
      return;
    }
    const token = issueManagerToken();
    res.status(201).json({ token, status: getManagerAuthStatus() });
  });

  app.post('/api/manager/login', (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const status = getManagerAuthStatus();
    if (!status.configured) {
      res.status(409).json({ error: 'Senha do gestor ainda não cadastrada.' });
      return;
    }
    if (!verifyManagerCredentials(password)) {
      res.status(401).json({ error: 'Senha incorreta.' });
      return;
    }
    const token = issueManagerToken();
    res.json({ token, status });
  });

  app.post('/api/manager/change-password', requireManagerAuth, (req, res) => {
    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const updated = updateManagerPassword(currentPassword, newPassword);
    if (!updated.ok) {
      res.status(400).json({ error: updated.error });
      return;
    }
    res.json({ ok: true });
  });

  // Protected Manager Endpoints
  app.get('/api/manager/submissions', requireManagerAuth, (_req, res) => {
    const submissions = listSubmissions();
    res.json({
      submissions,
      sellers: PRESET_SELLERS,
      blocks: BLOCK_CONFIG,
      questions: QUESTIONS,
    });
  });

  app.patch('/api/manager/submissions/:id', requireManagerAuth, (req, res) => {
    const id = req.params.id;
    const existing = getSubmissionById(id);
    if (!existing) {
      res.status(404).json({ error: 'Avaliação não encontrada.' });
      return;
    }

    const overrides =
      req.body?.questionOverrides && typeof req.body.questionOverrides === 'object'
        ? (req.body.questionOverrides as Record<
            string,
            { score?: number | null; comment?: string }
          >)
        : {};
    const managerNotes =
      typeof req.body?.managerNotes === 'string'
        ? req.body.managerNotes.trim().slice(0, 3000)
        : existing.managerNotes;

    const updatedEvals = existing.evaluations.map((ev) => {
      const patch = overrides[ev.questionId];
      if (!patch) return ev;
      let nextOverride = ev.managerOverrideScore ?? null;
      if (patch.score === null) {
        nextOverride = null;
      } else if (typeof patch.score === 'number' && Number.isFinite(patch.score)) {
        nextOverride = Math.max(0, Math.min(10, Number(patch.score.toFixed(1))));
      }
      return {
        ...ev,
        managerOverrideScore: nextOverride,
        managerComment:
          typeof patch.comment === 'string'
            ? patch.comment.trim().slice(0, 1000)
            : ev.managerComment || '',
      };
    });

    const newScores = recalculateScores(updatedEvals);
    const updated = updateSubmissionCalibration(id, updatedEvals, newScores, managerNotes);
    res.json({ submission: updated });
  });

  app.delete('/api/manager/submissions/:id', requireManagerAuth, (req, res) => {
    const deleted = deleteSubmissionById(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: 'Avaliação não encontrada.' });
      return;
    }
    res.json({ ok: true });
  });

  app.get('/api/manager/action-plans', requireManagerAuth, (_req, res) => {
    res.json({ actionPlans: listActionPlans() });
  });

  app.put('/api/manager/action-plans', requireManagerAuth, (req, res) => {
    const b = req.body as Record<string, unknown>;
    const gapTopic = typeof b?.gapTopic === 'string' ? b.gapTopic.trim().slice(0, 300) : '';
    const actionDescription =
      typeof b?.actionDescription === 'string' ? b.actionDescription.trim().slice(0, 1500) : '';
    const responsible =
      typeof b?.responsible === 'string' ? b.responsible.trim().slice(0, 150) : '';
    const deadline = typeof b?.deadline === 'string' ? b.deadline.trim().slice(0, 120) : '';
    const scope = typeof b?.scope === 'string' ? b.scope.trim().slice(0, 64) : 'team';
    const sellerName =
      typeof b?.sellerName === 'string' ? b.sellerName.trim().slice(0, 120) : 'Todo o time';
    const currentStage =
      b?.currentStage === 'nota_3' || b?.currentStage === 'meta_6' || b?.currentStage === 'meta_7_8'
        ? b.currentStage
        : 'meta_6';
    const status =
      b?.status === 'pendente' || b?.status === 'em_andamento' || b?.status === 'concluido'
        ? b.status
        : 'pendente';
    const id = typeof b?.id === 'string' ? b.id.trim().slice(0, 80) : undefined;

    if (!gapTopic || !actionDescription) {
      res.status(400).json({ error: 'Informe a lacuna e a ação de treinamento.' });
      return;
    }

    const saved = upsertActionPlan({
      id,
      scope,
      sellerName,
      gapTopic,
      actionDescription,
      responsible: responsible || 'Gestor Comercial',
      deadline: deadline || 'A definir',
      currentStage,
      status,
    });
    res.json({ actionPlan: saved });
  });

  app.delete('/api/manager/action-plans/:id', requireManagerAuth, (req, res) => {
    const ok = deleteActionPlan(req.params.id);
    if (!ok) {
      res.status(404).json({ error: 'Item do plano de ação não encontrado.' });
      return;
    }
    res.json({ ok: true });
  });

  app.get('/api/manager/question-validations', requireManagerAuth, (_req, res) => {
    const overrides = getQuestionValidationOverrides();
    const validationQuestions = QUESTIONS.filter((q) => q.needsValidation).map((q) => ({
      id: q.id,
      block: q.block,
      topicTag: q.topicTag,
      title: q.title,
      prompt: q.prompt,
      validationNote: q.validationNote || '',
      sourceReference: q.sourceReference,
      defaultExpectedAnswer: q.expectedAnswer,
      override: overrides[q.id] || null,
    }));
    res.json({ items: validationQuestions });
  });

  app.put('/api/manager/question-validations/:questionId', requireManagerAuth, (req, res) => {
    const questionId = req.params.questionId;
    const question = QUESTIONS.find((q) => q.id === questionId);
    if (!question) {
      res.status(404).json({ error: 'Questão não encontrada.' });
      return;
    }

    const validatedExpectedAnswer =
      typeof req.body?.validatedExpectedAnswer === 'string'
        ? req.body.validatedExpectedAnswer.trim().slice(0, 2500)
        : '';
    const validatedByManager = Boolean(req.body?.validatedByManager);
    const managerNote =
      typeof req.body?.managerNote === 'string' ? req.body.managerNote.trim().slice(0, 1000) : '';

    if (!validatedExpectedAnswer) {
      res.status(400).json({ error: 'Informe a resposta esperada validada.' });
      return;
    }

    const saved = upsertQuestionValidation({
      questionId,
      validatedExpectedAnswer,
      validatedByManager,
      managerNote,
    });
    res.json({ item: saved });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found. Run npm run build.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Thermo-Iso server listening on http://0.0.0.0:${port}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
