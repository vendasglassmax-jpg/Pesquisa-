import type { BlockId, QuestionDefinition, RubricCriterionKey, SellerPreset } from './types.ts';

export const PRESET_SELLERS: SellerPreset[] = [
  { id: 'marcelo', name: 'Marcelo', region: 'Campo Grande' },
  { id: 'antonio', name: 'Antônio', region: 'Bataguassu' },
  { id: 'tatiane', name: 'Tatiane', region: 'Araçatuba' },
  { id: 'felipe', name: 'Felipe', region: 'São José do Rio Preto' },
  { id: 'marcos', name: 'Marcos', region: 'Maringá' },
  { id: 'douglas', name: 'Douglas', region: 'Londrina' },
  { id: 'paola', name: 'Paola', region: 'Presidente Prudente' },
  { id: 'outro', name: 'Outro vendedor', region: 'Região livre', isCustomOption: true },
];

export const BLOCK_CONFIG: Record<
  BlockId,
  { id: BlockId; title: string; subtitle: string; weight: number; weightLabel: string }
> = {
  construtivos: {
    id: 'construtivos',
    title: 'Bloco 1 · Construtivos',
    subtitle: 'Monopainel, Molduras em EPS, Fechamento de Shafts e quebra de objeções técnicas',
    weight: 0.25,
    weightLabel: '25%',
  },
  recortados: {
    id: 'recortados',
    title: 'Bloco 2 · Recortados de Bataguaçu',
    subtitle: 'Lajota, Placa de EPS, Placa Especial, Colchão, Núcleo de Telha, IsoBaldrame e GeoSolution',
    weight: 0.25,
    weightLabel: '25%',
  },
  mercado: {
    id: 'mercado',
    title: 'Bloco 3 · Mercado e Carteira',
    subtitle: 'Conhecimento regional, cobertura, decisores, concorrência, rotina e geração de agenda/pedido',
    weight: 0.5,
    weightLabel: '50%',
  },
};

export const RUBRIC_LABELS: Record<RubricCriterionKey, string> = {
  nome: 'Nome do cliente / empresa',
  decisor: 'Comprador / engenheiro / decisor',
  numero: 'Número / volume / valor',
  prazo: 'Prazo / janela de fechamento',
  proximoPasso: 'Próximo passo datado',
};

