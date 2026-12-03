# Technical Architecture

- `WorkshopScene`: composição, UI, resize e ciclo da simulação.
- `RugSimulation`: estado material e regras de ferramentas.
- `RugRenderer`: aparência derivada dos campos.
- `ToolController`: ponteiro, conversão de coordenadas e continuidade dos traços.
- `GameConfig`: dimensões e parâmetros ajustáveis.

O projeto é estático, sem backend, com módulos ES.

WorkshopSet gera cenário cacheado/obstáculos; ContactFeedback adiciona efeitos de orçamento fixo derivados da grade; WorkshopAudio mantém áudio sintetizado separado e acionado por gesto. Não substituem simulação/controle nem alteram galeria/progresso.
