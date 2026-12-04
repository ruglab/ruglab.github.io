# RUG LAB: roadmap definitivo

> Versão de 2026-12-03. Substitui o roadmap antigo (fases de física, já cumpridas).
> Ordem de execução: F0 → F1 → F2 → F3 → F4 (fatia vertical jogável) → F5 → F6 → F7 → F8 → F9.
> Cada fase termina jogável, com `npm test` e `npm run build` verdes, capturas sem erro de console e documentação atualizada.

## A premissa

1997. Você herdou a oficina de tapetes do tio morto, uma dívida com Benny Slate, uma VHS marcada "NÃO GRAVAR POR CIMA" e uma espingarda debaixo do balcão.

- **De dia** você limpa tapetes comuns. É o sandbox: física, ferramentas, dinheiro e evolução do laboratório.
- **De madrugada** a campainha toca. Você recebe o cliente na porta pela câmera (CAM 01 · PORTA) e pelo olho mágico, ouve a história dele, lê a ficha e recebe o tapete.
- **Alguns tapetes são evidência de crime.** Alguns clientes são psicopatas. O jogador cruza três fontes de padrões:
  1. o cliente: aparência e comportamento;
  2. o tapete: o que a limpeza revela;
  3. os documentos: ficha, recibos do tio, recortes de desaparecidos, recados.
- **Na porta, você decide:**
  - aceitar o serviço;
  - recusar;
  - chamar a polícia pelo orelhão;
  - atirar.

  Atirar é irreversível. Acertar um psicopata salva vítimas futuras e alimenta o mistério do porão. Matar um inocente destrói a sua vida: polícia, culpa e a fita que não para de mostrar a cena.
- **Limpar o sangue de um assassino** paga muito e faz de você cúmplice (suspeita).
- **O tio fazia isso.** O porão (CAM 04) guarda o que ele julgou. A campanha revela se ele era justiceiro, assassino ou as duas coisas.

**Referências:**
- *That's Not My Neighbor* (Nacho Sama, 2024): porteiro que compara documentos e aparência para achar doppelgängers.
- *No, I'm Not a Human*: quem deixar entrar.
- *Papers, Please*: regras que mudam a cada dia, dilema moral e família/dívida.
- *Beholder*: paranoia e delação.
- *Return of the Obra Dinn*: deduzir pelos detalhes.

**A nossa diferença:** a investigação acontece **dentro** do tapete. A física da limpeza revela as pistas (luminol, lavagem prévia, cabelo, recorte, solo errado).

**Regras de design inegociáveis:**
1. **Justiça:** todo psicopata tem pelo menos 3 sinais independentes, em pelo menos 2 categorias (cliente, tapete, documento). Inocentes podem ter até 2 sinais enganosos, com explicação plausível (açougueiro, caçador, sangramento nasal, cachorro, vinho).
2. **A certeza é do jogador.** Nenhum medidor diz "culpado". O caderno de evidências só organiza o que o jogador marcou.
3. **Violência por insinuação.** O tiro é um corte de fita: flash, perda de tracking e silêncio. Não há gore explícito, e o horror está no depois.
4. **O sandbox continua sendo o coração.** Limpar bem é sempre prazeroso e sempre necessário.

---

## F0: Fundação (antes de qualquer fase nova)

- **Git:**
  - feito: repositório público em https://github.com/ruglab/ruglab.github.io (MIT), publicado em https://ruglab.github.io pela branch `gh-pages`;
  - branches `engine/*` (Claude) e `content/*`/`art/*` (Codex), com PRs pequenos; coordenação na issue #1;
  - pendente: escopo `workflow` no token para enviar `.github/workflows` (CI e deploy por Actions).
- **CI** (GitHub Actions): `npm ci && npm test && npm run build` em cada PR.
- **E2E com @playwright/test:** consolidar `tests/shot.mjs` em testes de fumaça:
  - título → jogar;
  - caso noturno → entrega;
  - nenhum erro de console.
