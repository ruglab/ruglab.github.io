# Identidade visual e intro

2026-12-03. Proposta de direção, ainda **não implementada**. Ela parte da skin atual (`src/styles.css`, `src/ui/AppShell.js`) e complementa ART_DIRECTION, UI_UX e AUDIO_ASMR. Se houver conflito, valem ART_DIRECTION (materiais no mundo) e UI_UX (comportamento do HUD).

## 1. Pilares

1. **A faixa limpa é a marca.** O momento que define o jogo é uma faixa nítida que atravessa a sujeira e revela cor. Logo, intro, ícone, carregamento e recibo usam esse mesmo gesto: diagonal, borda nítida, sujo de um lado e cor do outro.
2. **Mundo material, interface de brinquedo.** O tapete, a água e a espuma tendem ao realismo: fibra, brilho molhado, bolhas. A UI é chunky, com contorno grosso `--ink`, bevel e cores saturadas. As duas camadas não se misturam. A UI não usa textura realista, e o mundo não usa contorno preto.
3. **O tapete é o protagonista e o placar.** Nenhum elemento de UI, partícula de celebração ou texto fica sobre a área restaurada. A recompensa é ver a peça.
4. **Oficina de bairro com orgulho.** A oficina começa modesta e gasta, em madeira, papel, metal velho e luz quente de luminária. O tom é artesanal brasileiro, sem nostalgia de faroeste e sem copiar nenhuma marca.

Princípios extraídos da pesquisa (só princípios, nada copiado):
- Recompensar cada **elemento concluído** com um aviso audiovisual curto e localizado, e manter o resto fora do caminho do jogador.
- Não distorcer o objeto limpo, porque autenticidade dá credibilidade à revelação.
- Primeiro garantir a legibilidade pelo **valor** (claro/escuro). Só depois criar atmosfera com matiz e saturação, guiado por um guia de estilo curto e explícito.
- Vídeos de limpeza funcionam pela estrutura **bagunça → solução → revelação**, pelo contraste antes/depois, pela compressão de tempo, pelo som e pela sensação de controle. O jogo traduz isso em gesto, não em contador.

## 2. Logo

**Wordmark (atual, mantido):** `RUG LAB` em Lilita One. RUG em `--gold`, girado -3°. LAB em `--orange`, girado +4°. Contorno `--ink` (text-stroke 0,9vw, `paint-order: stroke fill`) e sombra sólida de 0,08em. O kicker "Oficina de restauração" fica em `--teal` caixa-alta espaçada, e a tagline "Lave. Esfregue. Seque. Revele." em Nunito 800 `--cream`.

**Emblema proposto: "tapete-faixa".**
- Um retângulo de tapete com cantos levemente arredondados, franja curta (5 a 7 fios) nos lados menores e contorno `--ink` de 3 px.
- Uma faixa diagonal de cerca de 35% da largura cruza a peça a ~20°. Fora dela, o tapete está sujo, em marrom-barro chapado com 3 ou 4 grãos. Dentro dela, aparece um losango kilim em `--pink`, `--gold` e `--teal` sobre `--paper`.
- A borda da faixa é dura e reta, sem degradê. Esse é o "corte" do rodo.
- Variante 1 cor: só `--ink` sobre `--paper`, com a faixa vazada.

**Usos:** favicon/ícone PWA (só o emblema), carregamento (a faixa avança como barra de progresso), carimbo do recibo e da galeria, e o canto do wallpaper exportado (discreto, 30% de opacidade, opcional).

**Regras:**
- Área livre mínima = altura do L de LAB.
- Wordmark com no mínimo 48 px de altura, e emblema sozinho abaixo disso.
- Nunca deixar o logo sobre o tapete durante o jogo.
- Não mudar as rotações, não aplicar gradiente nas letras e não usar outline de outra cor.
- No título, o emblema pode ficar à esquerda do wordmark, ou acima dele no retrato.

## 3. Cores: papéis

### UI (variáveis existentes em `styles.css`)

| Variável | Papel na UI |
|---|---|
| `--ink` #1b1310 | Contorno, sombra sólida, texto sobre claro |
| `--wood-0/1/2` | Painéis, bandeja e diálogos (madeira quente) |
| `--cream` / `--cream-dim` | Texto principal e secundário sobre madeira |
| `--paper` / `--paper-ink` | Recibo, contratos, bilhete de cliente, álbum |
| `--gold` | Logo RUG, dinheiro, foco (`:focus-visible`), patente |
| `--orange` / `--orange-dk` | Logo LAB, ação de foto/destaque, aviso suave |
| `--green` / `--green-dk` | Ação "ir" (JOGAR, próximo tapete, comprar), concluído |
| `--teal` / `--teal-dk` | Kicker, ferramenta ativa, informação |
| `--pink` | Fechar, erro, mancha profunda no raio X |
| `--blue` | Água e umidade em indicadores e no raio X |
| `--violet` | Produto em indicadores e no raio X |

