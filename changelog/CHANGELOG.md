# Changelog

## Expansão da arte PS1 VHS

- Adiciona a nova arte do elenco, da CAM 01 diurna, dos objetos e dos materiais à galeria.
- Centraliza o retrato no olho mágico e aplica imagens raster ao fim do turno, aos controles e a elementos do HUD e da porta.

## 2026-12-04 — Porta leve no tablet

- Com a porta ou o fim de turno abertos, a oficina dorme: a cena do Phaser fica pausada e invisível. Antes ela continuava simulando e desenhando por baixo da tela da porta e travava o tablet.
- O glifo quebrado do "fi" sumiu de vez nos diálogos: os atalhos `font:` religavam as ligaduras.

## 2026-12-04 — Textos reescritos e segundo nível de desempenho

- **Todo o texto narrativo foi reescrito** em português natural e claro, seguindo o novo `docs/content/ESTILO_TEXTO.md`. São cerca de 450 arquivos: diálogos, fita do tio, narrador, recados, fitas VHS, recortes, casos, clientes, visitantes, sinais, desfechos, mistérios, catálogo e anomalias. Ids, tags, gatilhos e fatos da bíblia não mudaram. Os rótulos das escolhas da porta foram unificados: Perguntar da mancha, Pedir comprovante, Falar do jornal e Ficar calado.
- Na porta, os recortes aparecem como jornal de verdade e a ficha como texto datilografado.
- `PerfGovernor` com três níveis. O nível baixo tira o shader VHS, dá 1 passo de água por quadro e corta camadas CSS. A detecção de toque agora inclui tablets com teclado. A crosta do tapete é refeita em quadros alternados nos níveis leves, com menos bolhas por redesenho. A sombra do tapete virou textura, em vez de 2.368 comandos por quadro.

## 2026-12-04 — Tablet, zoom, fita no CRT, limpeza satisfatória e leitura

- **Fita do tio num monitor CRT** no chão, à esquerda. Não captura mais toque nem clique (só o botão Pular), fica transparente quando a ferramenta passa por baixo, e o texto é datilografado na tela. Corrigido o glifo quebrado do "fi" na fonte VHS.
- **Zoom e pan** da oficina, de 1× a 2×, sempre dentro da sala:
  - PC: roda do mouse; arrastar com o botão direito, o do meio ou Espaço; teclas + - 0.
  - Tablet: pinça com dois dedos.
  - O zoom aparece no OSD da câmera ("ZOOM 1.6×").
- **Modo leve para tablet** (`PerfGovernor`): liga em tela de toque ou quando o FPS cai. Reduz texturas a 20 Hz, a água do tapete a 22 Hz, o piso a no máximo 1 passo por quadro e o grão/blend do VHS em CSS. Com a CPU simulada 4× mais lenta, esfregar foi de 12 para 24 fps. Os marcadores de resíduo usam só traço (sem earcut), e a ferramenta escolhida não balança mais dentro de um pai com filtro.
- **Limpeza mais rápida e satisfatória:**
  - ferramentas cerca de 15% maiores;
  - remoção, rotativa, produto e aspirador de 40 a 50% mais rápidos;
  - critério de limpo e seco mais tolerante;
  - marcadores de resíduo desde 50% restante;
  - cada mancha que some sob a ferramenta estoura em brilho, com um "plim" que sobe de nota em sequência.
- **Fluxo e leitura:** um carimbo de fita-crepe a cada etapa ("SUJEIRA ✓ / Agora: Manchas · 2 PRODUTO → 3 ROTATIVA") e no começo do serviço. Textos maiores e mais escuros no bilhete, no post-it, nos diálogos e no CRT.

## 2026-12-04 — Overhaul: HUD de objetos, trilha por cena, dívida e limpeza mais fluida

- **HUD como objetos físicos**, sem faixas nem painéis:
  - prancheta com a ordem de serviço;
  - bilhete "A fazer" circulado e riscado a lápis;
  - lata de dinheiro com crachá e etiqueta de preço;
  - higrômetro com ponteiro e chaves de alavanca;
  - ferramentas soltas num tapete de borracha;
  - post-it com a dica.
  - Fontes manuscrita (Caveat), de marcador (Permanent Marker) e de máquina de escrever (Special Elite).
