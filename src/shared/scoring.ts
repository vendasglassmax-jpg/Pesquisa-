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

const VAGUE_WHOLE_PATTERNS = [
  /^(n[aã]o\s*sei(\s+o\s+nome)?|n[aã]o\s*tenho|nenhum|nenhuma|nada|n\/a|na|-|—|\.+|a\s*definir|em\s*aberto|depois|veremos|sem\s*previs[aã]o|em\s*breve|m[eê]s\s+que\s+vem|semana\s+que\s+vem|logo|quando\s+der|bastante|volume\s+bom|pouco\s+volume)$/i,
];

const HEDGING_REGEX =
  /\b(talvez|preciso\s+confirmar|a\s+confirmar|se\s+der|acho\s+que|n[aã]o\s+sei|veremos|depois|em\s+breve|m[eê]s\s+que\s+vem|semana\s+que\s+vem|logo|sem\s+previs[aã]o|a\s+definir|sem\s+data|quando\s+der|vender\s+mais|mandar\s+mensagem|mandar\s+whatsapp|continuar\s+visitando|passar\s+l[aá])\b/i;

const VAGUE_NUMERIC_REGEX =
  /\b(uns|umas|mais\s+ou\s+menos|aproximadamente|por\s+volta|cerca\s+de|acho\s+que|talvez|por\s+a[ií]|algo\s+em\s+torno|bastante|volume\s+bom)\b/i;

const GENERIC_COMPANY_STOPWORDS = new Set([
  'um',
  'uma',
  'uns',
  'umas',
  'o',
  'a',
  'os',
  'as',
  'de',
  'da',
  'do',
  'dos',
  'das',
  'em',
  'na',
  'no',
  'nas',
  'nos',
  'para',
  'por',
  'com',
  'e',
  'ou',
  'que',
  'cliente',
  'clientes',
  'empresa',
  'empresas',
  'construtora',
  'construtoras',
  'lajeiro',
  'lajeiros',
  'telheiro',
  'telheiros',
  'colchoeiro',
  'colchoeiros',
  'fabricante',
  'fabricantes',
  'obra',
  'obras',
  'grande',
  'grandes',
  'pequeno',
  'pequena',
  'medio',
  'médio',
  'media',
  'média',
  'local',
  'locais',
  'regiao',
  'região',
  'cidade',
  'mercado',
  'algum',
  'alguma',
  'alguns',
  'algumas',
  'vario',
  'vário',
  'varios',
  'vários',
  'varias',
  'várias',
  'todo',
  'toda',
  'todos',
  'todas',
  'outro',
  'outra',
  'qualquer',
  'principal',
  'principais',
  'aqui',
  'daqui',
  'nao',
  'não',
  'sei',
  'nome',
  'tem',
  'tenho',
  'ainda',
  'definir',
  'confirmar',
  'breve',
  'depois',
  'ninguem',
  'ninguém',
  'concorrente',
  'concorrentes',
  'loja',
  'lojas',
  'industria',
  'indústria',
  'barato',
  'baratos',
  'barata',
  'baratas',
  'caro',
  'caros',
  'cara',
  'caras',
  'bom',
  'boa',
  'bons',
  'boas',
  'preco',
  'preço',
  'precos',
  'preços',
  'melhor',
  'pior',
  'muito',
  'muita',
  'muitos',
  'muitas',
  'pouco',
  'pouca',
  'poucos',
  'poucas',
  'mesmo',
  'mesma',
  'ja',
  'já',
  'compra',
  'compram',
  'comprou',
  'vende',
  'vendem',
  'sempre',
  'lugar',
  'lugares',
  'novo',
  'nova',
  'antigo',
  'antiga',
  'aqui',
  'ali',
]);

