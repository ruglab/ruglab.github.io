# Diretor do RUG LAB

Depois de ligar o PC, abra **Abrir-RUG-LAB.bat** na pasta principal do projeto. Ele abre o escritório em `http://127.0.0.1:5189/`. Mantenha a janela do inicializador aberta. Você pode fechar e reabrir a aba enquanto a rodada estiver em andamento. Use **Atividade e resultados** para ver o que os agentes responderam. Se preferir o menu em texto, abra `Abrir-Diretor.bat`.

No escritório, **Abrir Codex no terminal** e **Abrir Claude no terminal** iniciam sessões interativas na pasta do RUG LAB. Use esses atalhos para pedir mudanças no piloto jogável ou no escritório. O Claude começa com as instruções de `CLAUDE.md`. Para trabalhar numa rodada já aberta, informe ao agente o número da tarefa e o caminho do clone em **Última rodada**. O histórico das rodadas fica no disco.

O painel fica dentro do checkout do RUG LAB e atende apenas no seu computador. Ele chama as CLIs do Codex e do Claude usando as sessões já autenticadas e usa o GitHub CLI para issues, comentários e PRs.

O **Escritório** mostra onde a rodada está. Clique nas salas para entender o papel de cada uma. Os balões e a conversa ao vivo mostram atividades e retornos registrados. **Ver simulação** demonstra uma rodada fictícia, sem chamar agentes. Em **Falar com Codex** ou **Falar com Claude**, você pode perguntar sobre o piloto e usar **Planejar rodada com a sugestão** para levar o pedido para a aprovação. O Diretor atende uma conversa ou rodada por vez.

## Equipe: seus funcionários

A coluna **Equipe** mostra o Codex e o Claude como funcionários: **No escritório**, **Trabalhando agora**, **Em casa** (com a hora da volta e uma barra de tempo) ou **Precisa entrar de novo** (login).

- **Limite de uso:** se a cota de um agente acabar, ele vai para casa por 5 horas e volta sozinho. Uma rodada que precisava dele espera, com a contagem regressiva na tela, e continua do ponto onde parou. Não precisa fazer nada; mantenha só o inicializador aberto.
- **Mandar para casa / Chamar de volta:** você controla o expediente a qualquer momento. Chamar de volta faz a rodada parada tentar de novo na hora. Se o limite continuar, ele volta para casa.
- **Encerrar esta rodada:** aparece enquanto a rodada espera alguém. O que já foi feito fica salvo na pasta da rodada.
- Se o Codex estiver em casa, o Claude assume o planejamento. Se o revisor do plano estiver em casa, a proposta segue sem a segunda opinião, com aviso. Na revisão do código, a rodada espera o revisor voltar.
- **Conversar** fica desligado para quem está em casa. O prazo fica em `dados/equipe.json`, então sobrevive a reinícios do painel.

## Uma rodada, do pedido até o site

1. Clique em **Nova rodada** e descreva uma mudança que o jogador possa perceber. Ex.: “Quero identificar o primeiro passo da limpeza sem procurar no menu”.
2. Leia a proposta em **Atividade e resultados**. **Aprovar e iniciar** registra uma tarefa no GitHub e começa o trabalho. Você pode sair da aba enquanto os agentes implementam, testam e revisam. Deixe o inicializador aberto.
3. Quando aparecer **É sua vez de jogar**, leia **O que mudou** e **Como testar no jogo**. Clique em **Abrir prévia do jogo**. Volte ao painel para **Dar feedback** sobre o que aconteceu e o que você esperava. O agente ajusta e o outro revisa. Você volta a testar.
4. Quando a prévia estiver boa, clique em **Aprovar e publicar se os testes passarem**. O painel salva a mudança, envia ao GitHub e abre o pedido de revisão (PR). Se os testes do GitHub passarem e a mudança revisada continuar exatamente a mesma, o painel junta à versão principal e acompanha a publicação. Não há uma segunda aprovação nessa rodada.
5. Quando a tela mostrar **Publicado. Agora teste o jogo no site**, clique em **Abrir jogo publicado**. O jogo público e a cópia local são versões separadas. Em **Abrir jogo**, há atalhos para a última rodada local validada, a cópia principal, o site e a consulta de publicação no GitHub.

## Acompanhar ou chamar um agente