- **Máquina de estados do turno** (xstate ou FSM própria em `src/core/Flow.js`):
  `Título → Dia(Bancada) → Noite(Porta ↔ Bancada) → Entrega(Porta) → Fim do turno(Secretária, Jornal) → próximo dia`.
- **Limpeza:**
  - remover os restos da escova (ToolModel, ToolCatalog, áudio);
  - remover o `docs/ROADMAP` antigo (feito);
  - revisar DevMenu/Laboratório F8 para o novo fluxo.

**Aceite:** CI verde, um teste E2E por fluxo e um diagrama de estados documentado em `docs/TECH_ARCHITECTURE.md`.

## Estado em 2026-12-03 (Porta v2 integrada)

- **F1 porta:** jogável (CAM 01, olho mágico, ficha, jornal, caderno, aceitar/recusar/polícia, entrega na porta).
- **F2 narrador:** legendas com retrato e registro, falas em Ink. Falta: voz e mais expressões.
- **F3 investigação:** sinais por categoria e laboratório, regra de justiça testada. Falta: gerador procedural de casos.
- **F4 decisões:** gaveta e espingarda (noite 2+), desfechos, suspeita, aliases, jornal e secretária, finais `preso` e `investigado`.
- **F5 tutorial:** fita do tio (dia com Mabel, noite curta com Ellis).
- **F6 riqueza:** fax vende laboratórios e ferramentas de investigação. Falta: visual por laboratório, ferramentas de trabalho unificadas com a loja (U) e efeito dos produtos.
- **F7 sandbox:** Livro de serviços (C) e `?sandbox`.
- **F8/F9:** não iniciadas.

## F1: A porta (recepção do cliente)

- Nova cena `DoorScene`, a CAM 01 · PORTA no mesmo filtro VHS. A rua à noite, a porta de ferro, a campainha e o olho mágico.
- O cliente aparece em **pixel art** (corpo inteiro na câmera, rosto no olho mágico), entrega o tapete enrolado e fala.
- A **ficha de serviço** (prancheta) é preenchida com o que o cliente diz: nome, endereço, "o que aconteceu", pressa e pagamento.
- Ações: aceitar, recusar e, a partir da F4, polícia e atirar.
- **Entrega às 06:00:** o cliente volta pela mesma porta. O luminol, o veredito e o pagamento acontecem ali, olho no olho.
- Os clientes do dia também passam pela porta, num ritmo leve e sem tensão.

**Aceite:** uma noite com 3 clientes. Porta → bancada → porta, com o prazo correndo.

## F2: Narrador, legendas e retratos

- **Faixa de legenda embaixo** (closed caption de VHS, acima da bancada):
  - texto em máquina de escrever;
  - nome de quem fala colorido;
  - avançar com clique ou espaço, pular, e histórico (log).
- O **narrador** é a voz interna do protagonista, mais as fitas e recados do tio. Ele comenta o que você inspeciona ("Cheiro de água sanitária. Muito.").
- **Retratos em pixel art** de 96×96:
  - 3 expressões (neutro, tenso, ameaça), piscar e boca;
  - retrato ao lado da legenda;
  - balões de fala na porta;
  - **momentos críticos** com close em tela cheia: a arma, a mentira descoberta, o luminol acendendo.
- "Voz" sintetizada por sílabas, filtrada pela fita (TapeSfx).
- **Diálogo em Ink** (inkjs): o Codex escreve os arquivos `.ink`, e o motor executa e lê as tags `# speaker`, `# mood` e `# tell`.

**Aceite:** um cliente com diálogo ramificado, 3 expressões, legenda acessível e log.

## F3: Investigação e padrões (o núcleo That's-Not-My-Neighbor)