- **Arte do GPT em todas as telas:** arte-chave em tela cheia no título, com fitas VHS etiquetadas como menu (Nova fita, Som, VHS) e um bilhete com a situação da campanha. O fim do turno virou a mesa do amanhecer: caderno do Benny, secretária eletrônica, jornal e fax.
- **Trilha nova por cena**, toda sintetizada:
  - noite em lá menor, com batimento e caixinha de música;
  - porta (CAM 01), com drone, relógio e respiração;
  - amanhecer, em jazz de piano elétrico com vassourinha;
  - fim da fita, em coral.
  - A trilha troca sozinha entre porta, bancada de dia, bancada de noite, fim de turno e final.
- **Progressão:** a dívida do tio com o Benny vira o objetivo, com três parcelas nos dias 3, 6 e 9, juros por atraso e cinco finais (preso, investigado, cobrado, quitado e quitado por pouco).
- **Limpeza mais fluida:** ferramentas cerca de 35% maiores, remoção, ativação do produto e secagem mais rápidas, e conclusão um pouco mais tolerante. Quando falta menos de 30%, cada mancha restante pulsa na cor do que ainda precisa.

## Escritório local

- Botão **Abrir Claude no terminal** inicia o Claude Code na pasta do projeto. O Claude recebe os pontos de entrada do piloto e o código do escritório passa a fazer parte do seu escopo nas rodadas.
- O Diretor configura explicitamente o sandbox do Windows nas chamadas do Codex, corrigindo a rejeição de leitura reproduzida no clone da issue #22.
- Escritório redesenhado como painel de controle: cartão **Agora** com a decisão do momento, coluna **Equipe** com os funcionários, mapa do escritório e simulação.
- Expediente da equipe (`equipe.mjs`): um agente que bate no limite de uso vai para casa por 5 horas e volta sozinho. As rodadas esperam e retomam do ponto onde pararam. **Mandar para casa** e **Chamar de volta** ficam no cartão de cada agente. O Claude assume o planejamento quando o Codex está fora.
- **Abrir prévia do jogo** voltou a funcionar: o Vite negava o `index.html` do clone (403) porque a regra que esconde o escritório (`**/Diretor-RUG-LAB/**`) também casava com o caminho do próprio clone. A regra agora vale só para a pasta do escritório de cada checkout (`jogo.mjs` e `vite.config.js`).
- `npm test` roda só `tests/**/*.test.js`. Antes, na cópia principal, também executava os testes de todos os clones de rodada (1074 em vez de 134). `Diretor-RUG-LAB/dados/` entrou no `.gitignore`.
- O planejamento não propõe mais tarefas que só um humano faz (jogar noites, medir em celular). Esse tipo de tarefa travou a rodada da issue #24. A revisão automática não bloqueia por pontos que dependem do playtest do dono. A espera pelo CI subiu de 4 para 15 minutos.

## 2026-12-03 — Porta v2: receber, investigar, decidir

- A campainha leva à CAM 01: câmera, olho mágico, ficha, jornal e caderno. Decisões: aceitar, recusar, chamar a polícia; da noite 2 em diante, gaveta e espingarda.
- A peça pronta volta à porta; o pagamento depende da decisão na entrega. Fim do turno com secretária eletrônica, jornal da manhã e catálogo por fax (laboratórios e ferramentas de investigação).
- Legendas do narrador com retrato em pixel art e registro; tutorial guiado pela fita do tio.
- 33 visitantes com diálogos Ink, aliases que voltam com outro nome, desfechos, suspeita e finais. O Livro de serviços (C) segue como sandbox.

## 2026-12-03 — Piloto visual PS1 VHS

- Abertura ilustrada, porta noturna, ardósia na bancada, quatro retratos, ícones de ferramentas, imagens de evidência e ícone de aplicativo em raster.
- Galeria em `/art/preview.html` com acesso à prévia de CAM 01 e ao caso jogável. Roteamento e imagens do piloto descritos em [VHS_ART_PILOT](../docs/VHS_ART_PILOT.md).

