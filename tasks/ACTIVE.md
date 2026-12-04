# Active

## Depois do overhaul de 2026-12-04

- Playtest de uma campanha inteira (9 dias): calibrar as parcelas do Benny (600, 1.200 e 1.800) contra pagamentos e preços das melhorias.
- Ouvir as trilhas novas (noite, porta, amanhecer, fim) e ajustar volume e mixagem.
- Celular: layout dos objetos fica para depois (pedido do dono). Retomar o piloto das rodadas (Diretor) depois.
- Os menus de oficina (U), serviços (C) e galeria ainda são painéis: virar objetos.

## Coordenação

- Escritório local: botão do Claude disponível junto ao do Codex. Para atribuir mudanças do próprio escritório a clones de rodadas, integrar o código do painel à `main`.

- Trabalho por rodadas: `docs/FLUXO.md`. Backlog nas issues (`gh issue list -l pronto`).

- Issue #1 (https://github.com/ruglab/ruglab.github.io/issues/1): divisão Claude/Codex, protocolo de PR e marcos. Aguardando aprovação do dono.
- Rodar `gh auth refresh -h github.com -s workflow` e enviar `.github/workflows` (CI + Pages).

## Porta v2 (próximos passos)

- Playtest manual de uma campanha inteira (3 noites) com limpeza real; ajustar suspeita e pagamento.
- F6: visual por laboratório, produtos com efeito, unificar fax e loja (U).
- E2E `tests/door-e2e.mjs` como teste de fumaça na CI.

## Arte PS1 VHS

- Integrar os recortes da expansão no carregador da campanha e das ferramentas. Fazer os controles da porta alternarem a vista mantendo os eventos do tutorial. [Issue #33](https://github.com/ruglab/ruglab.github.io/issues/33)

- Revisar a [prévia do piloto](../docs/VHS_ART_PILOT.md) em uma rodada inteira da campanha e em celular físico antes de expandir o elenco e os cenários.

Próxima validação de produto: observe sessões completas com equipamento inicial, até a compra da primeira melhoria. Registre duração, legibilidade das manchas e uso da direção da fibra. Meça o desempenho de contratos grandes em celular físico.

## Próximo (história)

- Fase 2: campanha em noites com secretária eletrônica, dívida do agiota e flags (consumir `messages`, `clippings`, `tapes`).
- Consumir `anomalies` e `ghosts` do conteúdo na camada VHS e na intro.
- Percorrer a entrega noturna em captura; revisar HUD diegético em 1280×720 e celular.

## Plano mestre

Seguir docs/ROADMAP.md (F0 → F9). Próximo passo quando o usuário mandar executar: F0 (git/CI/E2E/máquina de estados), depois F1 porta + F2 narrador até a fatia vertical da F4.