const ROLE_STOPWORDS = new Set([
  'o',
  'a',
  'os',
  'as',
  'de',
  'da',
  'do',
  'dos',
  'das',
  'em',
  'na',
  'no',
  'e',
  'com',
  'eng',
  'engenheiro',
  'engenheira',
  'comprador',
  'compradora',
  'compras',
  'suprimentos',
  'diretor',
  'diretora',
  'diretoria',
  'gerente',
  'socio',
  'sócio',
  'socia',
  'sócia',
  'dono',
  'dona',
  'proprietario',
  'proprietário',
  'proprietaria',
  'proprietária',
  'coordenador',
  'coordenadora',
  'orcamentista',
  'orçamentista',
  'supervisor',
  'supervisora',
  'gestor',
  'gestora',
  'responsavel',
  'responsável',
  'contato',
  'tomador',
  'decisao',
  'decisão',
  'pessoal',
  'equipe',
  'setor',
  'departamento',
  'area',
  'área',
  'sr',
  'sra',
  'obras',
  'tecnico',
  'técnico',
  'tecnica',
  'técnica',
  'comercial',
  'administrativo',
  'cliente',
  'clientes',
  'empresa',
  'empresas',
  'construtora',
  'concorrente',
  'concorrentes',
  'nao',
  'não',
  'sei',
  'nome',
  'talvez',
  'confirmar',
  'ainda',
  'definir',
  'preciso',
  'sem',
  'desconhecido',
  'ja',
  'já',
  'compra',
  'compram',
  'comprou',
  'outro',
  'outra',
  'outros',
  'outras',
  'sempre',
  'mesmo',
  'mesma',
  'aqui',
  'bom',
  'boa',
  'caro',
  'barato',
  'regiao',
  'região',
  'cidade',
]);

const ROLE_INDICATOR_REGEX =
  /\b(eng\.?|engenheir[oa]|comprador[a]?|diretor[a]?|gerente|suprimentos|s[oó]ci[oa]|propriet[aá]ri[oa]|coordenador[a]?|or[cç]amentista|supervisor[a]?|gestor[a]?|compras|obras|t[eé]cnic[oa]|dono|chefe|respons[aá]vel)\b/i;

function isMeaningfulText(val: unknown, minLen = 3): boolean {
  if (typeof val === 'number') return Number.isFinite(val) && val >= 0;
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (trimmed.length < minLen) return false;
  return !VAGUE_WHOLE_PATTERNS.some((re) => re.test(trimmed));
}

function tokenizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function checkCompanyName(text: string): { score: number; met: boolean; detail: string } {
  const trimmed = text.trim();
  if (!isMeaningfulText(trimmed, 4) || HEDGING_REGEX.test(trimmed)) {
    return {
      score: 0,
      met: false,
      detail: 'Texto vago ou genérico sem nome próprio de cliente/empresa.',
    };
  }
  const tokens = tokenizeWords(trimmed);
  const specificTokens = tokens.filter(
    (t) => t.length >= 2 && !GENERIC_COMPANY_STOPWORDS.has(t) && !/^\d+$/.test(t)
  );
  if (specificTokens.length === 0 || specificTokens.join('').length < 3) {
    return {
      score: 0,
      met: false,
      detail: 'Faltou informar nome próprio da empresa/cliente (evite termos genéricos).',
    };
  }
  return {
    score: 1,
    met: true,
    detail: `Identificado: ${trimmed.slice(0, 70)}`,
  };
}

function checkDecisor(text: string): { score: number; met: boolean; detail: string } {
  const trimmed = text.trim();
  if (!isMeaningfulText(trimmed, 4) || HEDGING_REGEX.test(trimmed)) {
    return {
      score: 0,
      met: false,
      detail: 'Sem nome próprio e cargo do decisor ("não sei", "o comprador" ou vago).',
    };
  }

  const hasRole = ROLE_INDICATOR_REGEX.test(trimmed);
  const tokens = tokenizeWords(trimmed);
  const personNameTokens = tokens.filter(
    (t) => t.length >= 3 && !ROLE_STOPWORDS.has(t) && !/^\d+$/.test(t)
  );

  // For open answers containing company + decisor + other prose, ensure there isn't just "pessoal de compras" or "o comprador"
  if (personNameTokens.length === 0) {
    return {
      score: 0,
      met: false,
      detail: 'Faltou o nome próprio do decisor (citar só "o comprador" ou "compras" vale zero).',
    };
  }

  if (!hasRole) {
    return {
      score: 0.4,
      met: false,
      detail: 'Citou nome sem informar o cargo/função do decisor (ex.: Comprador, Eng., Diretor).',
    };
  }

  return {
    score: 1,
    met: true,
    detail: `Decisor e cargo citados: ${trimmed.slice(0, 70)}`,
  };
}

