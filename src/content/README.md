# Conteúdo narrativo do RUG LAB

Tudo o que é história vive aqui como **um objeto JSON por arquivo**:
- clientes;
- casos (ordens de serviço);
- recados da secretária eletrônica;
- recortes de jornal;
- fitas VHS;
- mistérios;
- anomalias da câmera;
- slogans fantasmas;
- cenários.

O motor do jogo lê esses objetos e não precisa mudar para receber conteúdo novo.

- Caminho: `src/content/<coleção>/<id>.json`. O nome do arquivo é o `id`.
- `id`: snake_case, só `a-z`, `0-9` e `_`, único dentro da coleção.
- Validação: `npm test` (veja `tests/content.test.js` e o esquema em `ContentSchema.js`). Cada erro diz o arquivo e o campo.
- Pré-visualização de um caso no jogo: `npm run dev` e abra `http://127.0.0.1:5173/?play&case=<id>`.
- Campo livre opcional em qualquer objeto: `"notes"`, para anotações de autoria. O jogo ignora esse campo.

## Coleções

### `clients` — quem traz o tapete
| campo | tipo | regra |
|---|---|---|
| `name` | texto ≤ 40 | **nome em inglês, sem tratamento** (nada de Dona, Sr., Irmã, Mr., Mrs.) |
| `kind` | `day` \| `night` | `night` = clientes da madrugada (sangue, prazo) |
| `bio` | texto ≤ 280 | quem é, como aparece |
| `voice` | texto ≤ 160, opcional | como fala, para manter recados coerentes |
| `tags` | lista, opcional | ex.: `arco_porao` |

### `cases` — uma ordem de serviço jogável
| campo | tipo | regra |
|---|---|---|
| `client` | id de `clients` | |
| `title` | ≤ 60 | o que o cliente diz que é |
| `claim` | ≤ 260 | o pedido, na voz do cliente (pode mentir) |
| `truth` | ≤ 400 | o que realmente aconteceu (revelado por recortes e fitas) |
| `night` | boolean | `true` exige `blood` e `deadline` |
| `minLevel` | 1–6 | nível de carreira mínimo |
| `weight` | 0.1–5 | frequência relativa no quadro de serviços |
| `pay` | 0.6–4 | multiplicador do pagamento (noturnos pagam 2–3×) |
| `xp` | 40–500 | |
| `deadline` | 120–900 s | só noturnos; o cliente volta às 06:00 |
| `wear` | 0–1, opcional | quão maltratado o tapete chega: buracos, rasgos, queimaduras, franja faltando (padrão 0.55; alguns tapetes chegam inteiros mesmo assim) |
| `soil` | objeto | `material` e `stainMaterial` ∈ earth, dust, clay, coffee, wine, soot; `layout` ∈ patches, rings, footprints; `coverage` 0.1–1; `dry` 0–1; `embedded` 0–1; `patches` 0–30; `stainSize` 0.5–1.5 |
| `blood` | objeto, opcional | `amount` 0–1; `age` 0–1 (0 fresco, 1 seco e fixado, só sai com enzima); `layout` ∈ pool, drag, spatter, footprints, handprint, wiped; `priorWipe` 0–1 (alguém já tentou limpar: vestígio invisível que só o luminol mostra) |
| `verdicts` | objeto | `clean`, `traces`, `visible`: o que acontece na entrega, conforme a lanterna do cliente (≤ 220 cada) |
| `unlocks` | ids | recados, recortes ou fitas liberados depois do caso |
| `requires` / `sets` | listas de flags | encadeiam a história (ex.: `conheceu_vance`) |

### `messages` — secretária eletrônica entre noites
`from` (≤ 40), `text` (≤ 420), `tone` ∈ normal, ameaça, estranho, súplica, oficial, `trigger` { `after`: id de caso | `day`: 1–60 | `flag` }.

### `clippings` — recortes de jornal
`date` (`DD/MM/1997`), `paper`, `headline` (≤ 90), `body` (≤ 600), `trigger`.

### `tapes` — fitas VHS achadas
`label`, `cam` (ex.: `CAM 04 · PORÃO`), `duration` (`MM:SS`), `lines`: [{ `t`: `MM:SS`, `text` ≤ 200 }], `trigger`.

### `mysteries` — arcos
`title`, `summary` (≤ 400), `steps` (ids de casos, recados, recortes ou fitas, em ordem), `ending` (≤ 400).

### `anomalies` — o "1%" da câmera
`cam` (≤ 24), `clock` (`HH:MM:SS`), `text` (≤ 40, opcional), `weight` 0.1–5.

### `ghosts` — slogan que troca por um instante na intro
`text` (≤ 60), sempre variação de "Lave. Esfregue. Seque. Revele."

### `scenarios` — locais (o motor usa a partir da fase 4)
`name`, `cam`, `floor` ∈ porcelain, carpet, wood, concrete, tile, `light` ∈ lamp, neon, fluorescent, candle, daylight, `mood` (≤ 200), `minLevel`.

## Status de uso pelo motor
- **Já em jogo:**
  - `cases` (dia e noite), com o sangue, o prazo e os vereditos;
  - `clients` (nomes).
- **Porta v2 (em jogo):**
  - `visitors`, `tells`, `outcomes`, `narrator`: fila da porta, inspeção, decisões e textos;
  - `labs` e `tools` (família investigação): catálogo por fax;
  - `messages` e `clippings`: secretária e jornal no fim do turno e no balcão;
  - `dialogue/*.ink`: cenas `recepcao`/`entrega` por visitante, `tape_tutorial` e `night_2_drawer`. Compilados por `npm run ink` (roda antes de dev, build e test) para `src/generated/ink`. Tags aceitas: `# speaker:`, `# mood:neutral|tense|threat`, `# tell:<id>`, `# wait:<evento>`.
- **Validados e armazenados, entram nas próximas fases:**
  - `products` (efeito na simulação, F6);
  - `tapes` e `mysteries`, na campanha longa;
  - `anomalies` e `ghosts`, na camada VHS;
  - `scenarios`, nos cenários externos.