## 2026-12-03 — Noite: sangue, luminol, conteúdo, HUD embutido e tapetes avariados

- Novo (fase 1 da história): clientes da madrugada trazem tapetes com sangue. Água fria solta o sangue; água quente (tecla T) o cozinha na fibra, e aí só a enzima resolve. Toda limpeza deixa vestígio invisível. Prazo até 06:00 no OSD. Na entrega, o cliente acende a lanterna de luminol (L para conferir antes) e o veredito (limpo / vestígios / sangue à vista) define o pagamento e a suspeita.
- Novo: sistema de conteúdo em JSON (src/content): clientes, casos, recados, recortes, fitas, mistérios, anomalias, slogans e cenários, validados por esquema em `npm test`. Prompt para o Codex expandir o conteúdo em paralelo: docs/CODEX_CONTENT_PROMPT.md. Nomes em inglês, sem tratamento.
- Novo: HUD diegético. O topo é uma prateleira de madeira com prancheta, caixa de controle com lâmpadas-piloto e caixa registradora; a base é a bancada com visor LCD e bandeja de espuma onde a ferramenta em uso deixa a silhueta vazia. Texturas cozidas com a mesma luz dos props.
- Novo: tapetes avariados (RugDamage). Conforme o cliente, a peça chega com mordidas na borda, buracos com fios de urdume soltos, rasgos, queimaduras de cigarro, pelo comido por traça e franja faltando, emaranhada e encardida. Buracos não são superfície (simulação, textura e shader concordam). Alguns tapetes chegam inteiros. `?wear=0..1` força o nível; casos aceitam `wear`.
- Ferramentas com marcas de uso: fita isolante, tinta lascada, ferrugem, borracha do rodo mordida, cerdas faltando, remendo de silver tape, esmalte da rotativa descascado.
- Ajustes: emendas da prateleira discretas; nome da ferramenta e texto da registradora não são mais cortados.

## 2026-12-03 — Materiais realistas, intro de fita e status claro

- Novo: baker de materiais (Materials.js/Props.js). Piso, ralo, balde galvanizado, prateleira de produtos e extratora agora são campos de altura iluminados pela mesma lâmpada, com sombra projetada, oclusão e especular.
- Novo: acabamento têxtil por nós. O desenho é reamostrado na grade de nós, com abrash, tingimento natural, relevo por tufo/trama e desgaste que expõe a fundação.
- Intro centralizada, logo RUGLAB único e sombrio, tela "INSIRA A FITA", sons de videocassete (TapeSfx) e música do título após a fita entrar.
- Jogo 16% mais escuro (camada única sobre canvas e HUD).
- Barra de status do dock com três células fixas (Ferramenta | Tapete | Dica); a dica muda no máximo a cada 2,2 s.

## 2026-12-03 — Fita de 1997

- Novo: filtro VHS/câmera de segurança (WebGL) e camada de filmagem com OSD; anomalias raras de tracking ("CAM 04 · PORÃO").
- Novo: identidade retrô em toda a UI:
  - plástico de videocassete, mostradores VFD, fita DYMO e teclas com LED;
  - papel de formulário contínuo;
  - logo em Anton cromado.
- Novo: música procedural — tema "Faixa Limpa" no título; ambiente com tensão e resolução na oficina.
- Novo: fibra penteada (NapField) iluminada no shader.
- Novo: respingos do jato e da rotativa; permeabilidade irregular da trama.
- Desempenho: física a 30 Hz, trabalho escalonado e canvases com `willReadFrequently`; ~121 fps com rotativa e espuma na RTX 2060.

## 2026-12-03 — Espuma viva, 5 ferramentas, intro refeita, otimização