- **Retratos modulares:** o cliente é gerado por camadas (corpo, cabeça, cabelo, roupa, acessórios, **sinais**).
- **Catálogo de sinais (tells):**
  - **Físico:**
    - arranhões no pescoço ou nas mãos, curativo fresco, unhas sujas;
    - manga molhada, marca de aliança sem aliança, roupa do avesso;
    - barro no sapato (o tipo de solo bate com o do tapete).
  - **Comportamento:**
    - pressa;
    - insiste em água quente;
    - paga adiantado demais;
    - evita a câmera;
    - conhece o tio demais;
    - a história muda entre a recepção e a entrega;
    - o nome muda entre a ficha e o documento.
  - **Tapete** (revelado na bancada):
    - o padrão do sangue contradiz a desculpa (diz vinho, o luminol mostra arraste);
    - lavagem prévia (`priorWipe`) e sangue de duas épocas;
    - cabelo ou fibra estranha;
    - **pedaço recortado de propósito** (avaria com borda reta, usando RugDamage);
    - etiqueta de outro dono;
    - solo de outro bairro.
  - **Documento:**
    - recorte de desaparecido com o mesmo tapete ou endereço;
    - recibo antigo do tio para a mesma peça;
    - recado da secretária que desmente a história.
- **Ferramentas de investigação na bancada:**
  - lanterna UV e luminol (já existe);
  - pinça para coletar amostra;
  - câmera Polaroid para fotografar evidência;
  - teste de sangue estilizado (Kastle-Meyer).
- **Caderno de evidências** (quadro de cortiça):
  - fotos, recortes e fichas;
  - o jogador liga os sinais ao cliente com barbante;
  - não há medidor de culpa.

**Aceite:** gerador de clientes com papel (`psicopata` ou `inocente`) e sinais que respeitam a regra de justiça, mais um teste automatizado da regra.

## F4: Decisões e consequências (fatia vertical completa)

- **Atirar:**
  - a espingarda do tio fica sob o balcão, e só dá para usar na porta;
  - confirmação em 2 tempos (tirar a arma; apontar e atirar), com retrato em close;
  - corte de fita.
- **Resultados:**
  - **Psicopata morto:** os desaparecimentos param (recortes), a "reputação" da madrugada sobe, a CAM 04 registra algo no porão, e o arco do tio avança.
  - **Inocente morto:** consequência pesada. Polícia, perda do laboratório, final ruim, ou a fita que repete a cena nas anomalias.
  - **Psicopata liberado:** novas vítimas nos recortes. Ele pode voltar, e pode vir atrás de você.
  - **Cúmplice** (limpou e entregou): muito dinheiro, suspeita alta e flags de chantagem.
  - **Polícia:** chega às vezes, atrasada. Se você já limpou a prova, a suspeita cai em você.
- **Medidores:**
  - dinheiro;
  - dívida (Benny);
  - suspeita (polícia);
  - **nervos**: aumenta as distorções do VHS e treme a mira.

**Aceite (FATIA VERTICAL):** 3 noites jogáveis do começo ao fim, com 1 psicopata, 1 inocente enganoso e 1 cúmplice, em 3 desfechos distintos.

## F5: Tutorial e onboarding

- **Começa com as 5 ferramentas** (pressão, produto, rotativa, rodo e aspirador), todas em versão básica. As melhorias trocam o **nível** da ferramenta e não liberam a ferramenta.
- **Tutorial = a primeira fita do tio** ("Se você está vendo isso, eu morri..."). O narrador e o tio guiam:
  1. um tapete diurno simples, uma ferramenta por vez, com etapas que destravam por ação (jato → produto → rotativa → rodo → aspirador);
  2. a porta: um cliente inocente ensina a ficha, a câmera e o olho mágico;
  3. a primeira noite curta: luminol, prazo e entrega.
- Pode ser pulado e revisto no menu. Dicas contextuais aparecem uma vez pela legenda (narrador), não em pop-up.
- A atirar ainda **não** se ensina. Só se descobre a arma ao abrir a gaveta do balcão na noite 2, num momento crítico.

**Aceite:** um jogador novo chega à primeira entrega em menos de 8 minutos, sem ler texto fora da legenda.

## F6: Progressão de riqueza (labs, ferramentas e produtos)

**Laboratórios** (cada um com piso, luz, ralo, ambiente sonoro, capacidade e câmera da porta próprios):

