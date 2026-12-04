# Session Log

## 2026-12-04 · Expansão da arte PS1 VHS

- Geração de 22 imagens-mestre e preparação de 112 arquivos WebP. Remoção de duas pranchas provisórias e do ícone SVG sem referência.
- Build aprovada. Chromium carregou a galeria e confirmou a centralização do retrato em 1280×800 e 800×768.

## 2026-12-04 — Overhaul gráfico/musical, HUD de objetos, dívida

O dono pediu para esquecer o piloto das rodadas e fazer direto um overhaul gráfico e musical, com a arte do GPT e uma progressão completa. No meio da sessão vieram três pedidos: HUD como objetos físicos, não painéis; foco em tablet e PC; limpeza mais fluida, porque estava lenta e difícil ver a sujeira restante.

Feito: HUD de objetos (ADR-0027), título e fim de turno com a arte e objetos, quatro trilhas novas por cena, dívida do Benny com cinco finais (ADR-0028), limpeza mais rápida e marcadores de resíduo. Resultado: 138 testes, build e e2e da porta passando. Ainda pendente: ouvir a trilha e fazer um playtest longo, de 9 dias, para calibrar as parcelas.

### Escritório local — Claude no terminal

- Adicionado atalho interativo do Claude com a mesma validação local do atalho do Codex. `CLAUDE.md` indica onde programar o piloto e a interface do escritório. O verificador de escopo das rodadas aceita o código do Diretor para o Claude.
- A rodada da issue #22 foi interrompida depois de rejeições de política do executor do Codex. O teste reproduziu o bloqueio e voltou a ler `AGENTS.md` no clone após selecionar `windows.sandbox=elevated` na chamada do painel. O clone e o registro da tentativa continuam em `Diretor-RUG-LAB/dados/`.

## 2026-12-03 (noite) — Sangue, conteúdo, HUD embutido, avarias

Pedidos: história macabra com risco e progressão; objetos de conteúdo para o Codex expandir; nomes em inglês sem tratamento; HUD embutido no cenário; tapetes com imperfeições e ferramentas usadas. Implementados fase 1 (sangue/luminol/prazo), sistema de conteúdo + prompt do Codex, HUD diegético, RugDamage e desgaste das ferramentas. 122 testes, build ok. Fluxo de entrega completo (cartão de veredito) e áudio ainda não verificados por captura/ouvido.

## 2026-12-03 (tarde) — Espuma, ferramentas, intro, otimização

O usuário passou a direção do projeto ao agente ("voce dirige o projeto agora"). Implementados: modelo de finura da espuma, correção das manchas brancas (NapMarks), remoção da escova, intro reorganizada e otimização da física. 110 testes passam; a jogada de referência 5eed termina em 164 s.

## 2026-12-03 — Visual, gráficos e física

Shader de materiais, marcas de fibra, háptica e intro implementados. 106 testes, build ok, capturas sem erros de console (Chromium/SwiftShader; FPS em GPU real ainda não medido). Comparação de técnicas na peça 5eed documentada no changelog.

## 2026-12-03 — Partida de referência, Rotativa e orientação

Partida de referência (semente 5eed, Dona Lúcia, kilim): 1ª passada revela 85% da faixa; a limpeza caía de 58% para 42% ao lavar porque traços de água suja em áreas limpas contavam como sujeira total. Corrigido: agora sobe monotonicamente (58→65→67→71→83→92→100). Serviço completo em ~164 s simulados / 73 passadas por um jogador eficiente; pagamento R$ 280 cobre a bomba de R$ 180. Pesquisa de fluxo viral (pressão → shampoo + rotativa → enxágue → rodo → extração) motivou a Rotativa. Identidade visual e intro propostas em docs/VISUAL_IDENTITY.md (não implementadas). 106 testes, build ok.

## 2026-12-03 — Pele de jogo e tela cheia

Pedido do usuário: estilo e fontes refeitos do zero para parecer jogo, não site; sempre em tela cheia em modo app. styles.css reescrito, AppShell (título + tela cheia), manifesto, npm run app. 102 testes e build ok; capturas 1440×900 e 412×860 sem erros de console. Escopo do PROMPT-MESTRE 1.0 (seções 1–6) ainda não iniciado além da UI.

