# Audio / ASMR

## Mixagem e marcos locais

Dois filtros de ruído e um oscilador de motor sintetizam a resposta das ferramentas. O sinal reage à umidade e ao movimento e acompanha a posição da ferramenta em estéreo. O ralo ocupa sua própria posição. Áreas recém-restauradas têm uma nota breve localizada. Marcos de serviço têm prioridade.

Implementado em WorkshopAudio (2026-09-28): síntese Web Audio com ruído filtrado, motor senoidal e ralo filtrado. Sem downloads, música ou nós por partícula. Pressão tem faixa mais aguda; produto é suave; escova depende de movimento e umidade; rodo depende de movimento e líquido; extração combina motor/sucção conforme o líquido. Pequena variação contínua de frequência.

Primeiro gesto desbloqueia áudio. M/botão controla silêncio e salva preferência. Blur/visibilidade/fim de contato silenciam; shutdown fecha contexto e remove ouvintes. Volume 0,22 centralizado em GameConfig. Testes de perfis/gating aprovados; qualidade subjetiva ainda pede escuta. Síntese não equivale a gravações reais.

## Trilha por cena (2026-12-04)

`src/audio/music/Scores.js`: **noite** em lá menor, com batimento grave que acelera com a tensão e caixinha de música com eco de fita; **porta** (CAM 01), com drone lá contra si bemol, relógio e respiração; **amanhecer**, em jazz de piano elétrico com baixo andante e vassourinha; **fim da fita**, em coral lento. O `CampaignDirector` troca entre porta, bancada de dia (`work`), bancada de noite, fim de turno e final. Mesma orquestra sintetizada, sem downloads.
