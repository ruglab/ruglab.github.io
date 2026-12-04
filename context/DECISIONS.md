# Decisions

### ADR-0012 — Identidade procedural e oficina de teste

- 2026-12-03, aceita. Reservar ordinais por IndexedDB e aplicar uma permutação bijetiva de 32 bits. Vincular arte e física à mesma definição versionada e guardar a peça com seu identificador v4. `localStorage` com Web Locks e memória são alternativas em perfil sem IndexedDB.
- A complexidade do desenho é congelada na definição ao aceitar o serviço. Os materiais direcionais usam propriedades derivadas de seed e complexidade, mantendo uma contagem conservativa de massa.
- Usar a oficina normal para jogo corrente e `?dev=1` para testes de interação. O laboratório mantém sua carreira por aba em `sessionStorage` e reserva desenhos e fotos de teste em seus próprios bancos.

### ADR-0011 — Descoberta têxtil, contratos e coleção concluída

- 2026-09-30, aceita. Catálogo de clientes deriva perfis de chegada e orçamento canônico. A história não contorna exigências químicas, secagem ou pagamento idempotente. Novo requisito de chegadas parciais prevalece sobre esconder sempre a estampa inteira: há áreas fisicamente limpas, não apenas alpha cosmético.
- Gramática v3 é opt-in por definição; v1/v2 continuam interpretadas pelo pintor original. Nenhuma migração destrutiva de galeria.
- Foto/galeria e preview/exportação de wallpaper só liberados após `jobProgress.complete`. Registros antigos já salvos pelo gate são aceitos; registros explicitamente incompletos são filtrados. Antes/depois conserva duas capturas reais sem HUD/raio X, não uma reconstrução fictícia da chegada.
- Reconstrução bilinear da crosta e seus tons usa arrays de exibição/cache, invalida vizinhos quando matéria muda e nunca realimenta a física. Espécies móveis continuam agregadas para não ampliar substancialmente o custo da simulação.

### ADR-0010 — Carreira desacoplada da matéria e menus de oficina

- 2026-09-30, aceita. `CareerProgression` mantém XP, caixa, níveis e upgrades; `CareerUI` apresenta a bancada e os objetivos. `equipmentProfile` deriva taxas/alcance sem mutar `GAME_CONFIG` ou substituir ferramentas.
- Não restringir as cinco ferramentas-base necessárias à restauração. Desbloquear variantes profissionais e scanner pelos níveis, compráveis com receita dos serviços.
- Somente `jobProgress.complete` autoriza receita/XP; pagamento idempotente na instância do contrato. Valor em serviço usa máximo progresso alcançado, sem saldo spendable ou farm de ciclos molhar/secar. Novo tapete abandona o serviço sem pagamento.
- Preservar armazenamento local existente sem conta/nuvem. Carreira tem chave versionada própria e validação; galeria antiga é compatível. Dinheiro é moeda fictícia, sem compras reais.
- Inspiração de gestão: https://www.greenheartgames.com/app/game-dev-tycoon/ . Feedback por eventos relevantes: https://arxiv.org/abs/2011.09201 . Nenhuma alegação neurocientífica ou promessa de vício.

### ADR-0009 — Diagonal seletiva e feedback visual com orçamento fixo

- 2026-09-30, aceita.
- Direcionar fluxo diagonal somente onde há momento significativo nos dois eixos. Manter quatro vizinhos no restante, pois oito em toda a grade multiplicaram o custo do benchmark. Compartilhar o limite de saída e os canais conservativos existentes.
- Aparência de água/espuma usa normais locais e atlas cacheado; pulsos de contato são reutilizados, sem corpos físicos nem alteração cosmética do progresso. HUD simplificado preserva cinco atalhos e dica contextual.

### ADR-0007 — Gramáticas versionadas e exportação nativa

- 2026-09-29, aceita.
- `patternVersion: 2` seleciona 12 gramáticas, parâmetros e paleta por seed. Definições anteriores seguem o pintor legado; nenhuma migração destrutiva da galeria.
- Render de wallpaper usa o mesmo pintor em canvas novo na resolução escolhida, sem ampliar screenshot. Layout preserva proporção; crop ou tapete inteiro são escolhas explícitas.
- Histórico local limitado evita repetição recente; não promete unicidade infinita. Exportação da arte não modifica estado de limpeza/conclusão.

