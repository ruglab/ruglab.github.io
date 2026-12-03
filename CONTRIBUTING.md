# Contribuindo com o RUG LAB

Forks, mods, traduções e pull requests são bem-vindos.

## Fluxo
1. Faça fork e crie uma branch (`content/novo-caso`, `engine/porta`, `fix/...`).
2. `npm install`, `npm test` e `npm run build` precisam passar. A CI roda os três em todo PR.
3. Mantenha o PR pequeno e explique o que mudou e como testar (use `?case=`, `?wear=` e `?play`).

## Regras do projeto (resumo de `AGENTS.md`)
- **O tapete é a barra de progresso:** a aparência original emerge da redução real da contaminação.
- Água, espuma e sujeira se movem. As ferramentas não são reskins.
- Simulação, renderização, entrada, áudio, UI e persistência ficam separados.
- O balanceamento fica centralizado em `src/core/GameConfig.js`.
- O jogo continua jogável a cada mudança.

## Conteúdo narrativo
- Um objeto JSON por arquivo em `src/content/<coleção>/<id>.json`. O formato está em `src/content/README.md`.
- Tom: retrô (1997), macabro por insinuação, pt-BR.
- Nomes de pessoas e empresas em inglês, sem tratamento.
- **Proibido:**
  - pessoas, marcas, crimes ou lugares reais;
  - violência sexual;
  - crianças como vítimas;
  - discurso de ódio;
  - instruções reais de ocultar crimes.
- Formatos futuros (visitantes, sinais, diálogos Ink) vão em `content-drafts/`. Veja `docs/ROADMAP.md`.

## Código
- JavaScript ES modules, sem framework de UI.
- Testes com `node --test` em `tests/`.
- Decisões de arquitetura: registre um ADR em `context/DECISIONS.md`.
