import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Lock,
  Plus,
  RotateCcw,
  Send,
  Trash2,
} from 'lucide-react';
import { BLOCK_CONFIG, PRESET_SELLERS } from '../shared/questions.ts';
import type {
  BlockId,
  QuestionAnswerPayload,
  QuestionDefinition,
  SellerPreset,
  SubmissionReceipt,
} from '../shared/types.ts';

interface SellerAssessmentProps {
  onSubmitted?: () => void;
}

type PublicQuestion = Omit<
  QuestionDefinition,
  | 'correctOptionId'
  | 'expectedAnswer'
  | 'explanation'
  | 'needsValidation'
  | 'validationNote'
  | 'sourceReference'
>;

type OptionOrder = Array<'A' | 'B' | 'C' | 'D'>;

interface ExamMetaResponse {
  sellers: SellerPreset[];
  blocks: typeof BLOCK_CONFIG;
  questions: PublicQuestion[];
  lockedSellerIds?: string[];
  estimatedTimeLabel?: string;
}

interface SavedDraft {
  step: 'intro' | 'exam';
  selectedSellerId: string;
  customName: string;
  customRegion: string;
  startedAt: string;
  elapsedSeconds: number;
  activeBlock: BlockId;
  answers: Record<string, QuestionAnswerPayload>;
  optionOrders: Record<string, OptionOrder>;
  savedAt: string;
}

const DRAFT_STORAGE_KEY = 'thermo_iso_assessment_draft_v3';
const BLOCK_ORDER: BlockId[] = ['construtivos', 'recortados', 'mercado'];
const VISUAL_LABELS: OptionOrder = ['A', 'B', 'C', 'D'];

function shuffleOptionOrder(): OptionOrder {
  const arr: OptionOrder = ['A', 'B', 'C', 'D'];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function createOptionOrders(questions: PublicQuestion[]): Record<string, OptionOrder> {
  const map: Record<string, OptionOrder> = {};
  for (const q of questions) {
    if (q.type === 'mcq') {
      map[q.id] = shuffleOptionOrder();
    }
  }
  return map;
}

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

function mergeAnswersWithSchema(
  questions: PublicQuestion[],
  saved: Record<string, QuestionAnswerPayload> | undefined
): Record<string, QuestionAnswerPayload> {
  const base = buildInitialAnswers(questions);
  if (!saved) return base;
  for (const q of questions) {
    if (saved[q.id]) {
      base[q.id] = saved[q.id];
    }
  }
  return base;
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
      Object.values(row).some((v) => String(v ?? '').trim().length >= 1)
    );
  }
  if (q.structuredFields) {
    const data = ans.structuredData || {};
    return q.structuredFields.every((f) => String(data[f.key] ?? '').trim().length >= 1);
  }
  return Boolean(ans.openText && ans.openText.trim().length >= 10);
}

function loadDraftFromStorage(): SavedDraft | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedDraft;
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

