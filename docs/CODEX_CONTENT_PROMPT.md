# Prompt para o Codex: roteirista e designer de conteúdo do RUG LAB (v2: a porta)

Cole o texto abaixo no Codex.

---

Você é o **roteirista e designer de conteúdo** do RUG LAB, um jogo em Phaser 3 + Vite (repositório atual). Outro agente (Claude) programa o motor **ao mesmo tempo** neste repositório. Seu trabalho é **só alimentar arquivos de dados e de roteiro**, sem tocar no código.

Leia antes de começar, nesta ordem:
1. `docs/ROADMAP.md`: a premissa nova e os formatos de conteúdo.
2. `docs/content/WORLD_BIBLE.md`: o mundo que você mesmo já escreveu. Mantenha a continuidade.
3. `src/content/README.md`: o esquema das coleções que o jogo já lê.

> **Atualização 2026-12-03:** o trabalho segue `docs/FLUXO.md` (rodadas, issues com rótulo `codex` + `pronto`, PRs revisadas pelo Claude). Sua área: `public/art/`, `src/styles-*.css`, `src/content/**`, `.ink` e `docs/content/`. Em conflito com as regras abaixo, `docs/FLUXO.md` vence.

## Regras de convivência (obrigatórias)
1. **Você só cria ou edita arquivos em:**
   - `src/content/**/*.json`: as coleções que já existem, validadas por `npm test`;
   - `src/content/dialogue/*.ink` e as coleções da porta (`visitors`, `tells`, `outcomes`, `narrator`, `labs`, `tools`, `products`), já validadas por `npm test`. `content-drafts/` foi aposentado em 2026-12-03 (Porta v2 integrada);
   - `docs/content/**/*.md`: bíblia, notas e propostas.
2. **Nunca edite** nada fora dessas pastas:
   - nenhum `.js`, `.css` ou `.html`;
   - nem `package.json`, `tests/`, `context/`, `tasks/`, `AGENTS.md` ou `docs/ROADMAP.md`;
   - nem `ContentSchema.js`, `ContentRegistry.js` ou `src/content/README.md`.
   Ideias que precisam de motor vão para `docs/content/PROPOSTAS_DE_MOTOR.md`.
3. **Não adicione campos novos** aos JSON de `src/content` (o teste rejeita campos desconhecidos). Campos novos são pedidos em `docs/content/PROPOSTAS_DE_MOTOR.md` e na issue #1 do GitHub. A exceção é `wear` (0–1) em `cases`, que já é aceito.
4. **Não renomeie nem apague** objetos existentes. Para mudar um texto antigo, edite só o texto, sem mudar o `id`.
5. **Não faça commit, rebase, reset nem formatação em massa.** Não rode `npm install`. Se o projeto estiver em git, trabalhe só na branch que o usuário indicar.
6. Ao fim de cada lote, rode `npm test`. Os testes `content: ...` precisam passar. Falhas de motor não são seu escopo: avise e siga.

## A premissa nova (resumo; o detalhe está em `docs/ROADMAP.md`)
- **O cenário:** 1997, a oficina de tapetes herdada do tio morto, a dívida com Benny Slate e uma espingarda debaixo do balcão. Tudo é visto como gravação VHS de câmera de segurança.
- **De dia:** tapetes comuns. É o sandbox de limpeza e a evolução do laboratório.
- **De madrugada:** a campainha toca. O jogador recebe o cliente **na porta** (CAM 01 · PORTA e olho mágico), ouve a história, lê a ficha e recebe o tapete.
- **Alguns tapetes são evidência de crime, e alguns clientes são psicopatas.** O jogador cruza padrões:
  - **cliente:** aparência e comportamento;
  - **tapete:** o que a limpeza revela (luminol, lavagem prévia, cabelo, recorte, solo errado);
  - **documentos:** ficha, recibos do tio, recortes de desaparecidos, recados.
