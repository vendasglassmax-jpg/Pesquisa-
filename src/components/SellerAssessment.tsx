import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Plus,
  Send,
  Trash2,
  XCircle,
} from 'lucide-react';
import { BLOCK_CONFIG, PRESET_SELLERS, RUBRIC_LABELS } from '../shared/questions.ts';
import type {
  BlockId,
  QuestionAnswerPayload,
  QuestionDefinition,
  RubricCriterionKey,
  SellerPreset,
  SubmissionRecord,
} from '../shared/types.ts';

interface SellerAssessmentProps {
  onSubmitted?: () => void;
}

type PublicQuestion = Omit<QuestionDefinition, 'correctOptionId' | 'expectedAnswer' | 'explanation'>;

interface ExamMetaResponse {
  sellers: SellerPreset[];
  blocks: typeof BLOCK_CONFIG;
  questions: PublicQuestion[];
}

const BLOCK_ORDER: BlockId[] = ['construtivos', 'recortados', 'mercado'];

function createDefaultRow(q: PublicQuestion): Record<string, string | number> {
  const row: Record<string, string | number> = {};
  if (!q.repeatGroup) return row;
  for (const field of q.repeatGroup.fields) {
    row[field.key] = '';
  }
  return row;
}

function buildInitialAnswers(questions: PublicQuestion[]): Record<string, QuestionAnswerPayload> {
  const initial: Record<string, QuestionAnswerPayload> = {};
  for (const q of questions) {
    if (q.type === 'mcq') {
      initial[q.id] = { questionId: q.id, selectedOptionId: '' };
    } else if (q.repeatGroup) {
      initial[q.id] = {
        questionId: q.id,
        structuredRows: Array.from({ length: q.repeatGroup.minRows }, () => createDefaultRow(q)),
      };
    } else if (q.structuredFields) {
      const data: Record<string, string | number> = {};
      for (const f of q.structuredFields) {
        data[f.key] = '';
      }
      initial[q.id] = { questionId: q.id, structuredData: data };
    } else {
      initial[q.id] = { questionId: q.id, openText: '' };
    }
  }
  return initial;
}

function isQuestionAnswered(
  q: PublicQuestion,
  ans: QuestionAnswerPayload | undefined
): boolean {
  if (!ans) return false;
  if (q.type === 'mcq') return Boolean(ans.selectedOptionId);
  if (q.repeatGroup) {
    const rows = ans.structuredRows || [];
    if (rows.length < q.repeatGroup.minRows) return false;
    return rows.every((row) =>
      Object.values(row).some((v) => String(v ?? '').trim().length >= 2)
    );
  }
  if (q.structuredFields) {
    const data = ans.structuredData || {};
    return q.structuredFields.every((f) => String(data[f.key] ?? '').trim().length >= 1);
  }
  return Boolean(ans.openText && ans.openText.trim().length >= 10);
}