- Espuma com finura de bolha (`foamFine`, canal móvel conservativo). Produto sozinho só dá uma espuma rala com a cor do produto; a espuma clareia ao expandir. A Rotativa bate um creme fino e denso, que vai sujando, e o empurra no sentido do disco. A espuma grossa estoura mais rápido que a fina, a fina engrossa quando fica parada, e a espuma sobre poça se desfaz. O shader usa malhas fixas (grossa e fina) misturadas pela finura, sem estrias.
- Corrigido: o aspirador e o rodo manchavam o tapete de branco. As marcas de fibra acumulavam traços translúcidos a cada quadro. Agora o mapa é cinza-neutro opaco composto em soft-light, e cada passada substitui a anterior.
- Escova removida do jogo (a Rotativa cobre o trabalho dela). Ferramentas: 1 Pressão, 2 Produto, 3 Rotativa, 4 Rodo, 5 Aspirador. Upgrade da escova retirado da loja.
- Intro refeita: faixas de cabeçalho, tapete e ações não se sobrepõem; o tapete se ajusta ao espaço livre (container query); a faixa limpa abre reta, de cima para baixo, com rodo de cabo; a sujeira tem fibras e grão fino; em celular deitado, o layout fica em duas colunas.
- Otimização: transferência de fluido desenrolada e laços com arrays locais (passo molhado 6,3 → ~5 ms); células secas e paradas são puladas no relaxamento; Phaser em chunk separado.

## 2026-12-03 — Materiais realistas, marcas de trabalho e intro

- Shader WebGL de materiais (`RugSurfaceShader`): compõe água, produto, espuma e fibra por pixel na resolução da tela. Filme d'água com refração, reflexo da luminária e turbidez da sujeira carregada; espuma com bolhas em três escalas (domo, menisco, brilho), sombra de contato e cor que vai do branco ao marrom-acinzentado; brilho de fibra molhada ao longo do pelo. Campos com distorção orgânica, sem grade aparente. `?quality=leve` usa o caminho Canvas antigo; raio X e fotos continuam no Canvas.
- Marcas de trabalho na fibra (`NapMarks`): faixas claras/escuras do aspirador, arcos da Rotativa, riscos da escova e faixa do rodo, sob a sujeira e sem tocar na física. Vibração leve no toque (Rotativa, jato, aspirador).
- Intro diegética: bancada sob luminária, tapete sujo com a estampa real do jogo, rodo abrindo a faixa limpa, logo carimbado; toque antecipado só completa a revelação; CONTINUAR com carreira; intro curta a partir da 2ª visita; transição em espuma para a oficina.
- Verificado: produto + Rotativa remove 100% das manchas em 25 passadas/55 s; insistir na pressão deixa 100% das manchas em 35 passadas.

## 2026-12-03 — Rotativa, orientação e estreia de Dona Lúcia

- Nova ferramenta 3 · Rotativa (enceradeira de shampoo): o disco gira sozinho, transforma produto + água em espuma abundante, libera manchas com o produto ativo, prende a sujeira na espuma (que escurece) e a joga para uma borda. Melhoria "Rotativa industrial" na bancada. Atalhos agora 1–6: Pressão, Produto, Rotativa, Escova, Rodo, Aspirador.
- HUD central troca a porcentagem por "FALTA": Sujeira, Manchas, Enxágue e Secagem em ordem de ferramenta. Removidas as comemorações de 25/50/75%; fica o som curto de setor concluído.
- Dica de dificuldade: insistir 2,2 s na ferramenta errada sobre mancha entranhada mostra um anel tracejado e o caminho (produto → rotativa). Localizador da última área quando falta ≤ 3,5%, com tamanho mínimo para o dedo.
- Progresso deixa de punir água suja passando sobre áreas que chegaram limpas (piso de referência de sujeira por célula). Partida de referência reproduzível em `tests/playthrough.mjs`.

## 2026-12-03 — Pele de jogo e modo app