function checkNumero(
  text: string,
  options?: { isPureNumberInput?: boolean }
): { score: number; met: boolean; detail: string } {
  const trimmed = text.trim();
  if (!isMeaningfulText(trimmed, 1)) {
    return {
      score: 0,
      met: false,
      detail: 'Campo numérico vazio ou genérico ("alguns", "volume bom").',
    };
  }

  if (options?.isPureNumberInput) {
    const num = Number(trimmed.replace(',', '.'));
    if (!Number.isFinite(num) || num <= 0) {
      return { score: 0, met: false, detail: 'Valor numérico zerado ou inválido.' };
    }
    return { score: 1, met: true, detail: `Número informado: ${trimmed}` };
  }

  // Strip dates and clock times so dates don't masquerade as volume/price numbers
  const withoutDates = trimmed
    .replace(/\b\d{1,2}\/\d{1,2}(\/\d{2,4})?\b/g, ' ')
    .replace(/\b(dia|at[eé])\s+\d{1,2}\b/gi, ' ')
    .replace(/\b\d{1,2}:\d{2}\b/g, ' ')
    .replace(/\b\d{1,2}h(\d{2})?\b/gi, ' ')
    .replace(/\b(30|60|90)\s+dias\b/gi, ' ');

  const hasDigit = /\d/.test(withoutDates);
  if (!hasDigit) {
    return {
      score: 0,
      met: false,
      detail: 'Faltou número com unidade (ex.: R$, m², m³, unidades ou %).',
    };
  }

  const hasUnit =
    /(r\$|mil|k\b|m[²2]|m[³3]|metros?|m\s+lineares|unid|unidades?|p[çc]|pe[çc]as?|lajotas?|placas?|pain[eé]is|shafts?|%|visitas?|propostas?|clientes?|ton|kg)/i.test(
      withoutDates
    );

  if (VAGUE_NUMERIC_REGEX.test(trimmed)) {
    return {
      score: 0.4,
      met: false,
      detail: 'Número vago ("uns", "mais ou menos") perde pontuação; informe número objetivo com unidade.',
    };
  }

  if (!hasUnit) {
    return {
      score: 0.5,
      met: false,
      detail: 'Número sem unidade clara (informe R$, m², m³, % ou quantidade de peças).',
    };
  }

  return {
    score: 1,
    met: true,
    detail: `Métrica com unidade: ${trimmed.slice(0, 70)}`,
  };
}

function checkPrazo(text: string): { score: number; met: boolean; detail: string } {
  const trimmed = text.trim();
  if (!isMeaningfulText(trimmed, 3) || HEDGING_REGEX.test(trimmed)) {
    return {
      score: 0,
      met: false,
      detail: 'Prazo vago ou sem confirmação ("em breve", "mês que vem", "talvez", "preciso confirmar").',
    };
  }

  // "compra hoje" without date/window is rejected
  if (/^compra\s+hoje$/i.test(trimmed) || /^hoje$/i.test(trimmed)) {
    return {
      score: 0,
      met: false,
      detail: 'Prazo impreciso ("compra hoje"); informe data ou janela concreta (ex.: até 15/05 ou em 48h).',
    };
  }

  const hasConcreteDateOrWindow =
    /(\b\d{1,2}\/\d{1,2}(\/\d{2,4})?\b|\bdia\s+\d{1,2}\b|\bat[eé]\s+(dia\s+)?\d{1,2}(\/\d{1,2})?\b|\bem\s+\d+\s*(h|horas?|dias?(\s+[uú]teis)?)\b|\b\d+\s*(h|horas?|dias?(\s+[uú]teis)?)\b)/i.test(
      trimmed
    );

  if (!hasConcreteDateOrWindow) {
    return {
      score: 0,
      met: false,
      detail: 'Faltou data ou janela concreta (ex.: até 25/05, dia 14/05 ou em 48h).',
    };
  }

  return {
    score: 1,
    met: true,
    detail: `Prazo concreto: ${trimmed.slice(0, 70)}`,
  };
}

function checkVolumeEntry(
  rawValue: unknown,
  rawUnit: unknown
): { score: number; met: boolean; detail: string } {
  const valueStr = String(rawValue ?? '').trim();
  const unitStr = String(rawUnit ?? '').trim();

  if (!valueStr || VAGUE_NUMERIC_REGEX.test(valueStr) || !isMeaningfulText(valueStr, 1)) {
    return {
      score: 0,
      met: false,
      detail: 'Informe um valor numérico positivo (não aceita "volume bom", "bastante" ou texto vago).',
    };
  }

  const normalized = valueStr.replace(/\./g, '').replace(',', '.');
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    // Fallback if caller passed string like "85000 R$/mês" in legacy field
    return checkNumero(`${valueStr} ${unitStr}`.trim());
  }

  const hasValidUnit = /(r\$|m[³3]|m[²2])/i.test(unitStr);
  if (!hasValidUnit) {
    return {
      score: 0.3,
      met: false,
      detail: 'Faltou selecionar a unidade do volume (R$/mês ou m³/mês).',
    };
  }

  return {
    score: 1,
    met: true,
    detail: `${valueStr} ${unitStr}`,
  };
}

