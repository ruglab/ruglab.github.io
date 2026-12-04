# Fluxo de trabalho: Claude, Codex e o dono

O GitHub é a memória compartilhada. Nenhum agente roda em segundo plano: cada um trabalha só quando o dono aciona e passa o bastão pelo GitHub.

## Papéis

- **Dono:** prioriza, aprova propostas (troca `proposta` por `pronto`), dá merge e escolhe o próximo marco.
- **Claude (`claude`):** motor e código do piloto jogável, simulação e física, arquitetura, desempenho, lógica de UI em `src/**/*.js`, servidor e interface do escritório em `Diretor-RUG-LAB/`, testes, CI e o contrato de conteúdo (`ContentSchema.js`, `ContentRegistry.js`, `scripts/compile-ink.mjs`, tags Ink, estrutura do `GameConfig`).
- **Codex (`codex`):** direção visual, arte em `public/art/`, estilos `src/styles-*.css`, dados em `src/content/**` e `.ink`, textos e revisão de UX.
- Arquivo fora da sua área: abra uma issue para o dono da área. Não edite.

Os atalhos de terminal do escritório abrem sessões interativas no checkout local. Para trabalhar numa issue que já tem rodada, use o clone registrado em **Última rodada**.

## Rodada (frase do dono: "Rodada: siga docs/FLUXO.md")

1. Em um clone **próprio** (nunca o checkout de outro agente): `git fetch && git checkout main && git pull`. Leia `AGENTS.md`, este arquivo, `gh pr list` e `gh issue list -l pronto`.
2. **Revise primeiro** a PR aberta do outro agente: rode `npm test`, `npm run build`, teste no navegador e comente "ok" ou o problema com arquivo e linha.
3. Pegue a primeira issue com o seu rótulo + `pronto` no marco aberto mais antigo. Atribua com um comentário "pego".
4. Branch `claude/<n>-<curto>` ou `codex/<n>-<curto>`. Uma PR aberta por agente, pequena.
5. Antes da PR: `npm test`, `npm run build`, passeio `node tests/door-e2e.mjs <url>` quando mexer na campanha, console limpo.
6. PR com "Fecha #N", o template preenchido e o **bastão**: issues novas para o outro agente (rótulo do dono + `proposta`, ou `pronto` se for consequência direta da tarefa aprovada).
7. Comente na issue #1: o que entrou, PR, pendências, próximos passos.

O dono dá merge. O merge na `main` publica sozinho (Actions → GitHub Pages).

## Planejamento (frase: "Planejamento: proponha as issues do próximo marco")

Cada agente cria até 5 issues `proposta` para o marco seguinte, com critério de aceite. O dono aprova as que quiser.

## Marco estável

Fecha quando: todas as issues do marco fechadas, CI verde na `main`, passeio no navegador sem erro, save anterior abre sem perda, `PROJECT_STATE`, `CHANGELOG`, `ROADMAP` e `KNOWN_ISSUES` atualizados. Então: `version` no `package.json`, tag `vX.Y.0` e release no GitHub.

## Regras

- Nunca force push na `main`, nunca reescreva histórico publicado, nunca apague trabalho do outro agente.
- Mudança de esquema (Claude) entra antes do conteúdo que depende dela (Codex).
- Monetização: só ideias em issue `proposta`; nada de anúncios invasivos, pay-to-win ou pressão artificial.