## 2026-12-03 — Trama procedural e carreira

Seis níveis de desenho, doze famílias, reserva de desenhos por navegador, física direcional dos fios e laboratório independente para verificar contratos, compras, conclusão e coleção.

## 2026-12-03 — Resposta das ferramentas e oficina

Bandeja responsiva, arte, jato concentrado, entrada por toque, restauração por zonas e síntese estéreo. Testes de entrada, conclusão e áudio ampliados.

## 2026-09-30 — Contratos e descoberta do tecido

Autorizada implementação de contratos e antes/depois. Usuário acrescentou coleção somente após 100%, desenhos parecidos com tapetes, HUD sem scroll, melhorias de prateleira/balde, clique bloqueado nos contratos, chegadas parcialmente sujas e materiais variados, aplicador/mira e quadrícula da crosta. Correções preservam simulação e arquitetura: catálogo/contaminação seeded, gramática versionada, gating do exportador, comparação real, grade HUD com offsets reinicializados e pointer-events dos novos modais habilitados. Reconstrução bilinear da crosta ocorre só no display, com caches e invalidação de vizinhos. 86 testes; QA confirmou três aceites, ausência de scroll/invasão nos limites dos comandos, conclusão/pagamento, IndexedDB, galeria e slider. Partidas inteiras/balanceamento/hardware fraco continuam pendentes.

## 2026-09-30 — Header, equipamento e scanner

Usuário apontou header feio, cenário EXTRACT com aparência de placa e manchas serrilhadas no raio X. Header DOM reúne identidade, percentuais e carreira em grupos coordenados; controles/atalhos anteriores permanecem. Extrator procedural conserva área/obstáculo mas recebe silhueta de tanque arredondado, tampa ventilada, rodas e hose conectado. Overlay diagnóstico cai de alpha 185 para 98, sem tintura em áreas prontas, com Gaussian 5-tap premultiplicado na imagem. Não modifica campos nem classificação. 77 testes, QA visual 1280/620 px, fixture do tapete úmido e verificação da altura do trilho versus dock.

## 2026-09-30 — Carreira e identidade de oficina

Pesquisa primária em Greenheart Games/Game Dev Tycoon e survey Designing Game Feel orientou ciclo serviço → receita/XP → investimento. Implementadas seis reputações e doze melhorias reais sobre taxas/alcance da simulação, sem travar ferramentas essenciais. Feedback sonoro limitado e alinhado ao progresso novo; química profunda e secagem continuam requisitos reais. UI usa bancada técnica, recibos e álbum de fotos. Raio X ganha filtros úteis e scanner auto/localizador desbloqueável. 75 testes aprovados, fixture local confirmou débito/instalação, pagamento e IndexedDB/foto reaberta; revisão responsiva 390/620/1280 px. Progressão local por compatibilidade com jogo offline; balanceamento prolongado e áudio subjetivo pendentes.

## 2026-09-30 — Reação visual e menu enxuto

Usuário enviou captura apontando menu carregado e produto descentralizado. Substituída bandeja por dock compacto, mantendo os cinco controles/atalhos. Produto recebeu frasco central próprio no preview. Fluxo diagonal foi inicialmente tentado em oito direções, benchmark indicou custo excessivo, então ficou apenas o diagonal alinhado com o momento da ferramenta. Mistura móvel e massa conservadas em novos testes. Água, produto e espuma renderizados com menor opacidade, brilho ligado a gradientes, bolhas roxas cacheadas; contato tem pulsos reutilizados e marcos de progresso. 66 testes/build e QA visual local, inclusive 620/800 px; F8 em uma leitura com água mostrou 75 FPS, sem garantia universal.


## 2026-09-30 — Overhaul visual incremental

Após inspecionar a captura do usuário e o código, removido o recorte binário de baixa resolução da textura do tapete e ativada filtragem da sujeira na composição. Piso/iluminação escurecidos com materiais frios. Controles DOM agora ocupam um painel único; dimensões da peça consideram painel, cabeçalho e bandeja. Mantidos simulação, colisor, ferramentas e atalhos. 64 testes e build aprovados; navegador local inspecionado em tela ampla e reduzida.


