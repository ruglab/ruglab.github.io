# UI / UX

2026-12-04 (objetos): o HUD não tem mais faixas. Cada leitura é um objeto solto no chão, com sombra e leve rotação (ver ADR-0027 e `src/styles-objects.css`). O bilhete "A fazer" mostra a etapa ativa circulada a lápis e as concluídas riscadas com ✓. O higrômetro mostra a umidade sob a ferramenta com um ponteiro. A ferramenta em uso sai do tapete de borracha. O post-it guarda a dica. Abaixo de 30% restante, cada mancha restante pulsa na cor do que precisa. PC e tablet; celular adiado.

2026-09-30 (header): `WorkshopHeader` substitui visualmente o título/reset Phaser e agrupa três blocos de telemetria. DOM reset mantém R/atalhos e não inicia um gesto de ferramenta. Peça procedural mantém seed em tooltip. Total maior, limpeza/secagem secundárias; caixa/nível/XP não ficam espalhados na parede. Até 900 px, progresso usa segunda linha e área de jogo inicia após o HUD. Trilho de diagnóstico com scroll tem altura limitada acima do dock.

2026-09-30: U abre bancada técnica com seis categorias e tiers MK 2/MK 3. Caixa/nível e receita/XP pendentes no HUD; pagamento só na conclusão. Recibo em papel e galeria como álbum etiquetado. X substitui o conteúdo do trilho por diagnóstico filtrável, preservando o tapete visível; desligar X restaura controles. Auto requer scanner MK 2, localizador MK 3. Ganhos e milestones não se sobrepõem ao recibo; modais suspendem entrada das ferramentas. Layout inspecionado em 390/620/1280 px.

2026-09-29: bandeja metálica escura com as próprias ferramentas. Dica curta embutida na bandeja, sem faixa flutuante sobre o tapete; leitura SECO/ÚMIDO/ENCHARCADO depende do contato. Texto contextual muda a cada 150 ms ou troca de ferramenta. Controles utilitários compactos, progresso sem pílula branca. E abre modal de wallpaper com resolução/composição e link PNG explícito; tela cheia por botão com fallback F11. Galeria, X, M, R e teclas 1–5 preservados.

2026-09-28: M/botão inferior esquerdo ativa ou silencia o áudio. Preferência local, início após gesto. Títulos claros sobre parede escura; cenário atrás da interface.

O tapete domina a tela, sem porcentagem de limpeza no modo normal. HUD inferior com as próprias ferramentas desenhadas, seus nomes, fases de uso e números 1–5. Sem botões individuais retangulares; área transparente sobre cada ferramenta permite seleção e um halo/traço indica a ativa.

Ordem: pressão, produto, escova, rodo, aspirador. A dica lembra de enxaguar novamente antes de secar. R ou “Novo tapete” gera outro job; F8 alterna diagnóstico. Repetição automática de tecla não reinicia gestos.

HUD é escalado pela largura disponível. Rotação da ferramenta não deve tremer ao repousar nem virar 180° nas passadas alternadas de rodo/escova/aspirador.

## Revisão 2026-09-21

Pedido do usuário substitui ausência de porcentagens: indicadores explícitos de limpeza, secagem e total. Conclusão oferece foto e próxima peça.

Botão de raio X com aria-pressed e atalho X. Legenda: vermelho manchas profundas, amarelo sujeira, roxo produto/espuma, azul água/umidade, verde escuro pronto. Galeria é modal; bloqueia ferramentas/atalhos enquanto aberta.
