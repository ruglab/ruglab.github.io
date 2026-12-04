# RUG LAB

**▶ Jogue agora: https://ruglab.github.io**

1997. Você herdou a oficina de tapetes do seu tio morto, uma dívida com um agiota e uma fita VHS escrita *"NÃO GRAVAR POR CIMA"*. De dia, você limpa tapetes. De madrugada, a campainha toca, e alguns tapetes chegam com sangue.

RUG LAB é um simulador de limpeza de tapetes visto de cima, gravado como fita de câmera de segurança. **O tapete é a barra de progresso:** o desenho original aparece conforme a água, a espuma e a sujeira se movem de verdade. É **open source (MIT)**. Faça fork, mod, tradução ou um jogo seu em cima dele.

> *EN — Retro top-down rug-cleaning simulator with investigative horror, recorded as a 1997 security-camera VHS tape. Real fluid/foam/dirt simulation, procedural rugs, data-driven narrative. MIT licensed — forks and mods are very welcome.*

## O que já existe

- **Simulação de limpeza:**
  - água, produto, espuma (bolha fina ou grossa), sujeira em suspensão, sangue, escoamento para o piso e ralo;
  - fibra penteada e trama irregular.
- **5 ferramentas:**
  - Pressão: jato aberto ou concentrado, água fria ou quente;
  - Produto;
  - Rotativa;
  - Rodo;
  - Aspirador.
- **Tapetes procedurais:**
  - 12 famílias de desenho e 6 formas;
  - acabamento nó a nó;
  - avarias: buracos, rasgos, queimaduras, traça, franja faltando.
- **Noites com sangue:**
  - água fria solta, água quente fixa, enzima digere;
  - lanterna de luminol na entrega;
  - prazo até 06:00.
- **Identidade VHS:**
  - filtro WebGL e anomalias de fita;
  - música procedural;
  - cenário cozido como campo de altura;
  - HUD embutido no cenário.
- **A porta (Porta v2):**
  - a campainha toca e a CAM 01 mostra o cliente; você usa câmera, olho mágico, ficha e jornal e anota tudo no caderno;
  - você decide: aceitar, recusar, chamar a polícia ou, a partir da noite 2, abrir a gaveta e pegar a espingarda;
  - fluxo porta → bancada → porta (entrega) → fim do turno com secretária eletrônica, jornal da manhã e catálogo por fax;
  - 33 visitantes com diálogos em Ink, legendas com retrato em pixel art, aliases que voltam com outro nome e finais (preso, oficina lacrada);
  - tutorial guiado pela fita do tio (um dia e uma noite curta).
- **Piloto visual PS1 VHS:** abertura, CAM 01 noturna, piso e quatro retratos em arte raster, com volta à arte procedural (`?art=classic`).
- **Sandbox:** o Livro de serviços (C) ou `?sandbox` abre serviços sem passar pela porta.
- **Narrativa como dados** (`src/content/`): clientes, casos, visitantes, sinais, desfechos, narrador, laboratórios, ferramentas, produtos, recados, recortes, fitas, mistérios, cenários e diálogos `.ink` compilados no build.

## Para onde vai

O plano completo está em [`docs/ROADMAP.md`](docs/ROADMAP.md):
- mais investigação (gerador de casos e mais sinais por laboratório);
- produtos com efeito na simulação e visual próprio para cada laboratório;
- voz dos personagens e retratos com mais expressões;
- laboratórios em níveis de riqueza;
- cenários externos;
- o porão.

## Rodar

```bash
npm install
npm run dev      # http://127.0.0.1:5173/?play
npm test         # simulação, conteúdo e carreira
npm run build    # site estático em dist/
```

**Parâmetros úteis:**
- `?play` pula a intro;
- `?case=<id>` abre um caso de `src/content/cases`;
- `?wear=0..1` define as avarias do tapete;
- `?vhs=0` desliga o filtro.

**Teclas:**
- `1`–`5`: ferramentas;
- `Q`: bico;
- `T`: água fria ou quente;
- `L`: luminol;
- `R`: novo tapete.

## Contribua / faça fork

- **Escreva histórias sem programar:** cada cliente, caso, recado ou fita é um arquivo JSON em `src/content/`. O formato está em [`src/content/README.md`](src/content/README.md), e `npm test` valida tudo.
- **Código:**
  - Phaser 3.90 + Vite, JavaScript ES modules;
  - a arquitetura e as decisões estão em `docs/` e `context/DECISIONS.md`;
  - os parâmetros de sensação ficam em `src/core/GameConfig.js`.
- **Agentes de IA:** `AGENTS.md` e `context/` existem para que agentes (Claude, Codex) retomem o trabalho com contexto. Use isso no seu fork.
- Veja [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Licença

[MIT](LICENSE). As fontes (Anton, VT323, Nunito, Lilita One) são SIL Open Font License, via Fontsource. O Phaser é MIT.

*Obra de ficção. Nenhuma pessoa, lugar ou crime real.*