## 2026-09-29 — Publicação no GPT Sites

Usuário autorizou envio ao GPT Sites e audiência pública. Criado projeto com manifesto estático apontando para `dist`, acrescentados metadados/favicone, build e 64 testes aprovados. Fluxo Sites enviou a fonte; pacote de build validado e versão 1 salva e implantada. Ferramenta Sites confirmou sucesso, URL https://rug-lab.jabuti12w.chatgpt.site e `access_mode=public`. A galeria mantém persistência local do navegador.

## 2026-09-29 — Desenhos, exportação, fluidos e HUD

Analisada arquitetura atual, mantidos módulos e sistemas. Evoluídos padrões para 12 famílias determinísticas com paletas/gramáticas/histórico; exportação 1080p/QHD/UHD nativa e compatibilidade com galeria antiga. Pedido seguinte incorporado: momento advectado, sujeira mobilizada pelo fluxo, escovação diferenciada por hidratação, espuma/detergente diluídos pelo excesso de água, crostas finas e sedimento móvel visível. HUD contextual na bandeja, estilo industrial, luz de janela removida.

64 testes aprovados e build. Navegador: 12 padrões, escova seca sem espuma, produto/escova/enxágue, runoff, rodo e extração colorida; console sem erros. Exportação 4K concluiu (16,1 MB); cabeçalhos de PNGs 1080p e 4K em Downloads conferidos. Limite da automação: evento de download IAB nem sempre retorna, não confundir com falha de encoding. Benchmark de física aumentou para 522,2 ms/90 passos; detalhes limitados a 1394 sprites no cenário misto. Faltam hardware fraco/mobile, ciclo inteiro até foto e sessão longa. Nenhuma publicação online nesta sessão.

## 2026-09-28 — Evolução do estado existente

Lidos estrutura, módulos de simulação/render/input/UI/persistência e especificações antes de editar. Baseline 44 testes/build. Preservados todos os sistemas de gameplay; nenhum framework ou arquitetura substituído. Polidos crostas, água/espuma, oficina e iluminação; adicionados mangueiras, respingos em pool fixo e áudio procedural por material, com silêncio/M. Cenário permanece fora da área do tapete e ocupa obstáculos do piso.

Validação: 49 testes/build; sequência parcial no navegador (lavar, produto, escovar, enxaguar, rodo, extrair), reveal colorido, raio X, controle de som e console sem erros. Benchmark sintético registrado em PERFORMANCE. Limites: não aferida qualidade sonora por escuta, mobile, FPS prolongado ou ciclo manual completo até foto. Pedido de publicação anterior não foi concluído, não foi retomado neste escopo de evolução.

## 2026-09-13 — Fundação e primeiro corte vertical

- Meta: iniciar RUG LAB sem repositório anterior.
- Alterado: estrutura Phaser/Vite, simulação espacial, renderização procedural, cinco ferramentas e documentação persistente.
- Decisões: grade física compacta; arte procedural no primeiro corte.
- Validado: build Vite aprovado; inspeção visual no navegador; ferramentas básicas responderam; nenhum erro de console; invariantes numéricos aprovados.
- Restante: campo de runoff persistente, áudio e polimento visual.

## 2026-09-13 — Rodo e runoff inicial

- Meta: tornar o transporte do rodo legível e material.
- Alterado: faixa perpendicular direcional, conservação de massa, cursor de rodo, eventos de runoff e ralo visível.
- Validado: build Vite, interação visual em aba separada, console sem erros e teste numérico de conservação.
- Restante: campo de piso persistente, impulso da mangueira e áudio.

## 2026-09-13 — Meta prompt de evolução visual e física

- Meta: consolidar os requisitos para a próxima sessão após a recuperação do limite.
- Criado: `RUG_LAB_META_PROMPT_PROXIMA_SESSAO.md` com objetivos de piso, ralo, fluidos, ferramentas, geração procedural e critérios de aceite.

## 2026-09-13 — Validação física e correção de entrada

- Validado: piso conectado ao ralo, shampoo violeta expansivo, pressão carregando espuma e sujeira, rodo removendo excesso e gesto contínuo fora da borda do tapete.
- Testes: 14 testes automatizados passaram; build passou; console do navegador limpo.
- Pendências: piso branco envelhecido, seeds por job e áudio.

