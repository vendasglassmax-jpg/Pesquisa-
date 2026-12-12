import { BLOCK_CONFIG, QUESTIONS, RUBRIC_LABELS } from './questions.ts';
import type {
  BlockId,
  QuestionAnswerPayload,
  QuestionDefinition,
  QuestionEvaluationResult,
  QuestionValidationOverride,
  RubricBreakdown,
  RubricCriterionKey,
} from './types.ts';

const VAGUE_PATTERNS = [
  /^(n[aã]o\s*sei|n[aã]o\s*tenho|nenhum|nenhuma|nada|n\/a|na|-|—|\.+|a\s*definir|em\s*aberto|depois|veremos|sem\s*previs[aã]o)$/i,
];

function isMeaningfulText(val: unknown, minLen = 3): boolean {
  if (typeof val === 'number') return Number.isFinite(val) && val >= 0;
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (trimmed.length < minLen) return false;
  return !VAGUE_PATTERNS.some((re) => re.test(trimmed));
}

function combineAnswerText(answer: QuestionAnswerPayload | undefined): string {
  if (!answer) return '';
  const parts: string[] = [];
  if (answer.openText) parts.push(answer.openText);
  if (answer.structuredData) {
    for (const v of Object.values(answer.structuredData)) {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        parts.push(String(v));
      }
    }
  }
  if (answer.structuredRows) {
    for (const row of answer.structuredRows) {
      for (const v of Object.values(row)) {
        if (v !== undefined && v !== null && String(v).trim() !== '') {
          parts.push(String(v));
        }
      }
    }
  }
  return parts.join(' | ');
}