Legenda do raio X (UI_UX): vermelho→`--pink`, amarelo→`--gold`, roxo→`--violet`, azul→`--blue`, verde escuro→`--green-dk`. Essas cores existem **só** em overlays e indicadores.

### Mundo (materiais, não usam a paleta da UI diretamente)

Os tokens devem morar centralizados na configuração de render, não no CSS. Os valores abaixo são de partida.

| Material | Direção |
|---|---|
| Poeira seca | Cinza-bege #9a8b78 a #b8a990, fosco, granulado fino; esbranquiça o tapete |
| Barro/crosta | #6b4a2e → #8a6440 nas bordas secas, rachado; escurece (#4a3220) quando úmido |
| Café/vinho | Halo #5a3418, com borda mais escura que o centro (anel de evaporação) |
| Espuma limpa | Branco-lilás #f3eefc, com microbolhas e realce especular pequeno |
| Espuma suja | Interpola para #b59a7a → #7a5a3e conforme a sujeira carregada. A espuma marrom é prova visual de trabalho |
| Produto | Violeta translúcido derivado de `--violet`, menos saturado e com opacidade ≤ 0,35. Nunca neon |
| Água limpa | Sem cor própria: escurece a fibra e cria brilho direcional |
| Água suja | Filme castanho translúcido; turbidez proporcional à sujeira suspensa |
| Fibra molhada | Mesma matiz da estampa, com valor −15 a −25% e saturação +5% |
| Fibra seca restaurada | Cor plena da estampa. É o único lugar com saturação máxima no mundo |

Regra de valor: antes de cada tela, conferir em escala de cinza. Sujo é médio e fosco, molhado é escuro e brilhante, limpo e seco é claro e saturado.

## 4. Tipografia

- **Lilita One** (`--font-display`): logo, títulos, botões, valores (dinheiro, total) e teclas `kbd`. Sempre com contorno ou sombra `--ink`, e sem itálico.
- **Nunito Variable** (`--font-body`): texto corrido, dicas, recibo e descrições, em peso 700 a 800 e no mínimo 13 px.
- Caixa-alta só em kicker e rótulos curtos (≤ 3 palavras). Frases ficam em caixa normal, em português brasileiro, no imperativo curto ("Enxágue de novo").
- Números de dinheiro em `R$ 180` usam algarismos tabulares (`font-variant-numeric: tabular-nums`) quando animados.

## 5. Iconografia

- As ferramentas são representadas **pelos próprios modelos desenhados no jogo** (UI_UX). Não há ícone genérico de biblioteca.
- Ícones utilitários (som, tela cheia, galeria, menu) têm traço de 3 px `--ink`, preenchimento `--cream` e cantos arredondados, sobre uma grade de 24 px.
- Os estados de material usam formas além da cor, por acessibilidade: gota (água), bolhas (espuma/produto), grão (sujeira), anel (mancha).

## 6. Movimento e feedback

| O que | Como | Duração |
|---|---|---|
| Botão | Afunda 4 px no `:active`, sobe 1 px no hover (já existe) | 70 ms |
| Painel/diálogo | Entra com escala 0,96→1 e opacidade | 160–220 ms, ease-out |
| Troca de ferramenta | Halo teal + pequeno "pop" do modelo (escala 1,08→1) | 120 ms |
| Setor concluído | Nota sonora localizada + brilho de fibra de 1 frame suave **fora** da área (contorno da região, não preenchimento) | ≤ 300 ms |
| Dinheiro/XP | Contagem no HUD, longe do tapete | 400–700 ms |
| Conclusão | Primeiro 1,5 s de tapete limpo sem UI, depois o recibo desliza da borda | 1,5 s + 300 ms |

**Nunca:**
- Confete, estrelas, texto "Perfeito!" ou partículas sobre o tapete.
- Tremer a câmera por recompensa.
- Pulsar elementos de UI durante o gesto.
- Timers de pressão, recompensa aleatória ou recompensa por login.

O "viciante" vem só da revelação e da evolução das ferramentas. `prefers-reduced-motion` desliga flutuações decorativas (`rug-float`, `play-pulse`) e encurta a intro (ver §8).

## 7. Realismo de materiais

A meta é que fibra, crosta, espuma, filme de água e ferramenta sejam superfícies distintas sob **uma** luz (luminária quente acima e à esquerda).

