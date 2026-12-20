# Compiled

> Your year, compiled.

Uma retrospectiva anual da sua atividade no GitHub, em formato de stories, com um card pronto para compartilhar.

## Rodando

```bash
npm install
cp .env.example .env.local   # preencha as variáveis
npm run dev
```

Abra `http://localhost:3000`. Sem nenhuma variável configurada, `/demo` já mostra a retrospectiva com dados de exemplo.

### Variáveis

| Variável | Para quê |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Endereço público (OAuth e links do card) |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | OAuth App, com callback em `<site>/api/auth/callback` |
| `GITHUB_TOKEN` | Token do servidor para abrir perfis públicos sem login |
| `SESSION_SECRET` | Segredo da sessão (`openssl rand -base64 32`) |

## Rotas

| Rota | O que faz |
|---|---|
| `/` | Início: digita o usuário ou entra com o GitHub |
| `/[usuario]` | A retrospectiva em stories (`?year=2025` para outro ano) |
| `/demo` | Retrospectiva com dados de exemplo |
| `/api/stats/[usuario]` | Estatísticas em JSON (`?year=`, `?tz=`) |
| `/api/card/[usuario]` | Card em PNG (`?format=story` 1080×1920 ou `landscape` 1200×630, `&download=1`) |
| `/api/auth/login`, `/callback`, `/logout` | Login com GitHub |

## Como os números são calculados

- **Commits** usa o total anual de commits informado pelo GitHub (`totalCommitContributions`). O calendário e as métricas por dia usam os commits detalhados por repositório (`commitContributionsByRepository`).
- **Contribuições** mostra o total e o calendário do GitHub para o ano selecionado, incluindo PRs, issues, revisões e atividades privadas que o GitHub disponibiliza de forma anônima. Quem entra com o GitHub continua tendo acesso ao calendário público caso a sessão retorne um total menor.
- **Sequência, dia favorito, mês top, pico**: a partir dos commits por dia.
- **Horário de pico e linhas**: amostra do histórico dos 8 repositórios com mais commits (até 500 commits cada), no fuso de quem vê. Commits com mais de 5.000 linhas são ignorados nas linhas.
- **Linguagens**: linguagem principal de cada repositório, pesada pelos commits; as 4 maiores somam 100%.
- **Arquétipo**: regras em `src/lib/stats/archetype.ts`.
- Só números positivos aparecem: uma tela sem dado não entra na sequência.

## Scripts

- `npm run dev`, `npm run build`, `npm start`
- `npm test`: testes do cálculo das estatísticas
- `npm run lint`: checagem de tipos
- `npm run brand`: regera os logos em `public/brand`

Identidade visual em [`docs/brand.md`](docs/brand.md). Protótipo do card em [`docs/share-card/index.html`](docs/share-card/index.html).