export const QUESTIONS: QuestionDefinition[] = [
  // =========================================================================
  // BLOCO 1 — CONSTRUTIVOS (25%)
  // =========================================================================
  {
    id: 'const_moldura_densidade',
    block: 'construtivos',
    order: 1,
    topicTag: 'Molduras · Densidade e especificação',
    title: 'Moldura em EPS: classificação de densidade ofertada pela Thermo-Iso',
    prompt:
      'Ao especificar molduras externas de fachada na linha Thermo-Iso, qual faixa de classificação técnica conforme a ABNT NBR 11752 caracteriza o núcleo adequado para suportar manuseio, transporte e acabamento sem deformação?',
    type: 'mcq',
    needsValidation: true,
    validationNote:
      '[VALIDAR ANTES DE APLICAR] Confirmar na ficha técnica interna de vendas da Thermo-Iso se a densidade padrão comercializada para molduras é Tipo 3F (~13 a 15 kg/m³) ou outra densidade específica da linha.',
    sourceReference: 'Catálogo técnico Thermo-Iso · Molduras em EPS / ABNT NBR 11752 (faixas comerciais para validação interna)',
    options: [
      {
        id: 'A',
        text: 'EPS expandido em baixa densidade Tipo 1F com massa específica leve, indicado para minimizar peso na cola sem exigir resistência mecânica.',
      },
      {
        id: 'B',
        text: 'EPS de média a alta densidade conforme NBR 11752 (tipicamente a partir de Tipo 3F), garantindo estabilidade dimensional ao corte e ao revestimento.',
      },
      {
        id: 'C',
        text: 'EPS extrudado de célula aberta com densidade abaixo de 8 kg/m³, selecionado para permitir absorção profunda da argamassa cimentícia.',
      },
      {
        id: 'D',
        text: 'EPS de média densidade Tipo 2F sem aditivo antichama, utilizado exclusivamente porque o revestimento externo elimina qualquer exigência normativa.',
      },
    ],
    correctOptionId: 'B',
    expectedAnswer:
      'Alternativa B — Núcleo em EPS de maior densidade e resistência conforme NBR 11752 (tipicamente a partir de 3F / média-alta densidade, com classe retardante à chama F). [VALIDAR ANTES DE APLICAR: confirmar o valor exato em kg/m³ praticado pela fábrica Thermo-Iso antes de aplicar a prova.]',
    explanation:
      'Molduras de fachada sofrem manuseio em obra, dilatação térmica e impacto leve; por isso não usam núcleo leve 1F de baixa resistência nem material sem classe F.',
  },
  {
    id: 'const_moldura_diferencial',
    block: 'construtivos',
    order: 2,
    topicTag: 'Molduras · Diferencial técnico vs 1F jateado',
    title: 'Moldura Thermo-Iso vs concorrente em EPS 1F com jato de argamassa',
    prompt:
      'Em uma concorrência de fachada, o concorrente oferece moldura cortada em EPS 1F apenas com um jato fino de argamassa. Qual é o argumento técnico verdadeiro da Thermo-Iso para defender valor e especificar a nossa moldura?',
    type: 'mcq',
    needsValidation: false,
    sourceReference: 'Catálogo técnico Thermo-Iso · Molduras em EPS com revestimento em resina elastomérica e fixação AC III',
    options: [
      {
        id: 'A',
        text: 'Nossas molduras dispensam totalmente o uso de argamassa colante AC III na obra, sendo aplicadas diretamente com massa corrida acrílica sobre o reboco.',
      },
      {
        id: 'B',
        text: 'Nosso EPS é fundido com chapa metálica interna em cada perfil, substituindo fixadores mecânicos mesmo em beirais superiores a sessenta centímetros.',
      },
      {
        id: 'C',
        text: 'A moldura conta com revestimento em resina elastomérica flexível sobre núcleo resistente, evitando trincas e ressecamentos comuns no jato rígido sobre 1F.',
      },
      {
        id: 'D',
        text: 'O revestimento cimentício jateado padrão da nossa linha possui camada superior a quinze milímetros, impedindo que a moldura acompanhe dilatações da fachada.',
      },
    ],
    correctOptionId: 'C',
    expectedAnswer:
      'Alternativa C — Revestimento em resina elastomérica desenvolvido para molduras sobre núcleo em EPS de alta resistência, garantindo flexibilidade, resistência a intempéries e imunidade a trincas/ressecamentos (com fixação recomendada em argamassa colante AC III).',
    explanation:
      'Enquanto o jato simples de argamassa sobre EPS 1F tende a fissurar, esfarelar e ressecar com a movimentação térmica da fachada, a resina elastomérica da Thermo-Iso acompanha a dilatação sem trincar.',
  },
  {
    id: 'const_moldura_pratica',
    block: 'construtivos',
    order: 3,
    topicTag: 'Molduras · Diferencial comercial, objeções e histórico',
    title: 'Moldura na prática: diferencial Thermo-Iso, objeções e plano comercial',
    prompt:
      'Explique com seus números de campo: (1) qual é o diferencial comercial da Thermo-Iso na hora de ofertar moldura; (2) quais objeções você mais ouve dos clientes; (3) se já vendeu moldura, por que não vendeu mais — ou se nunca vendeu, por que ainda não vendeu. Cite 1 cliente/obra alvo real com decisor, volume estimado, prazo e próximo passo datado.',
    type: 'open_rubric',
    needsValidation: false,
    sourceReference: 'Catálogo técnico Thermo-Iso · Critério comercial mensurável (régua 5 pontos)',
    expectedAnswer:
      'Resposta mensurável contendo: diferencial real (precisão de corte, resina elastomérica sem trincas, agilidade de fachada e fixação AC III), diagnóstico honesto de objeções/motivo de baixa venda, nome do cliente alvo, comprador/engenheiro decisor, volume em metros lineares ou R$, prazo e próximo passo datado.',
    explanation:
      'Na régua comercial, não basta repetir conceito genérico: o vendedor precisa conectar o diferencial técnico a uma objeção real e a um cliente nomeado com volume, decisor, prazo e data de retorno.',
    rubricCriteria: ['nome', 'decisor', 'numero', 'prazo', 'proximoPasso'],
    openPlaceholder:
      'Ex.: Diferencial: resina elastomérica flexível e catálogo amplo sob medida. Objeção: cliente compara preço com 1F jateado. Não vendi mais porque foquei só em lajota. Cliente alvo: Construtora Alpha (Campo Grande) · Eng. Marcos Silva · 1.200 m lineares de moldura fachada · fechar até 25/05 · Próximo passo: levar amostra física e comparar custo de manutenção em 12/05.',
  },
  {
    id: 'const_shaft_densidade',
    block: 'construtivos',
    order: 4,
    topicTag: 'Shaft · Densidade e composição do painel',
    title: 'Fechamento de Shafts: composição do sistema e densidade aplicada',
    prompt:
      'No sistema de fechamento de shafts em EPS da Thermo-Iso, qual descrição técnica representa corretamente a estrutura e a densidade do painel fornecido para a obra?',
    type: 'mcq',
    needsValidation: true,
    validationNote:
      '[VALIDAR ANTES DE APLICAR] Confirmar a densidade comercial exata em kg/m³ (e espessuras padrão) usada na tabela de Fechamento de Shafts Thermo-Iso.',
    sourceReference: 'Catálogo técnico Thermo-Iso · Fechamento de Shafts (painel EPS alta densidade + microtela + argamassa flexível)',
    options: [
      {
        id: 'A',
        text: 'Placa de EPS de baixa densidade sem revestimento estrutural, instalada com parafusos diretos sobre montantes metálicos de drywall.',
      },
      {
        id: 'B',
        text: 'Painel em EPS de alta densidade revestido externamente com microtela de nylon e argamassa cimentícia flexível, fornecido sob medida para a prumada.',
      },
      {
        id: 'C',
        text: 'Bloco maciço de poliuretano rígido revestido em gesso acartonado RU, exigindo reboco tradicional de vinte milímetros após a fixação.',
      },
      {
        id: 'D',
        text: 'Painel em EPS de alta densidade com telas galvanizadas eletrossoldadas duplas de aço e projeção obrigatória de três centímetros de argamassa por face.',
      },
    ],
    correctOptionId: 'B',
    expectedAnswer:
      'Alternativa B — Painel em EPS de alta densidade com revestimento externo em microtela de nylon e argamassa cimentícia flexível, entregue sob medida. (Obs.: a alternativa D descreve o Monopainel, não o painel de Shaft). [VALIDAR ANTES DE APLICAR: confirmar densidade nominal exata do Shaft na ficha interna.]',
    explanation:
      'A alternativa D é uma armadilha técnica plausível porque mistura especificações do Monopainel (telas eletrossoldadas e 3 cm de argamassa por face) com o sistema de Shaft, que usa microtela de nylon e argamassa cimentícia flexível sob medida.',
  },
  {
    id: 'const_shaft_comparativo',
    block: 'construtivos',
    order: 5,
    topicTag: 'Shaft · EPS vs Drywall e Alvenaria (manutenção e umidade)',
    title: 'Shaft em EPS vs Drywall e Alvenaria: produtividade, umidade e reabertura',
    prompt:
      'Comparando o fechamento de shafts em EPS revestido frente ao drywall (chapas RU + perfis) e à alvenaria convencional, qual vantagem operacional e de pós-obra diferencia a solução em EPS?',
    type: 'mcq',
    needsValidation: false,
    sourceReference: 'Catálogo técnico Thermo-Iso / literatura técnica Fechamento de Shafts',
    options: [
      {
        id: 'A',
        text: 'O fechamento em EPS exige três etapas de chapisco, emboço e espera de cura de sete dias, igualando o ritmo da alvenaria em prumadas altas.',
      },
      {
        id: 'B',
        text: 'Em caso de vazamento hidráulico, o painel em EPS absorve a água como o gesso RU, exigindo demolição integral da parede do shaft e troca dos perfis.',
      },
      {
        id: 'C',
        text: 'Chega pronto para colagem com altíssima produtividade diária, resiste melhor à umidade que o gesso e permite recorte cirúrgico pontual para manutenção e refechamento limpo.',
      },
      {
        id: 'D',
        text: 'Possui execução equivalente a duas prumadas por dia por equipe, porém só pode receber revestimento cerâmico mediante aplicação de chapa de drywall sobre o EPS.',
      },
    ],
    correctOptionId: 'C',
    expectedAnswer:
      'Alternativa C — Alta velocidade de execução (muito superior a ~1 shaft/dia na alvenaria e ~2–3/dia no drywall), resistência à umidade sem degradação como no gesso, aplicação direta de acabamento e reabertura cirúrgica pontual no ponto de manutenção com refechamento rápido e limpo.',
    explanation:
      'Na obra, os dois maiores medos do engenheiro são infiltração no drywall dentro de áreas molhadas e quebra-quebra de alvenaria para acessar registro. O shaft em EPS resolve ambos.',
  },
  {
    id: 'const_shaft_pratica',
    block: 'construtivos',
    order: 6,
    topicTag: 'Shaft · Objeções e histórico de venda',
    title: 'Shaft na carteira: objeções de obra e diagnóstico de conversão',
    prompt:
      'Sobre Fechamento de Shafts na sua região: quais objeções você ouve das construtoras? Se já vendeu shaft, por que não vendeu em mais obras? Se ainda não vendeu, por que não vendeu até hoje? Indique 1 construtora/obra com engenheiro ou comprador, quantidade estimada de shafts, prazo e próximo passo com data.',
    type: 'open_rubric',
    needsValidation: false,
    sourceReference: 'Catálogo técnico Thermo-Iso · Critério comercial mensurável (régua 5 pontos)',
    expectedAnswer:
      'Diagnóstico real de objeções (ex.: resistência da equipe de drywall, dúvida sobre fixação/cerâmica/acústica ou preço inicial da peça sem contar mão de obra), autocrítica de histórico e plano em cliente real com nome, decisor, número de prumadas/R$, prazo e próximo passo datado.',
    explanation:
      'Avalia se o vendedor sabe converter produtividade de canteiro e redução de retrabalho em argumento comercial junto a engenheiros e compradores.',
    rubricCriteria: ['nome', 'decisor', 'numero', 'prazo', 'proximoPasso'],
    openPlaceholder:
      'Ex.: Objeção: engenheiro acha que preço unitário é maior que drywall. Não vendi ainda porque só procurei comprador e não o engenheiro de obra. Alvo: Construtora Horizonte · Eng. Rafael Souza · 48 shafts (edifício 12 andares) · fechar orçamento até 30/05 · Próximo passo: agendar visita técnica no canteiro dia 14/05.',
  },
  {
    id: 'const_monopainel_tecnico',
    block: 'construtivos',
    order: 7,
    topicTag: 'Monopainel · Comparativo técnico com alvenaria',
    title: 'Monopainel vs tijolo/alvenaria: especificação do sistema, peso, prazo e desperdício',
    prompt:
      'De acordo com as especificações oficiais do sistema Monopainel® em relação à alvenaria convencional de tijolos/blocos, qual alternativa apresenta corretamente a composição do painel e os ganhos técnicos comprovados?',
    type: 'mcq',
    needsValidation: false,
    sourceReference: 'monopainel.com.br · Especificações técnicas do sistema Monopainel®',
    options: [
      {
        id: 'A',
        text: 'Núcleo de EPS (~12 kg/m³, classe F) com telas galvanizadas eletrossoldadas, conectores diagonais e argamassa estrutural (~3 cm/face), reduzindo em média 1/3 do prazo e ~30% do custo.',
      },
      {
        id: 'B',
        text: 'Núcleo de EPS de 40 kg/m³ sem telas metálicas, revestido com gesso acartonado em ambas as faces, reduzindo em até 10% o prazo e mantendo o mesmo peso da alvenaria.',
      },
      {
        id: 'C',
        text: 'Núcleo de EPS (~12 kg/m³, classe F) com argamassa estrutural de 8 cm por face sem armadura metálica, exigindo pilares e vigas convencionais a cada dois metros de vão.',
      },
      {
        id: 'D',
        text: 'Painel de EPS de alta densidade montado com cola PU sem qualquer camada de argamassa, oferecendo economia de 50% no concreto e dispensa total de conforto acústico.',
      },
    ],
    correctOptionId: 'A',
    expectedAnswer:
      'Alternativa A — Núcleo em EPS (~12 kg/m³, aditivo retardante à chama tipo F), telas metálicas galvanizadas eletrossoldadas travadas por conectores diagonais e ~3 cm (30 mm) de argamassa estrutural por face; menor carga na fundação, mínima geração de entulho/desperdício, alto conforto térmico e acústico, redução média de 1/3 no prazo e cerca de 30% de economia no custo final da obra.',
    explanation:
      'Todos os números da alternativa A constam diretamente na documentação do Monopainel® (monopainel.com.br): núcleo ~12 kg/m³, ~3 cm de argamassa por face, redução de 1/3 no prazo e ~30% de economia global.',
  },
  {
    id: 'const_monopainel_venda',
    block: 'construtivos',
    order: 8,
    topicTag: 'Monopainel · Abordagem de venda em obra',
    title: 'Monopainel na região: defesa contra alvenaria e oportunidade mapeada',
    prompt:
      'Como você convence um engenheiro ou investidor a trocar tijolo/bloco por Monopainel considerando peso, prazo, desperdício, conforto térmico/acústico e execução? Cite 1 projeto ou construtora real da sua região em prospecção com decisor, metragem estimada (m²), prazo e próximo passo datado.',
    type: 'open_rubric',
    needsValidation: false,
    sourceReference: 'monopainel.com.br · Critério comercial mensurável (régua 5 pontos)',
    expectedAnswer:
      'Argumentação conectando leveza na fundação, redução média de 1/3 do prazo, economia global (~30%), zero quebra de blocos/entulho, conforto termoacústico e execução limpa — aplicada a um projeto real com cliente, decisor, m², prazo e data de próximo passo.',
    explanation:
      'Mede se o vendedor domina o discurso de custo global da obra (não só preço do painel cru) e possui pipeline real de Monopainel.',
    rubricCriteria: ['nome', 'decisor', 'numero', 'prazo', 'proximoPasso'],
    openPlaceholder:
      'Ex.: Argumento: alívio de fundação, redução de 1/3 do prazo e economia global de ~30% sem entulho. Obra alvo: Residencial Ipê (Maringá) · Eng. Carla Mendes · 1.800 m² de painéis · decisão até 15/06 · Próximo passo: enviar comparativo de custo global + estudo de caso em 13/05.',
  },
  {
    id: 'const_objecao_isopor',
    block: 'construtivos',
    order: 9,
    topicTag: 'Objeção geral · "EPS é isopor, é frágil e pega fogo"',
    title: 'Quebra de objeção: "EPS é isopor, é frágil e pega fogo"',
    prompt:
      'Durante uma reunião técnica, o cliente afirma: "Não vou usar isso na minha obra porque EPS é isopor, é frágil e pega fogo". Qual resposta comercial e técnica está correta?',
    type: 'mcq',
    needsValidation: false,
    sourceReference: 'Catálogo técnico Thermo-Iso / ABNT NBR 11752',
    options: [
      {
        id: 'A',
        text: 'Nosso EPS para construção civil possui tratamento com resina acrílica pura na massa, o que torna o bloco incombustível e resistente a impactos mesmo sem nenhum revestimento externo.',
      },
      {
        id: 'B',
        text: 'O EPS técnico da construção civil segue a NBR 11752 com aditivo retardante à chama (Classe F autoextinguível) e, integrado a telas, resinas ou argamassa, compõe sistema rígido e durável.',
      },
      {
        id: 'C',
        text: 'O material realmente propaga chama se houver contato com faísca elétrica, porém a densidade acima de 10 kg/m³ reduz o oxigênio interno e evita que o tijolo adjacente aqueça.',
      },
      {
        id: 'D',
        text: 'Explicamos que o EPS usado pela Thermo-Iso não é poliestireno expandido, mas sim uma espuma fenólica estrutural certificada que suporta diretamente carga de laje sem armadura metálica.',
      },
    ],
    correctOptionId: 'B',
    expectedAnswer:
      'Alternativa B — O EPS para construção civil atende à ABNT NBR 11752 com aditivo retardante à chama (Classe F / autoextinguível, não propaga fogo) e trabalha como núcleo de engenharia protegido por revestimentos (resina elastomérica, microtela + argamassa ou argamassa armada com tela eletrossoldada), entregando rigidez mecânica ao sistema.',
    explanation:
      'EPS não é "incombustível sem proteção" (A é falsa), não deixa de ser poliestireno expandido (D é falsa) e não propaga chama por ter aditivo retardante Classe F (C é falsa).',
  },

  // =========================================================================
  // BLOCO 2 — RECORTADOS DE BATAGUAÇU (25%)
  // =========================================================================
  {
    id: 'rec_lajota',
    block: 'recortados',
    order: 10,
    topicTag: 'Recortados · Lajota de EPS',
    title: 'Lajota de EPS (Lajes nervuradas): aplicação, ganho estrutural e objeção',
    prompt:
      'Sobre as lajotas (blocos) de EPS produzidas em Bataguaçu para lajes nervuradas, qual afirmação traduz corretamente sua aplicação, principal vantagem frente à lajota cerâmica e quebra de objeção?',
    type: 'mcq',
    needsValidation: true,
    validationNote:
      '[VALIDAR ANTES DE APLICAR] Confirmar a densidade padrão (ex.: Tipo 1F ~10 kg/m³ ou faixa específica) comercializada pela unidade de Bataguaçu para lajotas.',
    sourceReference: 'Catálogo técnico Thermo-Iso · Lajotas de EPS para lajes nervuradas',
    options: [
      {
        id: 'A',
        text: 'Atua como elemento estrutural portante da laje nervurada, substituindo integralmente o aço negativo das vigotas e elevando o consumo de concreto nas nervuras.',
      },
      {
        id: 'B',
        text: 'Atua como enchimento leve em lajes nervuradas, reduzindo carga na fundação, perdas por quebra no transporte e consumo de concreto/aço, além de melhorar o conforto termoacústico.',
      },
      {
        id: 'C',
        text: 'Serve exclusivamente para lajes maciças protendidas acima de vinte metros de vão, sendo contraindicada em residências térreas ou sobrados por causar retração excessiva no piso.',
      },
      {
        id: 'D',
        text: 'Substitui a lajota cerâmica com peso equivalente por metro quadrado, tendo como único argumento comercial a facilidade de pintura direta sem aplicação de chapisco ou forro.',
      },
    ],
    correctOptionId: 'B',
    expectedAnswer:
      'Alternativa B — Elemento de enchimento leve em lajes nervuradas (unidirecionais ou bidirecionais), aliviando peso próprio da laje e cargas nas fundações, reduzindo concreto/aço, praticamente zerando quebra em transporte/obra e agregando isolamento termoacústico. [VALIDAR ANTES DE APLICAR: confirmar densidade padrão ofertada por Bataguaçu.]',
    explanation:
      'Lajota de EPS não tem função estrutural portante (quem resiste aos esforços são as nervuras de concreto e aço) — ela é enchimento leve que economiza estrutura e elimina quebra.',
  },
  {
    id: 'rec_placa_eps',
    block: 'recortados',
    order: 11,
    topicTag: 'Recortados · Placa de EPS',
    title: 'Placa de EPS: aplicações técnicas, cliente típico e diferencial',
    prompt:
      'Na venda da linha de Placas de EPS recortadas em Bataguaçu, qual conjunto descreve corretamente as aplicações reais e os argumentos técnicos frente a materiais convencionais?',
    type: 'mcq',
    needsValidation: true,
    validationNote:
      '[VALIDAR ANTES DE APLICAR] Confirmar as densidades padrão de estoque/corte em Bataguaçu (ex.: 1F, 2F, 3F conforme aplicação térmica ou mecânica).',
    sourceReference: 'Catálogo técnico Thermo-Iso · Placas de EPS / ABNT NBR 11752',
    options: [
      {
        id: 'A',
        text: 'Indicada para juntas de dilatação, isolamento térmico de coberturas, pisos, câmaras frias e dutos contra condensação, oferecendo baixa absorção de água, leveza e classe retardante à chama.',
      },
      {
        id: 'B',
        text: 'Indicada apenas para embalagem descartável e papelaria, não podendo ser aplicada em pisos ou câmaras frigoríficas devido à alta absorção capilar de água e fungos.',
      },
      {
        id: 'C',
        text: 'Utilizada principalmente como chapa estrutural para substituição de vigas metálicas em galpões industriais, suportando flexão direta sem apoio contínuo de contrapiso ou cobertura.',
      },
      {
        id: 'D',
        text: 'Aplicada em juntas de dilatação e isolamentos térmicos somente com densidade única de 40 kg/m³, pois densidades menores perdem toda capacidade isolante em coberturas.',
      },
    ],
    correctOptionId: 'A',
    expectedAnswer:
      'Alternativa A — Juntas de dilatação, isolamento térmico de coberturas, pisos, câmaras frigoríficas e dutos de ar-condicionado (evitando condensação/gotejamento), com baixa absorção de água, facilidade de corte/aplicação e classe F retardante à chama. [VALIDAR ANTES DE APLICAR: densidades comerciais padrão de placa.]',
    explanation:
      'As placas variam em densidade conforme a carga/aplicação (não são restritas a 40 kg/m³ nem servem apenas para embalagem).',
  },
  {
    id: 'rec_placa_especial',
    block: 'recortados',
    order: 12,
    topicTag: 'Recortados · Placa Especial',
    title: 'Placa Especial (recorte sob medida): proposta de valor e cliente típico',
    prompt:
      'Quando ofertar Placa Especial de Bataguaçu e qual é o diferencial decisivo dessa linha frente à compra de chapas padrão cortadas manualmente na obra ou na fábrica do cliente?',
    type: 'mcq',
    needsValidation: false,
    sourceReference: 'Catálogo técnico Thermo-Iso · Recortes técnicos especiais em EPS (fio quente / CNC)',
    options: [
      {
        id: 'A',
        text: 'Peças recortadas em linha contínua por fio quente/CNC sob desenho do cliente, entregando precisão dimensional, encaixe imediato e eliminação de sobras e retrabalho no cliente.',
      },
      {
        id: 'B',
        text: 'Placas fornecidas obrigatoriamente em bloco bruto único de quatro metros para que a equipe de obra faça o corte manual com serrote sem custo de setup industrial.',
      },
      {
        id: 'C',
        text: 'Linha limitada a moldes injetados padronizados de um único formato retangular, indicada apenas quando o cliente aceita adaptar o projeto às medidas padrão de estoque.',
      },
      {
        id: 'D',
        text: 'Solução exclusiva para fachadas residenciais de alto padrão que já vêm pintadas em fábrica com tinta emborrachada, dispensando qualquer especificação geométrica prévia.',
      },
    ],
    correctOptionId: 'A',
    expectedAnswer:
      'Alternativa A — Peças técnicas personalizadas por corte CNC/fio quente conforme geometria e densidade do projeto (indústria, refrigeração, pré-moldados, embalagens técnicas e obras), eliminando perdas de retalho, horas de corte no cliente e erros dimensionais.',
    explanation:
      'A Placa Especial transforma custo oculto de perda e mão de obra de corte no cliente em peça pronta para encaixe imediato.',
  },
  {
    id: 'rec_placa_colchao',
    block: 'recortados',
    order: 13,
    topicTag: 'Recortados · Placa para Colchão',
    title: 'Placa para Colchão: aplicação industrial, vantagem e densidade',
    prompt:
      'No atendimento a fabricantes de colchões e estofados, como o vendedor deve posicionar a Placa de EPS para Colchão frente à madeira ou à espuma convencional de preenchimento de base?',
    type: 'mcq',
    needsValidation: true,
    validationNote:
      '[VALIDAR ANTES DE APLICAR] Confirmar a(s) densidade(s) comercial(is) e medidas padrão ofertadas pela unidade de Bataguaçu para a linha colchoeira.',
    sourceReference: 'Catálogo técnico Thermo-Iso · Componentes em EPS para indústria colchoeira (faixa técnica a validar)',
    options: [
      {
        id: 'A',
        text: 'Funciona como camada superior de conforto macio no tampo do colchão, substituindo espumas viscoelásticas e molas ensacadas sem necessidade de revestimento têxtil.',
      },
      {
        id: 'B',
        text: 'Atua como base/núcleo estrutural leve com resistência controlada à compressão, livre de umidade, cupins e mofo, reduzindo peso e custo frente à madeira ou blocos de espuma densa.',
      },
      {
        id: 'C',
        text: 'É aplicada exclusivamente em colchões hospitalares descartáveis de uso único, pois o EPS perde mais de cinquenta por cento de espessura após trinta dias de compressão estática.',
      },
      {
        id: 'D',
        text: 'Substitui o molejo metálico com retorno elástico idêntico ao látex natural, exigindo colagem com solvente quente diretamente sobre o EPS sem proteção.',
      },
    ],
    correctOptionId: 'B',
    expectedAnswer:
      'Alternativa B — Base/núcleo de sustentação estrutural em colchões (como EPS/base ortopédica e box), com controle de resistência à compressão, extrema leveza logística, imunidade a cupim/umidade/fungos e ganho de custo frente a madeira ou espumas de alta densidade. [VALIDAR ANTES DE APLICAR: confirmar densidades padrão colchoeiras.]',
    explanation:
      'EPS em colchão entra como elemento estrutural/base de sustentação (nunca como camada macia viscoelástica nem colado com solvente agressivo ao poliestireno).',
  },
  {
    id: 'rec_nucleo_telha',
    block: 'recortados',
    order: 14,
    topicTag: 'Recortados · Núcleo de Telha Termoacústica',
    title: 'Núcleo de Telha (Telha Sanduíche): encaixe, vantagem e comparativo',
    prompt:
      'Para fabricantes de telhas termoacústicas (telha sanduíche), qual argumento técnico e operacional sustenta a venda do núcleo de EPS recortado da Thermo-Iso?',
    type: 'mcq',
    needsValidation: true,
    validationNote:
      '[VALIDAR ANTES DE APLICAR] Confirmar a densidade padrão (ex.: 1F ~10 kg/m³ ou 2F/3F sob especificação) fornecida para perfiladoras de telha da região.',
    sourceReference: 'Catálogo técnico Thermo-Iso · Núcleo de EPS para telhas termoacústicas',
    options: [
      {
        id: 'A',
        text: 'O núcleo precisa ter encaixe preciso no perfil trapezoidal da telha metálica, oferecendo conforto térmico, leveza estrutural, classe retardante à chama e menor custo frente ao PIR/PU.',
      },
      {
        id: 'B',
        text: 'O núcleo de EPS é fornecido apenas em chapas lisas sem recorte trapezoidal, cabendo à perfiladora aquecer e moldar o bloco na prensa quente durante a colagem da telha.',
      },
      {
        id: 'C',
        text: 'Substitui ambas as chapas de aço galvalume em coberturas industriais, bastando pintar a face superior do EPS com tinta reflexiva para garantir estanqueidade contra chuva.',
      },
      {
        id: 'D',
        text: 'A principal vantagem frente à telha metálica simples é aumentar o peso do telhado em trinta por cento para reduzir a vibração causada por ventos fortes em galpões.',
      },
    ],
    correctOptionId: 'A',
    expectedAnswer:
      'Alternativa A — Corte preciso conforme a geometria/onda da telha metálica (galvalume/aço), entregando excelente isolamento térmico, redução de ruído de chuva, baixo peso sobre terças/estrutura, aditivo retardante à chama Classe F e alta competitividade de custo versus PU/PIR. [VALIDAR ANTES DE APLICAR: densidade padrão fornecida às perfiladoras.]',
    explanation:
      'Para o fabricante de telha, precisão no perfil trapezoidal + regularidade de entrega + densidade certa definem velocidade na linha de colagem e menos refugo.',
  },
  {
    id: 'rec_isobaldrame',
    block: 'recortados',
    order: 15,
    topicTag: 'Recortados · IsoBaldrame',
    title: 'IsoBaldrame®: função na fundação, vantagem frente à madeira e especificação',
    prompt:
      'Qual explicação técnica descreve corretamente o IsoBaldrame® e por que construtoras substituem a caixaria convencional de madeira por esse sistema?',
    type: 'mcq',
    needsValidation: true,
    validationNote:
      '[VALIDAR ANTES DE APLICAR] Confirmar densidades ofertadas no IsoBaldrame (referência pública ~15 kg/m³ ou conforme sobrecarga estrutural do projeto).',
    sourceReference: 'Catálogo técnico Thermo-Iso · IsoBaldrame® (fôrmas perdidas U/J para vigas baldrame e radier)',
    options: [
      {
        id: 'A',
        text: 'São fôrmas perdidas em EPS (modelos em U e J) para vigas baldrame e bordas de radier que eliminam caixaria e desforma de madeira, contendo umidade do solo e agilizando a obra.',
      },
      {
        id: 'B',
        text: 'São fôrmas reutilizáveis em EPS de baixa densidade que devem ser obrigatoriamente retiradas após a concretagem para reutilização em até dez obras consecutivas.',
      },
      {
        id: 'C',
        text: 'Substituem a armadura de aço longitudinal das vigas baldrame em residências térreas, dispensando cálculo estrutural e impermeabilização do radier superior.',
      },
      {
        id: 'D',
        text: 'São canaletas de concreto celular usadas exclusivamente para drenagem pluvial superficial ao redor de muros de divisa, sem contato com vigas de fundação.',
      },
    ],
    correctOptionId: 'A',
    expectedAnswer:
      'Alternativa A — Fôrmas perdidas em EPS de média/alta densidade (~15 kg/m³ ou conforme carga estrutural do projeto) em formatos U e J para vigas baldrame e radier: eliminam compra/carpintaria/desforma de madeira, contêm umidade e frio do solo, dispensam impermeabilização adicional nas faces cobertas pelo EPS e aceleram o cronograma de fundação. [VALIDAR ANTES DE APLICAR: faixa de densidade padrão em estoque.]',
    explanation:
      'O nome já entrega o conceito de fôrma perdida para baldrame — o ganho real está em eliminar madeira, mão de obra de carpintaria, desforma e perda de tempo na fundação.',
  },
  {
    id: 'rec_geosolution',
    block: 'recortados',
    order: 16,
    topicTag: 'Recortados · GeoSolution (Geofoam)',
    title: 'GeoSolution®: aplicação geotécnica, densidade e diferencial de carga',
    prompt:
      'Quando identificar uma oportunidade de GeoSolution® (Geofoam) e qual dado técnico sustenta a especificação junto a engenheiros geotécnicos e obras de infraestrutura?',
    type: 'mcq',
    needsValidation: false,
    sourceReference: 'Catálogo técnico Thermo-Iso · GeoSolution® (Geofoam NBR 11752 até 40 kg/m³)',
    options: [
      {
        id: 'A',
        text: 'Blocos de EPS de alta/altíssima densidade (até ~40 kg/m³) para aterros sobre solos moles, contenções e pisos pesados, pesando cerca de 2% de um solo padrão para aliviar empuxo.',
      },
      {
        id: 'B',
        text: 'Placas finas de EPS Tipo 1F de 10 kg/m³ aplicadas sob rodovias para drenar lençol freático por capilaridade aberta, substituindo completamente camadas de brita e asfalto.',
      },
      {
        id: 'C',
        text: 'Sistema residencial de parede portante leve para sobrados de até dois pavimentos, com peso equivalente a cinquenta por cento do solo compactado tradicional.',
      },
      {
        id: 'D',
        text: 'Blocos de EPS reciclado moído misturado ao concreto magro de fundação para aumentar a densidade do aterro e elevar a pressão lateral contra muros de arrimo.',
      },
    ],
    correctOptionId: 'A',
    expectedAnswer:
      'Alternativa A — Blocos de EPS de alta/altíssima densidade (conforme ABNT NBR 11752, chegando a até 40 kg/m³ conforme projeto) para aterros leves sobre solos moles, encontro de pontes, contenções em muros de arrimo, rodovias/ferrovias e regularização de grandes pisos, com cerca de 2% do peso do solo convencional, reduzindo drástica e previsivelmente empuxos e recalques.',
    explanation:
      'GeoSolution® resolve problemas reais de solo mole e empuxo horizontal em obras de infraestrutura, galpões logísticos e grandes empreendimentos.',
  },
  {
    id: 'rec_diagnostico_7_linhas',
    block: 'recortados',
    order: 17,
    topicTag: 'Recortados · Aplicação, objeções e plano comercial nas 7 linhas',
    title: 'Diagnóstico comercial de Recortados: cliente típico, objeção, diferencial e ação imediata',
    prompt:
      'Para as 7 linhas de Bataguaçu (Lajota, Placa de EPS, Placa Especial, Colchão, Núcleo de Telha, IsoBaldrame e GeoSolution): resuma qual linha tem maior potencial não explorado na sua região, qual é a objeção mais dura que enfrenta frente ao concorrente/substituto e cite 1 cliente concreto para atacar agora (nome do cliente, comprador/decisor, volume mensal estimado, prazo e próximo passo datado).',
    type: 'open_rubric',
    needsValidation: false,
    sourceReference: 'Catálogo técnico Thermo-Iso · Régua comercial mensurável 5 pontos',
    expectedAnswer:
      'Análise clara apontando linha subexplorada de Bataguaçu, objeção real (ex.: preço por m³/kg, frete, troca de fornecedor ou desconhecimento de IsoBaldrame/Placa Especial), diferencial usado para vencer e 1 oportunidade nomeada com cliente, decisor, volume numérico, prazo e data de próximo passo.',
    explanation:
      'Conecta o portfólio completo de Bataguaçu à execução comercial no território do vendedor.',
    rubricCriteria: ['nome', 'decisor', 'numero', 'prazo', 'proximoPasso'],
    openPlaceholder:
      'Ex.: Linha subexplorada: Núcleo de Telha e IsoBaldrame. Objeção: cliente acha frete de Bataguaçu caro frente a cortador local. Cliente alvo: Perfiladora Sul Telhas · Comprador João Pedro · 18.000 m²/mês de núcleo · proposta até 20/05 · Próximo passo: enviar cotação fechada FOB/CIF + amostra do corte em 13/05.',
  },

  // =========================================================================
  // BLOCO 3 — MERCADO E CARTEIRA (50%) — TODAS MENSURÁVEIS
  // =========================================================================
  {
    id: 'mer_top3_clientes',
    block: 'mercado',
    order: 18,
    topicTag: 'Mercado · Top 3 maiores clientes da região',
    title: 'Quais são os 3 maiores clientes da sua região e quem fornece hoje?',
    prompt:
      'Liste os três maiores clientes potenciais ou ativos da sua região. Preencha todos os campos de cada cliente com precisão (nome, cidade, comprador/engenheiro/decisor, volume potencial mensal, fornecedor atual, status e próximo passo datado).',
    type: 'structured_market',
    needsValidation: false,
    sourceReference: 'Gestão de carteira Thermo-Iso · Régua 5 pontos',
    expectedAnswer:
      '3 maiores clientes identificados com empresa, cidade, nome do comprador/engenheiro/decisor, volume potencial numérico, identificação clara do fornecedor atual (Thermo-Iso, Concorrente ou Não compra), status real e próximo passo com data definida.',
    explanation:
      'A régua exige que os 3 maiores players da região estejam mapeados com nome de decisor, número de potencial e próximo passo datado.',
    rubricCriteria: ['nome', 'decisor', 'numero', 'prazo', 'proximoPasso'],
    repeatGroup: {
      minRows: 3,
      maxRows: 3,
      rowLabel: 'Maior Cliente',
      fields: [
        { key: 'nome', label: 'Nome do cliente / empresa', placeholder: 'Ex.: Construtora Bandeirantes', type: 'text', rubricTag: 'nome', required: true },
        { key: 'cidade', label: 'Cidade', placeholder: 'Ex.: Campo Grande', type: 'text', required: true },
        { key: 'decisor', label: 'Comprador / Engenheiro / Tomador de decisão', placeholder: 'Ex.: Eng. Roberto Lima (Suprimentos)', type: 'text', rubricTag: 'decisor', required: true },
        { key: 'volume', label: 'Volume potencial mensal (R$ ou m³/m²)', placeholder: 'Ex.: R$ 85.000/mês ou 120 m³', type: 'text', rubricTag: 'numero', required: true },
        {
          key: 'fornecedorAtual',
          label: 'De quem já compra hoje?',
          placeholder: 'Selecione',
          type: 'select',
          options: [
            'Já compra da Thermo-Iso',
            'Compra de concorrente',
            'Ainda não compra de ninguém',
          ],
          required: true,
        },
        { key: 'status', label: 'Status atual da conta', placeholder: 'Ex.: Cotação aberta / Cliente ativo parcial / Prospecção', type: 'text', rubricTag: 'prazo', required: true },
        { key: 'proximoPassoData', label: 'Próximo passo + data prevista', placeholder: 'Ex.: Reunião presencial para fechar tabela em 18/05', type: 'text', rubricTag: 'proximoPasso', required: true },
      ],
    },
  },
  {
    id: 'mer_carteira_budget',
    block: 'mercado',
    order: 19,
    topicTag: 'Mercado · Carteira estratégica para atingir budget',
    title: 'Clientes estratégicos para compor sua carteira e bater o budget/metas',
    prompt:
      'Quais clientes você julga essenciais para compor sua carteira e atingir o budget e suas metas pessoais e da empresa? Liste de 2 a 4 contas estratégicas com potencial numérico, decisor, fornecedor atual, status e próximo passo datado.',
    type: 'structured_market',
    needsValidation: false,
    sourceReference: 'Gestão de carteira Thermo-Iso · Régua 5 pontos',
    expectedAnswer:
      'Lista objetiva de contas-chave com potencial em R$/volume, decisor nomeado, fornecedor atual identificado, prazo/status e próximo passo com data.',
    explanation:
      'Testa se o vendedor sabe de onde virá a matemática do seu budget mensal/anual em contas reais.',
    rubricCriteria: ['nome', 'decisor', 'numero', 'prazo', 'proximoPasso'],
    repeatGroup: {
      minRows: 2,
      maxRows: 4,
      rowLabel: 'Conta para Budget',
      fields: [
        { key: 'nome', label: 'Nome do cliente', placeholder: 'Ex.: Pré-Moldados Oeste', type: 'text', rubricTag: 'nome', required: true },
        { key: 'potencial', label: 'Potencial mensal (R$ / volume)', placeholder: 'Ex.: R$ 45.000/mês (lajota + placa)', type: 'text', rubricTag: 'numero', required: true },
        { key: 'decisor', label: 'Comprador / Tomador de decisão', placeholder: 'Ex.: Ana Paula (Compras)', type: 'text', rubricTag: 'decisor', required: true },
        {
          key: 'fornecedorAtual',
          label: 'Fornecedor atual',
          placeholder: 'Selecione',
          type: 'select',
          options: [
            'Já compra da Thermo-Iso',
            'Compra de concorrente',
            'Ainda não compra de ninguém',
          ],
          required: true,
        },
        { key: 'status', label: 'Status e prazo para conversão', placeholder: 'Ex.: Em negociação · fechar até 30/05', type: 'text', rubricTag: 'prazo', required: true },
        { key: 'proximoPassoData', label: 'Próximo passo datado', placeholder: 'Ex.: Enviar proposta revisada dia 14/05', type: 'text', rubricTag: 'proximoPasso', required: true },
      ],
    },
  },
  {
    id: 'mer_cobertura_segmentos',
    block: 'mercado',
    order: 20,
    topicTag: 'Mercado · Cobertura de Lajeiros, Telhas e Colchões',
    title: 'Cobertura regional: lajeiros, fabricantes de telha e fabricantes de colchões',
    prompt:
      'Todos os lajeiros, todos os fabricantes de telha e todos os fabricantes de colchões da sua região já foram visitados? Liste os principais players por categoria com o status exato. Para quem comprava e parou ou já visitou e não compra, informe obrigatoriamente o motivo real e o plano de retomada datado.',
    type: 'structured_market',
    needsValidation: false,
    sourceReference: 'Cobertura territorial Bataguaçu · Lajeiros, Telhas e Colchões',
    expectedAnswer:
      'Mapeamento completo das 3 categorias (Lajeiros, Fabricantes de Telha, Fabricantes de Colchões) com nomes reais, status de cobertura e plano de retomada com motivo, ação e data para contas perdidas/não convertidas.',
    explanation:
      'Avalia domínio territorial real sobre os 3 principais públicos compradores de recortados de Bataguaçu.',
    rubricCriteria: ['nome', 'decisor', 'numero', 'prazo', 'proximoPasso'],
    repeatGroup: {
      minRows: 3,
      maxRows: 6,
      rowLabel: 'Player Regional',
      fields: [
        {
          key: 'categoria',
          label: 'Categoria',
          placeholder: 'Selecione',
          type: 'select',
          options: ['Lajeiro', 'Fabricante de Telha', 'Fabricante de Colchões'],
          required: true,
        },
        { key: 'nome', label: 'Nome da empresa e cidade', placeholder: 'Ex.: Lajes Paraná (Maringá)', type: 'text', rubricTag: 'nome', required: true },
        { key: 'decisor', label: 'Contato / Decisor e potencial (m³/mês)', placeholder: 'Ex.: Sr. Carlos · ~60 m³/mês', type: 'text', rubricTag: 'decisor', required: true },
        {
          key: 'statusCobertura',
          label: 'Status de cobertura',
          placeholder: 'Selecione',
          type: 'select',
          options: [
            'Compra hoje',
            'Já visitei e não compra',
            'Conheço e nunca visitei',
            'Não sei quem é',
            'Comprava e parou',
          ],
          required: true,
        },
        { key: 'motivoERetomada', label: 'Se parou ou não compra: motivo + plano de retomada com data', placeholder: 'Ex.: Parou por frete em 2025 · Retomar dia 16/05 com carga fechada e preço alvo', type: 'text', rubricTag: 'proximoPasso', required: true },
      ],
    },
  },
  {
    id: 'mer_baixa_tabela',
    block: 'mercado',
    order: 21,
    topicTag: 'Mercado · Teste de reação comercial ("Se eu baixar a tabela hoje...")',
    title: 'Se eu baixar a tabela de preço hoje, para quem você oferece primeiro para fechar pedido?',
    prompt:
      'Esta pergunta testa se você sabe exatamente onde há pedido quente na mão. Informe o primeiro cliente para quem você ligaria hoje se houvesse redução de tabela, com decisor, produto, volume numérico e prazo de fechamento.',
    type: 'structured_market',
    needsValidation: false,
    sourceReference: 'Prontidão de conversão imediata · Régua 5 pontos',
    expectedAnswer:
      'Cliente específico com comprador/decisor nomeado, produto definido (ex.: Lajota / Núcleo de Telha / Moldura), volume exato em unidades/m³/R$, prazo curto de fechamento e ação imediata datada.',
    explanation:
      'Vendedor preparado sabe na hora qual conta está travada por margem/preço e converte em pedido no mesmo dia.',
    rubricCriteria: ['nome', 'decisor', 'numero', 'prazo', 'proximoPasso'],
    structuredFields: [
      { key: 'clienteNome', label: 'Nome do cliente / empresa', placeholder: 'Ex.: Telhas Brasil Ltda', type: 'text', rubricTag: 'nome', required: true },
      { key: 'decisorNome', label: 'Nome do decisor / comprador', placeholder: 'Ex.: Marcos Oliveira (Gerente de Compras)', type: 'text', rubricTag: 'decisor', required: true },
      { key: 'produto', label: 'Produto / linha para oferecer', placeholder: 'Ex.: Núcleo de Telha 30mm / Lajota H8', type: 'text', required: true },
      { key: 'volumeNumero', label: 'Volume e valor estimado do pedido', placeholder: 'Ex.: 4.500 m² · R$ 38.000', type: 'text', rubricTag: 'numero', required: true },
      { key: 'prazoFechamento', label: 'Prazo real de fechamento', placeholder: 'Ex.: Em 48 horas (até sexta 15/05)', type: 'text', rubricTag: 'prazo', required: true },
      { key: 'acaoImediata', label: 'Próximo passo imediato e motivo de fechar agora', placeholder: 'Ex.: Ligar hoje às 14h com nova tabela e fechar carga para entrega dia 19/05', type: 'textarea', rubricTag: 'proximoPasso', required: true },
    ],
  },
  {
    id: 'mer_agenda_diretor',
    block: 'mercado',
    order: 22,
    topicTag: 'Mercado · Relacionamento e agenda para o Diretor amanhã',
    title: 'Se o diretor visitar sua região amanhã, quais agendas você consegue marcar?',
    prompt:
      'Esta pergunta testa o nível de relacionamento construído com grandes construtoras e players relevantes. Informe de 1 a 3 agendas concretas falando com comprador, engenheiro de obra ou tomador de decisão.',
    type: 'structured_market',
    needsValidation: false,
    sourceReference: 'Relacionamento com grandes contas · Régua 5 pontos',
    expectedAnswer:
      'Agendas concretas com grandes construtoras/indústrias, indicando empresa, nome completo e cargo do decisor, data/hora possível, potencial numérico da conta e abertura comercial gerada pela visita da diretoria.',
    explanation:
      'Quem tem relacionamento real consegue colocar o diretor na mesa com comprador, engenheiro ou sócio; quem só tira pedido de balcão não consegue agenda.',
    rubricCriteria: ['nome', 'decisor', 'numero', 'prazo', 'proximoPasso'],
    repeatGroup: {
      minRows: 1,
      maxRows: 3,
      rowLabel: 'Agenda Diretoria',
      fields: [
        { key: 'empresa', label: 'Nome da construtora / grande player', placeholder: 'Ex.: Construtora Vetor', type: 'text', rubricTag: 'nome', required: true },
        { key: 'pessoaCargo', label: 'Nome da pessoa + cargo', placeholder: 'Ex.: Eng. Henrique Costa — Diretor de Obras', type: 'text', rubricTag: 'decisor', required: true },
        { key: 'dataHora', label: 'Data / hora possível para visita', placeholder: 'Ex.: Amanhã 14:30 no escritório central', type: 'text', rubricTag: 'proximoPasso', required: true },
        { key: 'potencialAbertura', label: 'Potencial (R$/m²) e abertura comercial que cria', placeholder: 'Ex.: Obra 3 torres (Monopainel + Shaft · R$ 420 mil) — homologação de fornecedor', type: 'text', rubricTag: 'numero', required: true },
      ],
    },
  },
  {
    id: 'mer_concorrencia_30_60_90',
    block: 'mercado',
    order: 23,
    topicTag: 'Mercado · Concorrência por linha e plano 30/60/90 dias',
    title: 'Concorrentes por linha, perdas por preço/relacionamento e plano 30/60/90 dias',
    prompt:
      'Mapeie seus principais concorrentes em Construtivos e Recortados, onde perde por preço (com diferença % ou R$), onde perde por relacionamento/entrega e o plano concreto para os próximos 30, 60 e 90 dias.',
    type: 'structured_market',
    needsValidation: false,
    sourceReference: 'Inteligência competitiva regional · Régua 5 pontos',
    expectedAnswer:
      'Identificação nominal dos concorrentes por linha, quantificação real de gap de preço/frete, reconhecimento honesto de lacunas de relacionamento e metas datadas/mensuráveis em 30, 60 e 90 dias.',
    explanation:
      'Evita respostas vagas como "perco porque o concorrente é mais barato" — exige saber quem, em qual linha, por quantos % e qual a reação em 30/60/90 dias.',
    rubricCriteria: ['nome', 'decisor', 'numero', 'prazo', 'proximoPasso'],
    structuredFields: [
      { key: 'concorrentesPorLinha', label: 'Principais concorrentes (Construtivos e Recortados)', placeholder: 'Ex.: Construtivos: Marca X e Y · Recortados: Empresa Z (lajota/placa)', type: 'textarea', rubricTag: 'nome', required: true },
      { key: 'perdaPreco', label: 'Onde perde por preço? (linha, cliente/decisor e % de diferença)', placeholder: 'Ex.: Lajota em Araçatuba para Lajes Alfa (Comprador Pedro) — 8% acima por frete', type: 'textarea', rubricTag: 'numero', required: true },
      { key: 'perdaRelacionamento', label: 'Onde perde por relacionamento ou prazo de entrega?', placeholder: 'Ex.: Falta visita recorrente em 4 construtoras de médio porte; concorrente visita semanalmente', type: 'textarea', rubricTag: 'decisor', required: true },
      { key: 'plano30', label: 'Plano próximos 30 dias (meta numérica e prazo)', placeholder: 'Ex.: Visitar 100% dos 8 lajeiros cadastrados e reativar 2 contas até dia 30', type: 'text', rubricTag: 'prazo', required: true },
      { key: 'plano60', label: 'Plano próximos 60 dias (meta numérica e prazo)', placeholder: 'Ex.: Homologar Shaft/Moldura em 3 construtoras com amostra física até dia 60', type: 'text', rubricTag: 'proximoPasso', required: true },
      { key: 'plano90', label: 'Plano próximos 90 dias (meta numérica e prazo)', placeholder: 'Ex.: Atingir R$ 180 mil/mês recorrentes com 12 clientes ativos até dia 90', type: 'text', rubricTag: 'numero', required: true },
    ],
  },
  {
    id: 'mer_rotina_numeros',
    block: 'mercado',
    order: 24,
    topicTag: 'Mercado · Rotina comercial em números',
    title: 'Rotina em números: visitas/semana, propostas abertas, carteira e budget da região',
    prompt:
      'Informe os números reais da sua operação semanal e mensal. Os números serão comparados ao histórico comercial e à meta da diretoria.',
    type: 'structured_market',
    needsValidation: false,
    sourceReference: 'Indicadores operacionais de campo · Régua numérica',
    expectedAnswer:
      'Todos os 6 indicadores preenchidos com valores numéricos realistas e coerentes, mais plano imediato datado com cliente principal para cobrir a lacuna até o budget.',
    explanation:
      'Sem volume consistente de visitas e propostas abertas, não há previsibilidade para atingir metas audaciosas.',
    rubricCriteria: ['nome', 'decisor', 'numero', 'prazo', 'proximoPasso'],
    structuredFields: [
      { key: 'visitasSemana', label: 'Visitas presenciais por semana (média)', placeholder: 'Ex.: 12', type: 'number', rubricTag: 'numero', required: true },
      { key: 'propostasAbertasQtd', label: 'Propostas abertas hoje (quantidade)', placeholder: 'Ex.: 9', type: 'number', rubricTag: 'numero', required: true },
      { key: 'propostasAbertasValor', label: 'Valor total em propostas abertas (R$)', placeholder: 'Ex.: 145000', type: 'number', rubricTag: 'numero', required: true },
      { key: 'clientesAtivos', label: 'Clientes ativos comprando no trimestre', placeholder: 'Ex.: 14', type: 'number', rubricTag: 'numero', required: true },
      { key: 'clientesParados', label: 'Clientes parados (> 60 dias sem pedido)', placeholder: 'Ex.: 11', type: 'number', rubricTag: 'numero', required: true },
      { key: 'budgetRegiao', label: 'Meta / Budget mensal da sua região (R$)', placeholder: 'Ex.: 220000', type: 'number', rubricTag: 'numero', required: true },
      { key: 'focoFechamento', label: 'Principal proposta aberta (Cliente, decisor, prazo e data de cobrança)', placeholder: 'Ex.: Construtora Sul · Eng. Lucas · R$ 55 mil · fechar até 22/05 · cobrar dia 15/05', type: 'textarea', rubricTag: 'proximoPasso', required: true },
    ],
  },
];