- Interface refeita do zero com visual de jogo: tipografia Lilita One + Nunito (locais, via @fontsource), painéis com contorno grosso, botões com relevo que afundam ao clicar, hotbar de ferramentas com slots numerados e ferramenta ativa erguida.
- Tela de título com botão JOGAR. O jogo roda sempre em tela cheia: entra ao clicar em JOGAR e volta na próxima interação se sair. Manifesto PWA com display fullscreen; `npm run app` abre em janela de app. Botão/atalho F de tela cheia removidos.
- Textos do canvas (marcos de restauração, medidor) usam as novas fontes. `?play` pula o título; `tests/shot.mjs` gera capturas com Playwright.

## 2026-12-03 — Tramas, domínio e laboratório

- Tapetes v4 com doze famílias, seis níveis de desenho, assinatura tecida e sequência local sem repetição de identificadores.
- Trama física direcional com três materiais e reconhecimento de melhores passadas na bandeja.
- Equipamento básico menos potente no início, reputação com efeito nas ferramentas e janela independente de teste pelo Menu ou F8.

## 2026-12-03 — Oficina e ferramentas

- Bandeja com alvos de toque maiores e modelos do próprio jogo. Novo piso, iluminação e mangueiras ligadas ao equipamento.
- Jato concentrado no Q e no seletor do bico; toques rápidos contam e um segundo dedo não assume o gesto.
- Brilhos e notas acompanham áreas restauradas pela primeira vez; ferramentas e ralo têm posição estéreo.

## 2026-09-30 — Contratos e coleção restaurada

- Quadro de serviços com seis clientes e sujeiras específicas; aceite/fechamento funcionando.
- Tapetes totalmente ou parcialmente sujos, com poeira, barro, café, vinho e fuligem em layouts seeded.
- Novas estampas têxteis v3: bordas florais, guardas, medalhões, herati, boteh e kilim; coleções antigas preservadas.
- Foto, antes/depois e exportação até 4K só após restauração completa; pagamento único mantido.
- HUD compacto sem scroll/texto longo, atalhos e diagnóstico responsivo; offsets antigos removidos.
- Cenário de serviço mais volumétrico, aplicador químico e mira redesenhados; crosta interpolada visualmente sem alterar massa.
- 86 testes e validação local de contratos, conclusão e galeria.

## 2026-09-30 — Telemetria da oficina e raio X suave

- Header novo com peça/nova peça, progresso destacado e carreira/caixa agrupados.
- Extrator do cenário redesenhado em metal curvo, com motor, rodas e mangueira conectada.
- Raio X mais transparente, bordas suavizadas e áreas prontas sem tintura.
- Layout reserva espaço para header e limita painel de inspeção acima das ferramentas.
- 77 testes e validação visual em tela ampla/reduzida, preservando a física e os dados locais.

## 2026-09-30 — Oficina, carreira e conquistas

- Dinheiro e XP por serviço restaurado; seis níveis e contratos de valor crescente.
- Doze melhorias compráveis de pressão, produto, escova, rodo, aspirador e scanner com efeitos reais.
- Números em serviço, caixa animado, marcos e sons curtos com limites de repetição.
- Raio X por camada com orientação, auto/localizador para scanner melhorado.
- Bancada U, recibo de conclusão, álbum temático e exportador integrado. Fotos e cinco controles preservados.
- 75 testes; fluxo UI de compra/pagamento/foto testado em fixture de desenvolvimento; publicação pública pelo Sites.

## 2026-09-30 — Dock, fluidos e game feel

- Bandeja inferior refeita em dock leve de cinco ferramentas, sem cartões pesados; produto usa frasco roxo centralizado. Dicas e atalhos 1–5 preservados.
- Momento diagonal seletivo move água, espuma, produto e sujeira sem custo de oito vizinhos em toda a grade.
- Água/lama mais translúcidas e com brilho de borda; espuma com variação granular e bolhas limpas, roxas ou sujas. Pulsos de contato e marcos 25/50/75% reforçam o retorno visual.
- Layout reserva ralo e ferramentas em 620/800 px. 66 testes e build aprovados.

## 2026-09-30 — Oficina sombria e bordas suaves

