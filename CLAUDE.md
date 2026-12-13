# Compiled

Retrospectiva anual do GitHub ("Your year, compiled.") em formato de stories.

## Regras para commits e PRs
- Nunca mencionar Claude, Claude Code, Anthropic ou IA em mensagens de commit, descrições de PR, comentários ou código.
- Não adicionar `Co-Authored-By`, "Generated with" nem qualquer crédito/trailer de autoria.
- Mensagens de commit no padrão Conventional Commits (`feat:`, `fix:`, `chore:`...).

## Estrutura
- `src/app` — rotas (Next.js App Router) e `api/` (auth OAuth e coleta de estatísticas)
- `src/components/slides` — telas da retrospectiva
- `src/components/ui` — componentes reutilizáveis
- `src/lib/github` — cliente e queries da API GraphQL do GitHub
- `src/lib/stats` — cálculo das estatísticas (streak, dia favorito, arquétipo...)
- `src/types` — tipos compartilhados
- `public` — assets estáticos
- `docs` — documentação do projeto (identidade visual em `docs/brand.md`)
- `src/styles/tokens.css` e `src/lib/brand.ts` — tokens de cor, fonte e espaçamento; não usar cores fora deles
- `public/brand` — logos (gerados por `scripts/generate-brand.mjs`)
