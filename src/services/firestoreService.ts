import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase.ts';
import { OperationType, handleFirestoreError } from '../firestoreErrors.ts';
import { QUESTIONS } from '../shared/questions.ts';
import { evaluateSubmission, recalculateScores } from '../shared/scoring.ts';
import type {
  ActionPlanItem,
  QuestionAnswerPayload,
  QuestionEvaluationResult,
  QuestionValidationOverride,
  SubmissionRecord,
} from '../shared/types.ts';

function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return value;
}

function sanitizeAnswersForFirestore(
  rawAnswers: Record<string, QuestionAnswerPayload>
): Record<string, QuestionAnswerPayload> {
  const clean: Record<string, QuestionAnswerPayload> = {};
  for (const q of QUESTIONS) {
    const incoming = rawAnswers[q.id];
    if (!incoming || typeof incoming !== 'object') continue;
    const entry: QuestionAnswerPayload = { questionId: q.id };
    if (typeof incoming.selectedOptionId === 'string' && incoming.selectedOptionId) {
      entry.selectedOptionId = incoming.selectedOptionId;
    }
    if (typeof incoming.openText === 'string' && incoming.openText.trim()) {
      entry.openText = incoming.openText.trim().slice(0, 4000);
    }
    if (incoming.structuredData && typeof incoming.structuredData === 'object') {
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
        if (row && typeof row === 'object') {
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
    clean[q.id] = entry;
  }
  return stripUndefinedDeep(clean);
}

export async function createSubmissionInFirestore(params: {
  user: User;
  sellerId: string;
  sellerName: string;
  region: string;
  isCustomSeller: boolean;
  startedAt: string;
  durationSeconds: number;
  answers: Record<string, QuestionAnswerPayload>;
}): Promise<SubmissionRecord> {
  const submissionId = crypto.randomUUID();
  const path = `submissions/${submissionId}`;

  const cleanAnswers = sanitizeAnswersForFirestore(params.answers);
  const evalResult = evaluateSubmission(cleanAnswers);
  const cleanEvaluations = stripUndefinedDeep(evalResult.evaluations);

  const submittedAt = new Date().toISOString();
  const startedAt = (params.startedAt || submittedAt).slice(0, 50);
  const durationSeconds = Math.max(0, Math.min(86400, Math.round(params.durationSeconds || 0)));

  const docPayload = {
    ownerUid: params.user.uid,
    ownerEmail: (params.user.email || '').slice(0, 200),
    sellerId: params.sellerId.slice(0, 64),
    sellerName: params.sellerName.trim().slice(0, 100),
    region: params.region.trim().slice(0, 100),
    isCustomSeller: Boolean(params.isCustomSeller),
    startedAt,
    submittedAt: submittedAt.slice(0, 50),
    durationSeconds,
    answers: cleanAnswers,
    evaluations: cleanEvaluations,
    scoreConstrutivos: evalResult.scoreConstrutivos,
    scoreRecortados: evalResult.scoreRecortados,
    scoreMercado: evalResult.scoreMercado,
    scoreGeral: evalResult.scoreGeral,
    managerNotes: '',
    status: 'submitted' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'submissions', submissionId), docPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    id: submissionId,
    ownerUid: docPayload.ownerUid,
    ownerEmail: docPayload.ownerEmail,
    sellerId: docPayload.sellerId,
    sellerName: docPayload.sellerName,
    region: docPayload.region,
    isCustomSeller: docPayload.isCustomSeller,
    startedAt: docPayload.startedAt,
    submittedAt: docPayload.submittedAt,
    durationSeconds: docPayload.durationSeconds,
    answers: docPayload.answers,
    evaluations: docPayload.evaluations,
    scoreConstrutivos: docPayload.scoreConstrutivos,
    scoreRecortados: docPayload.scoreRecortados,
    scoreMercado: docPayload.scoreMercado,
    scoreGeral: docPayload.scoreGeral,
    managerNotes: docPayload.managerNotes,
    status: docPayload.status,
  };
}

export async function listMySubmissions(uid: string): Promise<SubmissionRecord[]> {
  const path = 'submissions';
  try {
    const q = query(
      collection(db, path),
      where('ownerUid', '==', uid),
      orderBy('submittedAt', 'desc'),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<SubmissionRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listAllSubmissionsForManager(): Promise<SubmissionRecord[]> {
  const path = 'submissions';
  try {
    const q = query(collection(db, path), orderBy('submittedAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<SubmissionRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function calibrateSubmissionInFirestore(params: {
  submission: SubmissionRecord;
  questionOverrides: Record<string, { score: number | null; comment: string }>;
  managerNotes: string;
}): Promise<SubmissionRecord> {
  const path = `submissions/${params.submission.id}`;
  const updatedEvaluations: QuestionEvaluationResult[] = params.submission.evaluations.map((ev) => {
    const patch = params.questionOverrides[ev.questionId];
    if (!patch) return ev;
    let nextOverride = ev.managerOverrideScore ?? null;
    if (patch.score === null) {
      nextOverride = null;
    } else if (typeof patch.score === 'number' && Number.isFinite(patch.score)) {
      nextOverride = Math.max(0, Math.min(10, Number(patch.score.toFixed(1))));
    }
    return stripUndefinedDeep({
      ...ev,
      managerOverrideScore: nextOverride,
      managerComment: patch.comment.trim().slice(0, 1000),
    });
  });

  const newScores = recalculateScores(updatedEvaluations);
  const cleanNotes = params.managerNotes.trim().slice(0, 3000);

  try {
    await updateDoc(doc(db, 'submissions', params.submission.id), {
      evaluations: updatedEvaluations,
      scoreConstrutivos: newScores.scoreConstrutivos,
      scoreRecortados: newScores.scoreRecortados,
      scoreMercado: newScores.scoreMercado,
      scoreGeral: newScores.scoreGeral,
      managerNotes: cleanNotes,
      status: 'calibrated',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  return {
    ...params.submission,
    evaluations: updatedEvaluations,
    ...newScores,
    managerNotes: cleanNotes,
    status: 'calibrated',
  };
}

export async function deleteSubmissionInFirestore(id: string): Promise<void> {
  const path = `submissions/${id}`;
  try {
    await deleteDoc(doc(db, 'submissions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listActionPlansFromFirestore(): Promise<ActionPlanItem[]> {
  const path = 'actionPlans';
  try {
    const q = query(collection(db, path), orderBy('updatedAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        scope: String(data.scope || 'team'),
        sellerName: String(data.sellerName || ''),
        gapTopic: String(data.gapTopic || ''),
        actionDescription: String(data.actionDescription || ''),
        responsible: String(data.responsible || ''),
        deadline: String(data.deadline || ''),
        currentStage: (data.currentStage as ActionPlanItem['currentStage']) || 'nota_3',
        status: (data.status as ActionPlanItem['status']) || 'pendente',
        updatedAt:
          typeof (data.updatedAt as { toDate?: () => Date })?.toDate === 'function'
            ? (data.updatedAt as { toDate: () => Date }).toDate().toISOString()
            : new Date().toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveActionPlanInFirestore(
  input: Partial<ActionPlanItem> & { isNew?: boolean }
): Promise<ActionPlanItem> {
  const isCreate = !input.id;
  const planId = input.id && input.id.trim() ? input.id.trim() : `plan-${crypto.randomUUID()}`;
  const path = `actionPlans/${planId}`;

  const payloadBase = {
    scope: (input.scope || 'team').trim().slice(0, 64),
    sellerName: (input.sellerName || 'Todo o time (8 vendedores)').trim().slice(0, 120),
    gapTopic: (input.gapTopic || '').trim().slice(0, 300),
    actionDescription: (input.actionDescription || '').trim().slice(0, 1500),
    responsible: (input.responsible || 'Gestor Comercial').trim().slice(0, 150),
    deadline: (input.deadline || 'A definir').trim().slice(0, 120),
    currentStage: input.currentStage || 'meta_6',
    status: input.status || 'pendente',
  };

  try {
    if (isCreate) {
      await setDoc(doc(db, 'actionPlans', planId), {
        ...payloadBase,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'actionPlans', planId), {
        ...payloadBase,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isCreate ? OperationType.CREATE : OperationType.UPDATE, path);
  }

  return {
    id: planId,
    ...payloadBase,
    updatedAt: new Date().toISOString(),
  };
}

export async function seedDefaultTeamActionPlans(): Promise<ActionPlanItem[]> {
  const path = 'actionPlans';
  const batch = writeBatch(db);
  const templates = [
    {
      id: 'plan-team-1',
      scope: 'team',
      sellerName: 'Todo o time (8 vendedores)',
      gapTopic: 'Construtivos: Moldura (resina elastomérica vs 1F), Shaft (vs drywall) e Monopainel',
      actionDescription:
        'Workshop técnico prático com amostras físicas de Moldura, Shaft e Monopainel + simulação de quebra de objeção ("EPS é isopor e pega fogo" — NBR 11752 Classe F) para elevar base técnica de 3 para 6.',
      responsible: 'Gestor Comercial + Engenharia Thermo-Iso',
      deadline: '15 dias após fechamento da rodada',
      currentStage: 'nota_3' as const,
      status: 'pendente' as const,
    },
    {
      id: 'plan-team-2',
      scope: 'team',
      sellerName: 'Todo o time (8 vendedores)',
      gapTopic:
        'Recortados de Bataguaçu: 7 linhas (Lajota, Placas, Colchão, Telha, IsoBaldrame, GeoSolution)',
      actionDescription:
        'Treinamento focado por vertical (Lajeiros, Perfiladoras de Telha e Colchoeiros) com matriz de aplicação, densidade e argumento de custo total vs substituto.',
      responsible: 'Gestor Comercial + Unidade Bataguaçu',
      deadline: '25 dias após fechamento da rodada',
      currentStage: 'meta_6' as const,
      status: 'pendente' as const,
    },
    {
      id: 'plan-team-3',
      scope: 'team',
      sellerName: 'Todo o time (8 vendedores)',
      gapTopic: 'Mercado e carteira: régua de 5 pontos (nome, decisor, número, prazo, próximo passo)',
      actionDescription:
        'Revisão semanal 1:1 de funil exigindo 100% dos lajeiros, telheiros e colchoeiros visitados, 3 maiores contas mapeadas com decisor e agenda qualificada para visita da diretoria (meta nota 7–8).',
      responsible: 'Gestor Comercial + Vendedores Regionais',
      deadline: 'Reavaliação oficial em 45 dias',
      currentStage: 'meta_7_8' as const,
      status: 'pendente' as const,
    },
  ];

  for (const item of templates) {
    const { id, ...rest } = item;
    batch.set(doc(db, path, id), {
      ...rest,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  return templates.map((t) => ({ ...t, updatedAt: new Date().toISOString() }));
}

export async function deleteActionPlanInFirestore(id: string): Promise<void> {
  const path = `actionPlans/${id}`;
  try {
    await deleteDoc(doc(db, 'actionPlans', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listQuestionValidationsFromFirestore(): Promise<
  Record<string, QuestionValidationOverride>
> {
  const path = 'questionValidations';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    const map: Record<string, QuestionValidationOverride> = {};
    for (const d of snap.docs) {
      const data = d.data() as Record<string, unknown>;
      map[d.id] = {
        questionId: d.id,
        validatedExpectedAnswer: String(data.validatedExpectedAnswer || ''),
        validatedByManager: Boolean(data.validatedByManager),
        managerNote: String(data.managerNote || ''),
        updatedAt:
          typeof (data.updatedAt as { toDate?: () => Date })?.toDate === 'function'
            ? (data.updatedAt as { toDate: () => Date }).toDate().toISOString()
            : new Date().toISOString(),
      };
    }
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveQuestionValidationInFirestore(params: {
  questionId: string;
  validatedExpectedAnswer: string;
  validatedByManager: boolean;
  managerNote: string;
  existsInDb: boolean;
}): Promise<QuestionValidationOverride> {
  const path = `questionValidations/${params.questionId}`;
  const payload = {
    questionId: params.questionId.slice(0, 80),
    validatedExpectedAnswer: params.validatedExpectedAnswer.trim().slice(0, 2500),
    validatedByManager: Boolean(params.validatedByManager),
    managerNote: params.managerNote.trim().slice(0, 1000),
    updatedAt: serverTimestamp(),
  };

  try {
    if (params.existsInDb) {
      await updateDoc(doc(db, 'questionValidations', params.questionId), {
        validatedExpectedAnswer: payload.validatedExpectedAnswer,
        validatedByManager: payload.validatedByManager,
        managerNote: payload.managerNote,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'questionValidations', params.questionId), payload);
    }
  } catch (error) {
    handleFirestoreError(
      error,
      params.existsInDb ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }

  return {
    questionId: payload.questionId,
    validatedExpectedAnswer: payload.validatedExpectedAnswer,
    validatedByManager: payload.validatedByManager,
    managerNote: payload.managerNote,
    updatedAt: new Date().toISOString(),
  };
}