function checkProximoPasso(text: string): { score: number; met: boolean; detail: string } {
  const trimmed = text.trim();
  if (!isMeaningfulText(trimmed, 8) || HEDGING_REGEX.test(trimmed)) {
    return {
      score: 0,
      met: false,
      detail: 'Próximo passo vago ou genérico ("em breve", "mês que vem", "ver depois").',
    };
  }

  const hasConcreteDateTime =
    /(\b\d{1,2}\/\d{1,2}(\/\d{2,4})?\b|\bdia\s+\d{1,2}\b|\b\d{1,2}:\d{2}\b|\b\d{1,2}h(\d{2})?\b|\bem\s+\d+\s*dias?\b)/i.test(
      trimmed
    );

  const hasActionVerb =
    /\b(visita|visitar|reuni[aã]o|ligar|liga[cç][aã]o|enviar|apresentar|cotar|cota[cç][aã]o|or[cç]amento|amostra|homolog|retomar|cobrar|proposta|alinhar|agendar|fechar|fechamento|entregar|levar|revisar|negociar|ofertar|tabela|demonstrar|destravar|frete|especificar|pedido|contrato|condi[cç][aã]o|condi[cç][oõ]es|programa[cç][aã]o)\b/i.test(
      trimmed
    );

  if (!hasActionVerb) {
    return {
      score: 0,
      met: false,
      detail: 'Faltou ação comercial objetiva (ex.: enviar cotação, levar amostra, fechar pedido).',
    };
  }

  if (trimmed.length < 18 && !hasConcreteDateTime) {
    return {
      score: 0.35,
      met: false,
      detail: 'Ação comercial curta/genérica; especifique o que será tratado ou ofertado.',
    };
  }

  return {
    score: 1,
    met: true,
    detail: `Próximo passo objetivo: ${trimmed.slice(0, 70)}`,
  };
}

function checkRationaleText(text: string): { score: number; met: boolean; detail: string } {
  const trimmed = text.trim();
  if (!isMeaningfulText(trimmed, 15) || HEDGING_REGEX.test(trimmed)) {
    return {
      score: 0,
      met: false,
      detail: 'Justificativa vazia ou genérica.',
    };
  }
  const hasSpecificSignal =
    /\b(maior|volume|faturamento|obra|construtora|laje|telha|colch[aã]o|concorrente|isorecort|monopainel|moldura|shaft|decisor|diretor|contrato|homolog|reativ|pedido|margem|tabela|frete|budget|compra)\b/i.test(
      trimmed
    ) || /\d/.test(trimmed);

  if (!hasSpecificSignal && trimmed.length < 30) {
    return {
      score: 0.3,
      met: false,
      detail: 'Justificativa superficial sem argumento comercial claro.',
    };
  }

  return {
    score: 1,
    met: true,
    detail: trimmed.slice(0, 70),
  };
}

