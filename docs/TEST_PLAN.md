# Test Plan

## 2026-09-29 — 64 testes

Fechamento da verificação: geração QHD 2560×1440 em modo tapete inteiro concluída (7,0 MB); modal fechado por Escape e ferramentas/atalhos restaurados. Atlas final de poros dispersos conferido em espuma hidratada no navegador. Build final aprovado com aviso conhecido de tamanho Phaser.

Acrescentados: 12 famílias determinísticas/diversas e histórico antirrepetição; compatibilidade de padrões antigos; resoluções/layout/exportação nativa e falha de encoding; trama com alpha preservado; momento chegando a células vizinhas; erosão hidráulica conservativa e manchas protegidas; escova seca/molhada, espuma por hidratação/diluição; runoff sem água; dicas coerentes; orçamento misto bolha/grão e reconstrução visual sem mutação/vazamento em obstáculos.

Browser: galeria visual das 12 famílias; escova seca sem espuma, produto/escova, jato com deslocamento de lama/runoff, rodo e extração colorida; luz de janela ausente e dicas dentro da bandeja. Console sem erros. Geração de PNG 1080p e 4K concluída; dimensões dos arquivos dessas resoluções em Downloads verificadas no IHDR. Evento de download automatizado no IAB foi inconsistente, registrar limite. Manter pendências de ciclo inteiro até foto, mobile/hardware fraco e sessão longa.

## 2026-09-28 — 49 testes

Baseline 44 passou antes de editar. Novos testes: leitura material sem mutação, limite/reset de partículas, props fora da peça/bloqueando piso em diferentes dimensões, timbres distintos e silêncio por foco/mute/desabilitação.

Navegador: faixa num tapete octogonal, pressão/produto/escova/enxágue/rodo/aspirador; padrão vívido após extração. Raio X e M com estados corretos; console sem erros. Não aferidos ciclo completo/galeria, escuta subjetiva ou FPS prolongado nesta sessão.

## Automatizado

npm test: suíte ampliada em 2026-09-21.

Cobrem conservação dos canais móveis no rodo/piso/runoff, drenagem somente no ralo, chegada rápida ao dreno, pressão direcional, espuma química, liberação de sujeira, inundação finita/não negativa, dosagem independente de amostras, entrada fora do tapete e liberações perdidas, seed e opacidade inicial, semi-secagem, extração final, interpolação visual, ordem dos atalhos e rotação sem jitter/flips.

Volumes móveis não precisam ficar abaixo de 1; acúmulos são permitidos. O limite correto é não negatividade/valores finitos e balanço dos canais conforme suas reações.

npm run build aprovado; aviso conhecido do tamanho Phaser.

## Navegador

Inspecionados em aba de teste: piso branco envelhecido, ferrugem, início opaco, HUD com cinco modelos, seleção por teclado e clique no modelo, shampoo roxo, escovação de ida/volta, enxágue revelando padrão, rodo e aspiração clareando a faixa lavada.

## Ainda validar

Performance em hardware fraco, viewport móvel e sessões longas com grande acúmulo de espuma. Não tratar testes de unidade como medição de FPS em todos os dispositivos.

## Validação 2026-09-21

Suíte ampliada para manchas protegidas, secagem de uma passada, progresso/conclusão, erros e duplicidade de galeria via adaptador, transporte bilinear, partículas de espuma, seis formatos, máscara física, runoff curvo, erosão e cores do raio X. Teste de regressão de troca de dimensão/renderizador.

Navegador: inspecionados contraste seco/úmido, espuma, galeria vazia, crostas, raio X e vários novos jobs. Ainda não validado manualmente: partida inteira até salvar/reabrir foto.

## Otimização — 44 testes

Adicionados: equivalência exata do transporte esparso/global, alternância sem deltas antigos, orçamento de sprites em espuma densa, cache/invalidação de crostas e drenagem com preservação de sujeira. Cenário fixo de piso drena >80% de seis unidades de água e >65% de quatro unidades de espuma em quatro segundos.

node tests/benchmark.mjs reproduz carga sintética. Navegador: espuma em grande parte de tapete oval, enxágue, rodo no piso, drenagem e ausência de erros; leituras pontuais F8 de 105 e 89 FPS.
