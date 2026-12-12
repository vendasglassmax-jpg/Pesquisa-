# Avaliação dos Vendedores — Thermo-Iso

Aplicação full-stack (React + Express + SQLite) para aplicação, correção e análise gerencial dos vendedores da **Thermo-Iso**.

## Estrutura da Avaliação
- **Bloco 1 — Construtivos (25%)**: Monopainel, Molduras em EPS, Fechamento de Shafts e objeção geral sobre EPS.
- **Bloco 2 — Recortados de Bataguaçu (25%)**: Lajota, Placa de EPS, Placa Especial, Placa para Colchão, Núcleo de Telha, IsoBaldrame e GeoSolution.
- **Bloco 3 — Mercado e Carteira (50%)**: Top 3 clientes, carteira estratégica para budget, cobertura de lajeiros/telhas/colchões, teste de baixa de tabela, agenda para diretoria, concorrência 30/60/90 dias e rotina em números.

## Acesso e Persistência
- **Vendedores**: Entram pelo link, selecionam o nome (ou preenchem nome e região na opção Outro) e enviam sem precisar de login.
- **Área do Gestor**: Protegida por senha configurável (`MANAGER_PASSWORD` ou cadastro inicial no primeiro acesso) com ranking, comparativo na mesma régua, plano de ação e exportação em PDF e CSV/Excel.

## Publicação no Seu Domínio
1. Instale dependências: `npm install`
2. Compile o frontend: `npm run build`
3. Inicie em produção: `npm start` (`node server.ts` na porta 3000)
4. Em VPS, Railway ou Render, monte volume persistente em `./data` (ou configure `DATABASE_PATH`).