function runCriterionCheck(
  criterion: RubricCriterionKey,
  text: string,
  options?: { isPureNumberInput?: boolean }
): { score: number; met: boolean; detail: string } {
  switch (criterion) {
    case 'nome':
      return checkCompanyName(text);
    case 'decisor':
      return checkDecisor(text);
    case 'numero':
      return checkNumero(text, options);
    case 'prazo':
      return checkPrazo(text);
    case 'proximoPasso':
      return checkProximoPasso(text);
  }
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

function evaluateOpenRubricQuestion(
  q: QuestionDefinition,
  answer: QuestionAnswerPayload | undefined
): { score: number; rubricBreakdown: RubricBreakdown[]; missingRubricItems: string[] } {
  const criteria = q.rubricCriteria || ['nome', 'decisor', 'numero', 'prazo', 'proximoPasso'];
  const text = (answer?.openText || '').trim();

  if (!text || text.length < 12) {
    const breakdown: RubricBreakdown[] = criteria.map((criterion) => ({
      criterion,
      label: RUBRIC_LABELS[criterion],
      met: false,
      detail: 'Resposta vazia ou insuficiente.',
    }));
    return {
      score: 0,
      rubricBreakdown: breakdown,
      missingRubricItems: breakdown.map((b) => b.label),
    };
  }

  // In open text, check whether the answer passes each criterion across sentences/clauses
  const clauses = text
    .split(/[|\n.;·]+/)
    .map((c) => c.trim())
    .filter(Boolean);

  const rubricBreakdown: RubricBreakdown[] = [];
  let totalPoints = 0;

  for (const criterion of criteria) {
    let best = runCriterionCheck(criterion, text);
    for (const clause of clauses) {
      const res = runCriterionCheck(criterion, clause);
      if (res.score > best.score) {
        best = res;
      }
    }
    totalPoints += best.score;
    rubricBreakdown.push({
      criterion,
      label: RUBRIC_LABELS[criterion],
      met: best.met,
      detail: best.detail,
    });
  }

  const score = Number(((totalPoints / criteria.length) * 10).toFixed(1));
  const missingRubricItems = rubricBreakdown.filter((r) => !r.met).map((r) => r.label);
  return { score, rubricBreakdown, missingRubricItems };
}

function evaluateRepeatGroupQuestion(
  q: QuestionDefinition,
  answer: QuestionAnswerPayload | undefined
): { score: number; rubricBreakdown: RubricBreakdown[]; missingRubricItems: string[] } {
  const criteria = q.rubricCriteria || ['nome', 'decisor', 'numero', 'prazo', 'proximoPasso'];
  const repeat = q.repeatGroup!;
  const rows = answer?.structuredRows || [];

  const rubricBreakdown: RubricBreakdown[] = [];
  let totalCriterionPoints = 0;

  for (const criterion of criteria) {
    const taggedFields = repeat.fields.filter((f) => f.rubricTag === criterion);
    if (taggedFields.length === 0) {
      const combined = combineAnswerText(answer);
      const res = runCriterionCheck(criterion, combined);
      totalCriterionPoints += res.score;
      rubricBreakdown.push({
        criterion,
        label: RUBRIC_LABELS[criterion],
        met: res.met,
        detail: res.detail,
      });
      continue;
    }

    if (rows.length === 0) {
      rubricBreakdown.push({
        criterion,
        label: RUBRIC_LABELS[criterion],
        met: false,
        detail: 'Nenhum registro preenchido.',
      });
      continue;
    }

    const usesVolumePair =
      criterion === 'numero' && repeat.fields.some((f) => f.key === 'volumeValor');

    const rowResults = rows.map((row) => {
      if (usesVolumePair) {
        return checkVolumeEntry(row.volumeValor ?? row.volume, row.volumeUnidade);
      }
      const fieldText = taggedFields
        .map((f) => String(row[f.key] ?? '').trim())
        .filter(Boolean)
        .join(' · ');
      return runCriterionCheck(criterion, fieldText);
    });

    const denominator = Math.max(repeat.minRows, rows.length);
    const sumRowScores = rowResults.reduce((acc, r) => acc + r.score, 0);
    const avgScore = sumRowScores / denominator;
    totalCriterionPoints += avgScore;

    const passedRows = rowResults.filter((r) => r.met).length;
    const met = passedRows >= repeat.minRows && avgScore >= 0.75;
    const firstFailure = rowResults.find((r) => !r.met);

    rubricBreakdown.push({
      criterion,
      label: RUBRIC_LABELS[criterion],
      met,
      detail: met
        ? `${passedRows}/${denominator} registros atenderam ao critério.`
        : `${passedRows}/${denominator} válidos. ${firstFailure?.detail || ''}`.trim(),
    });
  }

  let score = Number(((totalCriterionPoints / criteria.length) * 10).toFixed(1));

  // Special enforcement for Q20: Cobertura de Lajeiros, Telhas e Colchões
  if (q.id === 'mer_cobertura_segmentos' && rows.length > 0) {
    const weakStatusCount = rows.filter((row) => {
      const st = String(row.statusCobertura ?? '');
      return st === 'Não sei quem é' || st === 'Conheço e nunca visitei';
    }).length;
    const weakRatio = weakStatusCount / rows.length;
    if (weakRatio > 0.5) {
      score = Number((score * 0.65).toFixed(1));
    } else if (weakRatio > 0) {
      score = Number((score * 0.85).toFixed(1));
    }
  }

  const missingRubricItems = rubricBreakdown.filter((r) => !r.met).map((r) => r.label);
  return { score, rubricBreakdown, missingRubricItems };
}

function evaluateVisitaDiretor(
  answer: QuestionAnswerPayload | undefined
): { score: number; rubricBreakdown: RubricBreakdown[]; missingRubricItems: string[] } {
  const data = answer?.structuredData || {};
  const empresaCheck = checkCompanyName(String(data.empresa ?? ''));
  const decisorCheck = checkDecisor(String(data.pessoaCargo ?? ''));
  const volumeCheck = checkVolumeEntry(data.volumeValor, data.volumeUnidade);
  const motivoCheck = checkRationaleText(String(data.motivoEscolha ?? ''));
  const aberturaCheck = checkProximoPasso(String(data.aberturaNegocio ?? ''));

  const openingScore = (motivoCheck.score + aberturaCheck.score) / 2;
  const openingMet = motivoCheck.met && aberturaCheck.met;

  const avg = (empresaCheck.score + decisorCheck.score + volumeCheck.score + openingScore) / 4;
  const score = Number((avg * 10).toFixed(1));

  const rubricBreakdown: RubricBreakdown[] = [
    {
      criterion: 'nome',
      label: RUBRIC_LABELS.nome,
      met: empresaCheck.met,
      detail: empresaCheck.detail,
    },
    {
      criterion: 'decisor',
      label: RUBRIC_LABELS.decisor,
      met: decisorCheck.met,
      detail: decisorCheck.detail,
    },
    {
      criterion: 'numero',
      label: RUBRIC_LABELS.numero,
      met: volumeCheck.met,
      detail: volumeCheck.detail,
    },
    {
      criterion: 'proximoPasso',
      label: 'Justificativa e abertura comercial',
      met: openingMet,
      detail: openingMet
        ? aberturaCheck.detail
        : !motivoCheck.met
          ? motivoCheck.detail
          : aberturaCheck.detail,
    },
  ];

  const missingRubricItems = rubricBreakdown.filter((r) => !r.met).map((r) => r.label);
  return { score, rubricBreakdown, missingRubricItems };
}

function evaluateRotinaNumeros(
  _q: QuestionDefinition,
  answer: QuestionAnswerPayload | undefined
): { score: number; rubricBreakdown: RubricBreakdown[]; missingRubricItems: string[] } {
  const data = answer?.structuredData || {};
  const visitas = Number(data.visitasSemana) || 0;
  const propQtd = Number(data.propostasAbertasQtd) || 0;
  const propValor = Number(data.propostasAbertasValor) || 0;
  const ativos = Number(data.clientesAtivos) || 0;
  const parados = Number(data.clientesParados) || 0;
  const budget = Number(data.budgetRegiao) || 0;

  // 1) Operational routine quality (0 to 5 points)
  let kpiPoints = 0;
  if (visitas >= 10) kpiPoints += 1.25;
  else if (visitas >= 6) kpiPoints += 0.75;
  else if (visitas >= 3) kpiPoints += 0.3;

  if (propQtd >= 6) kpiPoints += 1.0;
  else if (propQtd >= 3) kpiPoints += 0.5;
  else if (propQtd >= 2) kpiPoints += 0.15;

  if (budget > 0) {
    kpiPoints += 0.5;
    const ratio = propValor / budget;
    if (ratio >= 0.5) kpiPoints += 1.25;
    else if (ratio >= 0.25) kpiPoints += 0.65;
    else if (ratio >= 0.1) kpiPoints += 0.2;
  }

  if (ativos >= 10 && ativos >= parados) kpiPoints += 1.0;
  else if (ativos >= 6) kpiPoints += 0.5;
  else if (ativos >= 3 && ativos >= parados) kpiPoints += 0.2;

  const kpiHealthy = kpiPoints >= 3.5;

  // 2) Principal proposal qualitative rubric (0 to 5 points)
  const nomeCheck = checkCompanyName(String(data.focoCliente ?? ''));
  const decisorCheck = checkDecisor(String(data.focoDecisor ?? ''));
  const passoCheck = checkProximoPasso(String(data.focoProximoPasso ?? ''));

  const proposalScore =
    ((nomeCheck.score + decisorCheck.score + passoCheck.score) / 3) * 5;

  const totalScore = Number(Math.min(10, kpiPoints + proposalScore).toFixed(1));

  const rubricBreakdown: RubricBreakdown[] = [
    {
      criterion: 'nome',
      label: RUBRIC_LABELS.nome,
      met: nomeCheck.met,
      detail: nomeCheck.detail,
    },
    {
      criterion: 'decisor',
      label: RUBRIC_LABELS.decisor,
      met: decisorCheck.met,
      detail: decisorCheck.detail,
    },
    {
      criterion: 'numero',
      label: 'Números operacionais (visitas, pipeline vs budget, ativos)',
      met: kpiHealthy,
      detail: kpiHealthy
        ? `Ritmo consistente (${visitas} visitas/sem, ${propQtd} propostas, ${ativos} ativos).`
        : `Números fracos na rotina (${visitas} visitas/sem, ${propQtd} prop., R$ ${propValor} vs budget R$ ${budget}, ${ativos} ativos / ${parados} parados).`,
    },
    {
      criterion: 'proximoPasso',
      label: RUBRIC_LABELS.proximoPasso,
      met: passoCheck.met,
      detail: passoCheck.detail,
    },
  ];

  const missingRubricItems = rubricBreakdown.filter((r) => !r.met).map((r) => r.label);
  return { score: totalScore, rubricBreakdown, missingRubricItems };
}

function evaluateFlatStructuredQuestion(
  q: QuestionDefinition,
  answer: QuestionAnswerPayload | undefined
): { score: number; rubricBreakdown: RubricBreakdown[]; missingRubricItems: string[] } {
  if (q.id === 'mer_rotina_numeros') {
    return evaluateRotinaNumeros(q, answer);
  }
  if (q.id === 'mer_agenda_diretor') {
    return evaluateVisitaDiretor(answer);
  }

  const criteria = q.rubricCriteria || ['nome', 'decisor', 'numero', 'proximoPasso'];
  const fields = q.structuredFields || [];
  const data = answer?.structuredData || {};

  const rubricBreakdown: RubricBreakdown[] = [];
  let totalPoints = 0;

  for (const criterion of criteria) {
    const tagged = fields.filter((f) => f.rubricTag === criterion);
    if (tagged.length === 0) {
      const combined = combineAnswerText(answer);
      const res = runCriterionCheck(criterion, combined);
      totalPoints += res.score;
      rubricBreakdown.push({
        criterion,
        label: RUBRIC_LABELS[criterion],
        met: res.met,
        detail: res.detail,
      });
      continue;
    }

    const usesVolumePair =
      criterion === 'numero' && fields.some((f) => f.key === 'volumeValor');

    const fieldResults = tagged.map((f) => {
      if (usesVolumePair && f.key === 'volumeValor') {
        return checkVolumeEntry(data.volumeValor, data.volumeUnidade);
      }
      return runCriterionCheck(criterion, String(data[f.key] ?? ''), {
        isPureNumberInput: f.type === 'number',
      });
    });

    const avg = fieldResults.reduce((acc, r) => acc + r.score, 0) / fieldResults.length;
    totalPoints += avg;
    const allMet = fieldResults.every((r) => r.met);
    const firstFailure = fieldResults.find((r) => !r.met);

    rubricBreakdown.push({
      criterion,
      label: RUBRIC_LABELS[criterion],
      met: allMet,
      detail: allMet
        ? fieldResults[0].detail
        : firstFailure?.detail || 'Campo incompleto ou genérico.',
    });
  }

  const score = Number(((totalPoints / criteria.length) * 10).toFixed(1));
  const missingRubricItems = rubricBreakdown.filter((r) => !r.met).map((r) => r.label);
  return { score, rubricBreakdown, missingRubricItems };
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

    const graded =
      q.type === 'open_rubric'
        ? evaluateOpenRubricQuestion(q, answer)
        : q.repeatGroup
          ? evaluateRepeatGroupQuestion(q, answer)
          : evaluateFlatStructuredQuestion(q, answer);

    return {
      questionId: q.id,
      block: q.block,
      topicTag: q.topicTag,
      title: q.title,
      type: q.type,
      score: graded.score,
      maxScore: 10,
      expectedAnswer: effectiveExpected,
      explanation: q.explanation,
      needsValidation: Boolean(q.needsValidation && !override?.validatedByManager),
      rubricBreakdown: graded.rubricBreakdown,
      missingRubricItems: graded.missingRubricItems,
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