| Nível | Laboratório | Característica |
|---|---|---|
| L0 | Garagem do porão do tio | Concreto, lâmpada nua, ralo que entope, 1 balde. Câmera da porta péssima: poucos sinais visíveis |
| L1 | Oficina do bairro (atual) | Ardósia, extratora, prateleira de produtos |
| L2 | Lavanderia de tapetes | Cerâmica, tanque, 2 bancadas (2 tapetes por turno) e secagem mais rápida |
| L3 | Ateliê de restauro | Madeira, luz difusa, mesa de luz (vê o avesso do tapete), câmera colorida na porta |
| L4 | Laboratório de conservação | Epóxi, fluorescente, câmara de secagem, UV embutido e olho mágico com zoom |

**Laboratório melhor = investigação melhor.** A câmera da porta melhora com o laboratório e mostra mais sinais.

**Ferramentas** (3–4 níveis cada):
- **Pressão:** mangueira de jardim → lavadora 1400 psi → lavadora quente industrial.
- **Rotativa:** escovão manual → rotativa 175 rpm → orbital.
- **Rodo:** borracha → lâmina → rodo extrator.
- **Aspirador:** de pó → extratora → *truckmount*.

As ferramentas melhores ficam visualmente mais novas (o desgaste da ToolModel diminui por nível).

**Produtos** (prateleira com rótulos e preço):
- neutro;
- enzimático;
- oxigênio ativo;
- peróxido (sangue fresco);
- solvente cítrico;
- removedor de ferrugem;
- kit luminol;
- reagente de sangue.

Cada produto tem efeito distinto na simulação e **risco**: misturar cloro com amônia gera gás, os nervos sobem e a tela embaça.

**Economia:** aluguel e juros de Benny por semana. A compra acontece por catálogo de fax entre os turnos.

**Aceite:** os três primeiros laboratórios jogáveis e uma progressão de 10 noites balanceada por playtest.

## F7: Sandbox

- **Modo livre:** qualquer laboratório e ferramenta já comprados e tapetes aleatórios (avaria, sujeira e sangue configuráveis), sem prazo nem história.
- "Tapete do dia" com semente diária, galeria de fotos de antes e depois, e wallpaper (já existe).

## F8: Cenários externos, porão e finais

- **Serviços no local:** motel, funerária, igreja, açougue, ferro-velho e mansão, a partir dos 10 cenários do conteúdo, cada um com piso, ralo e câmera próprios.
- **O porão** (CAM 04): a exploração final, as fitas e as provas que o tio guardou.
- **3+ finais**, conforme dívida, mortes justas e injustas, suspeita e decisão sobre o turno da madrugada.

## F9: Polimento e lançamento

- App desktop com **Tauri 2**, integração Steam com **steamworks.js** (conquistas, nuvem) e PWA (vite-plugin-pwa) para a web.
- i18n (pt-BR e EN) com i18next ou tabela própria. Toda a narrativa já fica em dados.
- **Acessibilidade:**
  - legendas sempre ligadas;
  - tamanho de texto;
  - modo daltônico para o luminol e o sangue;
  - "reduzir movimento" (já existe parcialmente);
  - aviso de conteúdo.
- Telemetria local de playtest: tempo por noite, decisões e acertos de psicopata.

---

## O que mais recomendo

