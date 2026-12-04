# RUG LAB — Agent Guide

RUG LAB é um simulador top-down de limpeza de tapetes em Phaser 3.90, JavaScript e Vite.

## Regras permanentes

- O tapete é a barra de progresso: a aparência original deve emergir da redução espacial da contaminação.
- Água, espuma e sujeira suspensa devem se mover; ferramentas não são apenas reskins.
- Preserve uma versão jogável e evolua incrementalmente.
- Separe simulação, renderização, entrada, áudio, UI e persistência.
- Centralize parâmetros de sensação e balanceamento.
- Não declare recursos como implementados sem verificar o código.

## Fluxo entre agentes

Claude e Codex trabalham por rodadas e passam o bastão pelo GitHub (issues, PRs e a issue #1). Siga `docs/FLUXO.md`: área de cada agente, rodada, revisão, marcos. Cada agente usa um clone próprio a partir da `main`.

## Ao retomar

Leia, nesta ordem: `context/CONTEXT_INDEX.md`, `context/PROJECT_STATE.md`, `tasks/ACTIVE.md`, `context/DECISIONS.md`; depois verifique o estado do repositório e rode `npm run build`.

## Ao encerrar trabalho substancial

Atualize o estado, documentos afetados, tarefas, problemas conhecidos, registro de sessão e changelog. Registre decisões arquiteturais significativas em `context/DECISIONS.md`.

## Fontes de verdade

1. Requisito atual explícito do usuário
2. Este arquivo
3. ADRs aceitos
4. Especificações em `docs/`
5. `context/PROJECT_STATE.md`
6. Critérios das tarefas ativas
7. Implementação
8. Notas da sessão