- **Fibra:** direção do pelo visível (veios curtos e anisotrópicos). O pelo alto tem variação de valor por tufo, e a trama plana tem um grid sutil.
- **Brilho molhado:** realce especular fino e alongado na direção do pelo, mais forte logo após o enxágue. Ele some com a extração. É o sinal principal de "ainda úmido".
- **Espuma:** microbolhas com borda clara e centro translúcido. Ela acumula à frente do rodo, encolhe sob o jato e escurece com sujeira (§3).
- **Marcas da enceradeira rotativa:** arcos concêntricos sobrepostos no rastro da escova rotativa, visíveis no produto e na espuma e apagados pelo enxágue. Esse é o gesto icônico dos vídeos.
- **Rodo:** faixa de borda dura, crista de água suja à frente e filme fino atrás. É o mesmo corte do emblema.

**Caminho técnico em etapas (Phaser 3.90):**
1. **Agora (Canvas/WebGL básico):**
   - As texturas atuais de RugRenderer e TextileSurface passam a ter um **mapa de valor** (fibra pré-renderizada em cache) multiplicado pela umidade.
   - Brilho molhado como sprite aditivo de baixa resolução, mascarado pela umidade.
   - Marcas rotativas desenhadas na camada de produto e espuma.
   - Nada disso depende de shader.
2. **Depois (só WebGL, opcional):**
   - FX de pré e pós-processamento do Phaser 3.60+ (`preFX`/`postFX`: brilho suave e vinheta na luminária, deslocamento leve sob a água corrente).
   - Pipeline `Light2D` com normal map da fibra, gerado proceduralmente por família de fibra, para relevo e brilho direcional.
   - Atenção: o Light2D só ilumina objetos com normal map, e há relato de rotação ignorada em containers.
3. **Fallback leve obrigatório:**
   - Uma opção de qualidade (Leve/Normal/Alta) centralizada na configuração. A Leve desliga o FX e o Light2D e mantém o etapa 1.
   - A mesma peça deve ser concluível com a mesma técnica em qualquer qualidade (PROMPT-MESTRE §6).
   - Cada etapa entra só com medição antes e depois no mesmo cenário (PERFORMANCE).

## 8. Intro: storyboard

**Objetivo:** em até 5 s o jogador entende "tapete sujo → faixa limpa → cor", e com 1 toque está no serviço de Dona Lúcia. O título vira uma **cena diegética da oficina**, não um cartaz.

**Cena:** vista de cima de uma bancada de madeira gasta sob uma luminária. Um tapete pequeno e sujo, em barro e poeira, ocupa o centro. Sob a sujeira está tecida a estampa do emblema, com o losango kilim. Logo e botão ficam na UI DOM, por cima, fora do miolo do tapete.

| t (s) | Imagem | Som |
|---|---|---|
| 0,0–0,5 | Tela `--ink`; a luminária acende com 2 piscadas e um cone quente se abre | silêncio (áudio ainda bloqueado) |
| 0,5–1,5 | Bancada e tapete sujo aparecem; partículas de poeira flutuam no cone | — |
| 1,5–2,7 | Um rodo (só a lâmina, sem personagem) cruza em diagonal e abre a **faixa limpa**: a estampa surge com borda dura, e uma crista de água suja sai pela borda | — |
| 2,7–3,3 | Wordmark RUG LAB "carimba" acima da faixa (escala 1,15→1, 180 ms, sombra sólida aparece) | — |
| 3,3–3,8 | Kicker e tagline entram; JOGAR habilita quando os assets estão prontos ("Carregando…" até lá) | — |
| 3,8→ | **Loop de espera:** poeira no cone, gota ocasional na crista, `rug-float` sutil, `play-pulse` no botão | — |

A intro antes do toque é **muda por design**: navegadores criam o `AudioContext` suspenso até um gesto. Ela precisa funcionar 100% sem som.

**Primeiro toque (JOGAR, Enter ou Espaço):**
1. No mesmo manipulador, **primeiro** chamar `requestFullscreen()`, sem `await` de nada antes. A ativação transitória é curta, e uma segunda chamada no mesmo gesto falha. O `AppShell.enterFullscreen` atual já é chamado primeiro, e isso deve ser mantido.
2. Em seguida, criar ou dar `resume()` no `AudioContext` do WorkshopAudio. Se o modo tela cheia falhar (iPhone, recusa), seguir sem bloquear, e `keepFullscreen` tenta de novo no próximo gesto.
3. **Batidas sonoras pós-toque** (síntese, sem downloads, coerente com AUDIO_ASMR):
   - clique grave da luminária (0 ms);
   - partida do motor da enceradeira rotativa subindo de tom (0–600 ms);
   - chiado de água varrendo (300–900 ms);
   - caindo para o ambiente da sala.
