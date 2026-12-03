# Performance

## Medição 2026-09-30

Fluxo diagonal completo de oito vizinhos custou ~2138 ms/90 passos no cenário sintético e foi descartado. A solução final ativa um diagonal apenas nas células com momento em dois eixos: ~488–524 ms/90 passos contra ~429 ms de base, com 697 sites/1394 chamadas de atlas. Pool de contato: 160 partículas e 28 pulsos reutilizados. A espuma recebeu atlas de 24 variantes, mas continua no limite de dois sprites por site. F8 mostrou 75 FPS numa leitura local com água abundante; não equivale a garantia em hardware fraco nem a comparação controlada antes/depois.

## Medição 2026-09-29

`node tests/benchmark.mjs`: 522,2 ms/90 passos físicos, 68,5 ms/300 amostras de jato, 697 locais e 1394 chamadas de atlas (espuma + novo sedimento). O contador agora inclui ambos os atlas. Momento/erosão aumentam CPU frente ao registro anterior de 384,3/58,6 ms; não afirmar ganho de FPS. Testes limitam detalhes mistos a dois sprites/local e preservam massa.

Leituras breves F8 durante interação no navegador: 131 FPS após produto/escova, 90 no enxágue e 91 no rodo/aspiração. Não equivalem a benchmark prolongado ou teste em hardware fraco. Reconstrução espacial acrescenta leitura de vizinhos no piso; buffers reutilizados. Geração de wallpapers ocorre só sob demanda e pode pausar brevemente o thread principal, especialmente em 4K.

## Polimento 2026-09-28

Mantidos física, caches e transporte esparso. Cenário/luz em dois canvases só no layout, pool de 160 respingos e uma passagem adicional de reflexo no piso. Áudio reutiliza fonte de ruído e oscilador.

Benchmark após polimento: 384,3 ms/90 passos; 58,6 ms/300 amostras; 697 sites/chamadas de atlas. Tempos sujeitos a ruído; não medem novas texturas, áudio ou GPU. FPS prolongado não aferido nesta sessão. Orçamentos testados não garantem FPS universal.

## Arquitetura atual

Passo físico fixo a 60 Hz; textura visual a 30 Hz. Padrão, piso, bolhas e crostas estáveis cacheados. Jato/rodo processam deltas locais esparsos; fluxo global mantém balanços conservativos. Bolhas: orçamento 950 sites tapete/600 piso, atlas compartilhado de 24 variantes. Progresso a cada 150 ms.

## Medição de 2026-09-21

Comando: node tests/benchmark.mjs. Cenário Node: grade 288×120 com água/produto/espuma/sujeira, 90 passos e 300 amostras de jato. Contador de chamadas canvas com contexto instrumentado, não tempo real de GPU.

| Medida | Antes | Depois |
|---|---:|---:|
| 90 passos físicos | 384,9 ms | 361,9 ms |
| 300 amostras do jato | 118,3 ms | 57,0 ms |
| Sites de detalhe | 3840 | 697 |
| Operações canvas de detalhe | 80640 | 697 |

Medições pontuais, sujeitas a JIT/ruído; os coeficientes de fluxo também mudaram. Não representam ganho de FPS garantido. Benchmark de desenho mede operações, não o custo de cada operação; drawImage usa atlas pré-renderizado.

Navegador local, tapete oval com ~7 mil unidades de espuma: HUD mostrou 105 FPS após produto/escova e 89 FPS após enxágue/rodo, sem erros. Não foi medido um antes/depois de FPS no mesmo navegador. Preservar essas ressalvas.

## Pendências

Perfilar sessões longas, hardware fraco e telas móveis. Bundle Phaser ~1,54 MB continua gerando aviso de tamanho no build. Não remover material físico para cumprir orçamento de renderização.
