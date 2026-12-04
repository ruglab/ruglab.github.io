# Known Issues

- Os novos recortes de visitantes e ferramentas estão disponíveis no projeto. O carregador da campanha ainda precisa usar os recortes, e os controles da porta ainda precisam alternar a vista. [Issue #33](https://github.com/ruglab/ruglab.github.io/issues/33)

- A rodada da issue #22 parou antes de gerar a arte. A leitura voltou a funcionar no clone com a configuração de sandbox que o Diretor agora seleciona. O pedido de arte segue pendente e os registros da primeira tentativa foram preservados.

- Porta v2: os laboratórios mudam câmera e inspeção, mas não o visual da oficina. Ferramentas de trabalho do fax remetem à loja (U). Produtos não têm efeito (F6). Sem voz além dos bipes da legenda.
- Noite sem visitante devido traz um passante com tapete diurno. `deadline_checked` do tutorial dispara sozinho quando o prazo passa de 5%.
- Os dois agentes publicam com a mesma conta do GitHub; não há aprovação formal separada nem proteção da `main`. Workflows de CI/Pages aguardam o escopo `workflow`.

- O piloto PS1 VHS cobre quatro identidades e a porta noturna. O elenco restante e a porta diurna mantêm arte procedural. Os retratos do piloto têm movimento sutil e variação de expressão por iluminação. Quadros próprios de fala e piscada seguem pendentes.

- A garantia de unicidade cobre uma sequência armazenada. Apagar os dados do site, iniciar outro perfil ou trocar de dispositivo começa outra sequência. Memória sem armazenamento cobre apenas a sessão.
- A simulação v4 custou mais em um teste sintético com a grade inteira inundada. Falta medir quadros perdidos em dispositivo físico durante serviços reais.
- A progressão ainda precisa de uma sessão manual inteira com equipamento básico para medir a duração até a primeira melhoria.

- Raio X usa suavização de pixels derivada, não uma simulação de alta resolução. Perfil prolongado em scanner ligado/hardware fraco ainda pendente; scratch é reutilizado, sem alocar por frame.

- Carreira e galeria são locais, sem sincronização. Duas abas simultâneas podem sobrescrever o saldo local: não há transação entre abas nem segurança de economia online.
- Balanceamento inicial de XP/preços/contratos pede playtesting prolongado. Seis clientes narrativos implementados, sem eventos de campanha ou cronômetros de falha.
- Compra, pagamento e foto foram percorridos em fixture local controlada; partida inteira real e timbres em vários dispositivos continuam pendentes.

- Antes/depois usa fotos reais salvas somente na conclusão. Salvamento dos campos da partida em andamento ainda ausente.
- Sujeiras fixas têm materiais/cores distintos, mas a simulação móvel conserva sujeira num canal agregado: mistura de cores por espécie no piso ainda não é modelada.
- UI de comandos sem scroll validada em tela ampla/620 px e fixture de contratos. Telas extremamente baixas usam ícones e diagnóstico abreviado; testes prolongados em celular/hardware fraco pendentes.
- Áudio procedural estéreo verificado em Chromium, incluindo fallback sem panorâmica e silêncio em mudo/sem foco. Avaliação auditiva em dispositivos físicos segue pendente.
- Galeria grava apenas neste navegador; armazenamento bloqueado/cheio exibe erro. Download permite exportar a foto.
- A lógica de conclusão e o adaptador de persistência têm testes, mas falta percorrer uma partida inteira manualmente até salvar/reabrir a foto.
- Grade de fluido é uma aproximação estilizada; acúmulos extremos ainda podem revelar estrutura da grade.
- Canvas CPU precisa de perfil em máquinas fracas; layout foi inspecionado em viewports de 620 e 800 px, mas toque e desempenho em celular físico pedem validação.
- Bundle Phaser ~1,57 MB gera aviso no build.
- Exportação 4K gera PNGs grandes (~16 MB nos exemplos) e usa memória temporária; erro orienta tentar 1080p. Não há worker de exportação ainda.
- Automação do download no navegador integrado pode não devolver evento/caminho mesmo com PNG gerado. Arquivos 1080p/4K presentes em Downloads tiveram dimensões verificadas; falta teste dedicado de download em navegadores externos.
- Momento, erosão hidráulica e diagonal seletiva elevam custo do passo físico. Não atribuir melhora de FPS a esta revisão; manter perfil em hardware fraco como pendência.
- Site publicado no GPT Sites com acesso público. Galeria e progresso não sincronizam entre dispositivos; cada navegador mantém seu armazenamento local.

## Performance — 2026-09-21

Mitigado custo excessivo de detalhes da espuma e de gestos interpolados. Teste local de espuma abundante manteve leituras acima de 60 FPS, mas não substitui testes de hardware fraco ou sessões longas. Estrutura da grade ainda pode aparecer em espuma extrema.

- Tela cheia depende de gesto do usuário: após Esc, a tela volta ao modo cheio só na próxima interação. Em iOS Safari, a API não existe para páginas comuns; só instalada na tela inicial (PWA) roda sem barras.

- Shader de materiais validado só em Chromium com SwiftShader. Falta medir FPS/p95 em GPU real e celular intermediário, e expor a escolha de qualidade no menu (hoje só por `?quality=leve`).
- Marcas de fibra se acumulam sem limite durante o serviço (canvas reutilizado; sem custo crescente, mas repetir faixas satura o contraste).

- Capturas pelo servidor de desenvolvimento são interrompidas pelo hot reload quando arquivos mudam no meio da captura. Para capturas estáveis, use `vite preview` (porta 4173).
- O passo físico com o tapete inteiro molhado ainda custa ~5 ms (190×120) na CPU de desenvolvimento; em celular fraco pode exigir uma grade menor.

## 2026-12-03

- As medições de fps foram feitas numa RTX 2060. Em GPUs integradas, use `?quality=leve` e/ou `?vhs=0`. Próximo passo de desempenho: mover a física para um Web Worker.
- A música não tem teste automatizado. Faltam testes de `Theory.js` (resolução até I, humanização limitada).
- Os respingos são sutis por design. A calibragem (`hoseSplashPerSecond`, `rotarySplashPerSecond`, a fração por gota) ainda precisa de avaliação em jogo.

- Sangue: o caminho canvas (sem WebGL) não tinge a água de rosa; só o shader.
- Entrega noturna (lanterna → cartão de veredito) testada em unidade, mas não percorrida em captura ponta a ponta.
- Avarias: água que cai num buraco interno escoa para a borda mais próxima, não para o piso sob o buraco. Fios soltos no buraco são só visuais (não seguram água).
- HUD diegético verificado em 1440×900; outras resoluções e o menu utilitário precisam de revisão visual.

## 2026-12-04

- Layout de celular (abaixo de 720 px) não é suportado pelo HUD de objetos por enquanto. Tablet (1024×768) e PC verificados.
- Os menus abertos pelo MENU (oficina, serviços, galeria) ainda usam o visual antigo de painel.
- As trilhas novas são sintetizadas e foram verificadas só no código e na troca de modo. Falta escuta.
- Modo leve: o piso pode correr em câmera lenta quando o FPS está muito baixo (no máximo 1 passo por quadro). Não foi medido num tablet real, só com a CPU simulada 4× mais lenta.
- Acima de 2× de zoom o tapete fica pixelado (a textura tem a resolução da grade). Por isso o limite é 2×.