### ADR-0008 — Momento conservativo e resposta à hidratação

- 2026-09-29, aceita.
- Reutilizar transporte em grade, acrescentando momento associado a água + 0,08 × espuma. Misturar momento no destino e limitar velocidade evita jato sem continuidade e explosão numérica.
- Erosão hidráulica converte sujeira em suspensão; não apaga massa nem contorna a proteção química. Escova seca solta grãos, umidade/produto controlam transporte e aeração.
- Reconstrução espacial do filme do piso pertence somente ao render e respeita obstáculos. Não suavizar os campos físicos nem mascarar perdas de conservação.

### ADR-0001 — Grade física compacta e textura visual derivada

- Data: 2026-09-13
- Status: aceita
- Contexto: o protótipo precisa de estado espacial real sem exigir fluidos fisicamente completos.
- Decisão: manter canais em `Float32Array` numa grade 190×120 e gerar uma textura canvas derivada.
- Razão: estado determinístico, fácil inspeção e custo adequado ao primeiro corte vertical.
- Consequências: a textura deve ser perfilada e, se necessário, substituída gradualmente por pipeline WebGL.
- Arquivos: `src/rug/RugSimulation.js`, `src/rug/RugRenderer.js`.

### ADR-0002 — Arte procedural sem ativos externos no primeiro corte

- Data: 2026-09-13
- Status: aceita
- Contexto: não há pacote de arte ou protótipo anterior no workspace.
- Decisão: gerar padrão, sujeira e resposta material em código.
- Razão: mantém o protótipo autocontido e torna a transformação testável imediatamente.
- Consequências: a direção artística final exigirá texturas e efeitos mais refinados.

### ADR-0003 — Água superficial, umidade e extração separadas

- Data: 2026-09-13. Status: aceita.
- Rodo devolve parte da umidade à superfície e transporta; aspirador coleta água e resíduos móveis num registro extracted. O aspirador não apaga sujeira aderida.
- Piso mantém poças em grade própria, recebe runoff conservativamente e drena apenas junto ao ralo.

### ADR-0004 — Jobs por seed e renderização desacoplada

- Data: 2026-09-13. Status: aceita.
- Definição versionada permite reconstruir padrão/paleta/sujeira; novo job muda família e paleta. localStorage guarda metadados, não progresso.
- Interpolação visual não modifica a física. Padrão, fibras e piso são cacheados; buffers são reutilizados.
- ToolOrientation suaviza apenas o desenho; ToolModel compartilhado mantém HUD e ferramenta coerentes. Cabeças simétricas usam orientação módulo π.

### ADR-0005 — Materiais, máscara e inspeção

- 2026-09-21, aceita.
- Manchas protegidas são subconjunto de sujeira aderida. Produto é obrigatório para liberá-las.
- Umidade residual persiste; cor seca depende da extração real, não de um bônus cosmético.
- Forma compartilhada por grade, render, piso e progresso. Mudança de dimensões recria material e sincroniza frame.
- Crostas usam limiares espaciais de erosão; raio X lê campos sem modificá-los.
- Conclusão tolera 0,5% de bordas subcélula; galeria IndexedDB só confirma após commit e exclui inspeção.

### ADR-0006 — Orçamento visual e transporte esparso

- 2026-09-21, aceita.
- Bolhas mantêm advecção e massa física; render usa atlas de 16 variantes e quantidade limitada de locais distribuídos pela área.
- Ferramentas locais acumulam deltas apenas em índices tocados; passo físico global permanece conservativo a 60 Hz.
- Crostas só recalculam blocos alterados; mudanças abaixo de tolerâncias visuais acumulam até invalidar o cache.
- Viscosidade da espuma tem limite para evitar que grande concentração bloqueie o escoamento. Limite de saída por passo preservado.

### ADR-0013 — Pele de jogo e execução em tela cheia

