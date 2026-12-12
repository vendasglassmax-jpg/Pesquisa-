import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { BLOCK_CONFIG, PRESET_SELLERS, QUESTIONS } from '../shared/questions.ts';
import type { ActionPlanItem, SubmissionRecord } from '../shared/types.ts';

function formatDatePt(iso: string): string {
  try {
    return new Date(iso).toLocaleString('pt-BR', {
      dateStyle: 'short',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

function csvEscape(value: string | number | boolean | null | undefined): string {
  const str = String(value ?? '').replace(/\r?\n/g, ' | ');
  if (str.includes(';') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportSubmissionsCsv(submissions: SubmissionRecord[]): void {
  const headers = [
    'Vendedor',
    'Região',
    'Data/Hora Envio',
    'Duração (min)',
    'Construtivos (25%)',
    'Recortados (25%)',
    'Mercado e Carteira (50%)',
    'Nota Geral',
    'Situação Meta 6',
    'Observações do Gestor',
    ...QUESTIONS.flatMap((q) => [
      `Q${q.order} Nota (${q.topicTag})`,
      `Q${q.order} Resposta`,
      `Q${q.order} Faltou na Régua / Gabarito`,
    ]),
  ];

  const rows = submissions.map((sub) => {
    const status =
      sub.scoreGeral >= 7
        ? 'Consolidado (>= 7,0)'
        : sub.scoreGeral >= 6
          ? 'Na Meta (>= 6,0)'
          : 'Abaixo de 6,0';

    const questionCols = QUESTIONS.flatMap((q) => {
      const ev = sub.evaluations.find((e) => e.questionId === q.id);
      const ans = sub.answers[q.id];
      let answerSummary = '';
      if (ans?.selectedOptionId) {
        const opt = q.options?.find((o) => o.id === ans.selectedOptionId);
        answerSummary = `${ans.selectedOptionId}${opt ? ` - ${opt.text}` : ''}`;
      } else if (ans?.openText) {
        answerSummary = ans.openText;
      } else if (ans?.structuredData) {
        answerSummary = Object.entries(ans.structuredData)
          .map(([k, v]) => `${k}: ${v}`)
          .join(' | ');
      } else if (ans?.structuredRows) {
        answerSummary = ans.structuredRows
          .map((row, idx) => `#${idx + 1}: ${Object.values(row).join(' / ')}`)
          .join(' || ');
      }

      const effectiveScore =
        typeof ev?.managerOverrideScore === 'number' ? ev.managerOverrideScore : (ev?.score ?? 0);
      const gapNote =
        q.type === 'mcq'
          ? ev?.isCorrect
            ? 'Acertou'
            : `Errou (Esperada: ${ev?.correctOptionId})`
          : ev?.missingRubricItems && ev.missingRubricItems.length > 0
            ? `Faltou: ${ev.missingRubricItems.join(', ')}`
            : 'Régua completa';

      return [effectiveScore.toFixed(1).replace('.', ','), answerSummary, gapNote];
    });

    return [
      sub.sellerName,
      sub.region,
      formatDatePt(sub.submittedAt),
      Math.round(sub.durationSeconds / 60),
      sub.scoreConstrutivos.toFixed(1).replace('.', ','),
      sub.scoreRecortados.toFixed(1).replace('.', ','),
      sub.scoreMercado.toFixed(1).replace('.', ','),
      sub.scoreGeral.toFixed(1).replace('.', ','),
      status,
      sub.managerNotes || '',
      ...questionCols,
    ];
  });

  const csvContent =
    '\uFEFF' +
    [headers.map(csvEscape).join(';'), ...rows.map((r) => r.map(csvEscape).join(';'))].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `avaliacao-vendedores-thermo-iso-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export interface GapSummaryItem {
  topic: string;
  blockLabel: string;
  avgScore: number;
  affectedCount: number;
  recommendation: string;
}

export function exportBoardPdf(
  submissions: SubmissionRecord[],
  gaps: GapSummaryItem[],
  actionPlans: ActionPlanItem[]
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('Relatório Executivo para a Diretoria — Thermo-Iso', 14, 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Diagnóstico Comercial e Técnico (Meta: 3 -> 6 -> 7–8) · Gerado em ${new Date().toLocaleDateString('pt-BR')}`,
    14,
    20
  );

  // KPIs
  const avgGeral =
    submissions.length > 0
      ? submissions.reduce((a, s) => a + s.scoreGeral, 0) / submissions.length
      : 0;
  const avgConst =
    submissions.length > 0
      ? submissions.reduce((a, s) => a + s.scoreConstrutivos, 0) / submissions.length
      : 0;
  const avgRec =
    submissions.length > 0
      ? submissions.reduce((a, s) => a + s.scoreRecortados, 0) / submissions.length
      : 0;
  const avgMerc =
    submissions.length > 0
      ? submissions.reduce((a, s) => a + s.scoreMercado, 0) / submissions.length
      : 0;
  const belowSix = submissions.filter((s) => s.scoreGeral < 6).length;

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Notas por Bloco e Ranking dos Vendedores', 14, 38);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  doc.text(
    `Média Geral do Time: ${avgGeral.toFixed(1)}  |  Construtivos (25%): ${avgConst.toFixed(1)}  |  Recortados (25%): ${avgRec.toFixed(1)}  |  Mercado (50%): ${avgMerc.toFixed(1)}  |  Abaixo de 6,0: ${belowSix} de ${submissions.length} avaliados`,
    14,
    44
  );

  const sortedSubs = [...submissions].sort((a, b) => b.scoreGeral - a.scoreGeral);
  const coveredIds = new Set(sortedSubs.map((s) => s.sellerId));
  const pendingPresets = PRESET_SELLERS.filter((p) => !p.isCustomOption && !coveredIds.has(p.id));

  const rankingRows = [
    ...sortedSubs.map((s, idx) => [
      `${idx + 1}º`,
      s.sellerName,
      s.region,
      s.scoreConstrutivos.toFixed(1),
      s.scoreRecortados.toFixed(1),
      s.scoreMercado.toFixed(1),
      s.scoreGeral.toFixed(1),
      s.scoreGeral < 6 ? 'Abaixo de 6,0' : s.scoreGeral < 7 ? 'Meta 6 atingida' : 'Consolidado (>=7)',
    ]),
    ...pendingPresets.map((p) => [
      '—',
      p.name,
      p.region,
      '—',
      '—',
      '—',
      '—',
      'Aguardando envio',
    ]),
  ];

  autoTable(doc, {
    startY: 48,
    head: [
      [
        'Pos.',
        'Vendedor',
        'Região',
        `Constr. (${BLOCK_CONFIG.construtivos.weightLabel})`,
        `Recort. (${BLOCK_CONFIG.recortados.weightLabel})`,
        `Mercado (${BLOCK_CONFIG.mercado.weightLabel})`,
        'Geral',
        'Situação',
      ],
    ],
    body: rankingRows,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    headStyles: { fillColor: [11, 79, 138], textColor: 255, fontStyle: 'bold' },
    didParseCell(data) {
      if (data.section === 'body' && data.column.index === 7) {
        const text = String(data.cell.raw || '');
        if (text.includes('Abaixo')) {
          data.cell.styles.textColor = [185, 28, 28];
          data.cell.styles.fontStyle = 'bold';
        } else if (text.includes('Consolidado')) {
          data.cell.styles.textColor = [21, 128, 61];
          data.cell.styles.fontStyle = 'bold';
        }
      }
    },
  });

  // Section 2: Lacunas
  const afterRankingY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
    ?.finalY ?? 115;
  const gapsStartY = afterRankingY + 10;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('2. Principais Lacunas Identificadas por Tema', 14, gapsStartY);

  autoTable(doc, {
    startY: gapsStartY + 4,
    head: [['Tema / Competência', 'Bloco', 'Média Time', 'Abaixo de 6', 'Direcionamento']],
    body: gaps.map((g) => [
      g.topic,
      g.blockLabel,
      g.avgScore.toFixed(1),
      `${g.affectedCount}`,
      g.recommendation,
    ]),
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2.4 },
    headStyles: { fillColor: [30, 41, 59], textColor: 255, fontStyle: 'bold' },
  });

  // Section 3: Action Plan
  const afterGapsY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable
    ?.finalY ?? 180;

  if (afterGapsY > 225) {
    doc.addPage();
  }
  const planStartY = afterGapsY > 225 ? 20 : afterGapsY + 10;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('3. Plano de Ação, Treinamento e Reavaliação (3 -> 6 -> 7–8)', 14, planStartY);

  autoTable(doc, {
    startY: planStartY + 4,
    head: [['Alvo', 'Fase', 'Lacuna / Foco', 'Ação Prática', 'Responsável', 'Prazo', 'Status']],
    body: actionPlans.map((p) => [
      p.sellerName || p.scope,
      p.currentStage === 'nota_3'
        ? 'Base (3 -> 6)'
        : p.currentStage === 'meta_6'
          ? 'Meta 6'
          : 'Meta 7–8',
      p.gapTopic,
      p.actionDescription,
      p.responsible,
      p.deadline,
      p.status === 'concluido'
        ? 'Concluído'
        : p.status === 'em_andamento'
          ? 'Em andamento'
          : 'Pendente',
    ]),
    theme: 'grid',
    styles: { fontSize: 7.5, cellPadding: 2.2 },
    headStyles: { fillColor: [11, 79, 138], textColor: 255, fontStyle: 'bold' },
  });

  doc.save(`relatorio-diretoria-thermo-iso-${new Date().toISOString().slice(0, 10)}.pdf`);
}
