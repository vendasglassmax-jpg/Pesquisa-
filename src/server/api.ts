import crypto from 'node:crypto';
import express, { type NextFunction, type Request, type Response, Router } from 'express';
import {
  claimInitialManagerPassword,
  getManagerAuthStatus,
  issueManagerToken,
  requireManagerAuth,
  updateManagerPassword,
  verifyManagerCredentials,
} from './auth.ts';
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
} from './db.ts';
import { BLOCK_CONFIG, PRESET_SELLERS, QUESTIONS } from '../shared/questions.ts';
import { evaluateSubmission, recalculateScores } from '../shared/scoring.ts';
import type { QuestionAnswerPayload, SubmissionRecord } from '../shared/types.ts';

export function createApiRouter(): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public exam metadata (deliberately strips correctOptionId / expectedAnswer before submission)
  router.get('/exam-meta', (_req, res) => {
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
  router.post('/submissions', async (req, res, next) => {
    try {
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

      const overrides = await getQuestionValidationOverrides();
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

      await insertSubmission(record);
      res.status(201).json({ submission: record });
    } catch (err) {
      next(err);
    }
  });

  // Manager authentication routes
  router.get('/manager/auth-status', async (_req, res, next) => {
    try {
      res.json(await getManagerAuthStatus());
    } catch (err) {
      next(err);
    }
  });

  router.post('/manager/setup', async (req, res, next) => {
    try {
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const claimed = await claimInitialManagerPassword(password);
      if (!claimed.ok) {
        res.status(409).json({ error: claimed.error });
        return;
      }
      const token = await issueManagerToken();
      res.status(201).json({ token, status: await getManagerAuthStatus() });
    } catch (err) {
      next(err);
    }
  });

  router.post('/manager/login', async (req, res, next) => {
    try {
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const status = await getManagerAuthStatus();
      if (!status.configured) {
        res.status(409).json({ error: 'Senha do gestor ainda não cadastrada.' });
        return;
      }
      if (!(await verifyManagerCredentials(password))) {
        res.status(401).json({ error: 'Senha incorreta.' });
        return;
      }
      const token = await issueManagerToken();
      res.json({ token, status });
    } catch (err) {
      next(err);
    }
  });

  router.post('/manager/change-password', requireManagerAuth, async (req, res, next) => {
    try {
      const currentPassword =
        typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
      const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
      const updated = await updateManagerPassword(currentPassword, newPassword);
      if (!updated.ok) {
        res.status(400).json({ error: updated.error });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  // Protected Manager Endpoints
  router.get('/manager/submissions', requireManagerAuth, async (_req, res, next) => {
    try {
      const submissions = await listSubmissions();
      res.json({
        submissions,
        sellers: PRESET_SELLERS,
        blocks: BLOCK_CONFIG,
        questions: QUESTIONS,
      });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/manager/submissions/:id', requireManagerAuth, async (req, res, next) => {
    try {
      const id = String(req.params.id || '');
      const existing = await getSubmissionById(id);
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
      const updated = await updateSubmissionCalibration(id, updatedEvals, newScores, managerNotes);
      res.json({ submission: updated });
    } catch (err) {
      next(err);
    }
  });

  router.delete('/manager/submissions/:id', requireManagerAuth, async (req, res, next) => {
    try {
      const deleted = await deleteSubmissionById(String(req.params.id || ''));
      if (!deleted) {
        res.status(404).json({ error: 'Avaliação não encontrada.' });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  router.get('/manager/action-plans', requireManagerAuth, async (_req, res, next) => {
    try {
      res.json({ actionPlans: await listActionPlans() });
    } catch (err) {
      next(err);
    }
  });

  router.put('/manager/action-plans', requireManagerAuth, async (req, res, next) => {
    try {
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

      const saved = await upsertActionPlan({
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
    } catch (err) {
      next(err);
    }
  });

  router.delete('/manager/action-plans/:id', requireManagerAuth, async (req, res, next) => {
    try {
      const ok = await deleteActionPlan(String(req.params.id || ''));
      if (!ok) {
        res.status(404).json({ error: 'Item do plano de ação não encontrado.' });
        return;
      }
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  router.get('/manager/question-validations', requireManagerAuth, async (_req, res, next) => {
    try {
      const overrides = await getQuestionValidationOverrides();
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
    } catch (err) {
      next(err);
    }
  });

  router.put(
    '/manager/question-validations/:questionId',
    requireManagerAuth,
    async (req, res, next) => {
      try {
        const questionId = String(req.params.questionId || '');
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

        const saved = await upsertQuestionValidation({
          questionId,
          validatedExpectedAnswer,
          validatedByManager,
          managerNote,
        });
        res.json({ item: saved });
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}

export function attachApiRoutes(app: express.Express): void {
  const apiRouter = createApiRouter();
  app.use('/api', apiRouter);
  app.use('/.netlify/functions/api', apiRouter);

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('API Error:', err);
    if (!res.headersSent) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Erro interno no servidor.',
      });
    }
  });
}

export function createApiApp(): express.Express {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));
  attachApiRoutes(app);
  return app;
}
