# Project State

## Expansão da arte PS1 VHS

- 22 imagens-mestre e 112 arquivos WebP para o jogo. A prévia de arte carregou as 32 imagens-mestre, incluindo as 10 do piloto.
- O olho mágico usa fundo raster e centraliza o Canvas do retrato. A mesa do amanhecer, as fitas, o jornal, os ícones dos controles e parte do HUD usam texturas raster pelo CSS.
- A integração JavaScript dos visitantes, da CAM 01 diurna e das ferramentas em uso segue na [issue #33](https://github.com/ruglab/ruglab.github.io/issues/33).

## Overhaul gráfico, musical e de progressão — 2026-12-04

- HUD de objetos soltos sobre o chão (ADR-0027): prancheta, bilhete "A fazer", lata e crachá, higrômetro, ferramentas no tapete de borracha e post-it. O layout fica em `src/styles-objects.css` e as texturas em `HudMaterials`. Verificado em 1280×720, 1280×800 e 1024×768. O celular fica fora por decisão do dono.
- O título usa a arte-chave do GPT e tem fitas VHS como menu. O fim do turno é a mesa do amanhecer, com o caderno do Benny.
- Trilhas `night`, `door`, `shift` e `ending` estão em `src/audio/music/Scores.js`. O `CampaignDirector` troca a trilha conforme o lugar.
- A dívida do Benny é a meta da campanha (ADR-0028): parcelas nos dias 3, 6 e 9 e cinco finais.
- Limpeza mais rápida (raios e taxas em `GameConfig`, limiares em `JobProgress`). Marcadores de resíduo aparecem com menos de 30% restante (`GuidanceMarks.drawResidue`).
- Verificado: `npm test` 138/138, `npm run build` e `door-e2e` (três noites, com a primeira parcela cobrada no dia 4) sem erro de console. A trilha nova ainda não foi ouvida por uma pessoa.

## Escritório local

- O botão **Abrir Claude no terminal** abre o Claude Code na pasta do RUG LAB, ao lado do atalho do Codex. `CLAUDE.md` aponta para as instruções do projeto, o piloto jogável e o código do painel.
- A divisão por rodadas inclui o código de `Diretor-RUG-LAB/` na área do Claude. O escritório ainda está no checkout local. Clones de rodadas só recebem seus arquivos quando entrarem na `main`.

## Porta v2 integrada — 2026-12-03

- Publicação atual: https://ruglab.github.io (branch `gh-pages`, deploy manual a partir da `main`). Repositório público `ruglab/ruglab.github.io`. A menção ao chatgpt.site mais abaixo é histórica.
- Campanha jogável: campainha → CAM 01 (câmera, olho mágico, ficha, jornal, caderno) → aceitar/recusar/polícia → bancada → entrega na porta → fim do turno (secretária, jornal, fax). Gaveta e espingarda a partir da noite 2. Suspeita ≥ 12 ou dois inocentes mortos encerram a fita; rebobinar mantém dinheiro, equipamento e galeria.
- Estado em `career.state.campaign` (save v1 inalterado; carreiras com serviços pulam o tutorial). Regras puras em `src/campaign/Campaign.js`; cola com a cena em `CampaignDirector.js`; UI em `DoorUI`, `CaptionStrip` (legendas e fita do tio) e `ShiftEndUI`.
- Conteúdo: 33 visitantes, sinais, desfechos, narrador, laboratórios, ferramentas e produtos em `src/content`, validados; 35 roteiros Ink compilados antes de dev, build e test.
- Verificado: `npm test` 134/134, `npm run build`, e `tests/door-e2e.mjs` no Chromium (tutorial dia/noite, inocente enganoso, Ventura liberada, retorno como Hugh Fen, polícia, jornal, secretária, recarga do save) sem erro de console.
- Depende de fases futuras: visual por laboratório, ferramentas de trabalho do fax unificadas com a loja (U), efeito dos produtos (F6), voz, gerador procedural de casos.

## Piloto visual PS1 VHS — 2026-12-03

- Dez imagens-mestre autorais e recortes para o jogo. A abertura, a CAM 01 noturna, o piso, o HUD e os rostos de Victor, Harvey, Ellis e Nora já usam os novos ativos no checkout local.
- `/art/preview.html` mostra a galeria. `/?play&case=ventura_escritorio&art-door=ventura` abre a porta em modo de inspeção visual e permite voltar à bancada. `art=classic` seleciona a arte procedural.
- Verificação local de galeria, título, inspeção da ficha, retorno à bancada, ícones e piso. O piloto ainda está em revisão para expansão de elenco e demais cenários. Ver [VHS_ART_PILOT](../docs/VHS_ART_PILOT.md).

## Noite, conteúdo, HUD embutido e avarias — 2026-12-03

- Fase 1 da história implementada: sangue (fresco, fixado, vestígio, água rosada), água fria/quente (T), lanterna de luminol (L), prazo até 06:00 e veredito de entrega com suspeita na carreira (`suspicion`, `flags`, `cases`).
- Conteúdo em `src/content` (ADR-0021). Em jogo: `cases` e `clients`. Armazenados para as próximas fases: `messages`, `clippings`, `tapes`, `mysteries`, `anomalies`, `ghosts`, `scenarios`. `?case=<id>` abre um caso.
- HUD diegético (`HudMaterials.js`, `styles-diegetic.css`): prateleira no topo, bancada na base.
- Tapetes avariados (`RugDamage.js`, ADR-0024) e ferramentas com marcas de uso (`ToolModel.js`). `?wear=0..1` para pré-visualizar.
- 122 testes; build ok; capturas sem erros de console.

## Fita de 1997: identidade retrô, música, fibra penteada e respingos — 2026-12-03

- O jogo é apresentado como gravação VHS de uma câmera de segurança. `VhsPipeline` (PostFX WebGL) faz o borrão de croma YIQ, o tremor de linha, a faixa de troca de cabeça, o tracking raro, a luz da lâmpada, o grão e os dropouts. `FootageOverlay` é uma camada CSS/DOM com scanlines, grão, barra rolante e OSD em VT323 (PLAY/REC, CAM 02, relógio de 1997). `?vhs=0` desliga as duas camadas.
- 1% de mistério: a cada 70–170 s a fita perde o tracking. Uma em cada quatro vezes, o OSD mostra por um instante "CAM 04 · PORÃO 03:33:33" e a música dá um warble. Nunca há jump scare.
- Toda a interface ganhou a identidade retrô em `src/styles-retro.css`, carregado depois de `styles.css`:
  - painéis de plástico fumê de videocassete com parafusos;
  - números em mostrador VFD ciano;
  - nome do cliente em fita DYMO vermelha;
  - ferramentas em teclas de borracha com LED;
  - contratos e conclusão em formulário contínuo com furos de tracionador;
  - título em Anton cromado, como capa de VHS.
- Música procedural em WebAudio (`src/audio/music/`):
  - tema autoral "Faixa Limpa" no título;
  - na oficina, um ambiente contemplativo com rubato, humanização gaussiana, progressão de Markov guiada pela tensão (sujeira restante e atividade) e resolução quando um setor ou o tapete fica limpo.
- A fibra é penteada: `NapField` guarda a direção e o levantamento do pelo por célula. O rodo e o aspirador penteiam, a rotativa levanta, e o shader ilumina pela direção.
- Água e espuma irregulares:
  - mapa de permeabilidade da trama por tapete (`weaveIrregularity`), que gera frentes molhadas com dedos;
  - respingos conservativos do jato e da borda da rotativa.
- Desempenho (RTX 2060, VHS ligado): rotativa com espuma ~121 fps (p95 12,7 ms); ocioso ~295 fps. A física roda a 30 Hz fixos com interpolação visual. O trabalho pesado é escalonado entre frames, e os canvases usam `willReadFrequently`.

## Tramas, carreira e laboratório — 2026-12-03

- As encomendas usam o pintor v4. Quatro famílias no nível inicial crescem até doze, com seis níveis de detalhe, seis formas e assinatura tecida derivada do identificador. Fotos antigas preservam seus respectivos pintores.
- A oficina reserva até 4.294.967.296 identificadores em ordem permutada por banco IndexedDB persistido. As reservas são transacionais. O quadro reabre a mesma oferta enquanto a peça e o nível forem os mesmos.
- Trama plana, laço baixo e pelo alto têm absorção, atrito e escoamento próprios. Escovar transversalmente ajuda a soltar sujeira. Aspirar no sentido dos fios acelera a secagem.
- A carreira começa com ferramentas básicas, passadas menores e caixa vazio. Reputação amplia alcance e força e libera famílias, encomendas e equipamentos. A bancada continua cobrando com a receita dos serviços.
- Menu > Laboratório (F8) abre a oficina `?dev=1`. Ela tem carreira, sequência e galeria próprias, com reset, níveis, crédito, equipamentos, reprodução de desenho, última passada, conclusão e leitura de física.
- O nome e o tipo de trama da peça ocupam o cabeçalho. Os comandos secundários ficam recolhidos e as mangueiras aparecem em uso.

## Oficina renovada — 2026-12-03

- Oficina de ardósia com luz alinhada à peça, mangueiras conectadas e ralo que responde ao fluxo. Bandeja HTML usa os modelos do jogo e botões acessíveis.
- Q ou o botão do bico alterna jato aberto e concentrado. O concentrado mantém aproximadamente a mesma vazão total em uma faixa de 72% do raio, com maior intensidade local. O toque que inicia a passada controla a ferramenta até soltar.
- Zonas limpas, enxaguadas e secas recebem brilho localizado e nota discreta pela primeira vez. Água, escova, produto, rodo e motor têm timbres dinâmicos e posição estéreo.
- Lógica de conclusão, pagamentos, contratos e arquivos da galeria preservados.

## Contratos, coleção e HUD compacto — 2026-09-30

- Seis clientes com ordens narrativas, ofertas selecionáveis e contaminações reais distintas. R abre o quadro; C mostra o serviço atual. Fechar preserva a partida; aceitar abandona sem pagamento. Base de carreira, ferramentas e conservação mantida.
- Chegadas variam de 42% a 100% de cobertura: áreas realmente limpas, poeira cinza, barro/clay, café, vinho e fuligem; manchas, anéis e pegadas determinísticos. Materiais colorem crosta e filme contaminado; a composição de sujeira móvel ainda usa um canal agregado.
- Gramática têxtil v3 com doze famílias, guardas, bordas ornamentadas, motivos repetidos, medalhões e paletas de tingimento. Pintores v1/v2 preservam coleções antigas.
- Apenas conclusão real libera foto e wallpaper; galeria filtra registros explicitamente incompletos. Foto inclui chegada real e resultado neutro, comparação interativa acessível e recibo. IndexedDB e carreira continuam locais.
- HUD de comandos em grade sem scroll, ícones, nomes curtos e atalhos C/U/G/X/E/M/F. Inset legado removido; diálogos de contrato/comparação recebem pointer events. A conclusão oculta o cluster e oferece acesso à galeria/oficina no recibo.
- Prateleira, frascos e balde recebem volume, metal e tecido cacheados; aplicador químico redesenhado, bico alinhado à origem e mira segmentada. Sujeira reconstruída entre células no display com invalidação de vizinhos; campos físicos intactos.
- 86 testes automatizados. QA de HUD sem scroll em tela ampla e 620×700, diagnóstico, três aceites, conclusão, salvar/reabrir e comparar foto via fixture local. Não substitui ciclo manual completo nem perfil em hardware fraco.

## HUD e extrator — 2026-09-30

Header unificado em `WorkshopHeader`: peça/nova peça, restauração destacada e caixa/nível/XP. Layout responsivo em duas linhas até 900 px, sem alterar carreira/ferramentas. O extrator do cenário foi redesenhado com tanque curvo, motor, rodas e mangueira conectada, mantendo os obstáculos. Raio X com alpha 98/255 (~38%), áreas prontas transparentes e filtro separável premultiplicado de cinco taps apenas na imagem. Grade física e classificação intactas. 77 testes; QA em 1280/620 px e fixture úmida/limpa. Trilho de inspeção limitado para não invadir a bandeja.

## Carreira e menus temáticos — 2026-09-30

- Economia de serviços: pagamento único após conclusão real, XP, seis níveis/ranks, contratos com valor crescente e doze melhorias permanentes em seis categorias. Equipamento inicial completo preservado.
- Perfil instalado altera alcance, pressão, química/espuma, escova, rodo e extração na simulação existente; U abre bancada. HUD mostra caixa e valor/XP em serviço. Este último não é saldo disponível.
- Raio X com filtros mancha/sujeira/resíduos/umidade, porcentagem de área e orientação; scanner avançado oferece auto por ferramenta e localizador. Painel ocupa o trilho de controles em vez de cobrir o tapete.
- Feedback sonoro curto e limitado, marcos e contador animado; recibo de conclusão. Galeria com álbum/papel e fotos etiquetadas; exportador preservado.
- 75 testes aprovados. Fixture local verificou compra/débito, conclusão/pagamento, salvar/reabrir foto. QA de layout em 1280/620/390 px; não equivale a uma partida inteira manual.
- Carreira e fotos continuam locais ao navegador; salvar a carreira não salva os campos da partida em andamento.

Atualizado em 2026-09-30. Pacote 0.1.0; Phaser/Vite local e publicação estática no GPT Sites.

## Evolução de materiais e HUD — 2026-09-30

- Dock inferior simplificado, ícones alinhados e frasco de produto desenhado para seleção. Dicas contextuais e cinco atalhos intactos; ralo reposicionado em telas estreitas para não ficar sob os controles.
- Fluxo natural mantém quatro vizinhos, acrescentando um diagonal conservativo quando jato/rodo geram momento nos dois eixos. Testes cobrem produto/sujeira transportados sem perda e obstáculos do piso.
- Filme de água e lama mais translúcido, com iluminação derivada da crista local; espuma menos uniforme, atlas com variante roxa e bolhas móveis. Pulsos de contato em pool e marcos discretos em 25/50/75% do progresso real.
- 66 testes, build e inspeção no navegador local aprovados; viewports 620/800 px e leitura pontual de 75 FPS com água no F8. Desempenho real em celular e sessão longa seguem pendentes.

## Revisão visual — 2026-09-30

- Recorte visual do tapete usa máscara geométrica antialias em resolução da textura, mantendo a máscara física da simulação. Sujeira conserva grãos/crostas, mas a composição na tela passa por filtragem bilinear.
- Piso envelhecido em cinza frio, iluminação de trabalho difusa e vinheta escura cacheada; nenhuma projeção de janela sobre o tapete.
- Controles HTML agrupados em um painel lateral único; o layout do tapete reserva espaço para painel superior/lateral e bandeja inferior conforme viewport. Atalhos e funcionalidades preservados.
- 64 testes e build aprovados. Inspeção visual no navegador local confirmou painel sem colisões na tela de 1445 px e variante reduzida. Hardware móvel real continua pendente.

## Publicação — 2026-09-29

RUG LAB publicado em https://rug-lab.jabuti12w.chatgpt.site com acesso `public` confirmado pelo Sites. A fonte está ligada ao `project_id` de `.openai/hosting.json`; o build Vite `dist` é servido como site estático. Deploy da versão 1 concluído com status `succeeded`. Galeria e histórico continuam locais a cada navegador/dispositivo, como antes.

## Evolução atual — 2026-09-29

- Doze famílias procedurais com parâmetros de composição e paletas geradas por seed. Histórico evita as três famílias anteriores e os últimos 128 seeds. `patternVersion: 2` preserva a aparência de definições antigas.
- E abre exportação PNG nativa 1080p, QHD/2K ou UHD/4K; estampa preenchendo 16:9 ou tapete inteiro com sua forma. Também disponível para definições da galeria. Exportar arte limpa não conclui nem limpa a partida.
- Transporte carrega momento da água/espuma para além do contato da ferramenta. Fluxo desprende grãos, transportando sujeira; manchas profundas continuam protegidas sem produto.
- Escova seca solta grãos sem produzir espuma; molhada espalha lama, e com produto aera espuma. Excesso de água dilui o produto. Rodo escoa, aspirador extrai umidade final.
- Crostas menores/granulares, sedimento visível mesmo sem água, microbolhas em atlas. Piso reconstrói filme contínuo sem alterar a física.
- HUD escuro de bancada com dicas curtas dentro da bandeja e estado SECO/ÚMIDO/ENCHARCADO conforme contato. Luz de janela e reflexos quadriculados removidos; iluminação periférica fica abaixo do tapete.
- 64 testes e build aprovados. Sequência parcial de cinco ferramentas, reação seca/úmida, extração e ausência de erros verificadas no navegador. Exportação 1080p/4K gerada; PNGs baixados dessas resoluções tiveram cabeçalhos conferidos. Download automatizado do navegador integrado nem sempre retorna evento; ver KNOWN_ISSUES.

Detalhes em `../docs/PROCEDURAL_RUGS.md`, `../docs/CLEANING_SIMULATION.md` e `../docs/PERFORMANCE.md`. As seções datadas abaixo são histórico, não substituem esta revisão.

## Implementado

- Seis formatos por seed: retangular, quadrado, redondo, oval, passadeira e octogonal; tamanhos e paletas variados. A grade, o recorte, o piso e o progresso usam a borda real.
- Sujeira inicial completamente opaca, renderizada como crostas granulares com fissuras, clodos irregulares e erosão por fragmentos; sem desaparecimento uniforme em alpha.
- Manchas profundas são uma fração protegida da sujeira aderida: pressão/aspiração sem produto não removem. Produto precisa agir; escova acelera liberação.
- Ferramentas maiores/mais fortes; jato deposita fluxo bilinear, rodo aplica impulso na crista à frente. Espuma com bolhas transportadas.
- Umidade persistente mantém o padrão escuro/desaturado. Aspirador reforçado extrai água e revela as cores vivas; rodo deixa residual.
- HUD: 1 pressão, 2 produto, 3 escova, 4 rodo, 5 aspirador. R troca tapete, X ou botão alterna raio X, F8 diagnóstico.
- Raio X: vermelho profundo, amarelo sujeira, roxo produto/espuma, azul umidade, verde escuro pronto. Inspeção não altera a simulação.
- Indicadores de limpeza/secagem/total. 100% requer 99,5% da área real limpa, enxaguada e seca dentro dos limiares; bloqueia ferramentas e oferece foto/próximo.
- Galeria local IndexedDB com PNG real do tapete, metadados, download e tratamento de falha. Foto exclui raio X.
- Piso branco envelhecido e ralo corroído; poças persistentes com transporte e drenagem.

## Validação e limites

Testes automatizados cobrem física, extração, manchas, progresso, galeria (adaptador transacional), formatos, erosão, inspeção e entrada. Build aprovado com aviso de tamanho Phaser.
Navegador: contraste úmido/seco, espuma, abertura da galeria vazia, textura, troca retangular/redondo/oval/octogonal e raio X. Salvamento pós-conclusão não foi percorrido integralmente em uma partida manual.
Sem comparação antes/depois ou save do progresso da partida. Galeria é apenas deste navegador/dispositivo. Desempenho em hardware fraco e layout móvel ainda precisam de validação dedicada.

## Otimização de fluidos — 2026-09-21

Atlas compartilhado de bolhas com orçamento de 950 locais no tapete/600 no piso; sem redesenhar arcos individuais a cada quadro. Transportes do jato/rodo processam apenas células tocadas. Crostas reutilizam textura quando não mudam; sem arrays RGB descartáveis por célula do piso; progresso atualizado a cada 150 ms.

Água mais transparente, menor viscosidade e maior fluxo. Espuma acompanha o líquido (mobilidade 0,92). Drenagem e inclinação reforçadas sem reduzir a taxa física de 60 Hz nem descartar material.

44 testes e build aprovados. Teste visual com cerca de 7 mil unidades de espuma: leituras pontuais de 89–105 FPS neste ambiente (não garantia universal).

## Apresentação e feedback — 2026-09-28

Evolução incremental, sem substituir a simulação. Cenário cacheado com serviço periférico, equipamento, produtos, balde/pano, tubulação e luz diagonal discreta. Props fora do tapete e obstáculos compartilhados com o piso; simplificados apenas em viewports estreitas. Mangueiras procedurais seguem a ferramenta. Crostas com relevo/grãos/fios, espuma com aglomerados e sombreado de volume, reflexo de janelas apenas em água livre. Mantido contraste umidade/extração.

ContactFeedback usa pool de 160 respingos sem corpos físicos; cor depende de sujeira/produto/espuma. WorkshopAudio sintetiza timbres distintos e ralo com três caminhos de áudio reutilizados; gesto inicial desbloqueia, M/botão silencia, preferência local e silêncio ao perder foco.

49 testes e build aprovados; navegador confirmou sequência parcial de seis etapas, faixa colorida após extração, raio X e controle de som; console sem erros. Qualidade sonora subjetiva e FPS pós-polimento em hardware fraco não aferidos. Publicação online anterior não foi concluída; versão atual continua local.

## Pele de jogo e modo app — 2026-12-03 (sessão atual)

- UI inteira com visual de jogo (Lilita One/Nunito, painéis contornados, botões com relevo, hotbar). Tela de título JOGAR; sempre em tela cheia (reentrada automática na próxima interação). PWA fullscreen e `npm run app`.
- Atalho F e botão de tela cheia removidos. `?play` pula o título. 102 testes, build ok. Ver ADR-0013.

## Rotativa e estreia — 2026-12-03 (sessão atual)

- Seis ferramentas (1–6): Pressão, Produto, Rotativa, Escova, Rodo, Aspirador. Rotativa com física, modelo, som de motor, partículas e melhoria comprável.
- HUD "FALTA" substitui a porcentagem central; dica de dificuldade e localizador da última área. Sem comemoração de 25/50/75%.
- Pendente do PROMPT-MESTRE: recibo após a peça à vista com oferta de compra, sujeiras com comportamento próprio (poeira, crosta de barro, anel de café), continuidade da partida, laboratório, desempenho e intro/identidade (docs/VISUAL_IDENTITY.md), música e áudio avançado, realismo gráfico (WebGL).
