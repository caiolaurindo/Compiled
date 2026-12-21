# recompiled

“Your year, recompiled.” é uma retrospectiva anual da atividade no GitHub em formato de stories, com um card para compartilhar. Mantenha os textos da interface em português do Brasil.

## Desenvolvimento e verificação

- Use npm com o `package-lock.json`. Instale as dependências com `npm ci` e inicie o Next.js com `npm run dev`.
- Abra `http://localhost:3000/demo` para testar os stories sem credenciais. Use `/api/stats/demo` para conferir o JSON e `/api/card/demo` para conferir o PNG.
- Para usar o GitHub, consulte `README.md` e `.env.example`. Guarde os segredos em `.env.local` e mantenha os tokens no servidor.
- Rode `npm test` para os testes do Vitest e `npm run lint` para a checagem de tipos (`tsc --noEmit`). Em um clone novo, rode `npx next typegen` antes da checagem para gerar os tipos das rotas.
- Use `npm run build` para validar a compilação de produção.

## Fluxo de dados

- O projeto usa Next.js App Router, React e TypeScript estrito. O alias `@/` aponta para `src/`.
- A página `src/app/[user]/page.tsx` e as rotas de estatísticas e card em `src/app/api/` usam `getStats` de `src/lib/data.ts`. O usuário `demo` usa os dados de `src/lib/stats/sample.ts`.
- O OAuth fica em `src/app/api/auth/` e a sessão em `src/lib/session.ts`. Use o token da sessão apenas para o próprio perfil. Preserve a separação do cache entre dados do usuário e dados públicos, por login, ano e fuso.
- `src/lib/github/` coleta a atividade via GraphQL. Em `src/lib/stats/`, `computeStats` transforma `RawActivity` em `YearStats`. Os contratos ficam em `src/types/stats.ts`. Ao mudar cálculos, atualize os testes em `src/lib/stats/compute.test.ts`.

## Interface e marca

- A página inicial usa `src/components/home/`. Componentes reutilizáveis ficam em `src/components/ui/`.
- Registre as telas em `buildSlides` em `src/components/slides/index.tsx`. Omita métricas sem dados e preserve o estado vazio para anos sem commits. `src/components/story/StoryPlayer.tsx` controla a navegação e acrescenta a tela de compartilhamento.
- O PNG usa `src/components/share/ShareCard.tsx`. Ao alterar o card, confira os formatos `?format=story` e `?format=landscape` em `/api/card/demo`.
- Siga `docs/brand.md`. Use apenas as cores de `src/styles/tokens.css` e `src/lib/brand.ts`. Mantenha os tokens compartilhados em sincronia.
- Para alterar os logos em `public/brand/` ou o favicon, edite `scripts/generate-brand.mjs` e rode `npm run brand`. Evite editar os SVGs gerados à mão.

## Commits e PRs

- Use Conventional Commits (`feat:`, `fix:`, `chore:` etc.).
- Nunca mencione Claude, Claude Code, Anthropic, Codex, OpenAI ou IA em mensagens de commit, descrições de PR, comentários ou código.
- Não adicione `Co-Authored-By`, “Generated with”, links de sessão ou outros créditos de autoria.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
