# Tool Specification

## Bicos de pressão

Alterne entre aberto e concentrado com Q ou o seletor da bandeja. O aberto conserva o alcance padrão. O concentrado aplica o jato em 72% desse raio com vazão total aproximada equivalente. Pressão, limpeza e transporte usam a mesma configuração no tapete e no piso.

2026-09-29: escova seca solta grãos sem espuma; escova só com água move lama; água + produto permite espuma aerada e liberação química de manchas após agir. Jato impulsiona também o líquido a jusante, que carrega grãos. Produto muito diluído perde ativação; rodo remove excesso e aspirador faz a extração final. `toolContext` fornece dica curta e estado SECO/ÚMIDO/ENCHARCADO conforme nove amostras do contato real. Sem contato, mostra orientação geral de inspeção.

Ordem oficial do HUD e teclas, definida em ToolCatalog:

1. Pressão: água forte, desprendimento e transporte de sujeira/espuma no tapete e piso.
2. Produto: shampoo violeta que reage com umidade e expande espuma.
3. Escova: libera sujeira aderida usando água e produto; movimento produz agitação.
4. Rodo: expressa água das fibras e move excesso/espuma à frente, deixando semi-seco.
5. Aspirador: extração úmida FINAL; coleta água e resíduos móveis e retira umidade das fibras, realçando a aparência seca. Não substitui a lavagem de sujeira aderida.

Gestos são interpolados; água/produto/extração dosados por tempo. Rodo parado não transporta. UI não inicia limpeza, e sair do tapete não encerra o arraste. Rotação visual é filtrada independentemente da física.

## Revisão 2026-09-21

Ferramentas ampliadas/reforçadas. Produto é obrigatório nas manchas profundas. Aspirador tem área útil larga e seca rapidamente, deixando a faixa colorida; não remove crostas/manchas aderidas. Rodo deixa umidade residual escura.

Raio X é inspeção, não ferramenta de limpeza; botão e tecla X. Limpeza concluída desabilita uso até novo tapete.
