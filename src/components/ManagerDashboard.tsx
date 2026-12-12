import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  FileSpreadsheet,
  FileText,
  KeyRound,
  Lock,
  LogOut,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { BLOCK_CONFIG, PRESET_SELLERS, QUESTIONS, RUBRIC_LABELS } from '../shared/questions.ts';
import type {
  ActionPlanItem,
  BlockId,
  QuestionValidationOverride,
  RubricCriterionKey,
  SubmissionRecord,
} from '../shared/types.ts';
import { exportBoardPdf, exportSubmissionsCsv, type GapSummaryItem } from '../utils/exports.ts';

interface AuthStatus {
  configured: boolean;
  usingEnvOverride: boolean;
}

interface ValidationApiItem {
  id: string;
  block: BlockId;
  topicTag: string;
  title: string;
  prompt: string;
  validationNote: string;
  sourceReference: string;
  defaultExpectedAnswer: string;
  override: QuestionValidationOverride | null;
}

interface ManagerDashboardProps {
  refreshSignal?: number;
}

type ManagerTab = 'diretoria' | 'comparativo' | 'plano_acao' | 'validacao';

function getScoreBadgeClass(score: number): string {
  if (score >= 7) return 'text-emerald-700';
  if (score >= 6) return 'text-sky-800';
  return 'text-red-700';
}

function getScoreStatusLabel(score: number): string {
  if (score >= 7) return 'Consolidado (>= 7,0)';
  if (score >= 6) return 'Meta 6 atingida';
  if (score >= 4) return 'Abaixo de 6,0 · Treinar';
  return 'Crítico (< 4,0) · Intervenção';
}

