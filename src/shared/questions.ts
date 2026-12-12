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
    title: 'Bloco 2 · Recortados de Bataguassu',
    subtitle: 'Lajota, Placa de EPS, Placa Especial, Colchão, Núcleo de Telha, IsoBaldrame e GeoSolution',
    weight: 0.25,
    weightLabel: '25%',
  },
  mercado: {
    id: 'mercado',
    title: 'Bloco 3 · Mercado e Carteira',
    subtitle: 'Domínio regional, cobertura, decisores, concorrência e rotina comercial',
    weight: 0.5,
    weightLabel: '50%',
  },
};

export const RUBRIC_LABELS: Record<RubricCriterionKey, string> = {
  nome: 'Nome do cliente / empresa',
  decisor: 'Nome + cargo do decisor',
  numero: 'Volume / número com unidade',
  prazo: 'Prazo com data concreta',
  proximoPasso: 'Próximo passo objetivo',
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
      'Ao especificar molduras externas de fachada na linha Thermo-Iso, qual classificação técnica conforme a ABNT NBR 11752 garante estabilidade no corte, resistência no manuseio e desempenho do revestimento?',
    type: 'mcq',
    needsValidation: true,
    validationNote:
      'Confirmar na ficha técnica interna da fábrica Thermo-Iso a faixa exata em kg/m³ adotada para molduras (referência normativa a partir de Tipo 3F com classe F).',
    sourceReference: 'Catálogo técnico Thermo-Iso · Molduras em EPS / ABNT NBR 11752',
    options: [
      {
        id: 'A',
        text: 'Núcleo em EPS de baixa densidade Tipo 1F com massa leve, selecionado para reduzir peso na cola sem exigir resistência mecânica durante o transporte e a instalação em fachada.',
      },
      {
        id: 'B',
        text: 'Núcleo em EPS extrudado de célula aberta com baixa densidade, utilizado para facilitar a absorção direta de argamassa cimentícia comum e acelerar a secagem nas quinas da obra.',
      },
      {
        id: 'C',
        text: 'Núcleo em EPS de média a alta densidade conforme NBR 11752 (a partir de Tipo 3F, classe retardante à chama F), assegurando firmeza dimensional ao corte e ao revestimento.',
      },
      {
        id: 'D',
        text: 'Núcleo em EPS de média densidade Tipo 2F sem aditivo retardante à chama, especificado porque a camada externa de argamassa elimina qualquer exigência normativa de classe F.',
      },
    ],
    correctOptionId: 'C',
    expectedAnswer:
      'Alternativa C — Núcleo em EPS de média a alta densidade conforme NBR 11752 (a partir de Tipo 3F e classe retardante à chama F), garantindo estabilidade ao corte, manuseio e acabamento externo.',
    explanation:
      'Molduras externas sofrem transporte, içamento, colagem e variação térmica de fachada; núcleo leve Tipo 1F ou sem aditivo Classe F compromete resistência mecânica e conformidade normativa.',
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
    sourceReference: 'Catálogo técnico Thermo-Iso · Molduras em EPS com resina elastomérica e fixação AC III',
    options: [
      {
        id: 'A',
        text: 'A moldura Thermo-Iso dispensa totalmente argamassa colante AC III na fixação em obra, sendo aplicada apenas com massa corrida acrílica convencional diretamente sobre o reboco curado.',
      },
      {
        id: 'B',
        text: 'O revestimento cimentício rígido aplicado por jateamento na fábrica possui espessura elevada, impedindo que o perfil acompanhe qualquer movimentação térmica da fachada externa.',
      },
      {
        id: 'C',
        text: 'Cada peça recebe alma metálica galvanizada colada no interior do EPS durante a usinagem, eliminando qualquer fixação com argamassa colante mesmo em beirais externos extensos.',
      },
      {
        id: 'D',
        text: 'A moldura utiliza núcleo resistente protegido com resina elastomérica flexível, absorvendo dilatações térmicas da fachada sem gerar trincas nem ressecamento do acabamento.',
      },
    ],
    correctOptionId: 'D',
    expectedAnswer:
      'Alternativa D — Núcleo em EPS resistente revestido com resina elastomérica flexível (fixação em obra recomendada com argamassa colante AC III), evitando trincas e esfarelamento comuns no jato rígido sobre 1F.',
    explanation:
      'O jato simples de argamassa sobre EPS 1F fica rígido e tende a fissurar com a dilatação da fachada, enquanto a resina elastomérica da Thermo-Iso mantém flexibilidade e durabilidade.',
  },
  {
    id: 'const_moldura_pratica',
    block: 'construtivos',
    order: 3,
    topicTag: 'Molduras · Diferencial comercial, objeções e histórico',
    title: 'Moldura na prática: diferencial Thermo-Iso, objeções e plano comercial',
    prompt:
      'Explique com seus números de campo: (1) qual é o diferencial comercial da Thermo-Iso na hora de ofertar moldura; (2) quais objeções você mais ouve dos clientes; (3) se já vendeu moldura, por que não vendeu mais — ou se nunca vendeu, por que ainda não vendeu. Cite 1 cliente/obra alvo real com nome e cargo do decisor, volume estimado com unidade, prazo com data e próximo passo datado.',
    type: 'open_rubric',
    needsValidation: false,
    sourceReference: 'Catálogo técnico Thermo-Iso · Critério comercial mensurável (régua 5 pontos)',
    expectedAnswer:
      'Resposta mensurável contendo: diferencial real (resina elastomérica sem trincas, precisão de corte e fixação AC III), diagnóstico honesto de objeções, nome da empresa/cliente, nome + cargo do decisor, volume numérico com unidade, prazo com data e próximo passo datado.',
    explanation:
      'Na régua comercial, é obrigatório conectar o diferencial técnico a uma objeção real e a um cliente nomeado com decisor, volume com unidade, prazo datado e data de retorno.',
    rubricCriteria: ['nome', 'decisor', 'numero', 'prazo', 'proximoPasso'],
    openPlaceholder:
      'Responda de forma objetiva com diferencial, objeções, cliente real da sua região, decisor, volume e próximo passo.',
  },
  {
    id: 'const_shaft_densidade',
    block: 'construtivos',
    order: 4,
    topicTag: 'Shaft · Densidade e composição do painel',
    title: 'Fechamento de Shafts: composição do sistema e densidade aplicada',
    prompt:
      'No sistema de fechamento de shafts em EPS da Thermo-Iso, qual descrição técnica representa corretamente a estrutura e a especificação do painel fornecido para a obra?',
    type: 'mcq',
    needsValidation: true,
    validationNote:
      'Confirmar a densidade nominal em kg/m³ e as espessuras padrão praticadas na tabela comercial de Fechamento de Shafts Thermo-Iso.',
    sourceReference: 'Catálogo técnico Thermo-Iso · Fechamento de Shafts (painel EPS alta densidade + microtela + argamassa flexível)',
    options: [
      {
        id: 'A',
        text: 'Painel em EPS de alta densidade revestido em fábrica com microtela de nylon e argamassa cimentícia flexível, entregue sob medida para colagem e acabamento rápido na prumada.',
      },
      {
        id: 'B',
        text: 'Painel em EPS estrutural com telas galvanizadas eletrossoldadas duplas e conectores diagonais de aço, exigindo projeção mecânica de três centímetros de argamassa por face.',
      },
      {
        id: 'C',
        text: 'Chapa de EPS de baixa densidade fornecida sem revestimento cimentício superficial, fixada com parafusos diretamente sobre montantes metálicos convencionais de drywall RU.',
      },
      {
        id: 'D',
        text: 'Bloco maciço de poliuretano rígido encamisado em gesso acartonado hidrofugado, exigindo chapisco e reboco tradicional de vinte milímetros após a montagem nos pavimentos.',
      },
    ],
    correctOptionId: 'A',
    expectedAnswer:
      'Alternativa A — Painel em EPS de alta densidade com revestimento externo em microtela de nylon e argamassa cimentícia flexível, fornecido sob medida para a prumada.',
    explanation:
      'A alternativa B descreve o Monopainel (telas eletrossoldadas duplas com ~3 cm de argamassa por face), enquanto o Fechamento de Shafts utiliza núcleo de alta densidade revestido com microtela de nylon e argamassa flexível sob medida.',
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
        text: 'Exige etapas de chapisco, emboço e espera de cura de sete dias na prumada antes do revestimento cerâmico, mantendo ritmo de execução equivalente ao da alvenaria tradicional.',
      },
      {
        id: 'B',
        text: 'Chega pronto para colagem com altíssima produtividade diária, resiste melhor à umidade que o gesso RU e permite recorte cirúrgico pontual para manutenção com refechamento limpo.',
      },
      {
        id: 'C',
        text: 'Em caso de vazamento hidráulico dentro da prumada, o painel em EPS absorve água por capilaridade como o gesso acartonado, exigindo substituição integral da parede do shaft.',
      },
      {
        id: 'D',
        text: 'Possui execução limitada a duas prumadas por dia por equipe e só recebe revestimento cerâmico mediante parafusamento prévio de chapa de drywall sobre a argamassa flexível.',
      },
    ],
    correctOptionId: 'B',
    expectedAnswer:
      'Alternativa B — Alta produtividade de execução na colagem, resistência superior à umidade em áreas molhadas frente ao gesso e possibilidade de recorte pontual para manutenção hidráulica com refechamento rápido e limpo.',
    explanation:
      'Em obras verticais, o engenheiro busca evitar infiltração no drywall em áreas molhadas e evitar demolição de alvenaria em manutenções futuras; o shaft em EPS resolve ambos.',
  },
  {
    id: 'const_shaft_pratica',
    block: 'construtivos',
    order: 6,
    topicTag: 'Shaft · Objeções e histórico de venda',
    title: 'Shaft na carteira: objeções de obra e diagnóstico de conversão',
    prompt:
      'Sobre Fechamento de Shafts na sua região: quais objeções você ouve das construtoras? Se já vendeu shaft, por que não vendeu em mais obras? Se ainda não vendeu, por que não vendeu até hoje? Indique 1 construtora/obra com nome e cargo do decisor, quantidade estimada de shafts, prazo com data e próximo passo datado.',
    type: 'open_rubric',
    needsValidation: false,
    sourceReference: 'Catálogo técnico Thermo-Iso · Critério comercial mensurável (régua 5 pontos)',
    expectedAnswer:
      'Diagnóstico real de objeções (custo unitário vs produtividade total, mão de obra de drywall, fixação/cerâmica), histórico honesto e 1 oportunidade nomeada com empresa, nome + cargo do decisor, quantidade de shafts, prazo com data e próximo passo datado.',
    explanation:
      'Avalia se o vendedor sabe converter produtividade de canteiro e redução de retrabalho em oportunidade concreta com engenheiros e compradores.',
    rubricCriteria: ['nome', 'decisor', 'numero', 'prazo', 'proximoPasso'],
    openPlaceholder:
      'Responda com as objeções encontradas na região, histórico de vendas e uma oportunidade real com decisor e próximo passo.',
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
        text: 'Núcleo de EPS (~40 kg/m³) sem telas metálicas estruturais, revestido com gesso acartonado em ambas as faces, reduzindo até 10% do prazo e mantendo o mesmo peso da alvenaria.',
      },
      {
        id: 'B',
        text: 'Núcleo de EPS (~12 kg/m³, classe F) com argamassa estrutural de 8 cm por face sem malha metálica, exigindo pilares e vigas convencionais de concreto a cada dois metros de vão.',
      },
      {
        id: 'C',
        text: 'Painel de EPS de alta densidade colado com adesivo PU sem revestimento argamassado, proporcionando 50% de redução de concreto na laje sem necessidade de conforto termoacústico.',
      },
      {
        id: 'D',
        text: 'Núcleo de EPS (~12 kg/m³, classe F) com telas galvanizadas eletrossoldadas, conectores diagonais e argamassa estrutural (~3 cm/face), reduzindo ~1/3 do prazo e ~30% do custo.',
      },
    ],
    correctOptionId: 'D',
    expectedAnswer:
      'Alternativa D — Núcleo em EPS (~12 kg/m³, classe F), telas galvanizadas eletrossoldadas com conectores diagonais e ~3 cm de argamassa estrutural por face; menor carga na fundação, entulho mínimo, conforto termoacústico, redução média de 1/3 no prazo e ~30% no custo global.',
    explanation:
      'Os parâmetros oficiais do Monopainel® são núcleo ~12 kg/m³ classe F, tela dupla eletrossoldada, ~3 cm de argamassa por face, redução média de 1/3 do prazo e ~30% no custo final.',
  },
  {
    id: 'const_monopainel_venda',
    block: 'construtivos',
    order: 8,
    topicTag: 'Monopainel · Abordagem de venda em obra',
    title: 'Monopainel na região: defesa contra alvenaria e oportunidade mapeada',
    prompt:
      'Como você convence um engenheiro ou investidor a trocar tijolo/bloco por Monopainel considerando peso, prazo, desperdício, conforto térmico/acústico e execução? Cite 1 projeto ou construtora real da sua região com nome e cargo do decisor, metragem estimada (m²), prazo com data e próximo passo datado.',
    type: 'open_rubric',
    needsValidation: false,
    sourceReference: 'monopainel.com.br · Critério comercial mensurável (régua 5 pontos)',
    expectedAnswer:
      'Argumento de custo global (alívio de fundação, ~1/3 menos prazo, ~30% menos custo final, zero entulho e conforto termoacústico) conectado a cliente real, nome + cargo do decisor, m², prazo datado e data de próximo passo.',
    explanation:
      'Mede se o vendedor defende custo global da obra (em vez de preço unitário do painel) com oportunidade ativa no território.',
    rubricCriteria: ['nome', 'decisor', 'numero', 'prazo', 'proximoPasso'],
    openPlaceholder:
      'Explique sua abordagem frente ao tijolo/bloco e cite um projeto ou construtora real da sua região.',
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
        text: 'Nosso EPS de construção recebe aditivo acrílico superficial na usinagem que torna o bloco nu totalmente incombustível e resistente a impactos diretos mesmo sem argamassa ou tela.',
      },
      {
        id: 'B',
        text: 'O material pode propagar chama em contato com faísca elétrica intensa, porém a densidade acima de 10 kg/m³ reduz o oxigênio interno do bloco e retarda o aquecimento da alvenaria.',
      },
      {
        id: 'C',
        text: 'O EPS técnico segue a ABNT NBR 11752 com aditivo retardante à chama (Classe F autoextinguível) e trabalha integrado a resinas, microtela ou argamassa armada com rigidez estrutural.',
      },
      {
        id: 'D',
        text: 'O produto fornecido pela Thermo-Iso não é poliestireno expandido convencional, mas uma espuma fenólica rígida certificada que suporta carga direta de laje sem armadura metálica.',
      },
    ],
    correctOptionId: 'C',
    expectedAnswer:
      'Alternativa C — O EPS para construção civil atende à ABNT NBR 11752 com aditivo retardante à chama (Classe F / autoextinguível, não propaga fogo) e trabalha protegido por sistemas de revestimento (resina elastomérica, microtela + argamassa ou tela armada), entregando alta rigidez mecânica.',
    explanation:
      'EPS não é "incombustível sem revestimento" nem "espuma fenólica"; sua segurança está na Classe F autoextinguível conforme NBR 11752 combinada ao sistema construtivo revestido.',
  },

  // =========================================================================
  // BLOCO 2 — RECORTADOS DE BATAGUASSU (25%)
  // =========================================================================
  {
    id: 'rec_lajota',
    block: 'recortados',
    order: 10,
    topicTag: 'Recortados · Lajota de EPS',
    title: 'Lajota de EPS (Lajes nervuradas): aplicação, ganho estrutural e objeção',
    prompt:
      'Sobre as lajotas (blocos) de EPS produzidas em Bataguassu para lajes nervuradas, qual afirmação traduz corretamente sua aplicação, principal vantagem frente à lajota cerâmica e quebra de objeção?',
    type: 'mcq',
    needsValidation: true,
    validationNote:
      'Confirmar a densidade padrão (ex.: Tipo 1F ou faixa específica) comercializada pela unidade de Bataguassu para lajotas.',
    sourceReference: 'Catálogo técnico Thermo-Iso · Lajotas de EPS para lajes nervuradas',
    options: [
      {
        id: 'A',
        text: 'Atua como enchimento leve em lajes nervuradas, reduzindo peso na fundação, quebras no transporte e consumo de concreto/aço, além de melhorar o conforto termoacústico do pavimento.',
      },
      {
        id: 'B',
        text: 'Atua como elemento estrutural portante da laje nervurada, substituindo parte do aço negativo das vigotas pré-moldadas e aumentando a rigidez à flexão apenas pelo peso do EPS.',
      },
      {
        id: 'C',
        text: 'É recomendada apenas para lajes protendidas de grandes vãos industriais acima de vinte metros, sendo contraindicada em residências comuns por gerar fissuras por retração térmica.',
      },
      {
        id: 'D',
        text: 'Substitui a lajota cerâmica mantendo o mesmo peso próprio por metro quadrado na estrutura, tendo como diferencial exclusivo a dispensa de chapisco ou forro na face inferior da laje.',
      },
    ],
    correctOptionId: 'A',
    expectedAnswer:
      'Alternativa A — Elemento de enchimento leve em lajes nervuradas, aliviando peso próprio e cargas na fundação, reduzindo concreto/aço, zerando quebras em transporte/obra e agregando isolamento termoacústico.',
    explanation:
      'A lajota de EPS é enchimento leve (quem suporta os esforços são as nervuras armadas de concreto), gerando economia estrutural real e eliminação de perdas por quebra.',
  },
  {
    id: 'rec_placa_eps',
    block: 'recortados',
    order: 11,
    topicTag: 'Recortados · Placa de EPS',
    title: 'Placa de EPS: aplicações técnicas, cliente típico e diferencial',
    prompt:
      'Na venda da linha de Placas de EPS recortadas em Bataguassu, qual conjunto descreve corretamente as aplicações reais e os argumentos técnicos frente a materiais convencionais?',
    type: 'mcq',
    needsValidation: true,
    validationNote:
      'Confirmar as densidades padrão de estoque e corte em Bataguassu (1F, 2F, 3F conforme aplicação térmica ou mecânica).',
    sourceReference: 'Catálogo técnico Thermo-Iso · Placas de EPS / ABNT NBR 11752',
    options: [
      {
        id: 'A',
        text: 'Indicada apenas para embalagens descartáveis e proteção leve de transporte, sendo contraindicada em pisos ou câmaras frigoríficas devido à elevada absorção capilar de umidade.',
      },
      {
        id: 'B',
        text: 'Especificada como chapa estrutural para substituir terças metálicas em coberturas industriais, suportando cargas pontuais de manutenção sem apoio contínuo de laje ou contrapiso.',
      },
      {
        id: 'C',
        text: 'Aplicada em juntas de dilatação, isolamento térmico de coberturas, pisos, câmaras frias e dutos contra condensação, oferecendo baixa absorção de água, leveza e classe retardante F.',
      },
      {
        id: 'D',
        text: 'Comercializada para isolamento de coberturas e juntas somente na densidade máxima de 40 kg/m³, visto que densidades menores perdem rapidamente a capacidade isolante sob calor.',
      },
    ],
    correctOptionId: 'C',
    expectedAnswer:
      'Alternativa C — Juntas de dilatação, isolamento térmico de coberturas, pisos, câmaras frigoríficas e dutos de ar-condicionado contra condensação, com baixa absorção de água, leveza e classe F retardante à chama.',
    explanation:
      'As placas variam em densidade conforme a carga e aplicação térmica do projeto — não se limitam a 40 kg/m³ nem a embalagens simples.',
  },
  {
    id: 'rec_placa_especial',
    block: 'recortados',
    order: 12,
    topicTag: 'Recortados · Placa Especial',
    title: 'Placa Especial (recorte sob medida): proposta de valor e cliente típico',
    prompt:
      'Quando ofertar Placa Especial de Bataguassu e qual é o diferencial decisivo dessa linha frente à compra de chapas padrão cortadas manualmente na obra ou na fábrica do cliente?',
    type: 'mcq',
    needsValidation: false,
    sourceReference: 'Catálogo técnico Thermo-Iso · Recortes técnicos especiais em EPS (fio quente / CNC)',
    options: [
      {
        id: 'A',
        text: 'Placas fornecidas obrigatoriamente em blocos brutos inteiros de quatro metros para que o cliente execute o corte manual no canteiro, eliminando setup industrial e ajuste dimensional.',
      },
      {
        id: 'B',
        text: 'Linha restrita a moldes injetados padronizados de formato retangular fixo, indicada apenas quando o projeto industrial do cliente pode ser alterado para caber nas medidas padrão.',
      },
      {
        id: 'C',
        text: 'Peças técnicas para fachadas residenciais de alto padrão que já saem pintadas em fábrica com tinta elastomérica pronta, dispensando desenho geométrico ou densidade definida.',
      },
      {
        id: 'D',
        text: 'Peças cortadas por fio quente e CNC conforme desenho técnico do cliente, entregando encaixe preciso, produtividade na linha de montagem e eliminação de sobras e retrabalho.',
      },
    ],
    correctOptionId: 'D',
    expectedAnswer:
      'Alternativa D — Peças técnicas personalizadas por corte CNC/fio quente conforme geometria e densidade do projeto, eliminando perdas de retalho, horas de corte manual no cliente e erros dimensionais.',
    explanation:
      'A Placa Especial converte perda de matéria-prima e mão de obra de recorte no cliente em peça pronta para encaixe imediato.',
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
      'Confirmar as densidades comerciais e medidas padrão ofertadas pela unidade de Bataguassu para a indústria colchoeira.',
    sourceReference: 'Catálogo técnico Thermo-Iso · Componentes em EPS para indústria colchoeira',
    options: [
      {
        id: 'A',
        text: 'Funciona como camada superior macia no tampo de conforto do colchão, substituindo espumas viscoelásticas e molas ensacadas sem exigir revestimento têxtil ou manta adicional.',
      },
      {
        id: 'B',
        text: 'Atua como base/núcleo estrutural leve com resistência controlada à compressão, livre de umidade, mofo e cupins, reduzindo peso logístico e custo frente à madeira ou espuma densa.',
      },
      {
        id: 'C',
        text: 'É aplicada somente em colchões hospitalares descartáveis de curto prazo, pois o núcleo em EPS perde mais de cinquenta por cento de espessura após trinta dias de carga estática leve.',
      },
      {
        id: 'D',
        text: 'Substitui o molejo de aço temperado entregando o mesmo retorno elástico do látex natural, exigindo fixação por adesivo de contato à base de solvente forte diretamente sobre o EPS.',
      },
    ],
    correctOptionId: 'B',
    expectedAnswer:
      'Alternativa B — Base/núcleo estrutural em colchões e boxes com resistência controlada à compressão, leveza logística, imunidade a cupins/umidade/fungos e economia frente à madeira ou espuma de alta densidade.',
    explanation:
      'O EPS na colchoaria entra como base estrutural resistente (nunca como camada macia de conforto nem colado com solventes que atacam poliestireno).',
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
      'Confirmar a densidade padrão (ex.: 1F ou 2F/3F sob especificação) fornecida às perfiladoras de telha da região.',
    sourceReference: 'Catálogo técnico Thermo-Iso · Núcleo de EPS para telhas termoacústicas',
    options: [
      {
        id: 'A',
        text: 'É entregue apenas em chapas lisas retangulares sem perfilamento trapezoidal, cabendo à perfiladora aquecer e prensar o bloco em chapa quente durante a etapa de colagem contínua.',
      },
      {
        id: 'B',
        text: 'Substitui ambas as telhas de aço galvalume em coberturas industriais, bastando aplicar pintura acrílica reflexiva diretamente sobre o EPS para garantir estanqueidade contra chuva.',
      },
      {
        id: 'C',
        text: 'Apresenta encaixe preciso no perfil trapezoidal da telha metálica, agregando isolamento termoacústico, baixo peso na cobertura, classe retardante F e custo menor que PIR/PU.',
      },
      {
        id: 'D',
        text: 'Tem como principal benefício frente à telha simples elevar o peso próprio do telhado em cerca de trinta por cento para reduzir vibrações causadas por ventos fortes em galpões.',
      },
    ],
    correctOptionId: 'C',
    expectedAnswer:
      'Alternativa C — Corte preciso no perfil trapezoidal da telha metálica, proporcionando conforto térmico, redução de ruído de chuva, leveza sobre a estrutura, classe F e competitividade frente ao PIR/PU.',
    explanation:
      'Para a perfiladora, precisão do encaixe trapezoidal, constância dimensional e competitividade de custo garantem velocidade na linha de colagem e menos refugo.',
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
      'Confirmar as densidades ofertadas no IsoBaldrame em Bataguassu conforme sobrecarga estrutural.',
    sourceReference: 'Catálogo técnico Thermo-Iso · IsoBaldrame® (fôrmas perdidas U/J)',
    options: [
      {
        id: 'A',
        text: 'São fôrmas reutilizáveis em EPS de baixa densidade que devem ser desformadas após a cura inicial do concreto para reaproveitamento obrigatório em até dez obras residenciais seguidas.',
      },
      {
        id: 'B',
        text: 'Substituem integralmente a armadura longitudinal de aço nas vigas baldrame em obras térreas, dispensando cálculo estrutural e impermeabilização na face superior do radier.',
      },
      {
        id: 'C',
        text: 'Consistem em canaletas de concreto celular leve aplicadas exclusivamente para drenagem superficial de águas pluviais em muros de divisa, sem contato estrutural com a fundação.',
      },
      {
        id: 'D',
        text: 'São fôrmas perdidas em EPS nos formatos U e J para vigas baldrame e radier que eliminam caixaria e desforma de madeira, isolam umidade do solo e aceleram a etapa de fundação.',
      },
    ],
    correctOptionId: 'D',
    expectedAnswer:
      'Alternativa D — Fôrmas perdidas em EPS em formatos U e J para vigas baldrame e radier: eliminam madeira, carpintaria e desforma, reduzem umidade ascendente do solo e aceleram o cronograma.',
    explanation:
      'Por serem fôrmas perdidas que permanecem incorporadas à fundação, eliminam compra e descarte de madeira, reduzem mão de obra de carpintaria e protegem contra umidade do solo.',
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
        text: 'Placas delgadas em EPS Tipo 1F de baixa densidade usadas sob rodovias para drenar lençol freático por capilaridade aberta, substituindo camadas convencionais de brita graduada.',
      },
      {
        id: 'B',
        text: 'Blocos de EPS de alta resistência (até ~40 kg/m³) para aterros sobre solos moles, contenções e grandes pisos, pesando cerca de 2% do solo comum para aliviar empuxos e recalques.',
      },
      {
        id: 'C',
        text: 'Painel residencial portante leve destinado a paredes de sobrados de até dois pavimentos, apresentando massa específica equivalente à metade do peso de um aterro compactado comum.',
      },
      {
        id: 'D',
        text: 'Blocos em EPS reciclado moído misturado ao concreto magro de fundação com o objetivo de elevar a massa do aterro e aumentar a pressão lateral contra cortinas e muros de arrimo.',
      },
    ],
    correctOptionId: 'B',
    expectedAnswer:
      'Alternativa B — Blocos de EPS de alta densidade (até ~40 kg/m³ conforme projeto e NBR 11752) para aterros leves sobre solos moles, encontros de ponte e contenções, pesando cerca de 2% do solo convencional e reduzindo recalques e empuxos.',
    explanation:
      'GeoSolution® (Geofoam) resolve problemas geotécnicos severos de recalque e empuxo horizontal com cerca de 2% do peso do solo tradicional.',
  },
  {
    id: 'rec_diagnostico_7_linhas',
    block: 'recortados',
    order: 17,
    topicTag: 'Recortados · Aplicação, objeções e plano comercial nas 7 linhas',
    title: 'Diagnóstico comercial de Recortados: cliente típico, objeção, diferencial e ação imediata',
    prompt:
      'Para as 7 linhas de Bataguassu (Lajota, Placa de EPS, Placa Especial, Colchão, Núcleo de Telha, IsoBaldrame e GeoSolution): resuma qual linha tem maior potencial não explorado na sua região, qual é a objeção mais dura frente ao concorrente e cite 1 cliente concreto para atacar agora (empresa, nome e cargo do decisor, volume mensal com unidade, prazo com data e próximo passo datado).',
    type: 'open_rubric',
    needsValidation: false,
    sourceReference: 'Catálogo técnico Thermo-Iso · Régua comercial mensurável 5 pontos',
    expectedAnswer:
      'Análise clara apontando linha subexplorada de Bataguassu, objeção real, diferencial técnico-comercial e 1 oportunidade nomeada com empresa, nome + cargo do decisor, volume numérico com unidade, prazo com data e próximo passo datado.',
    explanation:
      'Conecta o portfólio completo de Bataguassu à execução comercial mensurável no território do vendedor.',
    rubricCriteria: ['nome', 'decisor', 'numero', 'prazo', 'proximoPasso'],
    openPlaceholder:
      'Aponte qual linha de Bataguassu tem maior potencial na região, a principal objeção e um cliente real para abordar agora.',
  },

  // =========================================================================
  // BLOCO 3 — MERCADO E CARTEIRA (50%) — OBJETIVO E DIRETO
  // =========================================================================
  {
    id: 'mer_top3_clientes',
    block: 'mercado',
    order: 18,
    topicTag: 'Mercado · Top 3 maiores clientes da região',
    title: 'Quem são os 3 maiores clientes da sua região e de quem compram hoje?',
    prompt:
      'Informe o maior, o segundo maior e o terceiro maior cliente da sua região, o volume mensal em faturamento (R$) ou m³, quem é o decisor e de quem compram hoje: Isorecort, Thermo-Iso, concorrente ou ninguém.',
    type: 'structured_market',
    needsValidation: false,
    sourceReference: 'Gestão de carteira Thermo-Iso · Domínio dos 3 maiores clientes',
    expectedAnswer:
      '3 maiores clientes identificados com nome da empresa, nome e cargo do decisor, volume numérico mensal em R$ ou m³, fornecedor atual e próximo passo comercial.',
    explanation:
      'Avalia se o vendedor realmente conhece os três maiores compradores do território, seu porte mensal, quem decide e quem fornece hoje.',
    rubricCriteria: ['nome', 'decisor', 'numero', 'proximoPasso'],
    repeatGroup: {
      minRows: 3,
      maxRows: 3,
      rowLabel: 'Maior Cliente',
      fields: [
        {
          key: 'nome',
          label: 'Nome do cliente / empresa',
          placeholder: 'Nome da empresa',
          type: 'text',
          rubricTag: 'nome',
          required: true,
        },
        {
          key: 'decisor',
          label: 'Quem é o decisor (nome e cargo)',
          placeholder: 'Nome e cargo do decisor',
          type: 'text',
          rubricTag: 'decisor',
          required: true,
        },
        {
          key: 'volumeValor',
          label: 'Volume mensal (somente número)',
          placeholder: '0',
          type: 'number',
          rubricTag: 'numero',
          required: true,
        },
        {
          key: 'volumeUnidade',
          label: 'Unidade do volume',
          placeholder: 'Selecione a unidade',
          type: 'select',
          options: ['R$/mês', 'm³/mês'],
          required: true,
        },
        {
          key: 'fornecedorAtual',
          label: 'De quem compra hoje?',
          placeholder: 'Selecione o fornecedor atual',
          type: 'select',
          options: ['Isorecort', 'Thermo-Iso', 'Concorrente', 'Ninguém'],
          required: true,
        },
        {
          key: 'proximoPasso',
          label: 'Próximo passo',
          placeholder: 'Descreva a próxima ação comercial',
          type: 'text',
          rubricTag: 'proximoPasso',
          required: true,
        },
      ],
    },
  },
  {
    id: 'mer_carteira_budget',
    block: 'mercado',
    order: 19,
    topicTag: 'Mercado · Carteira estratégica para atingir budget',
    title: 'Quais clientes sustentam seu budget mensal e suas metas?',
    prompt:
      'Liste de 2 a 4 clientes essenciais para bater seu budget mensal, informando decisor, volume mensal em faturamento (R$) ou m³, fornecedor atual e próximo passo.',
    type: 'structured_market',
    needsValidation: false,
    sourceReference: 'Gestão de carteira Thermo-Iso · Composição de budget',
    expectedAnswer:
      'Lista de 2 a 4 contas-chave com nome da empresa, decisor e cargo, volume numérico mensal em R$ ou m³, fornecedor atual e próximo passo objetivo.',
    explanation:
      'Testa se o vendedor sabe de quais contas reais sairá o faturamento necessário para atingir a meta mensal.',
    rubricCriteria: ['nome', 'decisor', 'numero', 'proximoPasso'],
    repeatGroup: {
      minRows: 2,
      maxRows: 4,
      rowLabel: 'Cliente da Carteira',
      fields: [
        {
          key: 'nome',
          label: 'Nome do cliente / empresa',
          placeholder: 'Nome da empresa',
          type: 'text',
          rubricTag: 'nome',
          required: true,
        },
        {
          key: 'decisor',
          label: 'Decisor (nome e cargo)',
          placeholder: 'Nome e cargo do decisor',
          type: 'text',
          rubricTag: 'decisor',
          required: true,
        },
        {
          key: 'volumeValor',
          label: 'Volume mensal (somente número)',
          placeholder: '0',
          type: 'number',
          rubricTag: 'numero',
          required: true,
        },
        {
          key: 'volumeUnidade',
          label: 'Unidade do volume',
          placeholder: 'Selecione a unidade',
          type: 'select',
          options: ['R$/mês', 'm³/mês'],
          required: true,
        },
        {
          key: 'fornecedorAtual',
          label: 'Fornecedor atual',
          placeholder: 'Selecione',
          type: 'select',
          options: ['Isorecort', 'Thermo-Iso', 'Concorrente', 'Ninguém'],
          required: true,
        },
        {
          key: 'proximoPasso',
          label: 'Próximo passo',
          placeholder: 'Descreva a próxima ação comercial',
          type: 'text',
          rubricTag: 'proximoPasso',
          required: true,
        },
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
      'Informe os principais lajeiros, fabricantes de telha e fabricantes de colchões da sua região, com status de cobertura, volume mensal, decisor e próximo passo.',
    type: 'structured_market',
    needsValidation: false,
    sourceReference: 'Cobertura territorial Bataguassu · Lajeiros, Telhas e Colchões',
    expectedAnswer:
      'Mapeamento dos 3 segmentos (Lajeiro, Fabricante de Telha, Fabricante de Colchões) com empresas reais, decisor e cargo, volume numérico mensal e plano objetivo de abordagem/retomada.',
    explanation:
      'Avalia domínio territorial real sobre os três principais públicos compradores da fábrica de Bataguassu.',
    rubricCriteria: ['nome', 'decisor', 'numero', 'proximoPasso'],
    repeatGroup: {
      minRows: 3,
      maxRows: 6,
      rowLabel: 'Cliente do Segmento',
      fields: [
        {
          key: 'categoria',
          label: 'Segmento',
          placeholder: 'Selecione o segmento',
          type: 'select',
          options: ['Lajeiro', 'Fabricante de Telha', 'Fabricante de Colchões'],
          required: true,
        },
        {
          key: 'nome',
          label: 'Nome da empresa',
          placeholder: 'Nome da empresa',
          type: 'text',
          rubricTag: 'nome',
          required: true,
        },
        {
          key: 'decisor',
          label: 'Decisor (nome e cargo)',
          placeholder: 'Nome e cargo do decisor',
          type: 'text',
          rubricTag: 'decisor',
          required: true,
        },
        {
          key: 'volumeValor',
          label: 'Volume mensal estimado (somente número)',
          placeholder: '0',
          type: 'number',
          rubricTag: 'numero',
          required: true,
        },
        {
          key: 'volumeUnidade',
          label: 'Unidade',
          placeholder: 'Selecione',
          type: 'select',
          options: ['R$/mês', 'm³/mês'],
          required: true,
        },
        {
          key: 'statusCobertura',
          label: 'Status de cobertura',
          placeholder: 'Selecione o status',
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
        {
          key: 'proximoPasso',
          label: 'Motivo / próximo passo',
          placeholder: 'Motivo (se parou/não compra) e próxima ação',
          type: 'text',
          rubricTag: 'proximoPasso',
          required: true,
        },
      ],
    },
  },
  {
    id: 'mer_baixa_tabela',
    block: 'mercado',
    order: 21,
    topicTag: 'Mercado · Oferta imediata na baixa de tabela',
    title: 'Se eu baixar a tabela de preço hoje, para quem você oferece primeiro para conseguir um pedido?',
    prompt:
      'Informe para qual cliente você ofereceria primeiro uma redução de tabela hoje para conseguir um pedido, indicando decisor, produto, volume e próximo passo.',
    type: 'structured_market',
    needsValidation: false,
    sourceReference: 'Prontidão de conversão imediata · Carteira ativa',
    expectedAnswer:
      'Cliente específico com nome e cargo do decisor, produto definido, volume numérico do pedido com unidade e próximo passo imediato para fechar.',
    explanation:
      'Mostra se o vendedor conhece exatamente qual conta está travada por preço e pronta para fechar pedido.',
    rubricCriteria: ['nome', 'decisor', 'numero', 'proximoPasso'],
    structuredFields: [
      {
        key: 'clienteNome',
        label: 'Nome do cliente / empresa',
        placeholder: 'Nome da empresa',
        type: 'text',
        rubricTag: 'nome',
        required: true,
      },
      {
        key: 'decisorNome',
        label: 'Decisor (nome e cargo)',
        placeholder: 'Nome e cargo do decisor',
        type: 'text',
        rubricTag: 'decisor',
        required: true,
      },
      {
        key: 'produto',
        label: 'Produto para oferecer',
        placeholder: 'Produto ou linha',
        type: 'text',
        required: true,
      },
      {
        key: 'volumeValor',
        label: 'Volume do pedido (somente número)',
        placeholder: '0',
        type: 'number',
        rubricTag: 'numero',
        required: true,
      },
      {
        key: 'volumeUnidade',
        label: 'Unidade do volume',
        placeholder: 'Selecione a unidade',
        type: 'select',
        options: ['R$', 'm³', 'm²'],
        required: true,
      },
      {
        key: 'acaoImediata',
        label: 'Por que fecharia e qual o próximo passo?',
        placeholder: 'Descreva o motivo comercial e a ação imediata',
        type: 'textarea',
        rubricTag: 'proximoPasso',
        required: true,
      },
    ],
  },
  {
    id: 'mer_agenda_diretor',
    block: 'mercado',
    order: 22,
    topicTag: 'Mercado · Visita do Diretor na região',
    title: 'Se o diretor fosse visitar sua região, qual cliente você levaria primeiro?',
    prompt:
      'Se o diretor fosse visitar sua região, qual cliente você levaria ele para visitar primeiro, por quê, quem é o decisor lá e qual abertura essa visita criaria para fechar negócio?',
    type: 'structured_market',
    needsValidation: false,
    sourceReference: 'Relacionamento com grandes contas e acesso a decisores',
    expectedAnswer:
      'Escolha estratégica de cliente relevante na região, nome e cargo real do decisor, justificativa consistente da escolha, potencial estimado e clareza sobre a abertura comercial que a visita do diretor destrava.',
    explanation:
      'Testa se o vendedor conhece o cliente certo da região e tem relacionamento real com quem decide, sem burocracia de agenda.',
    rubricCriteria: ['nome', 'decisor', 'numero', 'proximoPasso'],
    structuredFields: [
      {
        key: 'empresa',
        label: 'Qual cliente você levaria primeiro?',
        placeholder: 'Nome da empresa',
        type: 'text',
        rubricTag: 'nome',
        required: true,
      },
      {
        key: 'pessoaCargo',
        label: 'Quem é o decisor lá (nome e cargo)?',
        placeholder: 'Nome e cargo do decisor',
        type: 'text',
        rubricTag: 'decisor',
        required: true,
      },
      {
        key: 'volumeValor',
        label: 'Potencial mensal estimado desse cliente (somente número)',
        placeholder: '0',
        type: 'number',
        rubricTag: 'numero',
        required: true,
      },
      {
        key: 'volumeUnidade',
        label: 'Unidade do potencial',
        placeholder: 'Selecione a unidade',
        type: 'select',
        options: ['R$/mês', 'm³/mês'],
        required: true,
      },
      {
        key: 'motivoEscolha',
        label: 'Por que escolher esse cliente?',
        placeholder: 'Explique o motivo estratégico da escolha',
        type: 'textarea',
        required: true,
      },
      {
        key: 'aberturaNegocio',
        label: 'Qual abertura essa visita criaria para fechar negócio?',
        placeholder: 'Descreva o que a presença do diretor destrava comercialmente',
        type: 'textarea',
        rubricTag: 'proximoPasso',
        required: true,
      },
    ],
  },
  {
    id: 'mer_concorrencia_30_60_90',
    block: 'mercado',
    order: 23,
    topicTag: 'Mercado · Concorrência e recuperação de contas',
    title: 'Concorrência na região: quem são, onde perde e próximo passo',
    prompt:
      'Cite os principais concorrentes da sua região, onde perde negócios por preço ou por relacionamento (com cliente, decisor e diferença numérica) e qual o próximo passo para recuperar espaço.',
    type: 'structured_market',
    needsValidation: false,
    sourceReference: 'Inteligência competitiva regional',
    expectedAnswer:
      'Concorrentes nominais, perda por preço quantificada (% ou R$), perda por relacionamento com nome e cargo do decisor e ação objetiva de retomada.',
    explanation:
      'Verifica domínio real sobre a concorrência local e capacidade de diagnosticar perdas por preço ou falta de relacionamento.',
    rubricCriteria: ['nome', 'decisor', 'numero', 'proximoPasso'],
    structuredFields: [
      {
        key: 'concorrentesPorLinha',
        label: 'Principais concorrentes na sua região',
        placeholder: 'Cite os nomes dos concorrentes',
        type: 'textarea',
        rubricTag: 'nome',
        required: true,
      },
      {
        key: 'perdaPreco',
        label: 'Onde perde por preço (cliente, linha e % ou R$ de diferença)?',
        placeholder: 'Informe cliente, produto e diferença numérica',
        type: 'textarea',
        rubricTag: 'numero',
        required: true,
      },
      {
        key: 'perdaRelacionamento',
        label: 'Onde perde por relacionamento (cliente e decisor)?',
        placeholder: 'Informe cliente, nome e cargo do decisor',
        type: 'textarea',
        rubricTag: 'decisor',
        required: true,
      },
      {
        key: 'planoRetomada',
        label: 'Próximo passo para recuperar espaço na região',
        placeholder: 'Descreva a próxima ação comercial',
        type: 'textarea',
        rubricTag: 'proximoPasso',
        required: true,
      },
    ],
  },
  {
    id: 'mer_rotina_numeros',
    block: 'mercado',
    order: 24,
    topicTag: 'Mercado · Rotina comercial em números',
    title: 'Rotina em números: visitas, propostas abertas, carteira e budget da região',
    prompt:
      'Informe os números reais da sua rotina semanal e mensal e identifique sua principal proposta em aberto hoje.',
    type: 'structured_market',
    needsValidation: false,
    sourceReference: 'Indicadores operacionais de campo',
    expectedAnswer:
      'Ritmo semanal consistente (visitas, propostas abertas proporcionais ao budget e carteira ativa maior que parada) aliado a proposta principal identificada com cliente, decisor e próximo passo.',
    explanation:
      'Avalia a produtividade real da rotina comercial em campo e o domínio sobre a principal negociação em andamento.',
    rubricCriteria: ['nome', 'decisor', 'numero', 'proximoPasso'],
    structuredFields: [
      {
        key: 'visitasSemana',
        label: 'Visitas presenciais por semana',
        placeholder: '0',
        type: 'number',
        rubricTag: 'numero',
        required: true,
      },
      {
        key: 'propostasAbertasQtd',
        label: 'Propostas abertas hoje (quantidade)',
        placeholder: '0',
        type: 'number',
        rubricTag: 'numero',
        required: true,
      },
      {
        key: 'propostasAbertasValor',
        label: 'Valor total em propostas abertas (R$)',
        placeholder: '0',
        type: 'number',
        rubricTag: 'numero',
        required: true,
      },
      {
        key: 'clientesAtivos',
        label: 'Clientes ativos no trimestre',
        placeholder: '0',
        type: 'number',
        rubricTag: 'numero',
        required: true,
      },
      {
        key: 'clientesParados',
        label: 'Clientes parados (> 60 dias sem pedido)',
        placeholder: '0',
        type: 'number',
        rubricTag: 'numero',
        required: true,
      },
      {
        key: 'budgetRegiao',
        label: 'Budget mensal da sua região (R$)',
        placeholder: '0',
        type: 'number',
        rubricTag: 'numero',
        required: true,
      },
      {
        key: 'focoCliente',
        label: 'Principal proposta aberta: nome do cliente',
        placeholder: 'Nome da empresa',
        type: 'text',
        rubricTag: 'nome',
        required: true,
      },
      {
        key: 'focoDecisor',
        label: 'Decisor dessa proposta (nome e cargo)',
        placeholder: 'Nome e cargo do decisor',
        type: 'text',
        rubricTag: 'decisor',
        required: true,
      },
      {
        key: 'focoProximoPasso',
        label: 'Próximo passo nessa proposta',
        placeholder: 'Descreva a próxima ação comercial',
        type: 'text',
        rubricTag: 'proximoPasso',
        required: true,
      },
    ],
  },
];
