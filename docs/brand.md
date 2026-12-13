# Identidade visual — Compiled

> Your year, compiled.

## Símbolo

Um **C feito com os quadradinhos do grid de contribuições**. Os quadrados começam escuros no topo
e acendem até o verde mais forte no fim do C: o ano sendo "compilado".

| Arquivo | Uso |
|---|---|
| `public/brand/logo-mark.svg` | Símbolo sozinho, fundo transparente |
| `public/brand/logo-horizontal.svg` | Símbolo + nome, para fundos escuros |
| `public/brand/logo-horizontal-light.svg` | Símbolo + nome, para fundos claros |
| `public/brand/logo-horizontal-bg.svg` | Símbolo + nome com fundo escuro embutido |
| `public/brand/logo-wordmark.svg` | O C como primeira letra: [C]ompiled. |
| `public/brand/app-icon.svg` | Ícone de app (512×512) |
| `public/favicon.svg` | Favicon (versão 3×3, legível em 16px) |

Os SVGs são gerados por `node scripts/generate-brand.mjs`: para mudar o logo, edite o script, não os arquivos.

**Fontes nos logos com texto:** os SVGs usam texto com Space Grotesk / JetBrains Mono. Onde a fonte não
estiver carregada, cai no fallback. Antes de usar fora do site (redes sociais, apresentações),
converta o texto em contornos (outlines) num editor como Figma ou Inkscape.

## Cores

Os 5 níveis do grid de contribuições são a paleta principal.

| Token | Hex | Uso |
|---|---|---|
| `--color-bg` | `#0d1117` | Fundo principal |
| `--color-surface` / `--level-0` | `#161b22` | Cartões, célula vazia do grid |
| `--color-border` | `#30363d` | Bordas |
| `--level-1` | `#0e4429` | Grid nível 1, fundo do tema "deep" |
| `--level-2` | `#006d32` | Grid nível 2 |
| `--level-3` | `#26a641` | Grid nível 3, fundo do tema "green" |
| `--level-4` | `#39d353` | Grid nível 4, destaque principal (números) |
| `--color-text` | `#e6edf3` | Texto sobre fundo escuro |
| `--color-text-muted` | `#8b949e` | Texto secundário |
| `--color-on-accent` | `#04260f` | Texto sobre fundos verdes |

Regra: em fundo escuro, os números de destaque são `--level-4`. Em fundo verde, todo texto é `--color-on-accent`.

## Tipografia

- **Space Grotesk** (700): títulos e frases dos slides.
- **JetBrains Mono** (500/700): números, datas e rótulos pequenos.

## Temas de slide

Cada slide usa uma classe de tema, definida em `src/styles/tokens.css`:

| Classe | Fundo | Quando usar |
|---|---|---|
| `slide-theme-dark` | `#0d1117` | Padrão, números grandes |
| `slide-theme-green` | `#26a641` | Revelações (dia favorito, linguagem) |
| `slide-theme-neon` | `#39d353` | O slide mais importante (máximo um) |
| `slide-theme-deep` | `#0e4429` | Transições, arquétipo |

## Não fazer

- Não usar o Octocat, o logo do GitHub nem o nome "GitHub" na marca.
- Não criar novos tons de verde fora dos 5 níveis.
- Não usar o logo com os quadradinhos distorcidos (sempre quadrados).