export default function SellerAssessment({ onSubmitted }: SellerAssessmentProps) {
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [metaError, setMetaError] = useState('');
  const [sellers, setSellers] = useState<SellerPreset[]>(PRESET_SELLERS);
  const [questions, setQuestions] = useState<PublicQuestion[]>([]);

  const [step, setStep] = useState<'intro' | 'exam' | 'result'>('intro');
  const [selectedSellerId, setSelectedSellerId] = useState('');
  const [customName, setCustomName] = useState('');
  const [customRegion, setCustomRegion] = useState('');
  const [startedAt, setStartedAt] = useState('');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [activeBlock, setActiveBlock] = useState<BlockId>('construtivos');
  const [answers, setAnswers] = useState<Record<string, QuestionAnswerPayload>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submissionResult, setSubmissionResult] = useState<SubmissionRecord | null>(null);

  useEffect(() => {
    let active = true;
    setLoadingMeta(true);
    fetch('/api/exam-meta')
      .then(async (res) => {
        if (!res.ok) {
          throw new Error('Não foi possível carregar as questões da avaliação.');
        }
        return (await res.json()) as ExamMetaResponse;
      })
      .then((data) => {
        if (!active) return;
        setSellers(data.sellers || PRESET_SELLERS);
        setQuestions(data.questions || []);
        setAnswers(buildInitialAnswers(data.questions || []));
      })
      .catch((err) => {
        if (!active) return;
        setMetaError(
          err instanceof Error ? err.message : 'Erro ao carregar o questionário no servidor.'
        );
      })
      .finally(() => {
        if (active) setLoadingMeta(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (step !== 'exam') return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [step]);

  const selectedPreset = useMemo(
    () => sellers.find((s) => s.id === selectedSellerId),
    [sellers, selectedSellerId]
  );

  const questionsByBlock = useMemo(() => {
    const grouped: Record<BlockId, PublicQuestion[]> = {
      construtivos: [],
      recortados: [],
      mercado: [],
    };
    for (const q of questions) {
      grouped[q.block].push(q);
    }
    return grouped;
  }, [questions]);

  const progressStats = useMemo(() => {
    const total = questions.length;
    const answered = questions.filter((q) => isQuestionAnswered(q, answers[q.id])).length;
    return {
      total,
      answered,
      pct: total > 0 ? Math.round((answered / total) * 100) : 0,
    };
  }, [questions, answers]);

  const handleStartExam = () => {
    setSubmitError('');
    if (!selectedPreset) {
      setSubmitError('Selecione seu nome na lista de vendedores antes de começar.');
      return;
    }
    if (selectedPreset.isCustomOption && (!customName.trim() || !customRegion.trim())) {
      setSubmitError('Preencha seu nome completo e a região de atuação.');
      return;
    }
    if (questions.length === 0) {
      setSubmitError('As questões ainda estão sendo carregadas. Aguarde um instante.');
      return;
    }
    setStartedAt(new Date().toISOString());
    setElapsedSeconds(0);
    setActiveBlock('construtivos');
    setStep('exam');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateMcq = (questionId: string, optionId: 'A' | 'B' | 'C' | 'D') => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: { ...prev[questionId], questionId, selectedOptionId: optionId },
    }));
  };

  const updateOpenText = (questionId: string, text: string) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: { ...prev[questionId], questionId, openText: text },
    }));
  };

  const updateStructuredField = (questionId: string, key: string, value: string | number) => {
    setAnswers((prev) => {
      const curr = prev[questionId] || { questionId, structuredData: {} };
      return {
        ...prev,
        [questionId]: {
          ...curr,
          questionId,
          structuredData: { ...(curr.structuredData || {}), [key]: value },
        },
      };
    });
  };

  const updateRepeatRowField = (
    questionId: string,
    rowIndex: number,
    key: string,
    value: string | number
  ) => {
    setAnswers((prev) => {
      const curr = prev[questionId] || { questionId, structuredRows: [] };
      const nextRows = [...(curr.structuredRows || [])];
      nextRows[rowIndex] = { ...(nextRows[rowIndex] || {}), [key]: value };
      return {
        ...prev,
        [questionId]: { ...curr, questionId, structuredRows: nextRows },
      };
    });
  };

  const addRepeatRow = (q: PublicQuestion) => {
    if (!q.repeatGroup) return;
    setAnswers((prev) => {
      const curr = prev[q.id] || { questionId: q.id, structuredRows: [] };
      const rows = curr.structuredRows || [];
      if (rows.length >= q.repeatGroup!.maxRows) return prev;
      return {
        ...prev,
        [q.id]: { ...curr, questionId: q.id, structuredRows: [...rows, createDefaultRow(q)] },
      };
    });
  };

  const removeRepeatRow = (q: PublicQuestion, rowIndex: number) => {
    if (!q.repeatGroup) return;
    setAnswers((prev) => {
      const curr = prev[q.id] || { questionId: q.id, structuredRows: [] };
      const rows = curr.structuredRows || [];
      if (rows.length <= q.repeatGroup!.minRows) return prev;
      return {
        ...prev,
        [q.id]: {
          ...curr,
          questionId: q.id,
          structuredRows: rows.filter((_, idx) => idx !== rowIndex),
        },
      };
    });
  };

  const handleSubmitExam = async () => {
    setSubmitError('');

    const unansweredCount = questions.filter(
      (q) => !isQuestionAnswered(q, answers[q.id])
    ).length;

    if (unansweredCount > 0) {
      setSubmitError(
        `Ainda há ${unansweredCount} questão(ões) incompleta(s). Revise todos os 3 blocos antes de finalizar para não zerar na régua.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const sellerName = selectedPreset?.isCustomOption
        ? customName.trim()
        : selectedPreset?.name || '';
      const region = selectedPreset?.isCustomOption
        ? customRegion.trim()
        : selectedPreset?.region || '';

      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sellerId: selectedSellerId,
          sellerName,
          region,
          startedAt,
          durationSeconds: elapsedSeconds,
          answers,
        }),
      });

      const data = (await res.json()) as { submission?: SubmissionRecord; error?: string };
      if (!res.ok || !data.submission) {
        throw new Error(data.error || 'Erro ao gravar avaliação no servidor.');
      }

      setSubmissionResult(data.submission);
      setStep('result');
      onSubmitted?.();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Erro ao enviar avaliação.');
    } finally {
      setSubmitting(false);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (loadingMeta) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="rounded-xl border border-slate-200 bg-white p-8">
          <div className="h-6 w-64 animate-pulse rounded bg-slate-200" />
          <div className="mt-4 h-4 w-full animate-pulse rounded bg-slate-100" />
          <div className="mt-2 h-4 w-3/4 animate-pulse rounded bg-slate-100" />
        </div>
      </div>
    );
  }

  if (metaError) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
          <p className="font-semibold">Erro ao carregar a avaliação</p>
          <p className="mt-1">{metaError}</p>
        </div>
      </div>
    );
  }

  // =========================================================================
  // STEP 1: IDENTIFICAÇÃO E INSTRUÇÕES (SEM LOGIN)
  // =========================================================================
  if (step === 'intro') {
    return (
      <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-12">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium text-sky-800">
              Diagnóstico Comercial e Técnico · Ciclo Anual
            </p>
            <h1 className="mt-2 text-balance text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Avaliação dos Vendedores — Thermo-Iso
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              Esta avaliação mede de forma objetiva o domínio técnico das linhas construtivas e de
              recortados de Bataguaçu, além do controle real sobre clientes, decisores e oportunidades
              da sua região. Basta selecionar seu nome e responder aos 3 blocos — sem necessidade de
              login.
            </p>

            <div className="mt-8 border-t border-slate-200 pt-6">
              <h2 className="text-sm font-semibold text-slate-900">
                Estrutura da prova e composição da nota (0 a 10)
              </h2>
              <div className="mt-4 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                {BLOCK_ORDER.map((bId) => {
                  const b = BLOCK_CONFIG[bId];
                  const count = questionsByBlock[bId].length;
                  return (
                    <div
                      key={b.id}
                      className="flex items-center justify-between gap-4 px-4 py-3.5"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{b.title}</p>
                        <p className="text-xs text-slate-500">{b.subtitle}</p>
                      </div>
                      <div className="shrink-0 text-right font-mono tabular-nums">
                        <span className="text-sm font-semibold text-sky-800">{b.weightLabel}</span>
                        <span className="ml-2 text-xs text-slate-500">· {count} questões</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-semibold text-slate-900">
                Regras de aplicação e régua de correção
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>
                  1. Realize em horário combinado e <strong>sem consulta aos sites</strong> durante as
                  questões técnicas de produto.
                </li>
                <li>
                  2. Nas questões abertas e de mercado, evite respostas genéricas. A régua exige{' '}
                  <strong>
                    nome do cliente, comprador/engenheiro decisor, número/volume, prazo e próximo passo
                    datado
                  </strong>
                  .
                </li>
                <li>
                  3. Ao finalizar o envio, você visualizará imediatamente sua nota por bloco e a
                  correção comentada questão a questão.
                </li>
              </ul>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
            <h2 className="text-lg font-bold text-slate-900">Identificação do Vendedor</h2>
            <p className="mt-1 text-sm text-slate-500">
              Selecione seu nome na lista (ou escolha Outro para informar nome e região) e inicie a
              avaliação diretamente.
            </p>

            <div className="mt-5 space-y-2">
              {sellers.map((seller) => {
                const active = selectedSellerId === seller.id;
                return (
                  <button
                    key={seller.id}
                    type="button"
                    onClick={() => {
                      setSelectedSellerId(seller.id);
                      setSubmitError('');
                    }}
                    className={`flex min-h-[44px] w-full items-center justify-between rounded-lg border px-4 py-2.5 text-left transition-colors ${
                      active
                        ? 'border-sky-700 bg-sky-50/70 text-slate-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span className="text-sm font-semibold">{seller.name}</span>
                    <span className="text-xs text-slate-500">{seller.region}</span>
                  </button>
                );
              })}
            </div>

            {selectedPreset?.isCustomOption && (
              <div className="mt-4 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Nome completo do vendedor
                  </label>
                  <input
                    type="text"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="Ex.: Rodrigo Almeida"
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-sky-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Cidade / Região de atuação
                  </label>
                  <input
                    type="text"
                    value={customRegion}
                    onChange={(e) => setCustomRegion(e.target.value)}
                    placeholder="Ex.: Dourados / MS"
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-sky-700 focus:outline-none"
                  />
                </div>
              </div>
            )}

            {submitError && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleStartExam}
              className="mt-6 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-sky-800 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-sky-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-800"
            >
              <span>Iniciar Avaliação Agora</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    );
  }

  // =========================================================================
  // STEP 2: QUESTIONÁRIO POR BLOCOS
  // =========================================================================
  if (step === 'exam') {
    const activeQuestions = questionsByBlock[activeBlock];
    const activeBlockIdx = BLOCK_ORDER.indexOf(activeBlock);
    const activeBlockMeta = BLOCK_CONFIG[activeBlock];
    const sellerDisplayName = selectedPreset?.isCustomOption
      ? `${customName} (${customRegion})`
      : `${selectedPreset?.name} (${selectedPreset?.region})`;

    return (
      <section className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:py-8">
        {/* Identification + Progress bar */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs text-slate-500">
                Vendedor identificado · Sem consulta ao site na prova de produto
              </p>
              <h1 className="mt-0.5 text-lg font-bold text-slate-900">{sellerDisplayName}</h1>
            </div>
            <div className="flex items-center gap-5 font-mono text-xs tabular-nums text-slate-600">
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                {formatTimer(elapsedSeconds)}
              </span>
              <span>
                Respondidas: <strong className="text-slate-900">{progressStats.answered}</strong> /{' '}
                {progressStats.total} ({progressStats.pct}%)
              </span>
            </div>
          </div>

          <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full bg-sky-800 transition-all duration-200"
              style={{ width: `${progressStats.pct}%` }}
            />
          </div>

          {/* Segmented block selector */}
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            {BLOCK_ORDER.map((bId) => {
              const b = BLOCK_CONFIG[bId];
              const list = questionsByBlock[bId];
              const done = list.filter((q) => isQuestionAnswered(q, answers[q.id])).length;
              const isActive = activeBlock === bId;
              return (
                <button
                  key={bId}
                  type="button"
                  onClick={() => {
                    setActiveBlock(bId);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`flex min-h-[44px] items-center justify-between rounded-lg border px-3.5 py-2 text-left transition-colors ${
                    isActive
                      ? 'border-sky-800 bg-sky-50 text-slate-900'
                      : 'border-slate-200 bg-slate-50/60 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span className="truncate text-xs font-semibold">{b.title}</span>
                  <span className="ml-2 shrink-0 font-mono text-xs tabular-nums text-slate-500">
                    {done}/{list.length} · {b.weightLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active block header */}
        <div className="mt-6 flex flex-wrap items-end justify-between gap-2 border-b border-slate-200 pb-3">
          <div>
            <h2 className="text-xl font-bold text-slate-900">{activeBlockMeta.title}</h2>
            <p className="mt-0.5 text-sm text-slate-500">{activeBlockMeta.subtitle}</p>
          </div>
          <span className="font-mono text-xs font-medium text-slate-500 tabular-nums">
            Peso na nota geral: {activeBlockMeta.weightLabel}
          </span>
        </div>

        {/* Questions list */}
        <div className="mt-6 space-y-6">
          {activeQuestions.map((q) => {
            const ans = answers[q.id];
            const answered = isQuestionAnswered(q, ans);

            return (
              <article
                key={q.id}
                className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>
                    Questão {q.order} de {questions.length} · {q.topicTag}
                  </span>
                  <span
                    className={`font-medium ${answered ? 'text-emerald-700' : 'text-amber-700'}`}
                  >
                    {answered ? 'Preenchida' : 'Pendente'}
                  </span>
                </div>

                <h3 className="mt-2 text-base font-bold text-slate-900 sm:text-lg">{q.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">{q.prompt}</p>

                {/* MCQ */}
                {q.type === 'mcq' && q.options && (
                  <div className="mt-4 space-y-2.5">
                    {q.options.map((opt) => {
                      const selected = ans?.selectedOptionId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateMcq(q.id, opt.id)}
                          className={`flex min-h-[48px] w-full items-start gap-3 rounded-lg border p-3.5 text-left transition-colors ${
                            selected
                              ? 'border-sky-800 bg-sky-50/70 text-slate-900'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          <span
                            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded font-mono text-xs font-semibold ${
                              selected
                                ? 'bg-sky-800 text-white'
                                : 'border border-slate-300 bg-slate-50 text-slate-600'
                            }`}
                          >
                            {opt.id}
                          </span>
                          <span className="text-sm leading-relaxed">{opt.text}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Open Rubric */}
                {q.type === 'open_rubric' && (
                  <div className="mt-4">
                    <div className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span className="font-medium text-slate-700">Régua obrigatória:</span>
                      {(q.rubricCriteria || []).map((c: RubricCriterionKey) => (
                        <span key={c}>· {RUBRIC_LABELS[c]}</span>
                      ))}
                    </div>
                    <textarea
                      rows={5}
                      value={ans?.openText || ''}
                      onChange={(e) => updateOpenText(q.id, e.target.value)}
                      placeholder={q.openPlaceholder}
                      className="w-full rounded-lg border border-slate-300 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-800 focus:outline-none"
                    />
                  </div>
                )}

                {/* Structured Market Repeat Group */}
                {q.type === 'structured_market' && q.repeatGroup && (
                  <div className="mt-4 space-y-4">
                    {(ans?.structuredRows || []).map((row, rowIdx) => (
                      <div
                        key={rowIdx}
                        className="rounded-lg border border-slate-200 bg-slate-50/60 p-4"
                      >
                        <div className="mb-3 flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-800">
                            {q.repeatGroup!.rowLabel} #{rowIdx + 1}
                          </span>
                          {(ans?.structuredRows?.length || 0) > q.repeatGroup!.minRows && (
                            <button
                              type="button"
                              onClick={() => removeRepeatRow(q, rowIdx)}
                              className="flex items-center gap-1 text-xs font-medium text-red-700 hover:text-red-800"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Remover
                            </button>
                          )}
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                          {q.repeatGroup!.fields.map((field) => (
                            <div
                              key={field.key}
                              className={
                                field.key === 'motivoERetomada' ||
                                field.key === 'potencialAbertura' ||
                                field.key === 'proximoPassoData'
                                  ? 'sm:col-span-2'
                                  : ''
                              }
                            >
                              <label className="block text-xs font-medium text-slate-700">
                                {field.label}
                              </label>
                              {field.type === 'select' ? (
                                <select
                                  value={String(row[field.key] ?? '')}
                                  onChange={(e) =>
                                    updateRepeatRowField(q.id, rowIdx, field.key, e.target.value)
                                  }
                                  className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-sky-800 focus:outline-none"
                                >
                                  <option value="">{field.placeholder}</option>
                                  {field.options?.map((opt) => (
                                    <option key={opt} value={opt}>
                                      {opt}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <input
                                  type={field.type === 'number' ? 'number' : 'text'}
                                  value={String(row[field.key] ?? '')}
                                  onChange={(e) =>
                                    updateRepeatRowField(q.id, rowIdx, field.key, e.target.value)
                                  }
                                  placeholder={field.placeholder}
                                  className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-800 focus:outline-none"
                                />
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}

                    {(ans?.structuredRows?.length || 0) < q.repeatGroup.maxRows && (
                      <button
                        type="button"
                        onClick={() => addRepeatRow(q)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Adicionar {q.repeatGroup.rowLabel}
                      </button>
                    )}
                  </div>
                )}

                {/* Structured Market Flat Fields */}
                {q.type === 'structured_market' && q.structuredFields && (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {q.structuredFields.map((field) => {
                      const val = ans?.structuredData?.[field.key] ?? '';
                      const isWide = field.type === 'textarea';
                      return (
                        <div key={field.key} className={isWide ? 'sm:col-span-2' : ''}>
                          <label className="block text-xs font-medium text-slate-700">
                            {field.label}
                          </label>
                          {field.type === 'textarea' ? (
                            <textarea
                              rows={3}
                              value={String(val)}
                              onChange={(e) =>
                                updateStructuredField(q.id, field.key, e.target.value)
                              }
                              placeholder={field.placeholder}
                              className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-800 focus:outline-none"
                            />
                          ) : (
                            <input
                              type={field.type === 'number' ? 'number' : 'text'}
                              value={String(val)}
                              onChange={(e) =>
                                updateStructuredField(
                                  q.id,
                                  field.key,
                                  field.type === 'number' && e.target.value !== ''
                                    ? Number(e.target.value)
                                    : e.target.value
                                )
                              }
                              placeholder={field.placeholder}
                              className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-800 focus:outline-none"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {/* Footer navigation & submission */}
        {submitError && (
          <div className="mt-6 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{submitError}</span>
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-6">
          <button
            type="button"
            disabled={activeBlockIdx === 0}
            onClick={() => {
              setActiveBlock(BLOCK_ORDER[activeBlockIdx - 1]);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            Bloco Anterior
          </button>

          {activeBlockIdx < BLOCK_ORDER.length - 1 ? (
            <button
              type="button"
              onClick={() => {
                setActiveBlock(BLOCK_ORDER[activeBlockIdx + 1]);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <span>Próximo Bloco</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmitExam}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-sky-800 px-6 py-2.5 text-sm font-semibold text-white hover:bg-sky-900 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              <span>{submitting ? 'Enviando avaliação...' : 'Finalizar e Enviar Avaliação'}</span>
            </button>
          )}
        </div>
      </section>
    );
  }

  // =========================================================================
  // STEP 3: RESULTADO PERGUNTA A PERGUNTA
  // =========================================================================
  if (!submissionResult) return null;

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:py-10">
      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
              <ClipboardCheck className="h-4 w-4" />
              <span>Avaliação registrada com sucesso</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
              Resultado Detalhado — {submissionResult.sellerName}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Região: {submissionResult.region} · Enviado em{' '}
              {new Date(submissionResult.submittedAt).toLocaleString('pt-BR')} · Duração:{' '}
              {Math.max(1, Math.round(submissionResult.durationSeconds / 60))} min
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 px-5 py-4 text-right font-mono tabular-nums">
            <span className="block text-xs text-slate-500">Nota Geral Ponderada</span>
            <span
              className={`text-3xl font-bold ${
                submissionResult.scoreGeral >= 7
                  ? 'text-emerald-700'
                  : submissionResult.scoreGeral >= 6
                    ? 'text-sky-800'
                    : 'text-red-700'
              }`}
            >
              {submissionResult.scoreGeral.toFixed(1)}
            </span>
            <span className="text-sm text-slate-500"> / 10</span>
          </div>
        </div>

        {/* Block score strip */}
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {[
            {
              title: 'Construtivos',
              weight: '25%',
              score: submissionResult.scoreConstrutivos,
            },
            {
              title: 'Recortados Bataguaçu',
              weight: '25%',
              score: submissionResult.scoreRecortados,
            },
            {
              title: 'Mercado e Carteira',
              weight: '50%',
              score: submissionResult.scoreMercado,
            },
          ].map((b) => (
            <div key={b.title} className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>{b.title}</span>
                <span className="font-mono">Peso {b.weight}</span>
              </div>
              <div className="mt-2 flex items-baseline justify-between font-mono tabular-nums">
                <span className="text-2xl font-bold text-slate-900">{b.score.toFixed(1)}</span>
                <span
                  className={`text-xs font-semibold ${
                    b.score >= 6 ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {b.score >= 6 ? 'Meta >= 6 atingida' : 'Abaixo de 6,0'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Question-by-question feedback */}
      <div className="mt-8 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">
          Gabarito Comentado e Régua Pergunta a Pergunta
        </h2>
        {submissionResult.evaluations.map((ev, index) => {
          const isGood = ev.score >= 6;
          return (
            <article
              key={ev.questionId}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span>Questão {index + 1}</span>
                  <span aria-hidden="true">·</span>
                  <span>{ev.topicTag}</span>
                  {ev.needsValidation && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-amber-700">
                        Item sujeito à validação técnica do gestor
                      </span>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-2 font-mono text-sm font-bold tabular-nums">
                  {ev.type === 'mcq' ? (
                    ev.isCorrect ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        Acertou (10,0)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-red-700">
                        <XCircle className="h-4 w-4" />
                        Errou (0,0)
                      </span>
                    )
                  ) : (
                    <span className={isGood ? 'text-emerald-700' : 'text-red-700'}>
                      Nota na régua: {ev.score.toFixed(1)} / 10
                    </span>
                  )}
                </div>
              </div>

              <h3 className="mt-2 text-base font-bold text-slate-900">{ev.title}</h3>

              {ev.type === 'mcq' ? (
                <div className="mt-3 space-y-2 text-sm">
                  <p className="text-slate-600">
                    Sua resposta:{' '}
                    <strong className="text-slate-900">{ev.selectedOptionId}</strong> · Resposta
                    esperada: <strong className="text-sky-900">{ev.correctOptionId}</strong>
                  </p>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-slate-700">
                    <p className="font-semibold text-slate-900">Resposta técnica esperada:</p>
                    <p className="mt-1">{ev.expectedAnswer}</p>
                    <p className="mt-2 text-xs text-slate-500">{ev.explanation}</p>
                  </div>
                </div>
              ) : (
                <div className="mt-3 space-y-3 text-sm">
                  {ev.missingRubricItems && ev.missingRubricItems.length > 0 ? (
                    <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-amber-900">
                      <span className="font-semibold">O que faltou na régua:</span>{' '}
                      {ev.missingRubricItems.join(', ')}.
                    </div>
                  ) : (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-emerald-900">
                      Todos os critérios objetivos da régua (nome, decisor, número, prazo e próximo
                      passo datado) foram preenchidos.
                    </div>
                  )}

                  {ev.rubricBreakdown && (
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {ev.rubricBreakdown.map((item) => (
                        <div
                          key={item.criterion}
                          className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs"
                        >
                          <div className="flex items-center justify-between font-semibold">
                            <span className="text-slate-800">{item.label}</span>
                            <span className={item.met ? 'text-emerald-700' : 'text-red-700'}>
                              {item.met ? 'Atendido' : 'Faltou'}
                            </span>
                          </div>
                          <p className="mt-1 text-slate-500">{item.detail}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>

      <div className="mt-8 flex justify-end">
        <button
          type="button"
          onClick={() => {
            setSubmissionResult(null);
            setSelectedSellerId('');
            setCustomName('');
            setCustomRegion('');
            setAnswers(buildInitialAnswers(questions));
            setStep('intro');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Nova Avaliação (Outro Vendedor)
        </button>
      </div>
    </section>
  );
}
