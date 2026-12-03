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
