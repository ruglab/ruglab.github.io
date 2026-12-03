# Rendering Specification

## Atualização 2026-09-29

Padrões versionados em 12 gramáticas com acabamento têxtil cacheado (ver PROCEDURAL_RUGS). Dimensões da textura acompanham a grade ×4. Sombras suaves em camadas, piso granular e HUD metálico escuro.

Projeção de janela removida do WorkshopSet; a vinheta periférica fica abaixo do tapete (depth -2,4). Piso tem brilho neutro, não reflexo quadriculado. Isso substitui a ordem/luz descrita no histórico de 28/09 abaixo.

Crostas usam clodos menores, erosão granular e escurecimento por umidade. Resíduo em suspensão mantém cobertura e grãos mesmo sem água; grãos secos não deslizam por velocidade visual residual. Atlas de espuma agora tem 44 microbolhas pequenas e dispersas por sprite; locais têm jitter independente nos dois eixos para evitar aglomerados circulares repetidos ou linhas diagonais. Sedimento tem oito variantes compartilhadas; no máximo dois sprites por local, além do menisco.

FluidVisualState no piso faz reconstrução de cinco amostras, centro 0,5 e vizinhos 0,125, antes da interpolação temporal; respeita células bloqueadas. Apenas aparência é filtrada, nunca campos físicos. No tapete, interpolação temporal existente preservada. Filme roxo menos saturado/opaco evita aparência de tinta neon acumulada.

## Polimento 2026-09-28

WorkshopSet pinta cenário/luz em duas texturas somente no layout. Props periféricos compartilham obstáculos com FloorSimulation. Profundidades: piso → poças → tapete → luz → mangueira/respingo → equipamento/ferramenta → HUD.

Crostas preservam erosão/cache, acrescentando relevo, grãos e fios. Espuma recebe sombreado pelos vizinhos e atlas de sete bolhas por sprite, sem elevar orçamento de locais. Reflexo do piso depende da água real, turbidez e espuma. Filme mais transparente evita escurecer excessivamente a base úmida.

ContactFeedback lê nove amostras próximas e emite gotas num pool de 160. Não cria massa nem corpos físicos. Modelos/ToolOrientation preservados; mangueiras usam curvas de 24 segmentos.

Padrão 760×480 cacheado por job, fibras e camadas materiais derivadas da grade. Quatro famílias de padrões e paletas saturadas são geradas proceduralmente. A máscara de sujeira inicial é integralmente opaca e revela o padrão continuamente conforme a contaminação cai.

FluidVisualState suaviza água, umidade, produto, espuma, sujeira móvel e agitação com interpolação exponencial, sem modificar a simulação. Atualização visual a 30 Hz; buffers persistentes, ruído estável e alfa contínuo nas bolhas reduzem cintilação.

Piso branco envelhecido em atlas procedural cacheado. Ferrugem do ralo com manchas e partículas determinísticas; redemoinho responde ao fluxo drenado.

ToolModel desenha tanto a ferramenta em uso quanto o HUD. ToolOrientation filtra tremores menores que 5 pixels, suaviza pelo caminho angular curto e limita a velocidade a 7 rad/s. Rodo, escova e aspirador tratam orientações separadas por π como a mesma lâmina. Apenas a pose visual é suavizada; o contato físico segue o gesto real.

## Revisão 2026-09-21

DirtSurface usa textura 3× da grade, grãos, clodos Voronoi e fissuras. Erosão por limiar local (fragmentos opacos) substitui o alpha uniforme de dirtOpacity no render. Padrão fica 100% oculto na chegada.

wetBase cacheado escurece/desatura exatamente o mesmo desenho; máscara de umidade persistente some com extração. Bolhas advectadas e reflexos tangentes ao relevo do fluido.

Recorte final pela máscara da forma. setSimulation redimensiona textura/frame Phaser, buffers e reconstrói DirtSurface. Inspeção é camada somente visual; foto da galeria temporariamente desliga raio X.

## Performance com espuma

FluidSurfaceDetails usa atlas compartilhado de 16 pequenos canvas (variação/turbidez), em vez de arcos/fills/strokes por bolha em todo quadro. Sites continuam advectados; distribuição limitada a 950 tapete/600 piso, sem apagar espuma da simulação.

DirtSurface compara os campos por célula e atualiza seus 3×3 texels somente quando mudam; não reenvia pixels se nada mudou. FloorFluidRenderer usa componentes escalares em vez de dois arrays novos por célula. Água limpa superficial ficou menos opaca; umidade residual das fibras continua escurecendo o tapete até aspiração.