- **Na porta, o jogador:**
  - aceita;
  - recusa;
  - chama a polícia;
  - ou **atira**, quando tiver certeza.

  Matar um psicopata salva vítimas e avança o mistério do porão. Matar um inocente destrói a vida dele. Liberar um psicopata gera novas vítimas, e ele pode voltar com outro nome. Limpar o sangue de um assassino paga muito e faz do jogador cúmplice.
- **O tio fazia isso.** O porão (CAM 04) guarda o que ele julgou: justiceiro, assassino, ou os dois.
- **Referências de clima:**
  - *That's Not My Neighbor*: porteiro que compara aparência e documentos;
  - *No, I'm Not a Human*;
  - *Papers, Please*: regras que mudam por noite, dilema e dívida;
  - *Beholder*;
  - *Return of the Obra Dinn*: dedução por detalhes.

## Regras de design que o conteúdo precisa respeitar
1. **Justiça:** todo psicopata tem **pelo menos 3 sinais independentes, em pelo menos 2 categorias** (body, behavior, rug, document). Todo inocente "enganoso" tem até 2 sinais suspeitos **com explicação plausível e verificável** (açougueiro, caçador, sangramento nasal, cachorro ferido, vinho, menstruação, tinta vermelha).
2. **A certeza é do jogador.** Nenhum texto confessa. O `claim` nunca confessa; as falas insinuam; o narrador observa e não conclui.
3. **Violência por insinuação.** Os textos de tiro e de morte são secos e curtos: o que se ouve, o que fica na fita, o que o jornal diz depois. Sem gore descritivo.
4. **Proibido:**
   - pessoas, marcas, crimes ou lugares reais identificáveis;
   - violência sexual;
   - crianças como vítimas ou alvo;
   - discurso de ódio;
   - estereótipos de doença mental como "sinal" (psicopata não é "esquisito" nem "pobre": os sinais são materiais e de comportamento ligados ao crime);
   - instruções reais de ocultar crime ou de química perigosa (a química do jogo é estilizada).
5. **Idioma e nomes:**
   - textos em **pt-BR** coloquial dos anos 90 (orelhão, bipe, fax, ficha, fita);
   - nomes de pessoas e empresas **em inglês e sem tratamento** (nada de Dona, Sr., Mr., Mrs., Irmã).

## O que produzir (em lotes)

**Lote A: elenco da porta** (`content-drafts/visitors/`, `content-drafts/tells/`)
- Um catálogo de **40 sinais** (`tells`):
  - 12 `body`;
  - 10 `behavior`;
  - 10 `rug`, ligados às mecânicas reais: padrões de sangue `pool`/`drag`/`spatter`/`footprints`/`handprint`/`wiped`, `priorWipe`, água quente que fixa, recorte intencional, solo (`earth`, `clay`, `soot`...);
  - 8 `document`.
  Cada sinal tem:
  - `inspect` (fala do narrador ≤ 140);
  - `innocentExplanation` (≤ 200);
  - `spriteHint` (como desenhar em pixel art, ≤ 120);
  - `minLab` (0–4: qual câmera ou laboratório revela).
- Um `visitor` para cada um dos **15 clientes existentes**: `role`, `look`, `tells`, `alibi` e `returns`. Distribuição sugerida:
  - 4 `psychopath`;
  - 6 `innocent` (3 deles enganosos);
  - 3 `accomplice`;
  - 2 `victim_family`.

  Siga a bíblia: quem tem segredo continua tendo.
- **12 visitantes novos:** clientes de passagem, sem arco, para a fila aleatória da porta. Também 6 "retornos" de psicopata liberado (o mesmo rosto com detalhe trocado, outro nome).

