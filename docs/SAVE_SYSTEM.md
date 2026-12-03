# Save System

Carreira (2026-09-30): `rug-lab-career-v1` contém version, money, xp, jobs, earned, nextJob e upgrades. Validação recupera campos corrompidos; falha de gravação mantém a sessão funcional e informa indisponibilidade na oficina. Não sincroniza contas/dispositivos. Serviço atual/campos de água/sujeira não são retomados após recarregar; saldo, XP e equipamentos são. Fotos novas podem trazer reward opcional; fotos antigas continuam válidas.

2026-09-29: `rug-lab-recent-designs-v2` guarda até 128 metadados de desenhos para evitar repetição recente; dados inválidos são ignorados. `patternVersion: 2` diferencia o novo painter sem modificar fotos/definições antigas. Exportação de wallpaper é derivada da definição, não da foto, e não altera IndexedDB/progresso. URLs blob são revogadas ao fechar/trocar opções. Galeria pode abrir o exportador com a definição salva.

localStorage rug-lab-last-job-v1 armazena a definição do último job (seed, paleta, padrão, forma, dimensões, escala). Sem save da partida em andamento.

IndexedDB rug-lab-gallery versão 1 / object store photos / keyPath id guarda a foto PNG do tapete concluído, definição e data. A transação deve concluir antes de informar sucesso. Erros de quota/bloqueio preservam a opção de tentar novamente. Salvar de novo o mesmo job não duplica o registro. Galeria é local por origem/navegador/dispositivo; fotos podem ser baixadas.

Foto vem do canvas do tapete e exclui HUD/raio X. Não apagar fotos para abrir espaço automaticamente.
