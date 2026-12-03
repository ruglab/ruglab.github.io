# Cleaning Simulation

## Direção da fibra

Peças v4 têm um campo de direção estável derivado da definição. A projeção do movimento sobre a trama orienta o escoamento e a ação da escova e do aspirador. A escova solta mais material transversalmente e o aspirador seca melhor no sentido do fio. Os tipos de fibra também alteram a absorção e liberação da água.

## Revisão 2026-09-30 — Fluxo diagonal dirigido

O passo global conserva o solver cardinal rápido. Quando uma ferramenta deixou momento relevante nos dois eixos, um fluxo diagonal adicional segue o vetor da mistura no tapete e no piso. As cinco quantidades móveis compartilham o mesmo limite de saída por célula; a sujeira suspensa e o produto acompanham a água, sem remoção artificial. O piso só aceita o diagonal se a célula de destino estiver livre. Cobertura visual, espuma e reflexos continuam derivados da simulação, sem alterar seus balanços.

## Resposta material — 2026-09-29

Transporte transfere momento associado a água + 0,08 × espuma, junto dos cinco canais móveis. Destino recebe a velocidade misturada; limite 18 células/unidade de velocidade. Bookkeeping de momento é dispensado em regiões estacionárias do passo global. Impulso do rodo é aplicado na crista depositada.

Fluxo fora do contato da ferramenta desprende sujeira seca com dose proporcional ao escoamento/hidratação (1,8/s); parcela aderida comum pode soltar (0,42/s). `releaseEmbedded` preserva manchas protegidas sem produto e tempo de ação. Não existe remoção cosmética de sujeira.

Escova seca converte poucos grãos em resíduo móvel, sem espuma ou desaparecimento. Molhada desprende mais e espalha bilinearmente lama/espuma na direção/laterais do gesto. Umidade e concentração controlam aeração: produto completamente seco não expande; o aplicador traz uma pequena quantidade de água, por isso pode ativar lentamente a seco. Água sem produto não cria espuma, inundação dilui a química. Espuma pouco hidratada tem menor mobilidade.

Runoff considera os cinco canais, mesmo se só restar detergente ou sujeira; não os deixa presos na borda por falta de água. Conservação numérica inclui sujeira seca/aderida/suspensa/espuma, extração, runoff e dreno.

Grade física 190×120 com passo fixo de 1/60 s. Canais móveis: água superficial, produto, espuma, sujeira da espuma e sujeira suspensa. Sujeira seca, sujeira aderida e umidade das fibras são separadas.

Transferências usam snapshot e deltas acumulados, limitando a saída por passo. Quantidades móveis podem exceder 1 nas poças/ridges; não limitar esses volumes silenciosamente. Balanços incluem absorção, runoff, drenagem e extração. Geração/colapso de espuma é uma reação, não conservação do volume aparente das bolhas.

Pressão deposita água por tempo, libera sujeira e transporta a mistura na direção do gesto. Shampoo roxo reage com água e tempo de contato; escova acelera a liberação de sujeira. Ao colapsar espuma, sua sujeira retorna à água.

Rodo amostra uma lâmina perpendicular ao gesto: expressa umidade acima de 0,22 para a água superficial e transfere a mistura à frente. Não desaparece com a água. Aspirador remove canais móveis para o registro extracted e umidade das fibras até residual 0,005; não remove sujeira ainda aderida.

Runoff entra no piso fora do tapete. Piso fechado, obstáculos e gradiente de distância conduzem a mistura ao ralo; só sua região é sumidouro. Drenagem e gravidade foram aceleradas. Resize reprojeta volumes móveis e preserva os registros drenados/extraídos.

## Revisão 2026-09-21

protectedSoil é subconjunto de embeddedSoil, sem dupla contagem de massa. Sem soap > 0,008 e atividade > 0,1, manchas protegidas não soltam. Pressão comum libera apenas a parcela não protegida.

Mangueira encharca fibras com 55% da dose disponível (conservativa). Umidade não evapora espontaneamente: extração é necessária. Raios atuais: pressão 14, produto 12, escova 13, rodo 18, aspirador 15. Extração superficial 45/s e das fibras 32/s; residual 0,005.

surfaceMask acompanha a forma física. Fora dela, não se aplica ferramenta nem existe sujeira; transporte além dela gera runoff. Piso usa o mesmo contorno. Progresso considera só células ativas; conclusão exige 99,5% delas abaixo dos limiares de sujeira/enxágue/umidade.

## Escoamento otimizado

flowRate 8,5; floorSlope 0,10; floorFlowRate 12; floorGravity 1,3; floorDrainRate 14; foamMobility 0,92. Viscosidade limita influência da espuma a quatro unidades (coeficiente 0,12 tapete/0,08 piso), preservando fluxo mesmo em acúmulos grandes. Limite de saída 0,45 por passo preservado; sujeira e detergente continuam transportados.

Jato/rodo usam scratch esparso com índices tocados e marca por geração. endTransport zera deltas processados para não contaminar o próximo passo global/local. Testes com alternância conferem igualdade exata dos canais e runoff.
