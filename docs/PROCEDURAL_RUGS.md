# Desenhos procedurais e wallpapers

## Gramática v4 e identidade da peça

O pintor v4 combina doze famílias, seis formas, bordas, motivos, paleta e densidade. O nível determina o catálogo e aumenta a complexidade das composições. Quatro rosetas bordadas codificam o identificador de 32 bits. A geração de novos trabalhos reserva IDs antes de construir as propostas. Os formatos anteriores continuam válidos para fotos e exportação.

Atualização 2026-09-29. `RugDefinition` mantém schemaVersion 1, acrescentando patternVersion 2 e parâmetros de densidade, pétalas, layout, borda, fase, amplitude, faixas e acento.

Doze gramáticas: medalhões, jardim, mosaico, kilim, mandala, damasco, marés, topografia, terrazzo, art déco, raios solares e patchwork. Oito cores por paleta derivadas de harmonias HSL determinísticas. Seis formatos e dimensões existentes continuam compartilhados pela física/renderização. Os últimos 128 seeds e três famílias são evitados; não se promete ausência de repetição para sempre.

`PatternPainter` roteia apenas versões novas para `ProceduralPatterns`; definições antigas mantêm seu desenho original. `TextileSurface` acrescenta trama/grão determinístico preservando alpha. `tests/pattern-gallery.html` oferece galeria de QA local (não entra no build de produção).

E abre WallpaperUI. Resoluções PNG: 1920×1080, 2560×1440 (QHD, rotulado 2K) e 3840×2160 (UHD/4K). Estampa preenche 16:9 recortando excedentes, tapete inteiro preserva forma/proporção com fundo neutro. O canvas é pintado de novo em resolução nativa; não é upscale do jogo nem screenshot. Exportar não limpa a peça, não altera progresso e não substitui a foto de conclusão na galeria.

A geração expõe link explícito de download, estado ocupado/erro e libera URLs/canvas temporários. Teclado/ferramentas são bloqueados no modal e restaurados respeitando galeria/conclusão. Botão de exportação também usa a definição persistida de cada foto da galeria.