- 2026-12-03, aceita. Pedido explícito do usuário: o jogo deve parecer jogo, não site, e rodar sempre em tela cheia em modo app.
- `src/styles.css` substituído integralmente por uma pele única baseada em variáveis (`--ink`, `--panel-bg`, `--font-display`...). Fontes empacotadas localmente (@fontsource), sem CDN. Nomes de classe do DOM preservados para não mexer na lógica da UI.
- `src/ui/AppShell.js` concentra tela de título e tela cheia. Como navegadores só permitem tela cheia por gesto, o jogo reentra na próxima interação (pointerdown/tecla, exceto Esc/F11). Manifesto PWA `display: fullscreen` para instalação; `npm run app` abre janela `--app --start-fullscreen` no Edge/Chrome.
- Alternativas descartadas: Electron/Tauri (dependência grande, contraria deploy estático).

### ADR-0014 — Rotativa, lista do que falta e orientação somente leitura

- 2026-12-03, aceita. A Rotativa é uma ferramenta própria em `RugSimulation.apply`, não um visual alternativo da escova: atua parada (motor), gera espuma limitada por capacidade, usa `releaseEmbedded` (mesma proteção química) e transporte bilinear centrífugo conservativo. Parâmetros em `GAME_CONFIG.tuning.rotary*`.
- O centro do HUD mostra o que falta por tipo (via `inspectionSummary`), não uma porcentagem; o total continua acessível a leitores de tela e para o pagamento proporcional.
- `GuidanceMarks` só lê a simulação. Marcas usam forma (anel tracejado) + texto, não só cor. Parâmetros em `GAME_CONFIG.guidance`.
- Normalização de sujeira por célula usa `soilScale = max(0,25, inicial)` em progresso e inspeção, compartilhada.

### ADR-0015 — Composição de materiais em WebGL com Canvas como reserva

- 2026-12-03, aceita. A física continua na grade CPU. O tapete é composto por um `Phaser.GameObjects.Shader` que lê três texturas de campo (água/espuma/sujeira da espuma; turbidez/produto/umidade; normais da fibra) e a textura Canvas da estampa+crosta. Assim água e espuma ganham resolução de tela sem aumentar a grade.
- O Canvas 2D completo permanece: modo `leve` (`?quality=leve`), renderer não WebGL, raio X e capturas de foto (`redraw({full:true})`). A cena conecta o shader (`attachSurface`), mantendo `RugRenderer` testável em Node.
- Marcas de fibra são só apresentação, desenhadas entre a estampa e a crosta.

### ADR-0016 — Finura da espuma como canal móvel; escova fora do conjunto do jogador

- 2026-12-03, aceita. `foamFine` guarda espuma × finura (0 grossa, 1 creme). É transportado com a mesma mobilidade da espuma, por isso a finura viaja com a bolha. O produto gera pouca espuma grossa (0,2); a Rotativa gera espuma fina (0,92) e refina a existente. O decaimento depende da finura e a espuma engrossa com o tempo.
- O shader não varia a escala da malha por pixel, porque isso cria estrias. Usa camadas fixas grossas e finas, ponderadas pela finura.
- Escova removida do TOOLS e da loja; o ramo `brush` da simulação permanece para testes e para saves antigos.
- NapMarks usa um mapa cinza opaco em soft-light (substituição, não acumulação).

### ADR-0017 — O jogo é uma fita VHS: pós-processamento WebGL + camada DOM

- 2026-12-03, aceita. Um único PostFXPipeline na câmera principal aplica a degradação de fita com 6 leituras de textura por pixel, em highp. O mediump criava colunas visíveis. Os deslocamentos ficam abaixo de um pixel fora da faixa inferior, então a mira não se desloca.
- Scanlines, grão e OSD ficam numa camada CSS acima de tudo, porque também precisam cobrir o HUD HTML. Não há JS por frame, só o relógio uma vez por segundo.
- A identidade retrô é de material, não só de filtro. `styles-retro.css` sobrescreve paleta e materiais sem tocar no layout de `styles.css`, o que deixa a troca reversível.
- `?vhs=0` desliga o filtro e a camada. Com `prefers-reduced-motion`, as anomalias são suprimidas.

### ADR-0018 — Música procedural com agendador no relógio do AudioContext

