# Compiled

> Your year, compiled.

Uma retrospectiva anual da sua atividade no GitHub, em formato de stories, com cards da retrospectiva e da sua personalidade para compartilhar.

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
| `GITHUB_TOKEN` | Token do servidor com acesso de leitura somente a repositórios públicos. Também gera as prévias sociais. |
| `SESSION_SECRET` | Segredo da sessão, com no mínimo 32 caracteres (`openssl rand -base64 32`) |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Opcional. Limites e cache público compartilhados entre instâncias (Upstash Redis ou Vercel KV, que também aceita `KV_REST_API_URL` / `KV_REST_API_TOKEN`) |
| `CLIENT_IP_HEADER` | Opcional, fora da Vercel. Cabeçalho com o IP real definido pelo provedor, como `cf-connecting-ip` |

Na Vercel, sem `NEXT_PUBLIC_SITE_URL`, o site usa o domínio de produção do projeto.

## Rotas

| Rota | O que faz |
|---|---|
| `/` | Início: digita o usuário ou entra com o GitHub |
| `/[usuario]` | A retrospectiva em stories, com parâmetros `year`, `theme` e `tz`. Use `card=personality` ou `card=roast` para abrir a prévia do card quando o ano tiver commits. |
| `/demo` | Retrospectiva com dados de exemplo |
| `/versus` | Formulário para escolher dois perfis públicos do GitHub e o ano |
| `/versus/[a]/[b]` | Comparação de dois perfis públicos no mesmo ano. Aceita `year` e `tz`. |
| `/api/stats/[usuario]` | Estatísticas em JSON (`?year=`, `?tz=`) |
| `/api/card/[usuario]` | Card em PNG com os mesmos parâmetros dos stories. `format=story` (1080×1920) ou `landscape` (1200×630). Use `variant=personality` ou `variant=roast` para escolher o card e `download=1` para baixar. |
| `/api/auth/login`, `/callback`, `/logout` | Login com GitHub |

Os temas disponíveis são `green`, `pink`, `blue` e `orange`. O verde é o padrão. Um exemplo de link compartilhável é `/demo?year=2025&theme=blue&tz=America%2FSao_Paulo`.

As imagens de prévia das redes sociais usam `scope=public` e são geradas sem usar a sessão. Ao baixar ou compartilhar o arquivo do seu próprio perfil após entrar com o GitHub, o card usa `scope=self`, exige a sessão do titular e pode incluir atividade privada. O link da retrospectiva preserva ano, tema e fuso, e cada visita recebe os dados disponíveis para aquela sessão.

### Proteção contra abuso

- **Limites:** as estatísticas, as imagens e as coletas novas no GitHub têm um limite total e um limite por IP. O limite por IP vale também para a página da retrospectiva e para o versus. Quem entrou com o GitHub tem um limite próprio, porque usa o próprio token. Respostas `429` incluem `Retry-After`.
- **IP do cliente:** na Vercel, o IP vem de `x-vercel-forwarded-for`. Em outros provedores, configure `CLIENT_IP_HEADER`. Sem um IP confiável, vale só o limite total.
- **Coletas no GitHub:** independem do fuso, que entra só no cálculo dos horários. Elas ficam em cache por 1 hora no ano atual e por 24 horas nos anos anteriores. Um "usuário não encontrado" fica em cache por 10 minutos.
- **Várias instâncias:** sem Upstash ou Vercel KV, os limites e o cache valem por instância. Com eles, os limites e o cache dos perfis públicos passam a ser compartilhados. Os dados de quem entrou com o GitHub nunca saem da memória da instância.
- **Cabeçalhos de segurança:** o `next.config.ts` define CSP, `X-Frame-Options`, HSTS, `nosniff`, `Referrer-Policy` e `Permissions-Policy`.
- **Sessão:** o logout revoga o token no GitHub e recusa pedidos vindos de outros sites.
- **Recomendação para a Vercel:** ative o Firewall com uma regra de rate limit por IP para `/api/*` e para as páginas. Ela barra rajadas antes de chegarem ao app.

### Vídeo dos stories

Cada story tem um botão de compartilhar ao lado do som e da pausa. Ao tocar nele, o story pausa e o navegador gera o vídeo daquela tela, com as animações e a trilha sonora: um MP4 de 1080×1920 a 30 fps, com a duração da tela. O processamento usa WebCodecs, por meio de `modern-screenshot` e `mediabunny`, e não passa pelo servidor. Quando o vídeo fica pronto, a pessoa pode compartilhá-lo pelo menu nativo ou baixá-lo. O botão não aparece em navegadores sem WebCodecs. Quando o navegador não consegue gerar o áudio, o vídeo sai sem trilha. O código fica em `src/components/video/` e os cálculos ficam em `src/lib/video.ts`.

## Como os números são calculados

- **Commits** usa o total anual de commits informado pelo GitHub (`totalCommitContributions`). O calendário e as métricas por dia usam os commits detalhados por repositório (`commitContributionsByRepository`).
- **Contribuições** mostra o total e o calendário do GitHub para o ano selecionado, incluindo PRs, issues, revisões e atividades privadas que o GitHub disponibiliza de forma anônima. Quem entra com o GitHub continua tendo acesso ao calendário público caso a sessão retorne um total menor.
- **Sequência, dia favorito, mês top, pico**: a partir dos commits por dia.
- **Horário de pico e linhas**: amostra do histórico dos 8 repositórios com mais commits (até 500 commits cada), no fuso de quem vê. Commits com mais de 5.000 linhas são ignorados nas linhas.
- **Madrugadas** conta commits entre 0h e 5h59 na mesma amostra. **Sextas** usa os commits com dia registrado. **Projeto favorito** considera apenas repositórios marcados como públicos na coleta.
- **Linguagens**: linguagem principal de cada repositório, pesada pelos commits; as 4 maiores somam 100%.
- **Personalidade** aparece nos anos com commits. Quando várias regras se aplicam, vale a primeira nesta ordem: revisor, faxineiro, maratonista, explorador, arquiteto e notívago. O construtor é o resultado padrão. O story e o card mostram a estatística que determinou o resultado.
- **Roast** é opcional e aparece como card na última tela dos stories, disponível nos anos com commits. A prévia apresenta uma piada e a estatística que a inspirou.
- **Versus** usa os dados públicos dos dois perfis. As métricas de sequência, linguagens e horário aparecem quando os dois perfis têm dados para elas. O gráfico de horários usa a proporção de commits dentro da amostra de cada perfil, em um fuso comum.
- Só números positivos aparecem: uma tela sem dado não entra na sequência.

## Scripts

- `npm run dev`, `npm run build`, `npm start`
- `npm test` roda os testes de estatísticas, autenticação, cards e limites de requisição.
- `npm run lint`: checagem de tipos
- `npm run brand`: regera os logos em `public/brand`
- `npm run soundtrack:christmas`: regera a trilha de Natal em `public/audio/retrospectiva-natal.m4a`, um arranjo lofi de Jingle Bells (domínio público) sintetizado pelo script. Precisa do `ffmpeg` no PATH.

Em dezembro, pelo relógio de quem assiste, o player e os vídeos usam a trilha de Natal. No resto do ano, usam a trilha lofi.

Identidade visual em [`docs/brand.md`](docs/brand.md). Protótipo do card em [`docs/share-card/index.html`](docs/share-card/index.html).
