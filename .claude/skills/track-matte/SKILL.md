---
name: track-matte
description: Track matte, where text or a shape works as a window showing another scene behind it. Use when the user wants text filled with video or an image, "texto como janela", "preenchimento com imagem", or a mask that reveals another layer. Trigger for CSS background-clip or mask techniques on headings and logos.
---

# Track matte (texto vira janela)

O texto é a máscara e mostra outra camada (imagem, gradiente ou vídeo) por dentro.

## Como aplicar (CSS)
Use `background-clip: text` com uma imagem ou gradiente no fundo.

```css
.titulo-janela {
  background-image: url("/imagens/fundo.jpg");
  background-size: cover;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
```

## Cuidados
- Garanta contraste: texto transparente sobre fundo escuro pode sumir.
- Para vídeo, use um `<video>` por trás com `mix-blend-mode` ou `mask-image` em vez de `background-clip`.