- 2026-12-03, aceita. O agendamento usa lookahead (setInterval de 30 ms, janela de 0,3 s) e as notas são programadas no tempo do AudioContext. O rubato e a humanização são aplicados ao tempo programado, não ao timer.
- A harmonia é uma cadeia de Markov com tensão por acorde. A tensão do jogo puxa a escolha, e `resolve()` força um caminho até a tônica. Os instrumentos são sintetizados, com reverb por convolução e um tape delay com wow. Não há arquivos de áudio.

### ADR-0019 — Física a 30 Hz, permeabilidade e respingos conservativos

- 2026-12-03, aceita. O passo fixo é 1/30 s. `FluidVisualState` interpola a apresentação. Redesenho e atualização de UI não coincidem com um passo de física no mesmo frame, a menos que estejam atrasados.
- A permeabilidade é um mapa fixo semeado por tapete que multiplica a vazão entre células. Os respingos movem uma fração dos canais móveis de uma célula de origem para blobs de pouso via `depositBilinear`, o que conserva a massa.
- `NapField` é apenas apresentação. Ele não altera a limpeza.

### ADR-0020 — Cenário como campos de altura cozidos

- 2026-12-03, aceita. Os props deixam de ser desenhos vetoriais. Cada um vira um campo de altura com albedo, especular e cobertura, iluminado offline (Lambert + Blinn-Phong, AO por diferença de altura, sombra por ray-march) e cozido uma vez em canvas com supersampling 2×. Não há custo por frame.
- O tapete recebe um acabamento por nós em TextileSurface: os padrões continuam vetoriais, e a aparência artesanal é um pós-processo compartilhado com o wallpaper.

### ADR-0021 — Narrativa como dados (src/content)

- 2026-12-03, aceita. Clientes, casos, recados, recortes, fitas, mistérios, anomalias, slogans e cenários são objetos JSON, um por arquivo, validados por ContentSchema em `npm test`. O motor só lê; outro agente (Codex) pode expandir o conteúdo sem tocar em código. Vite carrega por import.meta.glob; os testes leem do disco.

### ADR-0022 — Sangue como canais conservativos e veredito por luminol

- 2026-12-03, aceita. Sangue fresco, fixado e vestígio são campos fixos; sangue dissolvido (água rosada) é um canal móvel. Água quente fixa, água fria e rotativa soltam, enzima digere. A entrega mede `bloodEvidence()` (visível / vestígios) e decide pagamento e suspeita. Massa conservada nos testes.

### ADR-0023 — HUD diegético cozido em runtime

- 2026-12-03, aceita. Painéis do HUD são objetos do cenário (prateleira, prancheta, caixa de controle, registradora, bancada). HudMaterials cozinha as texturas com bakeLit no tamanho do elemento e recozinha via ResizeObserver; o CSS só posiciona e imprime. Sem textura, há cor de fallback.

### ADR-0024 — Avarias do tapete fazem parte do objeto

- 2026-12-03, aceita. `definition.wear` (0..1, semeado por cliente; alguns tapetes ficam em 0) gera um perfil determinístico em RugDamage. Buracos, mordidas, rasgos e núcleos de queimadura saem do `surfaceMask` e do alfa da textura (o shader já descarta alfa zero). Franja, aros desfiados, queimaduras e pelo comido são só aparência. Nada disso é sujeira nem entra no progresso.

### ADR-0025 — Premissa da porta: investigar, decidir, atirar

- 2026-12-03, aceita pelo usuário. O jogo combina o sandbox de limpeza com recepção na porta (CAM 01), padrões em cliente/tapete/documento e decisão irreversível (aceitar, recusar, polícia, atirar). Regras: justiça (psicopata com ≥3 sinais em ≥2 categorias), certeza do jogador (sem medidor de culpa), violência por insinuação. Plano em docs/ROADMAP.md (F0–F9); conteúdo novo em content-drafts/ até o esquema existir.

### ADR-0026 — Integração da Porta v2: coleções, Ink e estado de campanha