## 2026-09-13 — Piso, variedade, extração e ferramentas

Implementados piso branco envelhecido, corrosão do ralo, padrões/cores por seed, opacidade inicial total, fluxo acelerado, pressão reforçada, espuma expansiva e interpolação visual. Rodo expressa água das fibras; aspirador extrai a umidade final conforme requisito posterior do usuário. Corrigida rotação abrupta e substituídos botões individuais por modelos de ferramentas no HUD, com novos atalhos. 24 testes passaram; build aprovado. Teste visual do ciclo parcial de lavagem e extração realizado em aba separada. Pendências: áudio, conclusão/antes-depois, save completo e validação em dispositivos menores.

## 2026-09-21

Finalizados pedidos de força/tamanho, extração colorida, manchas químicas, conclusão/galeria, crostas, formas variadas e raio X. Verificação numérica e build; navegador confirmou mudança de cores, formatos e inspeção. Corrigido material/frame antigo ao trocar dimensões. Pendência de QA manual: ciclo inteiro até foto persistida.

## 2026-09-21 — FPS com espuma e escoamento

Atendido pedido de otimização: atlas de bolhas/orçamento de detalhes, transporte esparso de ferramentas, cache de crostas e remoção de alocações RGB temporárias. Água/espuma mais rápidas, menor viscosidade e água limpa menos opaca. 44 testes, build e navegador sem erros. Benchmark sintético registrou 80640 → 697 operações de detalhes e 118,3 → 57,0 ms para 300 amostras de jato. Essas medidas não são equivalentes a um ganho garantido de FPS.

## 2026-12-03 — Fita de 1997

Pedidos do usuário atendidos nesta sessão:

- intro reproporcionada;
- espuma com finura (produto tingido e fino, rotativa adensa e suja);
- correção das manchas claras do rodo e do aspirador;
- remoção da escova;
- otimização para mais de 90 fps com uso da GPU;
- música procedural (título e oficina);
- fibra penteada;
- filtro VHS/CCTV com 1% de mistério;
- respingos e irregularidade da água;
- identidade retrô em toda a interface.

Verificação:

- 110 testes passaram;
- build OK;
- playthrough de referência (seed 5eed) concluído em ~169 s;
- capturas de título, oficina, contratos e conclusão sem erros no console;
- medição de fps com a GPU real via Playwright (`tests/perf.mjs`).

A música não tem teste automatizado: foi verificada por estrutura, não por audição.

## 2026-12-03 — Realismo da oficina

Pedidos atendidos:

- objetos realistas (aspirador, balde, produtos, piso, ralo e tapetes);
- intro centralizada e mais sombria, com som;
- logo unido;
- jogo 16% mais escuro;
- status do dock estável.

Verificação:

- 110 testes passaram e o build está OK;
- capturas da intro (1366 e 1920), da oficina e dos props ampliados;
- os materiais custam cerca de 0,9 s na carga, uma única vez e em cache.

O som foi verificado só por código, sem audição.

### 2026-12-03 — Integração da Porta v2

- Conteúdo dos lotes A–F (Codex) movido de `content-drafts/` para coleções validadas em `src/content`; Ink compilado por `scripts/compile-ink.mjs`.
- Motor: `Campaign.js` (regras), `CampaignDirector.js`, `DoorUI`, `CaptionStrip`, `ShiftEndUI`, `PixelPortrait`, `GameEvents`, `Dialogue`. Entrega da bancada passa pela porta.
- Verificação: 134 testes, build e passeio no Chromium com `tests/door-e2e.mjs`. Corrigido: remetente de recado mostrado como id.
- O piloto PS1 VHS do Codex estava no mesmo checkout e foi preservado e publicado junto.

### 2026-12-03 — Piloto PS1 VHS

- Foram geradas dez imagens-mestre e integrada uma prévia local de abertura, CAM 01, ficha e bancada. A galeria fica em `/art/preview.html` e a referência dos ativos em `docs/VHS_ART_PILOT.md`.
- Verificados em Chromium a folha de imagens, a abertura, o rosto do Vance na porta, a ficha e o retorno ao caso jogável. Sem publicação remota nesta sessão.
