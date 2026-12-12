# Avaliação dos Vendedores — Thermo-Iso

Aplicação full-stack (React + Express + SQLite/Netlify Blobs) para aplicação, correção e análise gerencial dos vendedores da **Thermo-Iso**.

## Estrutura da Avaliação
- **Bloco 1 — Construtivos (25%)**: Monopainel, Molduras em EPS, Fechamento de Shafts e objeção geral sobre EPS.
- **Bloco 2 — Recortados de Bataguassu (25%)**: Lajota, Placa de EPS, Placa Especial, Placa para Colchão, Núcleo de Telha, IsoBaldrame e GeoSolution.
- **Bloco 3 — Mercado e Carteira (50%)**: Top 3 clientes, carteira estratégica para budget, cobertura de lajeiros/telhas/colchões, teste de baixa de tabela, visita do diretor, concorrência 30/60/90 dias e rotina em números.

## Acesso e Persistência
- **Vendedores**: Entram pelo link, selecionam o nome (ou preenchem nome e região na opção Outro) e enviam uma única vez até que o gestor autorize reaplicação.
- **Área do Gestor**: Protegida por senha (cadastrada no primeiro acesso na própria interface ou definida via `MANAGER_PASSWORD`, mínimo 8 caracteres) com ranking, isolamento de simulações de teste, liberação de reaplicação, plano de ação e exportação em PDF e CSV/Excel.