function evaluateCriterionInText(
  criterion: RubricCriterionKey,
  fullText: string,
  question: QuestionDefinition,
  answer: QuestionAnswerPayload | undefined
): { met: boolean; detail: string } {
  const normalized = fullText.trim();
  if (!normalized || normalized.length < 10) {
    return { met: false, detail: 'Resposta vazia ou insuficiente para comprovar este item.' };
  }

  // If structured fields or repeatGroup exist, inspect fields tagged with this criterion first
  const taggedFieldKeys: string[] = [];
  if (question.structuredFields) {
    for (const f of question.structuredFields) {
      if (f.rubricTag === criterion) taggedFieldKeys.push(f.key);
    }
  }
  if (question.repeatGroup) {
    for (const f of question.repeatGroup.fields) {
      if (f.rubricTag === criterion) taggedFieldKeys.push(f.key);
    }
  }

  let focusedText = normalized;
  if (taggedFieldKeys.length > 0 && answer) {
    const extracted: string[] = [];
    if (answer.structuredData) {
      for (const k of taggedFieldKeys) {
        const val = answer.structuredData[k];
        if (val !== undefined && val !== null && String(val).trim() !== '') {
          extracted.push(String(val).trim());
        }
      }
    }
    if (question.repeatGroup && answer.structuredRows && answer.structuredRows.length > 0) {
      let rowsWithValue = 0;
      for (const row of answer.structuredRows) {
        let rowHit = false;
        for (const k of taggedFieldKeys) {
          const val = row[k];
          if (isMeaningfulText(val, k.includes('volume') || k.includes('potencial') ? 1 : 3)) {
            extracted.push(String(val).trim());
            rowHit = true;
          }
        }
        if (rowHit) rowsWithValue += 1;
      }
      const minExpected = question.repeatGroup.minRows;
      if (rowsWithValue < minExpected && criterion === 'nome') {
        return {
          met: false,
          detail: `Preenchido apenas ${rowsWithValue} de ${minExpected} registros mínimos com nome válido.`,
        };
      }
    }
    if (extracted.length === 0) {
      return { met: false, detail: 'Campo específico não preenchido com dado verificável.' };
    }
    focusedText = extracted.join(' · ');
  }

  if (!isMeaningfulText(focusedText, 2)) {
    return { met: false, detail: 'Preenchimento genérico ("a definir", "não sei" ou vazio).' };
  }

  switch (criterion) {
    case 'nome': {
      // Must look like a concrete client/company name (at least 4 chars, not generic plural alone)
      const genericOnly = /^(clientes?|construtoras?|lajeiros?|v[aá]rios|alguns|todos|mercado)$/i.test(
        focusedText.trim()
      );
      if (genericOnly || focusedText.trim().length < 4) {
        return { met: false, detail: 'Faltou citar o nome específico da empresa/cliente.' };
      }
      return { met: true, detail: `Identificado: ${focusedText.slice(0, 70)}` };
    }
    case 'decisor': {
      const hasRoleOrName =
        /(\beng\.?|\bengenheir|\bcomprador|\bdiretor|\bs[oó]cio|\bgerente|\bsuprimentos|\bsr\.|\bsra\.|[A-ZÁÉÍÓÚÂÊÔÃÕÇ][a-záéíóúâêôãõç]{2,})/i.test(
          focusedText
        ) && focusedText.trim().length >= 4;
      if (!hasRoleOrName) {
        return { met: false, detail: 'Faltou nomear o comprador, engenheiro ou tomador de decisão.' };
      }
      return { met: true, detail: `Decisor citado: ${focusedText.slice(0, 70)}` };
    }
    case 'numero': {
      const hasNumber = /\d/.test(focusedText);
      if (!hasNumber) {
        return { met: false, detail: 'Faltou número objetivo (volume, m², m³, R$, % ou quantidade).' };
      }
      return { met: true, detail: `Métrica informada: ${focusedText.slice(0, 70)}` };
    }
    case 'prazo': {
      const hasTimeframe =
        /(\d{1,2}\/\d{1,2}|\d+\s*(dias?|horas?|semanas?|mes(es)?)|amanh[aã]|hoje|sexta|segunda|ter[cç]a|quarta|quinta|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro|janeiro|fevereiro|mar[cç]o|abril|at[eé]\s+\d|mensal|imediato|48h|24h|30|60|90|fechar|negocia)/i.test(
          focusedText
        );
      if (!hasTimeframe) {
        return { met: false, detail: 'Faltou definir prazo claro ou janela de fechamento.' };
      }
      return { met: true, detail: `Prazo definido: ${focusedText.slice(0, 70)}` };
    }
    case 'proximoPasso': {
      const hasDateOrSchedule =
        /(\d{1,2}\/\d{1,2}|amanh[aã]|hoje\s+às|\d{1,2}h|\d{1,2}:\d{2}|dia\s+\d{1,2}|semana\s+que\s+vem|segunda|ter[cç]a|quarta|quinta|sexta|em\s+\d+\s+dias?)/i.test(
          focusedText
        );
      const hasAction =
        /(visita|reuni[aã]o|ligar|enviar|apresentar|cotar|cota[cç][aã]o|amostra|homolog|retomar|cobrar|proposta|alinhar|agendar|fechar|procurar|contato)/i.test(
          focusedText
        );
      if (!hasDateOrSchedule || (!hasAction && focusedText.length < 10)) {
        return {
          met: false,
          detail: 'Faltou próximo passo concreto acompanhado de data/horário específico.',
        };
      }
      return { met: true, detail: `Próximo passo datado: ${focusedText.slice(0, 70)}` };
    }
  }
}

