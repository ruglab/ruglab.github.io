# Propostas de motor para a campanha narrativa

## Ordem dos contratos e reações à entrega

Aplicar `requires` à geração normal do quadro junto de `minLevel`. A prévia por ID serve para testar um caso isolado. A entrega noturna já grava `sets` para os três vereditos. Nos seis arcos novos, `feito_*` significa que o cliente voltou e houve um veredito. A sequência pode continuar mesmo depois de uma entrega ruim.

Processar `trigger.after`, `trigger.flag`, `trigger.day` e `unlocks` no diário da campanha. Nos novos objetos que têm um gatilho e também constam em `unlocks`, ambos apontam para o mesmo acontecimento. Registrar a descoberta uma vez por coleção e ID. Os novos recados pós-entrega foram escritos para funcionar com os três vereditos.

Os vereditos narram objetos deixados ou recolhidos no balcão. Caso passem a ser pistas de inventário, registrar a concessão por veredito. Recortes públicos e fitas encontradas fora da entrega seguem seus próprios gatilhos. Um recado pode mencionar uma ficha mesmo quando o cliente a levou embora.

## Fitas e mistérios

O esquema permite `trigger.flag` nas fitas e `sets` nos casos. As dez fitas usam flags de entregas. Para exigir que a fita anterior tenha sido vista, registrar uma flag de leitura ao fim da reprodução ou oferecer esse vínculo no esquema. Os mistérios podem mostrar os `steps` conforme as evidências são descobertas, com `ending` quando o arco estiver completo.

## Lugares, câmera e finais

Os objetos de `scenarios` descrevem os locais, mas o esquema de casos não tem referência a eles. Uma ligação opcional por caso permitiria abrir a prévia com o cenário correspondente. As anomalias e slogans novos usam as coleções existentes e ficam disponíveis para a integração da camada VHS.

Os três finais da bíblia exigem estado de campanha e uma escolha no último turno. O esquema atual só tem o encerramento textual de cada mistério. Registrar separadamente a baixa da dívida, a abertura do porão e a decisão de assumir o turno da madrugada para selecionar o desfecho.

## Porta v2 · integração

- `visitors.client` liga ao cadastro. `visitor.id` identifica a cena Ink. Retornos têm `returnOf`, `returnRug` e `outcomeCase`. A fila conserva a identidade anterior para consequências e usa o perfil de outra peça. Os 12 avulsos usam `queue: passage` e recebem uma peça gerada pela fila.
- `evidence` liga observação, sinal e fonte existente. Esconder o campo de autoria `role` no caderno de evidências. Os recortes `porta_indice_*` estão disponíveis desde o primeiro dia. Os sinais essenciais das quatro identidades cabem no L0. O limiar `minLab` governa a resolução dos demais. Expor a inspeção antes da decisão irreversível.
- Os Ink expõem `recepcao` e `entrega`. As cenas do elenco usam o primeiro caso como referência. Quando houver outro caso por cliente, a ficha ativa fornece a premissa. Guardar a versão ouvida antes da entrega. A tag `tell` identifica a observação correspondente.
- `shot_guilty` é selecionado para `psychopath`. `shot_innocent` cobre as demais identidades, inclusive quem sustentou uma versão falsa. `accomplice` aplica o custo de suspeita nas encomendas vinculadas ao crime. As 27 flags abaixo operam sobre a identidade original, inclusive nos aliases. O registro atual de entregas não as produz. As notícias de consequência entram após a decisão, com 22/09/1997 como data editorial de autoria.
- O tutorial pode usar `frost_demonstracao` no dia e uma variante curta de `rook_balanca` à noite. Os pontos `wait:` sinalizam as ações de ferramenta e inspeção, os estados da peça e o retorno à porta. `counter_drawer_opened` pertence à cena separada na noite 2.
- Preços dos laboratórios, ferramentas e produtos são alvos de balanceamento. Nos itens, o nível indica o laboratório mínimo do catálogo. As cinco ferramentas de entrada e a lanterna UV começam instaladas.

### Flags novas

- `atirou_ventura`
- `liberou_ventura`
- `denunciou_ventura`
- `atirou_benny_slate`
- `liberou_benny_slate`
- `denunciou_benny_slate`
- `atirou_silas_bell`
- `liberou_silas_bell`
- `denunciou_silas_bell`
- `atirou_nora_pike`
- `liberou_nora_pike`
- `denunciou_nora_pike`
- `atirou_irma_celeste`
- `liberou_irma_celeste`
- `denunciou_irma_celeste`
- `atirou_motel_estrela`
- `liberou_motel_estrela`
- `denunciou_motel_estrela`
- `atirou_ruth_cleary`
- `liberou_ruth_cleary`
- `denunciou_ruth_cleary`
- `atirou_ellis_rook`
- `liberou_ellis_rook`
- `denunciou_ellis_rook`
- `atirou_ivy_march`
- `liberou_ivy_march`
- `denunciou_ivy_march`
