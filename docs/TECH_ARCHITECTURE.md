# Technical Architecture

- `WorkshopScene`: composição, UI, resize e ciclo da simulação.
- `RugSimulation`: estado material e regras de ferramentas.
- `RugRenderer`: aparência derivada dos campos.
- `ToolController`: ponteiro, conversão de coordenadas e continuidade dos traços.
- `GameConfig`: dimensões e parâmetros ajustáveis.

O projeto é estático, sem backend, com módulos ES.

WorkshopSet gera cenário cacheado/obstáculos; ContactFeedback adiciona efeitos de orçamento fixo derivados da grade; WorkshopAudio mantém áudio sintetizado separado e acionado por gesto. Não substituem simulação/controle nem alteram galeria/progresso.

## Publicação (2026-12-03)

- Repositório público: https://github.com/ruglab/ruglab.github.io (MIT). Site: https://ruglab.github.io (GitHub Pages, branch `gh-pages`).
- Deploy manual atual: `npm run build` → copiar `dist/` (com `.nojekyll`) para a branch `gh-pages` → push. No Git Bash **não** passe `VITE_BASE=/` (o MSYS converte para um caminho do Windows); o padrão já é `/`.
- `.github/workflows/ci.yml` e `pages.yml` existem localmente, mas não foram enviados: o token do `gh` não tem o escopo `workflow`. Depois de `gh auth refresh -h github.com -s workflow`, commitar os workflows e trocar a fonte do Pages para "GitHub Actions" (deploy automático a cada push na `main`).