export function evaluateSubmission(
  answers: Record<string, QuestionAnswerPayload>,
  validationOverrides: Record<string, QuestionValidationOverride> = {}
): {
  evaluations: QuestionEvaluationResult[];
  scoreConstrutivos: number;
  scoreRecortados: number;
  scoreMercado: number;
  scoreGeral: number;
} {
  const evaluations: QuestionEvaluationResult[] = QUESTIONS.map((q) => {
    const answer = answers[q.id];
    const override = validationOverrides[q.id];
    const effectiveExpected =
      override && override.validatedExpectedAnswer.trim()
        ? override.validatedExpectedAnswer.trim()
        : q.expectedAnswer;

    if (q.type === 'mcq') {
      const selected = answer?.selectedOptionId || '';
      const isCorrect = selected !== '' && selected === q.correctOptionId;
      return {
        questionId: q.id,
        block: q.block,
        topicTag: q.topicTag,
        title: q.title,
        type: q.type,
        score: isCorrect ? 10 : 0,
        maxScore: 10,
        isCorrect,
        selectedOptionId: selected || 'Não respondida',
        correctOptionId: q.correctOptionId,
        expectedAnswer: effectiveExpected,
        explanation: q.explanation,
        needsValidation: Boolean(q.needsValidation && !override?.validatedByManager),
      };
    }

    // Open rubric or structured market question
    const criteria: RubricCriterionKey[] = q.rubricCriteria || [
      'nome',
      'decisor',
      'numero',
      'prazo',
      'proximoPasso',
    ];
    const combined = combineAnswerText(answer);
    const rubricBreakdown: RubricBreakdown[] = criteria.map((criterion) => {
      const res = evaluateCriterionInText(criterion, combined, q, answer);
      return {
        criterion,
        label: RUBRIC_LABELS[criterion],
        met: res.met,
        detail: res.detail,
      };
    });

    const metCount = rubricBreakdown.filter((r) => r.met).length;
    let score = Number(((metCount / criteria.length) * 10).toFixed(1));

    // Additional completeness check for structured repeat rows (e.g., all 3 largest clients or coverage rows)
    if (q.repeatGroup && answer?.structuredRows) {
      const expectedRows = q.repeatGroup.minRows;
      const nonEmptyRows = answer.structuredRows.filter((row) =>
        Object.values(row).some((v) => isMeaningfulText(v, 2))
      ).length;
      if (nonEmptyRows < expectedRows) {
        const ratio = Math.max(0.25, nonEmptyRows / expectedRows);
        score = Number((score * ratio).toFixed(1));
      }
    }

    const missingRubricItems = rubricBreakdown.filter((r) => !r.met).map((r) => r.label);

    return {
      questionId: q.id,
      block: q.block,
      topicTag: q.topicTag,
      title: q.title,
      type: q.type,
      score,
      maxScore: 10,
      expectedAnswer: effectiveExpected,
      explanation: q.explanation,
      needsValidation: Boolean(q.needsValidation && !override?.validatedByManager),
      rubricBreakdown,
      missingRubricItems,
    };
  });

  const blockScores = recalculateScores(evaluations);
  return {
    evaluations,
    ...blockScores,
  };
}

export function recalculateScores(evaluations: QuestionEvaluationResult[]): {
  scoreConstrutivos: number;
  scoreRecortados: number;
  scoreMercado: number;
  scoreGeral: number;
} {
  const avgForBlock = (block: BlockId): number => {
    const items = evaluations.filter((e) => e.block === block);
    if (items.length === 0) return 0;
    const sum = items.reduce((acc, item) => {
      const effectiveScore =
        typeof item.managerOverrideScore === 'number' ? item.managerOverrideScore : item.score;
      return acc + effectiveScore;
    }, 0);
    return Number((sum / items.length).toFixed(1));
  };

  const scoreConstrutivos = avgForBlock('construtivos');
  const scoreRecortados = avgForBlock('recortados');
  const scoreMercado = avgForBlock('mercado');

  const scoreGeral = Number(
    (
      scoreConstrutivos * BLOCK_CONFIG.construtivos.weight +
      scoreRecortados * BLOCK_CONFIG.recortados.weight +
      scoreMercado * BLOCK_CONFIG.mercado.weight
    ).toFixed(1)
  );

  return {
    scoreConstrutivos,
    scoreRecortados,
    scoreMercado,
    scoreGeral,
  };
}