- 2026-12-03, aceita. Os formatos da porta viram coleções validadas em `src/content` (`visitors`, `tells`, `outcomes`, `narrator`, `labs`, `tools`, `products`) e `content-drafts/` sai do projeto. Diálogos ficam em `src/content/dialogue/*.ink`; `scripts/compile-ink.mjs` valida as tags (speaker, mood, tell, wait) e gera `src/generated/ink` (ignorado pelo git) antes de dev, build e test.
- Estado da campanha em `career.state.campaign`, sem subir a versão do save; carreiras com serviços pulam o tutorial. Regras puras e testáveis em `Campaign.js`; identidade segue `returnOf`; flags `atirou_/liberou_/denunciou_/recusou_<cliente>` disparam retornos.
- Decisão: atirar em culpado +1 de suspeita; em inocente +5 e dois inocentes encerram (`preso`); suspeita ≥ 12 encerra (`investigado`). Entregar a culpado com veredito limpo conta como cúmplice. Rebobinar zera campanha, flags, casos e suspeita, mas mantém dinheiro, equipamento e galeria.
- Serviços do Livro (C) e `?sandbox`/`?case` não passam pela porta.

### Piloto visual PS1 VHS — ativos raster e sinais condicionados

- 2026-12-03, aceita. O jogo usa artes WebP com alternativa procedural. A aplicação centraliza URLs e cache de imagens em `VhsArt.js`. O nome de apresentação do alias não redefine a identidade visual. A arte que não consegue representar um sinal ativo volta ao desenho procedural.
- O efeito VHS continua na câmera e na camada DOM. As imagens-mestre não incluem estática ou textos de câmera. A prévia isolada reutiliza a porta e volta à bancada sem gravar uma decisão.

### ADR-0027 — HUD de objetos soltos, sem faixas

- 2026-12-04, aceita pelo usuário ("tudo deve ser simulado como um objeto físico e não painéis"). Substitui a parte de layout da ADR-0023: a prateleira do topo e a bancada da base saem. O chão da oficina passa por baixo de tudo, e cada leitura é um objeto solto, levemente girado, com a própria sombra:
  - prancheta com a ordem de serviço e a etiqueta MENU;
  - bilhete "A fazer" preso com fita, circulado e riscado a lápis;
  - lata de dinheiro com etiqueta de fita-crepe, crachá com tira de furos (XP) e etiqueta de preço do serviço;
  - higrômetro com ponteiro e chaves de alavanca do jato;
  - ferramentas (arte do GPT) soltas num tapete de borracha, levantadas quando em uso;
  - post-it com a dica.
- O fim do turno virou a mesa do amanhecer: caderno do Benny, secretária eletrônica com bilhetes de transcrição, jornal e papel de fax. O título usa a arte-chave do GPT em tela cheia, com fitas VHS como menu.
- Texturas cozidas por `HudMaterials` (bakers `paper`, `tin`, `mat`, `meter`, `sticky`). O layout fica em `src/styles-objects.css`, carregado por último, com o escopo `.hud-objects`. Foco em PC e tablet. O celular fica para depois.

### ADR-0028 — Dívida do Benny como objetivo da campanha

- 2026-12-04, aceita. A campanha ganha meta e final bom: três parcelas (R$ 600, 1.200 e 1.800) vencem nos dias 3, 6 e 9 e são cobradas do caixa na manhã seguinte (`settleDebt`, puro, em `Campaign.js`). Uma parcela não paga vira juros de 30% na seguinte. Duas faltas, ou a última, levam ao final `cobrado`. Pagar tudo leva a `quitado`, ou a `quitado_atraso` se houve atraso. Os finais vistos ficam em `career.state.endings`. O estado fica em `campaign.debt`, e saves antigos começam sem nada pago.

### ADR-0029 — Câmera com zoom e governador de qualidade

- 2026-12-04, aceita (pedido do dono: zoom/pan limitado; "tá travando em tablet").
- O zoom é da câmera principal do Phaser (de 1 a `view.maxZoom`), e o pan fica preso à sala. Todos os sistemas leem coordenadas de mundo por `scene.worldPoint(pointer)`; o HUD em DOM não é afetado.
- `PerfGovernor` começa no modo leve em ponteiro grosso (toque) e cai para ele com FPS abaixo de cerca de 42 por 1,5 s. Não volta atrás durante a sessão. O modo leve troca fidelidade temporal (a água a 22 Hz e o piso podendo correr em câmera lenta) por quadros estáveis. `?lite=1` e `?lite=0` forçam o modo.