- Piso em tons frios envelhecidos, luz difusa e vinheta periférica mais fortes, sem manchar o tapete.
- Borda visual do tapete agora recortada geometricamente em alta resolução; sujeira granular filtrada para evitar serrilhado.
- Controles agrupados em painel lateral; composição reserva espaço para esse painel e a bandeja inferior.
- 64 testes e build aprovados; gameplay e atalhos preservados.

## 2026-09-29 — Publicação pública

- RUG LAB implantado como site estático no GPT Sites: https://rug-lab.jabuti12w.chatgpt.site.
- Acesso público para quem tiver o endereço; jogo abre direto na área jogável.
- Metadados do navegador e ícone do tapete adicionados. Persistência da galeria continua local.

## 2026-09-29 — Arte procedural e limpeza material

- 12 famílias com composição e paletas geradas, histórico antirrepetição recente e compatibilidade com desenhos antigos.
- Exportação nativa PNG 1080p, 2K/QHD e 4K/UHD, estampa ou tapete inteiro, via E e galeria.
- Momento acompanha líquido; fluxo levanta e carrega sujeira fora da pegada direta do jato. Manchas continuam exigindo produto.
- Escova seca sem espuma, escova úmida transporta lama, produto hidratado aera; excesso de água dilui.
- Crostas menores, grãos transportados, microbolhas e poças sem quadriculado tão aparente.
- HUD contextual na bandeja, acabamento industrial, sem faixa flutuante de dicas nem luz de janela sobre o desenho.
- 64 testes, build e verificação parcial no navegador; limites registrados na documentação.

## 2026-09-28 — Evolução incremental

- Oficina composta: área de serviço, equipamento, balde/pano, produtos e tubulação; luz quente discreta e sombras periféricas.
- Crostas com relevo granular, volume/aglomerados da espuma e reflexos em poças reais. Extração colorida preservada.
- Mangueira acompanhando a ferramenta e respingos por estado material, com pool fixo de 160.
- Sons procedurais de ferramentas/ralo, reação ao movimento e umidade, M para silêncio e pausa por foco.
- 49 testes automatizados e build aprovados; fluxo de limpeza parcial verificado no navegador sem erros.

## 0.1.0 — 2026-09-13

- Estrutura inicial Phaser 3.90 + Vite.
- Tapete procedural com contaminação espacial e revelação gradual.
- Aspirador, água, produto, escova e rodo.
- Memória persistente em Markdown.
- Rodo direcional com transporte conservativo e cursor próprio.
- Runoff visual e ralo funcional no primeiro corte.
- Meta prompt de próxima sessão com requisitos de piso, fluidos, ferramentas e geração procedural.
- Campo de fluido persistente no piso com rotas até o ralo.
- Shampoo violeta, espuma expansiva e jato de pressão para transportar espuma e sujeira.
- Rodo ajustado para remoção de excesso de água e visual de semi-secagem.

## 2026-09-13 — Renovação visual e acabamento

- Piso branco envelhecido e grelha enferrujada.
- Novos jobs com padrões e paletas vivas, totalmente encobertos na chegada.
- Água mais rápida, pressão reforçada, espuma química expansiva e suavização visual.
- Rodo semi-seca e aspirador extrai a água final.
- Rotação amortecida com filtro de tremor e prevenção de inversões bruscas.
- HUD com ferramentas desenhadas; atalhos 1 pressão, 2 produto, 3 escova, 4 rodo, 5 aspirador.
- 24 testes automatizados aprovados.

## 2026-09-21

- Crostas granulares/fissuradas em vez de blend uniforme.
- Seis formatos e dimensões variadas, com física/progresso pelo contorno.
- Raio X com tecla X, botão e legenda.
- Ferramentas maiores, extração final colorida, manchas exigindo produto.
- Progresso/conclusão e galeria local com download.
- Correção do frame/material ao trocar dimensões.

## 2026-09-21 — Performance de espuma

- Bolhas em atlas com limite de detalhes; menos operações canvas.
- Jato/rodo atualizam somente células tocadas; crostas estáveis são reutilizadas.
- Água menos viscosa e mais transparente; espuma e drenagem aceleradas.
- 44 testes aprovados; ver docs/PERFORMANCE.md para medições e limites.
