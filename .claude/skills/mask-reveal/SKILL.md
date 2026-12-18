---
name: mask-reveal
description: Mask reveal, where a word rises from behind a line or clip edge. Use when the user wants headlines to appear from a mask, "a palavra surge", "revelar texto", or editorial line-by-line reveals. Trigger for heading entrances that use overflow-hidden wrappers.
---

# Mask reveal (a palavra surge de trás de uma linha)

Cada linha sobe de dentro de um recorte. O texto aparece do nada, sem fade.

## Como aplicar (GSAP + overflow hidden)
O site já usa `.linha-wrap` com `overflow: hidden`. Anime o filho de baixo para cima.

```js
gsap.from(".linha", { yPercent: 115, duration: 1.1, ease: "power4.out", stagger: 0.1 });
```

## Cuidados
- O wrapper precisa de `overflow: hidden` e um pouco de `padding-bottom` para não cortar descendentes.
