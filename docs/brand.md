# Identidade visual — recompiled

> Your year, recompiled.

## Símbolo

Um **"re" feito com os quadradinhos do grid de contribuições**, com uma sombra no nível 1 deslocada
uma célula para baixo e para a direita. As letras ficam no nível 4. O "re" é o começo do nome e a
ideia do projeto: o ano compilado de novo. O desenho fica em `logoPattern` (`src/lib/brand.ts`) e
em `scripts/generate-brand.mjs`; mantenha os dois iguais.

## Nome

O nome é sempre **recompiled**, em minúsculas. No topo do site ele aparece só como texto, em
Unbounded 700 e na cor `--color-text`, sem o símbolo. O símbolo com o nome ao lado fica para o card
de compartilhamento e para os logos horizontais.

| Arquivo | Uso |
|---|---|
| `public/brand/logo-mark.svg` | Símbolo sozinho, fundo transparente |
| `public/brand/logo-horizontal.svg` | Símbolo + nome, para fundos escuros |
| `public/brand/logo-horizontal-light.svg` | Símbolo + nome, para fundos claros |
| `public/brand/logo-horizontal-bg.svg` | Símbolo + nome com fundo escuro embutido |
| `public/brand/logo-wordmark.svg` | Só o nome, em branco |
| `public/brand/app-icon.svg` | Ícone de app (512×512) |
| `public/favicon.svg` | Favicon (o mesmo "re" com sombra) |

Os SVGs são gerados por `node scripts/generate-brand.mjs`: para mudar o logo, edite o script, não os arquivos.

**Fontes nos logos com texto:** os SVGs usam texto em Unbounded. Onde a fonte não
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

### Paletas da retrospectiva

A página inicial oferece Verde, Rosa, Azul e Laranja. Cada paleta usa o mesmo nível 0 neutro e quatro intensidades de atividade. As cores ficam em `src/lib/brand.ts`, que fornece as variáveis CSS da prévia e dos stories. O verde é a paleta padrão e a cor dos logos oficiais e do favicon.

Os emblemas de personalidade usam os níveis dedicados de `personalityLevels` no story e nos PNGs. Em cada matriz de 15 × 15, `.` deixa a célula vazia. Os níveis 1 e 2 formam as sombras, o 3 dá a cor predominante e o 4 marca os reflexos com um brilho discreto. A luz vem do canto superior esquerdo.

## Tipografia

- **Unbounded** (700): só o nome "recompiled".
- **Space Grotesk** (700): títulos e frases dos slides.
- **JetBrains Mono** (500/700): números, datas e rótulos pequenos.

## Temas de slide

Cada slide usa uma classe de tema, definida em `src/styles/tokens.css`:

| Classe | Fundo | Quando usar |
|---|---|---|
| `slide-theme-dark` | `#0d1117` | Padrão, números grandes |
| `slide-theme-accent` | Nível 3 da paleta escolhida | Revelações (dia favorito, sequência) |
| `slide-theme-neon` | Nível 4 da paleta escolhida | O slide mais importante (máximo um) |
| `slide-theme-deep` | Nível 1 da paleta escolhida | Transições, estatísticas de apoio |

## Não fazer

- Não usar o Octocat, o logo do GitHub nem o nome "GitHub" na marca.
- Usar as cores definidas nos tokens e nas paletas da retrospectiva.
- Não usar o logo com os quadradinhos distorcidos (sempre quadrados).