export default function ManagerDashboard({ refreshSignal = 0 }: ManagerDashboardProps) {
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  const [authToken, setAuthToken] = useState<string>('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [activeTab, setActiveTab] = useState<ManagerTab>('diretoria');
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState('');

  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [actionPlans, setActionPlans] = useState<ActionPlanItem[]>([]);
  const [validationItems, setValidationItems] = useState<ValidationApiItem[]>([]);

  // Selected submission detail drawer
  const [selectedSubId, setSelectedSubId] = useState<string | null>(null);
  const [overrideEdits, setOverrideEdits] = useState<
    Record<string, { score: string; comment: string }>
  >({});
  const [managerNotesEdit, setManagerNotesEdit] = useState('');
  const [savingCalibration, setSavingCalibration] = useState(false);

  // Action plan form
  const [editingPlan, setEditingPlan] = useState<Partial<ActionPlanItem> | null>(null);
  const [savingPlan, setSavingPlan] = useState(false);

  // Validation form state
  const [validationDrafts, setValidationDrafts] = useState<
    Record<string, { answer: string; validated: boolean; note: string }>
  >({});
  const [savingValidationId, setSavingValidationId] = useState<string | null>(null);

  // Change password state
  const [currPass, setCurrPass] = useState('');
  const [nextPass, setNextPass] = useState('');
  const [passMsg, setPassMsg] = useState('');

  const validationMap = useMemo(() => {
    const map: Record<string, QuestionValidationOverride> = {};
    for (const item of validationItems) {
      if (item.override) {
        map[item.id] = item.override;
      }
    }
    return map;
  }, [validationItems]);

  useEffect(() => {
    fetch('/api/manager/auth-status')
      .then((r) => r.json())
      .then((d: AuthStatus) => setAuthStatus(d))
      .catch(() => setAuthError('Não foi possível verificar o status da senha do gestor.'));
  }, []);

  const loadDashboardData = useCallback(async () => {
    if (!authToken) return;
    setLoadingData(true);
    setDataError('');
    try {
      const headers = { Authorization: `Bearer ${authToken}` };
      const [subsRes, plansRes, valRes] = await Promise.all([
        fetch('/api/manager/submissions', { headers }),
        fetch('/api/manager/action-plans', { headers }),
        fetch('/api/manager/question-validations', { headers }),
      ]);

      if (subsRes.status === 401 || plansRes.status === 401 || valRes.status === 401) {
        setAuthToken('');
        setAuthError('Sessão expirada. Digite a senha do gestor novamente.');
        return;
      }

      if (!subsRes.ok || !plansRes.ok || !valRes.ok) {
        throw new Error('Falha ao carregar os dados do painel no servidor.');
      }

      const subsData = (await subsRes.json()) as { submissions: SubmissionRecord[] };
      const plansData = (await plansRes.json()) as { actionPlans: ActionPlanItem[] };
      const valData = (await valRes.json()) as { items: ValidationApiItem[] };

      setSubmissions(subsData.submissions || []);
      setActionPlans(plansData.actionPlans || []);
      const items = valData.items || [];
      setValidationItems(items);

      const drafts: Record<string, { answer: string; validated: boolean; note: string }> = {};
      for (const item of items) {
        drafts[item.id] = {
          answer: item.override?.validatedExpectedAnswer || item.defaultExpectedAnswer,
          validated: Boolean(item.override?.validatedByManager),
          note: item.override?.managerNote || item.validationNote || '',
        };
      }
      setValidationDrafts(drafts);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Erro ao carregar dados do servidor.');
    } finally {
      setLoadingData(false);
    }
  }, [authToken]);

  useEffect(() => {
    if (authToken) {
      void loadDashboardData();
    }
  }, [authToken, refreshSignal, loadDashboardData]);

  const handleSetupPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (passwordInput.length < 4) {
      setAuthError('Escolha uma senha com pelo menos 4 caracteres.');
      return;
    }
    if (passwordInput !== confirmPasswordInput) {
      setAuthError('As duas senhas digitadas não coincidem.');
      return;
    }
    setAuthBusy(true);
    try {
      const res = await fetch('/api/manager/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = (await res.json()) as {
        token?: string;
        status?: AuthStatus;
        error?: string;
      };
      if (!res.ok || !data.token) {
        throw new Error(data.error || 'Falha ao cadastrar senha.');
      }
      setAuthStatus(data.status || { configured: true, usingEnvOverride: false });
      setAuthToken(data.token);
      setPasswordInput('');
      setConfirmPasswordInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Erro ao configurar senha.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await fetch('/api/manager/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        throw new Error(data.error || 'Senha incorreta.');
      }
      setAuthToken(data.token);
      setPasswordInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Erro ao autenticar.');
    } finally {
      setAuthBusy(false);
    }
  };

  const teamStats = useMemo(() => {
    const count = submissions.length;
    if (count === 0) {
      return {
        count: 0,
        avgGeral: 0,
        avgConstrutivos: 0,
        avgRecortados: 0,
        avgMercado: 0,
        belowSixCount: 0,
        atTargetCount: 0,
      };
    }
    const sumG = submissions.reduce((a, s) => a + s.scoreGeral, 0);
    const sumC = submissions.reduce((a, s) => a + s.scoreConstrutivos, 0);
    const sumR = submissions.reduce((a, s) => a + s.scoreRecortados, 0);
    const sumM = submissions.reduce((a, s) => a + s.scoreMercado, 0);
    return {
      count,
      avgGeral: sumG / count,
      avgConstrutivos: sumC / count,
      avgRecortados: sumR / count,
      avgMercado: sumM / count,
      belowSixCount: submissions.filter((s) => s.scoreGeral < 6).length,
      atTargetCount: submissions.filter((s) => s.scoreGeral >= 6).length,
    };
  }, [submissions]);

  const sortedSubmissions = useMemo(
    () => [...submissions].sort((a, b) => b.scoreGeral - a.scoreGeral),
    [submissions]
  );

  const pendingPresets = useMemo(() => {
    const submittedIds = new Set(submissions.map((s) => s.sellerId));
    return PRESET_SELLERS.filter((s) => !s.isCustomOption && !submittedIds.has(s.id));
  }, [submissions]);

  const gapSummaries: GapSummaryItem[] = useMemo(() => {
    const themes: Array<{
      topic: string;
      blockLabel: string;
      questionIds: string[];
      recommendation: string;
    }> = [
      {
        topic: 'Moldura: densidade e resina elastomérica vs 1F jateado',
        blockLabel: 'Construtivos',
        questionIds: ['const_moldura_densidade', 'const_moldura_diferencial', 'const_moldura_pratica'],
        recommendation: 'Treino com amostra física comparando flexibilidade/AC III vs fissura de 1F.',
      },
      {
        topic: 'Shaft: densidade, umidade e reabertura vs drywall/alvenaria',
        blockLabel: 'Construtivos',
        questionIds: ['const_shaft_densidade', 'const_shaft_comparativo', 'const_shaft_pratica'],
        recommendation: 'Simular cálculo de produtividade/dia + recorte cirúrgico para engenheiros.',
      },
      {
        topic: 'Monopainel vs alvenaria (1/3 prazo, 30% custo, 12 kg/m³)',
        blockLabel: 'Construtivos',
        questionIds: ['const_monopainel_tecnico', 'const_monopainel_venda'],
        recommendation: 'Apresentar planilha de custo global (fundação + prazo + entulho zero).',
      },
      {
        topic: 'Quebra de objeção geral ("EPS é isopor, frágil e pega fogo")',
        blockLabel: 'Construtivos',
        questionIds: ['const_objecao_isopor'],
        recommendation: 'Padronizar discurso ABNT NBR 11752 Classe F autoextinguível + sistema revestido.',
      },
      {
        topic: 'Recortados Bataguaçu (7 linhas: lajota a GeoSolution)',
        blockLabel: 'Recortados',
        questionIds: [
          'rec_lajota',
          'rec_placa_eps',
          'rec_placa_especial',
          'rec_placa_colchao',
          'rec_nucleo_telha',
          'rec_isobaldrame',
          'rec_geosolution',
          'rec_diagnostico_7_linhas',
        ],
        recommendation: 'Fichas técnicas comparativas por vertical (Lajeiros, Telhas, Colchões, Obras).',
      },
      {
        topic: 'Cobertura de lajeiros, telhas e colchões + retomada',
        blockLabel: 'Mercado',
        questionIds: ['mer_cobertura_segmentos'],
        recommendation: 'Roteiro semanal obrigatório até zerar "não sei quem é" e "nunca visitei".',
      },
      {
        topic: 'Relacionamento com decisores (agenda Diretoria + baixa de tabela)',
        blockLabel: 'Mercado',
        questionIds: ['mer_baixa_tabela', 'mer_agenda_diretor', 'mer_top3_clientes'],
        recommendation: 'Acompanhamento 1:1 para abrir acesso direto a compradores e diretores de obra.',
      },
      {
        topic: 'Planejamento competitivo 30/60/90 dias e rotina em números',
        blockLabel: 'Mercado',
        questionIds: ['mer_concorrencia_30_60_90', 'mer_rotina_numeros', 'mer_carteira_budget'],
        recommendation: 'Revisão quinzenal de propostas abertas, visitas/semana e lacuna até budget.',
      },
    ];

    return themes
      .map((t) => {
        if (submissions.length === 0) {
          return {
            topic: t.topic,
            blockLabel: t.blockLabel,
            avgScore: 0,
            affectedCount: 0,
            recommendation: t.recommendation,
          };
        }
        const perSellerAvgs = submissions.map((sub) => {
          const evs = sub.evaluations.filter((e) => t.questionIds.includes(e.questionId));
          if (evs.length === 0) return 0;
          const total = evs.reduce(
            (acc, e) =>
              acc +
              (typeof e.managerOverrideScore === 'number' ? e.managerOverrideScore : e.score),
            0
          );
          return total / evs.length;
        });
        const avgScore = perSellerAvgs.reduce((a, v) => a + v, 0) / perSellerAvgs.length;
        const affectedCount = perSellerAvgs.filter((v) => v < 6).length;
        return {
          topic: t.topic,
          blockLabel: t.blockLabel,
          avgScore: Number(avgScore.toFixed(1)),
          affectedCount,
          recommendation: t.recommendation,
        };
      })
      .sort((a, b) => a.avgScore - b.avgScore);
  }, [submissions]);

  const selectedSubmission = useMemo(
    () => submissions.find((s) => s.id === selectedSubId) || null,
    [submissions, selectedSubId]
  );

  const openSubmissionDetail = (sub: SubmissionRecord) => {
    setSelectedSubId(sub.id);
    setManagerNotesEdit(sub.managerNotes || '');
    const map: Record<string, { score: string; comment: string }> = {};
    for (const ev of sub.evaluations) {
      map[ev.questionId] = {
        score:
          typeof ev.managerOverrideScore === 'number'
            ? String(ev.managerOverrideScore)
            : '',
        comment: ev.managerComment || '',
      };
    }
    setOverrideEdits(map);
  };

  const handleSaveCalibration = async () => {
    if (!selectedSubmission || !authToken) return;
    setSavingCalibration(true);
    setDataError('');
    try {
      const questionOverrides: Record<string, { score: number | null; comment: string }> = {};
      for (const [qId, val] of Object.entries(overrideEdits)) {
        const trimmed = val.score.trim();
        questionOverrides[qId] = {
          score: trimmed === '' ? null : Number(trimmed.replace(',', '.')),
          comment: val.comment,
        };
      }
      const res = await fetch(`/api/manager/submissions/${selectedSubmission.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          questionOverrides,
          managerNotes: managerNotesEdit,
        }),
      });
      const data = (await res.json()) as { submission?: SubmissionRecord; error?: string };
      if (!res.ok || !data.submission) {
        throw new Error(data.error || 'Erro ao salvar calibração.');
      }
      setSubmissions((prev) =>
        prev.map((s) => (s.id === data.submission!.id ? data.submission! : s))
      );
      setSelectedSubId(null);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Erro ao salvar calibração.');
    } finally {
      setSavingCalibration(false);
    }
  };

  const handleDeleteSubmission = async (id: string) => {
    if (!authToken) return;
    try {
      const res = await fetch(`/api/manager/submissions/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error || 'Erro ao remover registro.');
      }
      setSubmissions((prev) => prev.filter((s) => s.id !== id));
      if (selectedSubId === id) setSelectedSubId(null);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Erro ao remover registro.');
    }
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan || !authToken) return;
    setSavingPlan(true);
    setDataError('');
    try {
      const res = await fetch('/api/manager/action-plans', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(editingPlan),
      });
      const data = (await res.json()) as { actionPlan?: ActionPlanItem; error?: string };
      if (!res.ok || !data.actionPlan) {
        throw new Error(data.error || 'Erro ao salvar plano de ação.');
      }
      const saved = data.actionPlan;
      setActionPlans((prev) => {
        const exists = prev.some((p) => p.id === saved.id);
        return exists ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev];
      });
      setEditingPlan(null);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Erro ao salvar plano de ação.');
    } finally {
      setSavingPlan(false);
    }
  };

  const handleDeletePlan = async (id: string) => {
    if (!authToken) return;
    try {
      const res = await fetch(`/api/manager/action-plans/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(errData.error || 'Erro ao excluir plano.');
      }
      setActionPlans((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Erro ao excluir plano.');
    }
  };

  const handleSaveValidation = async (questionId: string) => {
    const draft = validationDrafts[questionId];
    if (!draft || !authToken) return;
    setSavingValidationId(questionId);
    setDataError('');
    try {
      const res = await fetch(`/api/manager/question-validations/${questionId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          validatedExpectedAnswer: draft.answer,
          validatedByManager: draft.validated,
          managerNote: draft.note,
        }),
      });
      const data = (await res.json()) as { item?: QuestionValidationOverride; error?: string };
      if (!res.ok || !data.item) {
        throw new Error(data.error || 'Erro ao salvar validação técnica.');
      }
      setValidationItems((prev) =>
        prev.map((v) => (v.id === questionId ? { ...v, override: data.item! } : v))
      );
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Erro ao salvar validação técnica.');
    } finally {
      setSavingValidationId(null);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassMsg('');
    if (!authToken) return;
    try {
      const res = await fetch('/api/manager/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ currentPassword: currPass, newPassword: nextPass }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) throw new Error(data.error || 'Não foi possível atualizar a senha.');
      setCurrPass('');
      setNextPass('');
      setPassMsg('Senha do gestor atualizada com sucesso no servidor.');
    } catch (err) {
      setPassMsg(err instanceof Error ? err.message : 'Erro ao atualizar senha.');
    }
  };

  // =========================================================================
  // AUTH GATE (APENAS SENHA DO GESTOR — SEM LOGIN GOOGLE)
  // =========================================================================
  if (!authStatus) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="h-5 w-48 animate-pulse rounded bg-slate-200" />
          <div className="mt-3 h-4 w-full animate-pulse rounded bg-slate-100" />
        </div>
      </div>
    );
  }

  if (!authToken) {
    return (
      <section className="mx-auto max-w-md px-4 py-12 sm:py-16">
        <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex items-center gap-2 text-xs font-medium text-sky-800">
            <Lock className="h-4 w-4" />
            <span>Acesso Restrito à Gestão e Diretoria</span>
          </div>

          {!authStatus.configured && !authStatus.usingEnvOverride ? (
            <>
              <h1 className="mt-3 text-xl font-bold text-slate-900">
                Configurar Senha Inicial do Gestor
              </h1>
              <p className="mt-2 text-sm text-slate-600">
                Cadastre agora a senha simples de acesso ao painel executivo da diretoria. Não é
                necessário login externo.
              </p>
              <form onSubmit={handleSetupPassword} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Nova senha do gestor
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Mínimo 4 caracteres"
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-sky-800 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Confirmar senha
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    placeholder="Repita a senha"
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-sky-800 focus:outline-none"
                  />
                </div>
                {authError && (
                  <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    {authError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={authBusy}
                  className="min-h-[44px] w-full rounded-lg bg-sky-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-900 disabled:opacity-60"
                >
                  {authBusy ? 'Salvando...' : 'Salvar Senha e Entrar'}
                </button>
              </form>
            </>
          ) : (
            <>
              <h1 className="mt-3 text-xl font-bold text-slate-900">Entrar na Área do Gestor</h1>
              <p className="mt-2 text-sm text-slate-600">
                Digite a senha do gestor para acessar o ranking dos 8 vendedores, lacunas, plano de
                ação e exportações para diretoria.
              </p>
              <form onSubmit={handleLogin} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Senha do gestor
                  </label>
                  <input
                    type="password"
                    required
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Digite sua senha"
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-sky-800 focus:outline-none"
                  />
                </div>
                {authError && (
                  <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    {authError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={authBusy}
                  className="min-h-[44px] w-full rounded-lg bg-sky-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-900 disabled:opacity-60"
                >
                  {authBusy ? 'Verificando...' : 'Acessar Painel do Gestor'}
                </button>
              </form>
            </>
          )}
        </div>
      </section>
    );
  }

  // =========================================================================
  // AUTHENTICATED MANAGER DASHBOARD
  // =========================================================================
  const fallbackValidationItems: ValidationApiItem[] =
    validationItems.length > 0
      ? validationItems
      : QUESTIONS.filter((q) => q.needsValidation).map((q) => ({
          id: q.id,
          block: q.block,
          topicTag: q.topicTag,
          title: q.title,
          prompt: q.prompt,
          validationNote: q.validationNote || '',
          sourceReference: q.sourceReference,
          defaultExpectedAnswer: q.expectedAnswer,
          override: null,
        }));

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Header & Exports */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-medium text-sky-800">Painel Executivo · Diretoria Thermo-Iso</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Avaliação de Desempenho e Plano para a Diretoria
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Diagnóstico comparativo dos vendedores · Meta imediata: 6,0 · Meta consolidada: 7,0–8,0
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadDashboardData()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            Atualizar
          </button>
          <button
            type="button"
            disabled={submissions.length === 0}
            onClick={() => exportSubmissionsCsv(submissions)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-40"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-700" />
            Exportar CSV / Excel
          </button>
          <button
            type="button"
            disabled={submissions.length === 0}
            onClick={() => exportBoardPdf(submissions, gapSummaries, actionPlans)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-sky-800 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-900 disabled:opacity-40"
          >
            <FileText className="h-3.5 w-3.5" />
            Exportar PDF (Diretoria)
          </button>
          <button
            type="button"
            onClick={() => setAuthToken('')}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-200"
          >
            <LogOut className="h-3.5 w-3.5" />
            Bloquear Painel
          </button>
        </div>
      </div>

      {dataError && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {dataError}
        </div>
      )}

      {/* Segmented Navigation */}
      <div className="mt-6 flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1">
        {[
          { id: 'diretoria', label: 'Visão da Diretoria & Ranking' },
          { id: 'comparativo', label: 'Comparar na Mesma Régua' },
          { id: 'plano_acao', label: 'Lacunas & Plano de Ação' },
          { id: 'validacao', label: 'Validar Fichas & Senha' },
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as ManagerTab)}
              className={`min-h-[40px] flex-1 rounded-lg px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                active
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* =================================================================== */}
      {/* TAB 1: VISÃO DA DIRETORIA & RANKING */}
      {/* =================================================================== */}
      {activeTab === 'diretoria' && (
        <div className="mt-6 space-y-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-xs text-slate-500">Média Geral do Time</span>
              <div className="mt-2 flex items-baseline gap-2 font-mono tabular-nums">
                <span className={`text-3xl font-bold ${getScoreBadgeClass(teamStats.avgGeral)}`}>
                  {teamStats.avgGeral.toFixed(1)}
                </span>
                <span className="text-xs text-slate-500">/ 10 · Alvo 6,0 → 7–8</span>
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-xs text-slate-500">Construtivos (25%)</span>
              <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
                {teamStats.avgConstrutivos.toFixed(1)}
              </div>
              <span className="text-xs text-slate-500">Monopainel · Moldura · Shaft</span>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-xs text-slate-500">Recortados (25%)</span>
              <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
                {teamStats.avgRecortados.toFixed(1)}
              </div>
              <span className="text-xs text-slate-500">7 linhas de Bataguaçu</span>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-xs text-slate-500">Mercado e Carteira (50%)</span>
              <div className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
                {teamStats.avgMercado.toFixed(1)}
              </div>
              <span className="text-xs text-slate-500">Cobertura, agenda e pedido</span>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <span className="text-xs text-slate-500">Abaixo de 6,0 / Envios</span>
              <div className="mt-2 flex items-baseline gap-2 font-mono tabular-nums">
                <span
                  className={`text-2xl font-bold ${
                    teamStats.belowSixCount > 0 ? 'text-red-700' : 'text-emerald-700'
                  }`}
                >
                  {teamStats.belowSixCount}
                </span>
                <span className="text-xs text-slate-500">
                  abaixo de 6 · {teamStats.count}/8 envios
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  1. Ranking dos Vendedores e Notas por Bloco
                </h2>
                <p className="text-xs text-slate-500">
                  Vendedores com nota geral abaixo de 6,0 destacados em vermelho para plano de
                  recuperação ou decisão de substituição com evidência.
                </p>
              </div>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {submissions.length} avaliado(s) · {pendingPresets.length} pendente(s)
              </span>
            </div>

            {submissions.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-semibold text-slate-800">
                  Nenhuma avaliação enviada pelos vendedores ainda.
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Compartilhe o link da aba Avaliação com os 8 vendedores. Assim que enviarem, o
                  ranking, a média do time e as lacunas serão apurados automaticamente aqui.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="px-4 py-3">Pos.</th>
                      <th className="px-4 py-3">Vendedor / Região</th>
                      <th className="px-4 py-3 text-right">Construtivos (25%)</th>
                      <th className="px-4 py-3 text-right">Recortados (25%)</th>
                      <th className="px-4 py-3 text-right">Mercado (50%)</th>
                      <th className="px-4 py-3 text-right">Nota Geral</th>
                      <th className="px-4 py-3">Situação Meta 6</th>
                      <th className="px-4 py-3 text-right">Ações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {sortedSubmissions.map((sub, idx) => {
                      const isBelow = sub.scoreGeral < 6;
                      return (
                        <tr
                          key={sub.id}
                          className={`transition-colors hover:bg-slate-50 ${
                            isBelow ? 'bg-red-50/35' : ''
                          }`}
                        >
                          <td className="px-4 py-3 font-mono text-xs font-semibold tabular-nums text-slate-500">
                            {idx + 1}º
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-slate-900">{sub.sellerName}</p>
                            <p className="text-xs text-slate-500">
                              {sub.region} · {new Date(sub.submittedAt).toLocaleDateString('pt-BR')}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-800">
                            {sub.scoreConstrutivos.toFixed(1)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-800">
                            {sub.scoreRecortados.toFixed(1)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-800">
                            {sub.scoreMercado.toFixed(1)}
                          </td>
                          <td
                            className={`px-4 py-3 text-right font-mono text-base font-bold tabular-nums ${getScoreBadgeClass(
                              sub.scoreGeral
                            )}`}
                          >
                            {sub.scoreGeral.toFixed(1)}
                          </td>
                          <td className="px-4 py-3 text-xs font-semibold">
                            <span className={getScoreBadgeClass(sub.scoreGeral)}>
                              {isBelow && (
                                <AlertTriangle className="mr-1 inline h-3.5 w-3.5 align-text-bottom" />
                              )}
                              {getScoreStatusLabel(sub.scoreGeral)}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => openSubmissionDetail(sub)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-sky-800 hover:text-sky-900"
                            >
                              Abrir prova
                              <ChevronRight className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}

                    {pendingPresets.map((p) => (
                      <tr key={p.id} className="bg-slate-50/40 text-slate-400">
                        <td className="px-4 py-3 font-mono text-xs">—</td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-600">{p.name}</p>
                          <p className="text-xs text-slate-400">{p.region}</p>
                        </td>
                        <td className="px-4 py-3 text-right font-mono">—</td>
                        <td className="px-4 py-3 text-right font-mono">—</td>
                        <td className="px-4 py-3 text-right font-mono">—</td>
                        <td className="px-4 py-3 text-right font-mono">—</td>
                        <td className="px-4 py-3 text-xs text-slate-500">
                          Aguardando preenchimento
                        </td>
                        <td className="px-4 py-3 text-right text-xs">—</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-bold text-slate-900">
                2. Lacunas Mais Comuns por Tema (Ordenadas da Pior para a Melhor Média)
              </h2>
              <p className="text-xs text-slate-500">
                Base automática de evidência para direcionar o treinamento do time antes da
                reavaliação.
              </p>
            </div>
            <div className="divide-y divide-slate-200">
              {gapSummaries.map((g) => (
                <div
                  key={g.topic}
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5"
                >
                  <div className="max-w-2xl">
                    <p className="text-xs text-slate-500">{g.blockLabel}</p>
                    <p className="text-sm font-semibold text-slate-900">{g.topic}</p>
                    <p className="mt-0.5 text-xs text-slate-600">{g.recommendation}</p>
                  </div>
                  <div className="flex items-center gap-6 font-mono tabular-nums">
                    <div className="text-right">
                      <span className="block text-[11px] text-slate-500">Média tema</span>
                      <span className={`text-base font-bold ${getScoreBadgeClass(g.avgScore)}`}>
                        {submissions.length > 0 ? g.avgScore.toFixed(1) : '—'}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="block text-[11px] text-slate-500">Abaixo de 6</span>
                      <span className="text-sm font-semibold text-slate-800">
                        {submissions.length > 0 ? `${g.affectedCount}/${submissions.length}` : '—'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: COMPARAR OS 8 NA MESMA RÉGUA */}
      {/* =================================================================== */}
      {activeTab === 'comparativo' && (
        <div className="mt-6 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-bold text-slate-900">
                Comparativo Lado a Lado na Mesma Régua (5 Critérios + Blocos)
              </h2>
              <p className="text-xs text-slate-500">
                Percentual de atendimento em cada critério mensurável nas questões abertas e de
                mercado. Clique em qualquer vendedor para inspecionar e calibrar notas.
              </p>
            </div>

            {submissions.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Aguardando o primeiro envio para comparar os vendedores na mesma régua.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                      <th className="px-4 py-3">Vendedor</th>
                      <th className="px-3 py-3 text-right">Geral</th>
                      {(
                        ['nome', 'decisor', 'numero', 'prazo', 'proximoPasso'] as RubricCriterionKey[]
                      ).map((c) => (
                        <th key={c} className="px-3 py-3 text-right">
                          {RUBRIC_LABELS[c].split(' / ')[0]}
                        </th>
                      ))}
                      <th className="px-4 py-3 text-right">Inspeção</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {sortedSubmissions.map((sub) => {
                      const rubricStats = (
                        ['nome', 'decisor', 'numero', 'prazo', 'proximoPasso'] as RubricCriterionKey[]
                      ).map((criterion) => {
                        const relevant = sub.evaluations.flatMap((e) =>
                          (e.rubricBreakdown || []).filter((r) => r.criterion === criterion)
                        );
                        if (relevant.length === 0) return 0;
                        const hits = relevant.filter((r) => r.met).length;
                        return Math.round((hits / relevant.length) * 100);
                      });

                      return (
                        <tr key={sub.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <span className="font-semibold text-slate-900">{sub.sellerName}</span>
                            <span className="ml-1.5 text-slate-500">· {sub.region}</span>
                          </td>
                          <td
                            className={`px-3 py-3 text-right font-mono text-sm font-bold tabular-nums ${getScoreBadgeClass(
                              sub.scoreGeral
                            )}`}
                          >
                            {sub.scoreGeral.toFixed(1)}
                          </td>
                          {rubricStats.map((pct, i) => (
                            <td
                              key={i}
                              className={`px-3 py-3 text-right font-mono tabular-nums ${
                                pct >= 70
                                  ? 'text-emerald-700'
                                  : pct >= 50
                                    ? 'text-amber-700'
                                    : 'text-red-700'
                              }`}
                            >
                              {pct}%
                            </td>
                          ))}
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => openSubmissionDetail(sub)}
                              className="font-semibold text-sky-800 hover:underline"
                            >
                              Calibrar / Ver respostas
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 3: PLANO DE AÇÃO EDITÁVEL (3 -> 6 -> 7-8) */}
      {/* =================================================================== */}
      {activeTab === 'plano_acao' && (
        <div className="mt-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Plano de Ação e Treinamento (Nota ~3 → 6 → 7–8)
              </h2>
              <p className="text-xs text-slate-500">
                Edite responsáveis, prazos de reavaliação e status ou adicione planos individuais
                por vendedor.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setEditingPlan({
                  scope: 'team',
                  sellerName: 'Todo o time (8 vendedores)',
                  gapTopic: '',
                  actionDescription: '',
                  responsible: 'Gestor Comercial',
                  deadline: '30 dias',
                  currentStage: 'nota_3',
                  status: 'pendente',
                })
              }
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-sky-800 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-900"
            >
              <Plus className="h-4 w-4" />
              Novo Item no Plano
            </button>
          </div>

          {editingPlan && (
            <form
              onSubmit={handleSavePlan}
              className="space-y-4 rounded-xl border border-sky-200 bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  {editingPlan.id ? 'Editar Ação de Treinamento' : 'Adicionar Ação de Treinamento'}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingPlan(null)}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Vendedor ou Escopo
                  </label>
                  <select
                    value={editingPlan.sellerName || 'Todo o time (8 vendedores)'}
                    onChange={(e) => {
                      const val = e.target.value;
                      const match = PRESET_SELLERS.find((s) => s.name === val);
                      setEditingPlan((prev) => ({
                        ...prev,
                        sellerName: val,
                        scope: match ? match.id : 'team',
                      }));
                    }}
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                  >
                    <option value="Todo o time (8 vendedores)">Todo o time (8 vendedores)</option>
                    {PRESET_SELLERS.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name} ({s.region})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Etapa da Meta</label>
                  <select
                    value={editingPlan.currentStage || 'nota_3'}
                    onChange={(e) =>
                      setEditingPlan((prev) => ({
                        ...prev,
                        currentStage: e.target.value as ActionPlanItem['currentStage'],
                      }))
                    }
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                  >
                    <option value="nota_3">Nivelamento (Nota 3 → 6)</option>
                    <option value="meta_6">Consolidação (Atingir 6,0)</option>
                    <option value="meta_7_8">Alta Performance (Meta 7–8)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Status</label>
                  <select
                    value={editingPlan.status || 'pendente'}
                    onChange={(e) =>
                      setEditingPlan((prev) => ({
                        ...prev,
                        status: e.target.value as ActionPlanItem['status'],
                      }))
                    }
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                  >
                    <option value="pendente">Pendente</option>
                    <option value="em_andamento">Em andamento</option>
                    <option value="concluido">Concluído</option>
                  </select>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Lacuna / Tema</label>
                  <input
                    type="text"
                    required
                    value={editingPlan.gapTopic || ''}
                    onChange={(e) =>
                      setEditingPlan((prev) => ({ ...prev, gapTopic: e.target.value }))
                    }
                    placeholder="Ex.: Fechamento de Shaft vs Drywall"
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Responsável</label>
                    <input
                      type="text"
                      required
                      value={editingPlan.responsible || ''}
                      onChange={(e) =>
                        setEditingPlan((prev) => ({ ...prev, responsible: e.target.value }))
                      }
                      className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Prazo</label>
                    <input
                      type="text"
                      required
                      value={editingPlan.deadline || ''}
                      onChange={(e) =>
                        setEditingPlan((prev) => ({ ...prev, deadline: e.target.value }))
                      }
                      placeholder="Ex.: 20/06/2026"
                      className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                    />
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Ação prática de treinamento / cobrança
                </label>
                <textarea
                  rows={3}
                  required
                  value={editingPlan.actionDescription || ''}
                  onChange={(e) =>
                    setEditingPlan((prev) => ({ ...prev, actionDescription: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingPlan(null)}
                  className="min-h-[40px] rounded-lg border border-slate-300 px-4 text-xs font-medium text-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingPlan}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-sky-800 px-4 text-xs font-semibold text-white hover:bg-sky-900"
                >
                  <Save className="h-3.5 w-3.5" />
                  {savingPlan ? 'Salvando...' : 'Salvar Plano'}
                </button>
              </div>
            </form>
          )}

          {actionPlans.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
              <p className="text-sm font-semibold text-slate-800">
                Nenhum item de plano de ação cadastrado ainda.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Clique em &ldquo;Novo Item no Plano&rdquo; para adicionar ações personalizadas por
                vendedor ou para todo o time.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {actionPlans.map((plan) => (
                <div key={plan.id} className="flex flex-wrap items-start justify-between gap-4 p-5">
                  <div className="max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-slate-800">{plan.sellerName}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {plan.currentStage === 'nota_3'
                          ? 'Etapa 1: Nivelamento (3 → 6)'
                          : plan.currentStage === 'meta_6'
                            ? 'Etapa 2: Meta 6,0'
                            : 'Etapa 3: Consolidação (7–8)'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          plan.status === 'concluido'
                            ? 'font-semibold text-emerald-700'
                            : plan.status === 'em_andamento'
                              ? 'font-semibold text-sky-800'
                              : 'font-semibold text-amber-700'
                        }
                      >
                        {plan.status === 'concluido'
                          ? 'Concluído'
                          : plan.status === 'em_andamento'
                            ? 'Em andamento'
                            : 'Pendente'}
                      </span>
                    </div>
                    <h3 className="mt-1 text-sm font-bold text-slate-900">{plan.gapTopic}</h3>
                    <p className="mt-1 text-sm text-slate-600">{plan.actionDescription}</p>
                    <p className="mt-2 text-xs text-slate-500">
                      Responsável: <strong className="text-slate-700">{plan.responsible}</strong> ·
                      Prazo: <strong className="text-slate-700">{plan.deadline}</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingPlan(plan)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePlan(plan.id)}
                      className="rounded-lg border border-red-200 bg-white p-1.5 text-red-700 hover:bg-red-50"
                      title="Excluir item"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 4: VALIDAR FICHAS TÉCNICAS & SENHA */}
      {/* =================================================================== */}
      {activeTab === 'validacao' && (
        <div className="mt-6 space-y-8">
          <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-700">
              <ShieldCheck className="h-4 w-4" />
              <span>Itens Marcados para Validação Interna Antes de Aplicar</span>
            </div>
            <h2 className="mt-1 text-lg font-bold text-slate-900">
              Conferência de Densidades e Especificações Técnicas
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Todas as perguntas abaixo usam referências reais da ABNT NBR 11752 e dos catálogos
              técnicos Thermo-Iso e monopainel.com.br. Confirme ou ajuste a resposta esperada
              conforme a tabela interna praticada pela Thermo-Iso Bataguaçu antes de enviar o link ao
              time.
            </p>

            <div className="mt-6 space-y-5">
              {fallbackValidationItems.map((item) => {
                const draft = validationDrafts[item.id] || {
                  answer: item.defaultExpectedAnswer,
                  validated: false,
                  note: item.validationNote || '',
                };
                return (
                  <div
                    key={item.id}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-800">{item.topicTag}</span>
                      <span
                        className={
                          draft.validated ? 'font-semibold text-emerald-700' : 'text-amber-700'
                        }
                      >
                        {draft.validated ? 'Validada pelo gestor' : 'Pendente de validação'}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-slate-900">{item.title}</p>
                    <p className="mt-1 text-xs text-slate-500">Fonte: {item.sourceReference}</p>

                    <div className="mt-3">
                      <label className="block text-xs font-medium text-slate-700">
                        Resposta esperada oficial (referência do gestor)
                      </label>
                      <textarea
                        rows={3}
                        value={draft.answer}
                        onChange={(e) =>
                          setValidationDrafts((prev) => ({
                            ...prev,
                            [item.id]: { ...draft, answer: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900"
                      />
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-800">
                        <input
                          type="checkbox"
                          checked={draft.validated}
                          onChange={(e) =>
                            setValidationDrafts((prev) => ({
                              ...prev,
                              [item.id]: { ...draft, validated: e.target.checked },
                            }))
                          }
                          className="h-4 w-4 rounded border-slate-300 text-sky-800"
                        />
                        Marcar ficha técnica como validada para aplicação
                      </label>

                      <button
                        type="button"
                        disabled={savingValidationId === item.id}
                        onClick={() => void handleSaveValidation(item.id)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                      >
                        <Save className="h-3.5 w-3.5" />
                        {savingValidationId === item.id ? 'Salvando...' : 'Salvar Validação'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <KeyRound className="h-4 w-4" />
              <span>Segurança da Área do Gestor</span>
            </div>
            <h3 className="mt-1 text-base font-bold text-slate-900">Alterar Senha do Gestor</h3>
            {authStatus.usingEnvOverride ? (
              <p className="mt-2 text-sm text-slate-600">
                A senha atual está configurada pela variável de ambiente{' '}
                <code className="font-mono text-xs">MANAGER_PASSWORD</code> no servidor.
              </p>
            ) : (
              <form
                onSubmit={handleChangePassword}
                className="mt-4 grid max-w-xl gap-3 sm:grid-cols-2"
              >
                <div>
                  <label className="block text-xs font-medium text-slate-700">Senha atual</label>
                  <input
                    type="password"
                    required
                    value={currPass}
                    onChange={(e) => setCurrPass(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Nova senha</label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={nextPass}
                    onChange={(e) => setNextPass(e.target.value)}
                    className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div className="flex items-center gap-3 sm:col-span-2">
                  <button
                    type="submit"
                    className="min-h-[40px] rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Atualizar Senha
                  </button>
                  {passMsg && <span className="text-xs text-slate-700">{passMsg}</span>}
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* DETAIL DRAWER / MODAL FOR INDIVIDUAL SELLER CALIBRATION */}
      {/* =================================================================== */}
      {selectedSubmission && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]">
          <div className="flex h-full w-full max-w-3xl flex-col bg-white shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
              <div>
                <p className="text-xs text-slate-500">
                  Inspeção Individual e Calibração · {selectedSubmission.region}
                </p>
                <h2 className="text-lg font-bold text-slate-900">
                  {selectedSubmission.sellerName} — Nota Geral:{' '}
                  <span className={getScoreBadgeClass(selectedSubmission.scoreGeral)}>
                    {selectedSubmission.scoreGeral.toFixed(1)}
                  </span>
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSubId(null)}
                className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              <div className="grid grid-cols-3 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs tabular-nums">
                <div>
                  <span className="text-slate-500">Construtivos (25%)</span>
                  <p className="text-base font-bold text-slate-900">
                    {selectedSubmission.scoreConstrutivos.toFixed(1)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Recortados (25%)</span>
                  <p className="text-base font-bold text-slate-900">
                    {selectedSubmission.scoreRecortados.toFixed(1)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Mercado (50%)</span>
                  <p className="text-base font-bold text-slate-900">
                    {selectedSubmission.scoreMercado.toFixed(1)}
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Parecer geral do gestor (visível no CSV e histórico)
                </label>
                <textarea
                  rows={2}
                  value={managerNotesEdit}
                  onChange={(e) => setManagerNotesEdit(e.target.value)}
                  placeholder="Ex.: Precisa de treino imediato em Moldura e agenda com construtoras..."
                  className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm"
                />
              </div>

              {selectedSubmission.evaluations.map((ev, idx) => {
                const ans = selectedSubmission.answers[ev.questionId];
                const edit = overrideEdits[ev.questionId] || { score: '', comment: '' };
                const effectiveScore =
                  typeof ev.managerOverrideScore === 'number'
                    ? ev.managerOverrideScore
                    : ev.score;
                const validatedText =
                  validationMap[ev.questionId]?.validatedExpectedAnswer || ev.expectedAnswer;

                return (
                  <div
                    key={ev.questionId}
                    className="rounded-lg border border-slate-200 bg-white p-4"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-700">
                        Q{idx + 1} · {ev.topicTag} ({BLOCK_CONFIG[ev.block].weightLabel})
                      </span>
                      <span
                        className={`font-mono font-bold tabular-nums ${getScoreBadgeClass(
                          effectiveScore
                        )}`}
                      >
                        Nota: {effectiveScore.toFixed(1)}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-bold text-slate-900">{ev.title}</p>

                    <div className="mt-2.5 rounded border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                      <p className="font-semibold text-slate-900">Resposta enviada pelo vendedor:</p>
                      {ev.type === 'mcq' ? (
                        <p className="mt-1">
                          Marcou <strong>{ev.selectedOptionId}</strong>{' '}
                          {ev.isCorrect ? (
                            <span className="text-emerald-700">
                              <CheckCircle2 className="inline h-3.5 w-3.5" /> (Correta)
                            </span>
                          ) : (
                            <span className="text-red-700">(Esperada: {ev.correctOptionId})</span>
                          )}
                        </p>
                      ) : ans?.openText ? (
                        <p className="mt-1 whitespace-pre-wrap">{ans.openText}</p>
                      ) : ans?.structuredRows ? (
                        <div className="mt-1.5 space-y-2">
                          {ans.structuredRows.map((row, rIdx) => (
                            <div key={rIdx} className="rounded border border-slate-200 bg-white p-2">
                              {Object.entries(row).map(([k, v]) => (
                                <span key={k} className="mr-3 inline-block">
                                  <strong className="text-slate-600">{k}:</strong>{' '}
                                  {String(v || '—')}
                                </span>
                              ))}
                            </div>
                          ))}
                        </div>
                      ) : ans?.structuredData ? (
                        <div className="mt-1.5 space-y-1">
                          {Object.entries(ans.structuredData).map(([k, v]) => (
                            <p key={k}>
                              <strong className="text-slate-600">{k}:</strong> {String(v || '—')}
                            </p>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-1 italic text-slate-400">Sem resposta</p>
                      )}

                      {ev.missingRubricItems && ev.missingRubricItems.length > 0 && (
                        <p className="mt-2 font-medium text-amber-800">
                          Faltou na régua automática: {ev.missingRubricItems.join(', ')}
                        </p>
                      )}
                      <p className="mt-1.5 text-[11px] text-slate-500">
                        Referência: {validatedText}
                      </p>
                    </div>

                    {ev.type !== 'mcq' && (
                      <div className="mt-3 grid gap-2 sm:grid-cols-4">
                        <div>
                          <label className="block text-[11px] font-medium text-slate-600">
                            Calibrar nota (0–10)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={10}
                            step={0.5}
                            value={edit.score}
                            onChange={(e) =>
                              setOverrideEdits((prev) => ({
                                ...prev,
                                [ev.questionId]: { ...edit, score: e.target.value },
                              }))
                            }
                            placeholder={`Auto: ${ev.score}`}
                            className="mt-1 min-h-[36px] w-full rounded border border-slate-300 px-2 font-mono text-xs"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-medium text-slate-600">
                            Comentário do gestor nesta questão
                          </label>
                          <input
                            type="text"
                            value={edit.comment}
                            onChange={(e) =>
                              setOverrideEdits((prev) => ({
                                ...prev,
                                [ev.questionId]: { ...edit, comment: e.target.value },
                              }))
                            }
                            placeholder="Justificativa da nota ou feedback de cobrança"
                            className="mt-1 min-h-[36px] w-full rounded border border-slate-300 px-2.5 text-xs"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-6 py-4">
              <button
                type="button"
                onClick={() => void handleDeleteSubmission(selectedSubmission.id)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-red-200 px-3 text-xs font-semibold text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Excluir Envio
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedSubId(null)}
                  className="min-h-[40px] rounded-lg border border-slate-300 px-4 text-xs font-medium text-slate-700"
                >
                  Fechar
                </button>
                <button
                  type="button"
                  disabled={savingCalibration}
                  onClick={() => void handleSaveCalibration()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-sky-800 px-4 text-xs font-semibold text-white hover:bg-sky-900 disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  {savingCalibration ? 'Recalculando...' : 'Salvar Calibração'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