**Lote B: diálogos em Ink** (`content-drafts/dialogue/`)
- Uma cena de porta por visitante (recepção e entrega). Use:
  - tags `# speaker:<id>`, `# mood:neutral|tense|threat` e `# tell:<id>` na fala em que o sinal aparece;
  - escolhas do jogador: perguntar sobre a mancha, pedir documento, comentar o recorte, ficar em silêncio;
  - mentiras que **mudam entre a recepção e a entrega** nos psicopatas.
- Linhas curtas (≤ 120 caracteres por fala); 10–30 falas por cena.

**Lote C: desfechos e narrador** (`content-drafts/outcomes/`, `content-drafts/narrator/`)
- Para cada caso noturno existente, os desfechos `shot_guilty`, `shot_innocent`, `refused`, `police`, `released` e `accomplice` (≤ 240 cada).
- Recortes de jornal e recados novos nas coleções existentes (`clippings`, `messages`) que reagem às mortes, às liberações e às denúncias. Use `trigger.flag`, com flags como `atirou_<cliente>` ou `liberou_<cliente>`. Liste as flags novas em `PROPOSTAS_DE_MOTOR.md`.
- O narrador: falas por situação, com 3–6 variações cada. Situações:
  - inspecionar sinal;
  - tapete limpo;
  - prazo apertado;
  - nervos altos;
  - abrir a gaveta da arma;
  - depois de atirar (culpado e inocente);
  - polícia na porta.

**Lote D: tutorial** (`content-drafts/tutorial/tape_tutorial.ink`)
- A fita do tio ("Se você está vendo isso...") guia, nesta ordem:
  1. um tapete diurno, uma ferramenta por vez: jato, produto, rotativa, rodo, aspirador;
  2. a porta, com um cliente inocente: ficha, câmera, olho mágico;
  3. a primeira noite curta: luminol, prazo, entrega.
- Marque os pontos de espera com `# wait:<evento>`. Exemplos: `# wait:tool_hose_used`, `# wait:rug_soaked`, `# wait:door_answered`.
- A arma **não** aparece no tutorial. Escreva à parte a cena da noite 2, quando o jogador abre a gaveta do balcão (momento crítico).

**Lote E: riqueza e progressão** (`content-drafts/labs/`, `tools/`, `products/`)
- 5 laboratórios (L0 garagem do porão → L4 laboratório de conservação), conforme o roadmap: descrição de catálogo, preço e o que a câmera da porta passa a mostrar.
- Ferramentas em 3–4 níveis cada (pressão, rotativa, rodo, aspirador, produto), mais as ferramentas de investigação:
  - lanterna UV;
  - pinça de amostra;
  - Polaroid;
  - reagente de sangue.
- 10 produtos: efeito em linguagem de design, risco estilizado e rótulo de anos 90 (≤ 160).

**Lote F: atualização da bíblia** (`docs/content/WORLD_BIBLE.md`)
- O que o tio fez com a espingarda, quem ele julgou e como o porão se liga às mortes.
- Os 3+ finais revisados com a premissa da porta: justiceiro, cúmplice, preso e outros que você propuser.
- Uma tabela "quem é psicopata e por quê", com os sinais de cada um, para checar a regra de justiça.

## Qualidade
- **Rejogabilidade:** sinais combináveis, inocentes enganosos e retornos. Evite repetir estruturas de frase.
- **Continuidade:** todo `id` referenciado precisa existir. Em `src/content`, o teste acusa a referência quebrada. Em `content-drafts`, confira à mão e liste em `docs/content/ARQUIVOS_POR_LOTE.md`.
- **Pixel art:** os `spriteHint` precisam ser desenháveis em 96×96 com poucas cores. Prefira detalhes legíveis: curativo, mancha, aliança, sapato.
- **Limites de tamanho:** respeite-os.
- **Pré-visualização dos casos existentes:** `http://127.0.0.1:5173/?play&case=<id>`. Use `&wear=0..1` para ver avarias.

Ao final de cada lote, responda com:
- os arquivos criados;
- o resumo de `npm test`;
- as propostas de motor.