**Novo**
- **Retorno do cliente:** psicopatas liberados voltam com outro tapete e outro nome; o mesmo rosto com detalhes trocados (o eco de *That's Not My Neighbor*).
- **Regras que mudam por noite** (*Papers, Please*): a polícia divulga "procura-se homem com curativo na mão esquerda", e o rádio dá notícias.
- **Rádio e TV na oficina:** o noticiário noturno muda conforme o que você fez.
- **Cliente que espera na porta enquanto você limpa** (nas noites curtas): tensão em tempo real, com batidas na porta.

**Remover**
- Os restos da escova.
- O desbloqueio de ferramentas por compra (vira nível de ferramenta).
- As dicas de texto soltas no HUD que o narrador passa a cobrir.

**Modificar**
- A carreira vira "turnos" (dia/noite numerados, como na campanha).
- A suspeita passa a ter efeito real.
- O quadro de contratos vira a fila da porta.

**Aprimorar**
- O HUD diegético em 1280×720 e no celular.
- A água que cai nos buracos vai para o piso.
- Tinta rosa no modo canvas.
- A RugDamage ganha o tipo "recorte intencional" para a evidência.

**Otimizar**
- Simulação num **Web Worker** (comlink) para liberar o frame.
- Atlas de texturas para retratos e props.
- Cache dos bakes em IndexedDB entre sessões.
- Perfil em máquina fraca.

## Tecnologias e projetos do GitHub

| Uso | Projeto | Observação |
|---|---|---|
| Legenda com digitação, caixas de diálogo e botões | **rexrainbow/phaser3-rex-notes** (phaser3-rex-plugins): TextTyping, TextBox, Dialog | Plugin de cena (`rexUI`) maduro para Phaser 3 |
| Diálogo ramificado | **inkle/inkjs** (linguagem Ink) | O Codex escreve `.ink`; tags para falante, humor e sinal; o compilador roda no build |
| Fluxo do jogo | **statelyai/xstate** ou FSM própria | Turnos, porta, bancada, entrega |
| Simulação fora da thread principal | **GoogleChromeLabs/comlink** | Worker com SharedArrayBuffer/transferables |
| Pixel art | **Aseprite** (aseprite/aseprite) ou **LibreSprite** (grátis); paletas do **Lospec** | Retratos por camadas, exportados em atlas JSON |
| Testes | **@playwright/test** + GitHub Actions | Substitui os scripts de captura avulsos |
| Desktop/Steam | **tauri-apps/tauri** + **ceifa/steamworks.js** | Binário pequeno |
| Web offline | **vite-pwa/vite-plugin-pwa** | |
| Validação do conteúdo no editor | JSON Schema exportado do ContentSchema + **ajv** | O Codex vê erros no editor |
| Phaser 4 | Avaliar quando estiver estável | Não migrar agora; o pipeline WebGL próprio é sensível |

## Formatos de conteúdo novos (integrados em `src/content/` e validados; `content-drafts/` foi aposentado)

- `content-drafts/visitors/<id>.json`: a aparência por camadas e o papel na porta. Campos:
  - `client` (id existente);
  - `role`: `psychopath` | `innocent` | `accomplice` | `victim_family`;
  - `look` { `build`, `skin`, `hair`, `clothes`, `accessories[]` };
  - `tells[]` (ids do catálogo);
  - `alibi`;
  - `returns` (outro nome/tapete se for liberado).
- `content-drafts/tells/<id>.json`:
  - `category`: `body` | `behavior` | `rug` | `document`;
  - `inspect` (fala do narrador ao notar, ≤ 140);
  - `innocentExplanation` (quando aparece em inocente, ≤ 200);
  - `spriteHint` (descrição da camada de pixel art);
  - `minLab` (qual câmera é necessária para ver).
- `content-drafts/dialogue/<client>.ink`: a cena da porta (recepção e entrega) em Ink, com tags `# speaker:`, `# mood:neutral|tense|threat`, `# tell:<id>`.
- `content-drafts/outcomes/<case>.json`: textos de `shot_guilty`, `shot_innocent`, `refused`, `police`, `released`, `accomplice` (≤ 240 cada).
- `content-drafts/labs/<id>.json`, `tools/<id>.json`, `products/<id>.json`: nome, nível, preço, descrição de catálogo de fax (≤ 160), efeito em linguagem de design e risco.
- `content-drafts/tutorial/tape_tutorial.ink`: o roteiro da fita do tio que conduz o tutorial (F5).
- `content-drafts/narrator/<context>.json`: falas curtas do narrador por situação (inspecionar, tapete limpo, prazo, nervos altos), com 3–6 variações cada.