4. **Transição** (0–900 ms): a escova rotativa passa em espiral sobre a cena e deixa arcos de espuma que cobrem a tela como uma wipe. A espuma se desfaz e revela a **sala de Dona Lúcia**, com o tapete dela no centro, ~42% coberto de poeira e café.
5. **Bilhete de serviço** em `--paper` num canto, nunca no centro: "Dona Lúcia · tapete da sala · poeira e café". Ele some no primeiro gesto.
6. Uma única marca acessível indica onde passar. A primeira passada abre a faixa na poeira, e o anel de café continua visível (PROMPT-MESTRE §1). Do toque ao primeiro gesto útil: ≤ 2 s.

**Pular e repetir:**
- Qualquer toque ou tecla antes de 3,8 s **completa a revelação instantaneamente**, sem iniciar o jogo, para evitar toque acidental. O toque seguinte em JOGAR inicia.
- Sessões seguintes (flag local) usam uma revelação de 1,2 s.
- `prefers-reduced-motion` mostra o quadro final estático.
- `?play` continua pulando tudo (automação).
- Com carreira em andamento, o botão vira **CONTINUAR**, e a transição leva à oficina ou ao serviço retomado em vez da sala de Dona Lúcia.

**Implementação incremental sugerida:**
- **(a)** Versão CSS/DOM: o `.title-rug` atual vira o tapete sujo com uma máscara `clip-path` animada para a faixa, sem custo de Phaser.
- **(b)** Depois, uma `TitleScene` Phaser que reutiliza o RugRenderer e as camadas reais de contaminação. Assim a intro mostra o mesmo material do jogo.

Nos dois casos, o build jogável é preservado.

## 9. Coerência: checklist

- Logo, ícone, carregamento e recibo usam o corte diagonal da faixa.
- UI: contorno `--ink` e bevel. Mundo: sem contorno, com luz única.
- Saturação máxima só no tapete limpo e seco e nos botões de ação.
- Nenhuma celebração sobre o tapete, e números longe do centro.
- Toda tela é legível em escala de cinza e sem áudio.

## Fontes

- https://80.lv/articles/level-design-of-powerwash-simulator
- https://kotaku.com/powerwash-sim-devs-on-making-cleaning-fun-advanced-cro-1847319502
- https://store.epicgames.com/news/powerwash-simulator-2-futurlab-interview-nick-mccarthy-sequel-add-leave-out
- https://kotaku.com/some-pixel-art-from-the-team-behind-unpacking-1848072044
- https://80.lv/articles/how-dorfromantik-expands-its-cozy-world-through-minimalist-design
- https://www.gamedeveloper.com/design/the-methodical-catharsis-of-tidying-in-a-little-to-the-left
- https://www.discovermagazine.com/mind/why-deep-cleaning-videos-are-so-satisfying-to-watch
- https://www.bustle.com/wellness/cleaning-organizing-videos-soothing-experts
- https://greenmatters.com/living/rug-cleaning-asmr
- https://www.gamedeveloper.com/design/splash-screens-are-wrong
- https://www.gameanalytics.com/blog/create-immersive-game-intros
- https://developer.chrome.com/blog/web-audio-autoplay
- https://developer.chrome.com/blog/autoplay
- https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen
- https://www.freecodecamp.org/news/fullscreen-api-javascript-wake-lock/
- https://docs.phaser.io/phaser/concepts/gameobjects/light
- https://github.com/phaserjs/phaser/issues/6086

## Direção atual (2026-12-03): fita de segurança de 1997

O jogo é a gravação de uma câmera de segurança numa pequena oficina de tapetes, em 1997. A estética é retrô, nostálgica e tem 1% de mistério. Cada elemento do HUD é um objeto físico da época:

| Elemento | Objeto da época |
|---|---|
| Painéis | plástico preto fumê de videocassete, com parafusos e serigrafia cinza |
| Números e listas | mostrador VFD ciano (#9ff7e4) em VT323, com brilho |
| Nome do cliente | fita DYMO vermelha em relevo |
| Ferramentas | teclas de borracha com LED vermelho de "ligado" |
| Papel (contratos, recibo) | formulário contínuo com furos de tracionador e faixas verdes |
| Título | capa de VHS, Anton cromado → pôr do sol, com desregistro RGB |

Cor é racionada: cinzas de plástico, ciano VFD, vermelho REC e âmbar. **A cor pertence ao tapete.**