export default function SellerAssessment({ onSubmitted }: SellerAssessmentProps) {
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [metaError, setMetaError] = useState('');
  const [sellers, setSellers] = useState<SellerPreset[]>(PRESET_SELLERS);
  const [questions, setQuestions] = useState<PublicQuestion[]>([]);
  const [lockedSellerIds, setLockedSellerIds] = useState<string[]>([]);
  const [estimatedTimeLabel, setEstimatedTimeLabel] = useState('20 a 30 minutos');

  const [step, setStep] = useState<'intro' | 'exam' | 'result'>('intro');
  const [selectedSellerId, setSelectedSellerId] = useState('');
  const [customName, setCustomName] = useState('');
  const [customRegion, setCustomRegion] = useState('');
  const [startedAt, setStartedAt] = useState('');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [customLocked, setCustomLocked] = useState(false);

  const [activeBlock, setActiveBlock] = useState<BlockId>('construtivos');
  const [answers, setAnswers] = useState<Record<string, QuestionAnswerPayload>>({});
  const [optionOrders, setOptionOrders] = useState<Record<string, OptionOrder>>({});
  const [restoredDraftNotice, setRestoredDraftNotice] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [receipt, setReceipt] = useState<SubmissionReceipt | null>(null);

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
        const loadedQuestions = data.questions || [];
        const lockedIds = data.lockedSellerIds || [];
        setSellers(data.sellers || PRESET_SELLERS);
        setQuestions(loadedQuestions);
        setLockedSellerIds(lockedIds);
        if (data.estimatedTimeLabel) setEstimatedTimeLabel(data.estimatedTimeLabel);

        const draft = loadDraftFromStorage();
        if (draft && draft.selectedSellerId && !lockedIds.includes(draft.selectedSellerId)) {
          setSelectedSellerId(draft.selectedSellerId);
          setCustomName(draft.customName || '');
          setCustomRegion(draft.customRegion || '');
          setStartedAt(draft.startedAt || '');
          setElapsedSeconds(Number(draft.elapsedSeconds) || 0);
          setActiveBlock(draft.activeBlock || 'construtivos');
          setAnswers(mergeAnswersWithSchema(loadedQuestions, draft.answers));
          setOptionOrders(
            draft.optionOrders && Object.keys(draft.optionOrders).length > 0
              ? draft.optionOrders
              : createOptionOrders(loadedQuestions)
          );
          if (draft.step === 'exam') {
            setStep('exam');
            setRestoredDraftNotice(true);
          }
        } else {
          setAnswers(buildInitialAnswers(loadedQuestions));
          setOptionOrders(createOptionOrders(loadedQuestions));
        }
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

  // Auto-save progress cleanly to localStorage so mobile app switching or reload preserves everything
  useEffect(() => {
    if (loadingMeta || questions.length === 0 || step === 'result') return;
    if (!selectedSellerId && step === 'intro') return;
    try {
      const draft: SavedDraft = {
        step,
        selectedSellerId,
        customName,
        customRegion,
        startedAt,
        elapsedSeconds,
        activeBlock,
        answers,
        optionOrders,
        savedAt: new Date().toISOString(),
      };
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [
    loadingMeta,
    questions.length,
    step,
    selectedSellerId,
    customName,
    customRegion,
    startedAt,
    elapsedSeconds,
    activeBlock,
    answers,
    optionOrders,
  ]);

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

  const isSelectedSellerLocked = useMemo(() => {
    if (!selectedPreset) return false;
    if (selectedPreset.isCustomOption) return customLocked;
    return lockedSellerIds.includes(selectedPreset.id);
  }, [selectedPreset, lockedSellerIds, customLocked]);

  // Live check for custom seller name duplicate lock
  useEffect(() => {
    if (!selectedPreset?.isCustomOption || customName.trim().length < 2) {
      setCustomLocked(false);
      return;
    }
    const timer = window.setTimeout(() => {
      fetch(
        `/api/seller-lock-status?sellerId=outro&sellerName=${encodeURIComponent(customName.trim())}`
      )
        .then((r) => r.json())
        .then((d: { locked?: boolean }) => setCustomLocked(Boolean(d.locked)))
        .catch(() => setCustomLocked(false));
    }, 300);
    return () => window.clearTimeout(timer);
  }, [selectedPreset?.isCustomOption, customName]);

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

  const handleResetDraft = () => {
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // ignore
    }
    setAnswers(buildInitialAnswers(questions));
    setOptionOrders(createOptionOrders(questions));
    setStartedAt('');
    setElapsedSeconds(0);
    setActiveBlock('construtivos');
    setRestoredDraftNotice(false);
    setSubmitError('');
    setStep('intro');
  };

  const handleStartExam = async () => {
    setSubmitError('');
    if (!selectedPreset) {
      setSubmitError('Selecione seu nome na lista de vendedores antes de começar.');
      return;
    }
    if (selectedPreset.isCustomOption && (!customName.trim() || !customRegion.trim())) {
      setSubmitError('Preencha seu nome completo e a região de atuação.');
      return;
    }
    if (isSelectedSellerLocked) {
      setSubmitError(
        'Este vendedor já respondeu e registrou a avaliação. Peça ao gestor para liberar uma nova aplicação na Área do Gestor.'
      );
      return;
    }
    if (questions.length === 0) {
      setSubmitError('As questões ainda estão sendo carregadas. Aguarde um instante.');
      return;
    }

    // Fresh shuffled order if starting clean
    if (!startedAt) {
      setOptionOrders(createOptionOrders(questions));
      setStartedAt(new Date().toISOString());
      setElapsedSeconds(0);
    }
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
        `Ainda há ${unansweredCount} questão(ões) incompleta(s). Revise os 3 blocos antes de finalizar.`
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

      const data = (await res.json()) as { receipt?: SubmissionReceipt; error?: string };
      if (!res.ok || !data.receipt) {
        throw new Error(data.error || 'Erro ao registrar avaliação no servidor.');
      }

      // Clear local draft & mark preset seller locked locally
      try {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // ignore
      }
      if (!selectedPreset?.isCustomOption && selectedSellerId) {
        setLockedSellerIds((prev) =>
          prev.includes(selectedSellerId) ? prev : [...prev, selectedSellerId]
        );
      }

      setReceipt(data.receipt);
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
      <div className="mx-auto max-w-4xl px-3 py-10 sm:px-6">
        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="h-6 w-56 animate-pulse rounded bg-slate-200" />
          <div className="mt-4 h-4 w-full animate-pulse rounded bg-slate-100" />
          <div className="mt-2 h-4 w-3/4 animate-pulse rounded bg-slate-100" />
        </div>
      </div>
    );
  }

  if (metaError) {
    return (
      <div className="mx-auto max-w-2xl px-3 py-10 sm:px-6">
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
          <p className="font-semibold">Erro ao carregar a avaliação</p>
          <p className="mt-1">{metaError}</p>
        </div>
      </div>
    );
  }

  // =========================================================================
  // STEP 1: IDENTIFICAÇÃO E INSTRUÇÕES
  // =========================================================================
  if (step === 'intro') {
    return (
      <section className="mx-auto max-w-5xl px-3 py-6 sm:px-6 sm:py-10">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
          <div className="min-w-0 lg:col-span-7">
            <p className="text-xs font-medium text-sky-800">
              Diagnóstico Comercial e Técnico · Tempo estimado: {estimatedTimeLabel}
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Avaliação dos Vendedores — Thermo-Iso
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Esta avaliação mede o domínio técnico das linhas construtivas e de recortados de
              Bataguassu, além do controle real sobre carteira, decisores e oportunidades na sua
              região. Seu preenchimento é salvo automaticamente no dispositivo durante a prova.
            </p>

            <div className="mt-6 border-t border-slate-200 pt-5">
              <h2 className="text-sm font-semibold text-slate-900">
                Estrutura dos 3 blocos e pesos na avaliação (24 questões)
              </h2>
              <div className="mt-3 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
                {BLOCK_ORDER.map((bId) => {
                  const b = BLOCK_CONFIG[bId];
                  const count = questionsByBlock[bId].length;
                  return (
                    <div
                      key={b.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5"
                    >
                      <div className="min-w-0 flex-1">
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

            <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
              <h3 className="text-sm font-semibold text-slate-900">Orientações de preenchimento</h3>
              <ul className="mt-3 space-y-2 text-sm text-slate-600">
                <li>
                  1. Reserve de <strong>{estimatedTimeLabel}</strong> e responda{' '}
                  <strong>sem consulta aos sites</strong> durante as questões técnicas de produto.
                </li>
                <li>
                  2. Nas questões de mercado e casos práticos, informe dados objetivos:{' '}
                  <strong>
                    nome real da empresa, nome e cargo do decisor, número com unidade, prazo com data
                    e próximo passo datado
                  </strong>
                  .
                </li>
                <li>
                  3. Cada vendedor pode enviar apenas uma avaliação por rodada; caso precise refazer,
                  solicite liberação ao gestor.
                </li>
              </ul>
            </div>
          </div>

          <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 sm:p-6 lg:col-span-5">
            <h2 className="text-lg font-bold text-slate-900">Identificação do Vendedor</h2>
            <p className="mt-1 text-sm text-slate-500">
              Selecione seu nome na lista (ou escolha Outro para informar nome e região) e inicie a
              avaliação.
            </p>

            <div className="mt-4 space-y-2">
              {sellers.map((seller) => {
                const active = selectedSellerId === seller.id;
                const locked = !seller.isCustomOption && lockedSellerIds.includes(seller.id);
                return (
                  <button
                    key={seller.id}
                    type="button"
                    onClick={() => {
                      setSelectedSellerId(seller.id);
                      setSubmitError('');
                    }}
                    className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                      active
                        ? locked
                          ? 'border-amber-500 bg-amber-50/70 text-slate-900'
                          : 'border-sky-700 bg-sky-50/70 text-slate-900'
                        : locked
                          ? 'border-slate-200 bg-slate-50 text-slate-500 hover:border-slate-300'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span className="min-w-0 truncate text-sm font-semibold">{seller.name}</span>
                    <span className="shrink-0 text-right text-xs text-slate-500">
                      {locked ? (
                        <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                          <Lock className="h-3 w-3" />
                          Já enviada
                        </span>
                      ) : (
                        seller.region
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            {selectedPreset?.isCustomOption && (
              <div className="mt-4 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5 sm:p-4">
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

            {isSelectedSellerLocked && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <span>
                  Este vendedor já concluiu e enviou sua avaliação. Para evitar envios duplicados,
                  uma nova aplicação só pode ser feita após autorização na Área do Gestor.
                </span>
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
              disabled={isSelectedSellerLocked}
              onClick={handleStartExam}
              className="mt-5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-sky-800 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-sky-900 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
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
  // STEP 2: QUESTIONÁRIO POR BLOCOS (COM AUTO-SAVE E PROGRESSO POR BLOCO)
  // =========================================================================
  if (step === 'exam') {
    const activeQuestions = questionsByBlock[activeBlock];
    const activeBlockIdx = BLOCK_ORDER.indexOf(activeBlock);
    const activeBlockMeta = BLOCK_CONFIG[activeBlock];
    const activeBlockDone = activeQuestions.filter((q) =>
      isQuestionAnswered(q, answers[q.id])
    ).length;
    const sellerDisplayName = selectedPreset?.isCustomOption
      ? `${customName} (${customRegion})`
      : `${selectedPreset?.name} (${selectedPreset?.region})`;

    return (
      <section className="mx-auto max-w-5xl px-3 py-5 sm:px-6 sm:py-8">
        {restoredDraftNotice && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs text-sky-900">
            <span>
              Seu rascunho em andamento foi recuperado automaticamente neste dispositivo.
            </span>
            <button
              type="button"
              onClick={() => setRestoredDraftNotice(false)}
              className="font-semibold underline"
            >
              Entendi
            </button>
          </div>
        )}

        {/* Identification + Progress bar */}
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs text-slate-500">
                Tempo estimado: {estimatedTimeLabel} · Progresso salvo automaticamente
              </p>
              <h1 className="mt-0.5 truncate text-base font-bold text-slate-900 sm:text-lg">
                {sellerDisplayName}
              </h1>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-xs tabular-nums text-slate-600 sm:justify-end">
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                {formatTimer(elapsedSeconds)}
              </span>
              <span>
                Total: <strong className="text-slate-900">{progressStats.answered}</strong> /{' '}
                {progressStats.total} ({progressStats.pct}%)
              </span>
              <button
                type="button"
                onClick={handleResetDraft}
                className="inline-flex items-center gap-1 font-sans text-xs font-medium text-slate-500 hover:text-slate-800"
                title="Voltar e trocar vendedor ou reiniciar rascunho"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Trocar
              </button>
            </div>
          </div>

          <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full bg-sky-800 transition-all duration-200"
              style={{ width: `${progressStats.pct}%` }}
            />
          </div>

          {/* Segmented block selector with individual per-block progress */}
          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {BLOCK_ORDER.map((bId) => {
              const b = BLOCK_CONFIG[bId];
              const list = questionsByBlock[bId];
              const done = list.filter((q) => isQuestionAnswered(q, answers[q.id])).length;
              const blockPct = list.length > 0 ? Math.round((done / list.length) * 100) : 0;
              const isActive = activeBlock === bId;
              return (
                <button
                  key={bId}
                  type="button"
                  onClick={() => {
                    setActiveBlock(bId);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`flex min-h-[52px] flex-col justify-between rounded-lg border px-3 py-2.5 text-left transition-colors ${
                    isActive
                      ? 'border-sky-800 bg-sky-50 text-slate-900'
                      : 'border-slate-200 bg-slate-50/60 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="min-w-0 truncate text-xs font-semibold">{b.title}</span>
                    <span className="shrink-0 font-mono text-xs tabular-nums text-slate-600">
                      {done}/{list.length}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={`h-full transition-all ${
                        done === list.length ? 'bg-emerald-600' : 'bg-sky-700'
                      }`}
                      style={{ width: `${blockPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active block header */}
        <div className="mt-6 flex flex-wrap items-end justify-between gap-2 border-b border-slate-200 pb-3">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-slate-900 sm:text-xl">{activeBlockMeta.title}</h2>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">{activeBlockMeta.subtitle}</p>
          </div>
          <span className="font-mono text-xs font-medium text-slate-600 tabular-nums">
            Bloco: {activeBlockDone}/{activeQuestions.length} respondidas · Peso{' '}
            {activeBlockMeta.weightLabel}
          </span>
        </div>

        {/* Questions list */}
        <div className="mt-5 space-y-5">
          {activeQuestions.map((q) => {
            const ans = answers[q.id];
            const answered = isQuestionAnswered(q, ans);
            const shuffledIds = optionOrders[q.id] || VISUAL_LABELS;
            const orderedOptions =
              q.options && q.options.length === 4
                ? shuffledIds
                    .map((origId) => q.options!.find((o) => o.id === origId))
                    .filter((o): o is NonNullable<typeof o> => Boolean(o))
                : q.options || [];

            return (
              <article
                key={q.id}
                className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="min-w-0 break-words">
                    Questão {q.order} de {questions.length} · {q.topicTag}
                  </span>
                  <span
                    className={`shrink-0 font-medium ${
                      answered ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {answered ? 'Preenchida' : 'Pendente'}
                  </span>
                </div>

                <h3 className="mt-2 text-base font-bold text-slate-900 sm:text-lg">{q.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">{q.prompt}</p>

                {/* MCQ with shuffled order per application */}
                {q.type === 'mcq' && orderedOptions.length > 0 && (
                  <div className="mt-4 space-y-2.5">
                    {orderedOptions.map((opt, visualIdx) => {
                      const selected = ans?.selectedOptionId === opt.id;
                      const visualLetter = VISUAL_LABELS[visualIdx] || opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateMcq(q.id, opt.id)}
                          className={`flex min-h-[48px] w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors sm:p-3.5 ${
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
                            {visualLetter}
                          </span>
                          <span className="min-w-0 break-words text-sm leading-relaxed">
                            {opt.text}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Open Rubric */}
                {q.type === 'open_rubric' && (
                  <div className="mt-4">
                    <textarea
                      rows={5}
                      value={ans?.openText || ''}
                      onChange={(e) => updateOpenText(q.id, e.target.value)}
                      placeholder={q.openPlaceholder}
                      className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-800 focus:outline-none sm:p-3.5"
                    />
                  </div>
                )}

                {/* Structured Market Repeat Group (360px safe) */}
                {q.type === 'structured_market' && q.repeatGroup && (
                  <div className="mt-4 space-y-4">
                    {(ans?.structuredRows || []).map((row, rowIdx) => (
                      <div
                        key={rowIdx}
                        className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 sm:p-4"
                      >
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-800">
                            {q.repeatGroup!.rowLabel} #{rowIdx + 1}
                          </span>
                          {(ans?.structuredRows?.length || 0) > q.repeatGroup!.minRows && (
                            <button
                              type="button"
                              onClick={() => removeRepeatRow(q, rowIdx)}
                              className="flex min-h-[36px] items-center gap-1 text-xs font-medium text-red-700 hover:text-red-800"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Remover
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          {q.repeatGroup!.fields.map((field) => (
                            <div
                              key={field.key}
                              className={`min-w-0 ${
                                field.key === 'proximoPasso' ? 'sm:col-span-2' : ''
                              }`}
                            >
                              <label className="block break-words text-xs font-medium text-slate-700">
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
                                  min={field.type === 'number' ? 0 : undefined}
                                  value={String(row[field.key] ?? '')}
                                  onChange={(e) =>
                                    updateRepeatRowField(
                                      q.id,
                                      rowIdx,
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
                          ))}
                        </div>
                      </div>
                    ))}

                    {(ans?.structuredRows?.length || 0) < q.repeatGroup.maxRows && (
                      <button
                        type="button"
                        onClick={() => addRepeatRow(q)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Adicionar {q.repeatGroup.rowLabel}
                      </button>
                    )}
                  </div>
                )}

                {/* Structured Market Flat Fields (360px safe) */}
                {q.type === 'structured_market' && q.structuredFields && (
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {q.structuredFields.map((field) => {
                      const val = ans?.structuredData?.[field.key] ?? '';
                      const isWide = field.type === 'textarea';
                      return (
                        <div
                          key={field.key}
                          className={`min-w-0 ${isWide ? 'sm:col-span-2' : ''}`}
                        >
                          <label className="block break-words text-xs font-medium text-slate-700">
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
                          ) : field.type === 'select' ? (
                            <select
                              value={String(val)}
                              onChange={(e) =>
                                updateStructuredField(q.id, field.key, e.target.value)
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
                              min={field.type === 'number' ? 0 : undefined}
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
  // STEP 3: CONFIRMAÇÃO LIMPA (SEM NOTA E SEM GABARITO PARA NÃO VAZAR)
  // =========================================================================
  if (!receipt) return null;

  return (
    <section className="mx-auto max-w-2xl px-3 py-10 sm:px-6 sm:py-16">
      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
          <CheckCircle2 className="h-5 w-5" />
          <span>Envio confirmado</span>
        </div>

        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
          Avaliação registrada com sucesso
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Obrigado, <strong>{receipt.sellerName}</strong> ({receipt.region}). Suas respostas foram
          enviadas e gravadas para avaliação do gestor comercial e da diretoria.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-2">
          <div>
            <span className="block text-xs text-slate-500">Data e hora do envio</span>
            <strong className="font-mono text-slate-900 tabular-nums">
              {new Date(receipt.submittedAt).toLocaleString('pt-BR')}
            </strong>
          </div>
          <div>
            <span className="block text-xs text-slate-500">Tempo decorrido</span>
            <strong className="font-mono text-slate-900 tabular-nums">
              {formatTimer(receipt.durationSeconds)} (
              {Math.max(1, Math.round(receipt.durationSeconds / 60))} min)
            </strong>
          </div>
        </div>

        <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 text-xs text-slate-600">
          <ClipboardCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-800" />
          <span>
            O gabarito comentado e a análise das notas ficam disponíveis exclusivamente na Área do
            Gestor para devolutiva individual com a equipe.
          </span>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={() => {
              setReceipt(null);
              setSelectedSellerId('');
              setCustomName('');
              setCustomRegion('');
              setStartedAt('');
              setElapsedSeconds(0);
              setAnswers(buildInitialAnswers(questions));
              setOptionOrders(createOptionOrders(questions));
              setStep('intro');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Voltar ao Início
          </button>
        </div>
      </div>
    </section>
  );
}
