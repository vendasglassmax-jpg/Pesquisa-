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
    subtitle: 'Conhecimento regional, cobertura, decisores, concorrência, rotina e geração de agenda/pedido',
    weight: 0.5,
    weightLabel: '50%',
  },
};

export const RUBRIC_LABELS: Record<RubricCriterionKey, string> = {
  nome: 'Nome do cliente / empresa',
  decisor: 'Nome + cargo do decisor',
  numero: 'Número com unidade',
  prazo: 'Prazo com data concreta',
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
      'Ex.: Diferencial: resina elastomérica flexível e catálogo sob medida. Objeção: cliente compara preço com 1F jateado. Cliente alvo: Construtora Alpha · Eng. Marcos Silva (Obras) · 1.200 m lineares (R$ 42.000) · fechar até 25/05 · Próximo passo: levar amostra física no canteiro em 12/05.',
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
      'Ex.: Objeção: comprador olha só preço da placa sem calcular mão de obra. Alvo: Construtora Horizonte · Eng. Rafael Souza (Gerente de Obras) · 48 shafts (R$ 36.000) · fechar orçamento até 30/05 · Próximo passo: visita técnica no canteiro em 14/05.',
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
      'Ex.: Argumento: alívio de fundação, 1/3 menos prazo e 30% de economia global sem entulho. Obra: Residencial Ipê · Eng. Carla Mendes (Diretora Técnica) · 1.800 m² · decisão até 15/06 · Próximo passo: apresentar comparativo de custo global em 13/05.',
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
      'Ex.: Linha subexplorada: Núcleo de Telha e IsoBaldrame. Objeção: frete de Bataguassu. Cliente: Perfiladora Sul Telhas · João Pedro (Comprador) · 18.000 m²/mês (R$ 110.000) · fechar até 20/05 · Próximo passo: enviar cotação CIF + amostra em 13/05.',
  },

  // =========================================================================
  // BLOCO 3 — MERCADO E CARTEIRA (50%) — TODAS MENSURÁVEIS COM CAMPO VISÍVEL
  // =========================================================================
  {
    id: 'mer_top3_clientes',
    block: 'mercado',
    order: 18,
    topicTag: 'Mercado · Top 3 maiores clientes da região',
    title: 'Quais são os 3 maiores clientes da sua região e quem fornece hoje?',
    prompt:
      'Liste os três maiores clientes potenciais ou ativos da sua região. Preencha todos os campos com precisão: empresa, cidade, nome e cargo do decisor, volume mensal com unidade, fornecedor atual, prazo com data e próximo passo datado.',
    type: 'structured_market',
    needsValidation: false,
    sourceReference: 'Gestão de carteira Thermo-Iso · Régua 5 pontos',
    expectedAnswer:
      '3 maiores clientes identificados com empresa, cidade, nome + cargo do decisor, volume potencial com unidade, fornecedor atual, prazo com data e próximo passo datado.',
    explanation:
      'A régua exige que os 3 maiores players da região estejam mapeados com nome próprio de empresa, pessoa + cargo, número com unidade, prazo concreto e próximo passo datado.',
    rubricCriteria: ['nome', 'decisor', 'numero', 'prazo', 'proximoPasso'],
    repeatGroup: {
      minRows: 3,
      maxRows: 3,
      rowLabel: 'Maior Cliente',
      fields: [
        { key: 'nome', label: 'Nome do cliente / empresa', placeholder: 'Ex.: Construtora Bandeirantes', type: 'text', rubricTag: 'nome', required: true },
        { key: 'cidade', label: 'Cidade', placeholder: 'Ex.: Campo Grande', type: 'text', required: true },
        { key: 'decisor', label: 'Nome e cargo do comprador / engenheiro / decisor', placeholder: 'Ex.: Eng. Roberto Lima (Gerente de Suprimentos)', type: 'text', rubricTag: 'decisor', required: true },
        { key: 'volume', label: 'Volume potencial mensal (número + unidade)', placeholder: 'Ex.: R$ 85.000/mês ou 120 m³/mês', type: 'text', rubricTag: 'numero', required: true },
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
        { key: 'prazo', label: 'Status e prazo para conversão (com data)', placeholder: 'Ex.: Cotação aberta · fechar até 25/05', type: 'text', rubricTag: 'prazo', required: true },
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
      'Quais clientes você julga essenciais para compor sua carteira e atingir o budget e suas metas pessoais e da empresa? Liste de 2 a 4 contas estratégicas com potencial numérico e unidade, nome e cargo do decisor, fornecedor atual, prazo com data e próximo passo datado.',
    type: 'structured_market',
    needsValidation: false,
    sourceReference: 'Gestão de carteira Thermo-Iso · Régua 5 pontos',
    expectedAnswer:
      'Lista objetiva de 2 a 4 contas-chave com empresa, potencial em R$/volume com unidade, nome + cargo do decisor, fornecedor atual, prazo com data e próximo passo datado.',
    explanation:
      'Testa se o vendedor sabe exatamente de quais contas sairá o faturamento do budget mensal e com que prazos.',
    rubricCriteria: ['nome', 'decisor', 'numero', 'prazo', 'proximoPasso'],
    repeatGroup: {
      minRows: 2,
      maxRows: 4,
      rowLabel: 'Conta para Budget',
      fields: [
        { key: 'nome', label: 'Nome do cliente / empresa', placeholder: 'Ex.: Pré-Moldados Oeste', type: 'text', rubricTag: 'nome', required: true },
        { key: 'potencial', label: 'Potencial mensal (R$ e volume)', placeholder: 'Ex.: R$ 45.000/mês (80 m³ de lajota)', type: 'text', rubricTag: 'numero', required: true },
        { key: 'decisor', label: 'Nome e cargo do comprador / decisor', placeholder: 'Ex.: Ana Paula Costa (Compras)', type: 'text', rubricTag: 'decisor', required: true },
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
        { key: 'prazo', label: 'Status e prazo para conversão (com data)', placeholder: 'Ex.: Em negociação · fechar até 30/05', type: 'text', rubricTag: 'prazo', required: true },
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
      'Todos os lajeiros, fabricantes de telha e fabricantes de colchões da sua região já foram visitados? Liste os principais players por categoria com empresa, nome e cargo do decisor, volume potencial mensal, status, prazo e plano de retomada datado.',
    type: 'structured_market',
    needsValidation: false,
    sourceReference: 'Cobertura territorial Bataguassu · Lajeiros, Telhas e Colchões',
    expectedAnswer:
      'Mapeamento completo das 3 categorias (Lajeiro, Fabricante de Telha, Fabricante de Colchões) com empresas reais, nome + cargo do decisor, volume numérico com unidade, prazo concreto e plano de retomada datado.',
    explanation:
      'Avalia domínio territorial real sobre os 3 principais públicos compradores de recortados de Bataguassu.',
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
        { key: 'decisor', label: 'Nome e cargo do contato / decisor', placeholder: 'Ex.: Carlos Souza (Proprietário)', type: 'text', rubricTag: 'decisor', required: true },
        { key: 'volumePotencial', label: 'Volume potencial mensal (número + unidade)', placeholder: 'Ex.: 60 m³/mês ou R$ 32.000/mês', type: 'text', rubricTag: 'numero', required: true },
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
        { key: 'prazoRetomada', label: 'Prazo para visita ou conversão (com data)', placeholder: 'Ex.: Visitar até 20/05 / Retomar até 05/06', type: 'text', rubricTag: 'prazo', required: true },
        { key: 'motivoERetomada', label: 'Motivo (se parou/não compra) + próximo passo datado', placeholder: 'Ex.: Parou por frete em 2025 · Visita com tabela CIF dia 16/05', type: 'text', rubricTag: 'proximoPasso', required: true },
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
      'Esta pergunta testa se você sabe exatamente onde há pedido quente na mão. Informe o primeiro cliente para quem você ligaria hoje se houvesse redução de tabela, com empresa, nome e cargo do decisor, produto, volume com unidade, prazo concreto e próximo passo datado.',
    type: 'structured_market',
    needsValidation: false,
    sourceReference: 'Prontidão de conversão imediata · Régua 5 pontos',
    expectedAnswer:
      'Cliente específico com nome + cargo do decisor, produto definido, volume numérico com unidade, prazo curto com data e próximo passo imediato datado.',
    explanation:
      'Vendedor preparado sabe na hora qual conta está travada por preço e tem pedido pronto para fechar.',
    rubricCriteria: ['nome', 'decisor', 'numero', 'prazo', 'proximoPasso'],
    structuredFields: [
      { key: 'clienteNome', label: 'Nome do cliente / empresa', placeholder: 'Ex.: Telhas Brasil Ltda', type: 'text', rubricTag: 'nome', required: true },
      { key: 'decisorNome', label: 'Nome e cargo do decisor / comprador', placeholder: 'Ex.: Marcos Oliveira (Gerente de Compras)', type: 'text', rubricTag: 'decisor', required: true },
      { key: 'produto', label: 'Produto / linha para oferecer', placeholder: 'Ex.: Núcleo de Telha 30mm / Lajota H8', type: 'text', required: true },
      { key: 'volumeNumero', label: 'Volume e valor estimado (número + unidade)', placeholder: 'Ex.: 4.500 m² · R$ 38.000', type: 'text', rubricTag: 'numero', required: true },
      { key: 'prazoFechamento', label: 'Prazo real de fechamento (com data)', placeholder: 'Ex.: Em 48h (até sexta 15/05)', type: 'text', rubricTag: 'prazo', required: true },
      { key: 'acaoImediata', label: 'Próximo passo imediato datado e motivo de fechar agora', placeholder: 'Ex.: Ligar dia 13/05 às 14h com nova tabela e fechar entrega para 19/05', type: 'textarea', rubricTag: 'proximoPasso', required: true },
    ],
  },
  {
    id: 'mer_agenda_diretor',
    block: 'mercado',
    order: 22,
    topicTag: 'Mercado · Relacionamento e agenda para o Diretor amanhã',
    title: 'Se o diretor visitar sua região amanhã, quais agendas você consegue marcar?',
    prompt:
      'Esta pergunta testa seu relacionamento real com grandes construtoras e players relevantes. Para nota alta, registre pelo menos 2 agendas confirmadas com empresa, nome completo e cargo do decisor, data e horário concretos, prazo do negócio e potencial numérico com unidade.',
    type: 'structured_market',
    needsValidation: false,
    sourceReference: 'Relacionamento com grandes contas · Régua 5 pontos (exige >= 2 agendas confirmadas)',
    expectedAnswer:
      'Pelo menos 2 agendas confirmadas com grandes construtoras/indústrias, indicando empresa, nome completo e cargo do decisor, status confirmado, data/hora exata, prazo de decisão e potencial numérico com unidade.',
    explanation:
      'Uma única agenda sem confirmação não comprova acesso à carteira relevante; espera-se pelo menos duas reuniões confirmadas com decisores.',
    rubricCriteria: ['nome', 'decisor', 'numero', 'prazo', 'proximoPasso'],
    repeatGroup: {
      minRows: 2,
      maxRows: 3,
      rowLabel: 'Agenda Diretoria',
      fields: [
        { key: 'empresa', label: 'Nome da construtora / grande player', placeholder: 'Ex.: Construtora Vetor', type: 'text', rubricTag: 'nome', required: true },
        { key: 'pessoaCargo', label: 'Nome completo + cargo do decisor', placeholder: 'Ex.: Eng. Henrique Costa — Diretor de Obras', type: 'text', rubricTag: 'decisor', required: true },
        {
          key: 'confirmacaoStatus',
          label: 'Situação da agenda',
          placeholder: 'Selecione',
          type: 'select',
          options: [
            'Confirmada com o decisor',
            'Pré-agendada (aguardando confirmação)',
            'Ainda sem contato confirmado',
          ],
          required: true,
        },
        { key: 'dataHora', label: 'Data e horário da reunião', placeholder: 'Ex.: Reunião presencial dia 14/05 às 14:30', type: 'text', rubricTag: 'proximoPasso', required: true },
        { key: 'prazoFechamento', label: 'Prazo previsto de decisão/obra (com data)', placeholder: 'Ex.: Homologação até 30/05', type: 'text', rubricTag: 'prazo', required: true },
        { key: 'potencialAbertura', label: 'Potencial (R$ / m²) e abertura gerada', placeholder: 'Ex.: 3.200 m² · R$ 420.000 em Monopainel e Shaft', type: 'text', rubricTag: 'numero', required: true },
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
      'Mapeie seus concorrentes nominais em Construtivos e Recortados, onde perde por preço (com % ou R$ de diferença e nome/cargo do decisor envolvido), onde perde por relacionamento e o plano mensurável com datas para 30, 60 e 90 dias.',
    type: 'structured_market',
    needsValidation: false,
    sourceReference: 'Inteligência competitiva regional · Régua 5 pontos',
    expectedAnswer:
      'Identificação nominal de concorrentes e clientes, nome + cargo do comprador envolvido, diferença numérica de preço (% ou R$), prazo e ações datadas em 30, 60 e 90 dias.',
    explanation:
      'Substitui desculpas genéricas por inteligência competitiva real com número, decisor e metas datadas em 30/60/90 dias.',
    rubricCriteria: ['nome', 'decisor', 'numero', 'prazo', 'proximoPasso'],
    structuredFields: [
      { key: 'concorrentesPorLinha', label: 'Principais concorrentes nominais (Construtivos e Recortados)', placeholder: 'Ex.: Construtivos: IsoBrasil e TermoSul · Recortados: Corte MS (lajota/placa)', type: 'textarea', rubricTag: 'nome', required: true },
      { key: 'perdaPreco', label: 'Onde perde por preço? (empresa, linha e % ou R$ de diferença)', placeholder: 'Ex.: Lajota em Araçatuba na Lajes Alfa — 8% acima (R$ 4,50/m²) por frete', type: 'textarea', rubricTag: 'numero', required: true },
      { key: 'perdaRelacionamento', label: 'Onde perde por relacionamento? (cite decisor + cargo alvo)', placeholder: 'Ex.: Construtora Delta (Eng. Felipe Ramos, Suprimentos) — concorrente visita toda semana', type: 'textarea', rubricTag: 'decisor', required: true },
      { key: 'plano30', label: 'Plano até 30 dias (meta numérica + data limite)', placeholder: 'Ex.: Visitar 100% dos 8 lajeiros cadastrados e reativar 2 contas até 10/06', type: 'text', rubricTag: 'prazo', required: true },
      { key: 'plano60', label: 'Plano até 60 dias (próximo passo datado)', placeholder: 'Ex.: Apresentar amostras de Shaft/Moldura em 3 construtoras até 10/07', type: 'text', rubricTag: 'proximoPasso', required: true },
      { key: 'plano90', label: 'Plano até 90 dias (meta de faturamento em R$ + data)', placeholder: 'Ex.: Atingir R$ 180.000/mês recorrentes com 12 clientes ativos até 10/08', type: 'text', rubricTag: 'numero', required: true },
    ],
  },
  {
    id: 'mer_rotina_numeros',
    block: 'mercado',
    order: 24,
    topicTag: 'Mercado · Rotina comercial em números',
    title: 'Rotina em números: visitas/semana, propostas abertas, carteira e budget da região',
    prompt:
      'Informe os números reais da sua operação semanal e mensal e identifique sua principal proposta aberta com cliente, decisor, prazo e próxima ação datada. Tanto os valores operacionais quanto a proposta principal compõem a nota.',
    type: 'structured_market',
    needsValidation: false,
    sourceReference: 'Indicadores operacionais de campo · Régua numérica e qualitativa',
    expectedAnswer:
      'Indicadores consistentes com ritmo comercial forte (>=10 visitas/semana, >=6 propostas abertas cobrindo >=50% do budget, carteira ativa superior à parada) e principal proposta aberta com empresa, decisor + cargo, prazo concreto e cobrança datada.',
    explanation:
      'Baixo volume de visitas ou pipeline fraco frente ao budget derrubam a nota; rotina consistente exige ritmo semanal e cobrança objetiva.',
    rubricCriteria: ['nome', 'decisor', 'numero', 'prazo', 'proximoPasso'],
    structuredFields: [
      { key: 'visitasSemana', label: 'Visitas presenciais por semana (média)', placeholder: 'Ex.: 12', type: 'number', rubricTag: 'numero', required: true },
      { key: 'propostasAbertasQtd', label: 'Propostas abertas hoje (quantidade)', placeholder: 'Ex.: 9', type: 'number', rubricTag: 'numero', required: true },
      { key: 'propostasAbertasValor', label: 'Valor total em propostas abertas (R$)', placeholder: 'Ex.: 145000', type: 'number', rubricTag: 'numero', required: true },
      { key: 'clientesAtivos', label: 'Clientes ativos comprando no trimestre', placeholder: 'Ex.: 14', type: 'number', rubricTag: 'numero', required: true },
      { key: 'clientesParados', label: 'Clientes parados (> 60 dias sem pedido)', placeholder: 'Ex.: 6', type: 'number', rubricTag: 'numero', required: true },
      { key: 'budgetRegiao', label: 'Meta / Budget mensal da sua região (R$)', placeholder: 'Ex.: 220000', type: 'number', rubricTag: 'numero', required: true },
      { key: 'focoCliente', label: 'Principal proposta aberta: nome do cliente / empresa', placeholder: 'Ex.: Construtora Sul Ltda', type: 'text', rubricTag: 'nome', required: true },
      { key: 'focoDecisor', label: 'Nome e cargo do decisor dessa proposta', placeholder: 'Ex.: Eng. Lucas Ferreira (Suprimentos)', type: 'text', rubricTag: 'decisor', required: true },
      { key: 'focoPrazo', label: 'Prazo de fechamento dessa proposta (com data)', placeholder: 'Ex.: Fechar até 22/05', type: 'text', rubricTag: 'prazo', required: true },
      { key: 'focoProximoPasso', label: 'Próximo passo de cobrança (ação + data)', placeholder: 'Ex.: Ligar e revisar condições na obra dia 15/05 às 10h', type: 'text', rubricTag: 'proximoPasso', required: true },
    ],
  },
];
