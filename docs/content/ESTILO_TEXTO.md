# RUG LAB: guia de estilo de texto (revisão de 2026-12-04)

Playtest: "os textos estão estranhos", "a leitura não é interessante". O problema não é a história (`WORLD_BIBLE.md` continua valendo). O problema é a escrita: frases telegráficas e sem sujeito, jargão de papelada que ninguém explicou e cenas que não dizem o que está em jogo. Este guia vale para todo texto em `src/content/`.

## Princípios

1. **Clareza antes de mistério.** Na primeira leitura, o jogador entende quem fala, o que a pessoa quer e por que isso importa agora. O mistério vem do que o personagem esconde ou de um detalhe concreto que não fecha, nunca de uma frase confusa.
2. **Português do Brasil falado, de 1997.** As frases são completas e naturais. Gente de verdade fala assim: "Oi, sou da sucata do Rook. Preciso desse tapete limpo até as seis, sem falta." Gíria leve é bem-vinda conforme o personagem ("tá", "pra", "cê"). Nada de português de tradutor automático.
3. **Cada fala tem intenção.** Pedir, pressionar, mentir, desconversar, ameaçar, agradecer. Se a fala não muda nada, corte-a.
4. **Detalhe concreto e visual.** Os sinais (tells) e as descrições do narrador mostram o que a câmera vê: "O punho esquerdo da camisa está encharcado. O resto da roupa está seco." Evite abstrações como "a ficha cabe no vão do balcão" ou "a ordem segue aberta".
5. **Gancho no fim.** Toda cena, recado ou recorte termina com algo que puxa a próxima: uma pergunta, uma ameaça, uma contradição, um nome.
6. **Jargão com moderação.** "Via", "carbono", "baixa", "ficha" e "matrícula" só entram quando a frase deixa claro o que são: "a cópia amarela do recibo", "o livro onde o tio anotava quem buscou cada peça". Use no máximo um termo desses por fala.
7. **Curto para caber na tela.** Uma fala de diálogo tem até cerca de 110 caracteres, em 1 ou 2 frases. Recados e recortes respeitam os limites do esquema (`ContentSchema.js`).
8. **Variedade.** Não repita a mesma estrutura de frase em sequência. Cada personagem tem um ritmo próprio, conforme o campo `voice` do cliente.

## Vozes

- **Tio (fitas e tutorial):** mestre de ofício, prático, rabugento e carinhoso. Fala direto com o sobrinho ("Escuta, garoto..."). No tutorial, cada fala diz o que fazer e com qual tecla ou ferramenta, por exemplo: "Pega o jato (tecla 1) e molha a borda clara. Sem dó." A fala termina com uma frase de personalidade.
- **Narrador ("Você"):** presente do indicativo, frases curtas e sensoriais. Descreve só o que se vê, ouve ou cheira, sem explicar a conclusão. Ex.: "Tem barro seco na sola. Mas lá fora não chove há três dias."
- **Benny Slate (agiota):** educado de um jeito que dá medo. Lembra a parcela, o valor e o dia. Ex.: "Sobrinho! Sexta tem seiscentos pra mim, né? Seu tio nunca me fez subir essa escada."
- **Clientes do dia:** gente comum com pressa, humor e manias.
- **Clientes da madrugada:** nervosos, ensaiados ou frios demais. A mentira tem que ser plausível e o sinal tem que contradizê-la.
- **Jornal (recortes):** jornal de bairro. A manchete é clara e factual. O corpo tem 2 ou 3 frases com quem, o quê e onde, mais um detalhe que liga o fato à oficina ou a um cliente.
- **Secretária eletrônica (recados):** soa como recado gravado, com saudação, assunto e despedida. A personalidade do personagem aparece no jeito de falar.

## Antes e depois

| Antes | Depois |
|---|---|
| Falou comigo dentro do meu almoço. Tem trinta e oito minutos. | Tô no meu horário de almoço. Tenho trinta e oito minutos, nem um a mais. |
| A descarga assina embaixo da balança. | Quem descarrega no açougue assina embaixo da balança. Pergunta lá. |
| A ficha cabe no vão do balcão. | Ele empurra a ficha pela fresta do balcão sem tirar o olho da rua. |
| A ordem segue aberta para a bancada. | O tapete vai pra bancada. O relógio começa a correr. |
| O som da campainha some do áudio. | A campainha toca, mas no vídeo não sai som nenhum. |
| Celeste Moore morreu. A secretaria recolheu os avisos já afixados. | Morre Celeste Moore, que segurava a paróquia desde a queda do sineiro. A missa das seis foi suspensa sem explicação. |

## O que nunca muda numa revisão de texto

- `id`, `collection`, chaves, `trigger`, `flag`, `tags`, referências a outros ids, números (preço, prazo, nível, dia) e o nome próprio dos personagens.
- Em `.ink`: nomes de knots (`=== x ===`), desvios (`->`), a estrutura de escolhas (`*`, `+`) e **todas** as tags (`# speaker:`, `# mood:`, `# tell:`, `# wait:`). Você pode reescrever o texto de uma linha e o rótulo entre colchetes de uma escolha. Pode juntar ou separar falas, desde que cada tag `tell` ou `wait` continue numa fala que descreve aquele sinal ou momento.
- Os fatos da bíblia: quem é culpado, o que cada sinal prova e os finais.