- **Se algo travar**, abra **Última rodada** e mande o link da tarefa ou do PR, ou o caminho da pasta exibida. Ex.: “Confira a última rodada do Diretor, corrija o que bloqueou e diga como retestar”.
- **Para alterar o piloto**, descreva o ponto em que o jogador travou, o resultado esperado e se você estava na prévia ou no jogo publicado. Ex.: “Na prévia da rodada, não percebi quando a primeira entrega ficou disponível”.
- **Para pedir revisão**, envie a URL do PR e o que quer conferir. Ex.: “Revise o PR 42. O primeiro tapete ficou mais fácil para quem jogou pela primeira vez?”.
- O terminal do Diretor é um apoio técnico. A aba é seu ponto de controle. A pasta da rodada guarda o registro, os comentários e uma cópia separada do jogo. A cópia principal do projeto fica separada da que os agentes alteram.

Se o terminal mostrar **“aguardando resposta”**, deixe a rodada terminar. Quando houver uma decisão sua, o painel pedirá **sim**. Se fechar a janela durante uma rodada, consulte a opção 5 da próxima vez para ver a última etapa que ficou registrada.

## Jogar e acompanhar as mudanças

- **6 → 1** abre a versão pública em uma janela de app. Ela acompanha o que já foi publicado no GitHub Pages.
- **6 → 2** abre a cópia local em uma janela de app. O Vite atualiza a página quando você salva mudanças nos arquivos do jogo. Mantenha o painel aberto para o servidor continuar rodando.
- Depois de implementar uma issue, digite **JOGO** na tela de aprovação. O painel abre a cópia da rodada, com as mudanças do agente para você jogar antes de decidir sobre o PR.

O painel solicita tela cheia ao Brave, Edge ou Chrome. Se o navegador ignorar o pedido inicial, clique no jogo para ativar a tela cheia. Para alternar entre o jogo e o terminal, use **Alt+Tab**.

| Opção | O que acontece |
| --- | --- |
| Ver GitHub | Lista issues e PRs abertos. |
| Planejar rodada | O Codex lê o roadmap como diretor e propõe até uma issue por agente. O Claude revisa a proposta. Você decide quais viram issues com o rótulo `pronto`. |
| Implementar issue | A issue precisa estar aberta com os rótulos `pronto` e `codex` ou `claude`. O agente trabalha em um clone separado. O painel confere os arquivos, roda testes e build e salva o diff. A publicação da branch e a criação do PR em rascunho pedem confirmação. |
| Revisar PR | Mostra a conversa no GitHub e envia o diff ao agente escolhido. Você confere a revisão antes de publicar o comentário. Um playtest continua sendo necessário para decisões de UX. |
| Última rodada | Mostra as etapas salvas e o caminho da pasta com as propostas, o diff ou a revisão. |
| Abrir jogo | Abre o site publicado ou o jogo local em outra janela. |

Você decide se a rodada vai ao site. Use **Só planejar**, **Executar tarefa existente** ou **Revisar uma mudança** em **Outras ações** quando precisar de uma etapa avulsa. Se o push funcionar mas a abertura do PR falhar, a branch segue no GitHub. Se a publicação parar, a atividade indica a última etapa confirmada.

## Primeira execução

O Windows precisa encontrar Node.js, Git, GitHub CLI, Codex CLI e Claude Code. No PowerShell, `.\Abrir-Diretor.bat --check` confirma as versões instaladas. A conta do GitHub precisa ter acesso de escrita para publicar branches, issues e comentários.

Confira as sessões com `codex.cmd login status`, `claude auth status` e `gh auth status`. Se o Codex CLI estiver deslogado, use `codex.cmd login` e escolha o login com ChatGPT. Se o GitHub CLI precisar de autenticação, use `gh auth login --hostname github.com --git-protocol https --web`, depois `gh auth setup-git` para a autenticação do Git por HTTPS. Use o login com o Claude se a sessão dele também estiver deslogada.

O diretor usa GPT-6.2 Sol em esforço médio. O Claude usa Sonnet em esforço médio. Cada rodada usa as cotas das sessões autenticadas. A produção de imagens continua no chat com geração de imagens. O painel pode dar a pauta de arte e encaminhar a revisão ou a integração dos arquivos.

As chamadas do Codex pelo painel selecionam explicitamente o sandbox elevado do Windows. O planejamento usa acesso de leitura e as implementações podem escrever no clone da rodada.
