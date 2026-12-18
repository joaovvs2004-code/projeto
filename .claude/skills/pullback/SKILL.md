---
name: pullback
description: Pullback camera move, where the view starts close on a detail and pulls back until the whole scene is revealed. Use when the user asks for a zoom-out reveal, "câmera recua", "revelar a cena", or a hero/section that opens from a close-up to the full view. Trigger on scroll or load reveals that should go from detail to whole.
---

# Pullback (câmera começa colada e recua)

A cena começa num detalhe e se abre até mostrar o conjunto. Funciona bem para revelar um produto ou uma seção.

## Como aplicar (GSAP, thrdxi-site)
Anime `scale` de um valor alto para 1 e, se houver scroll, use ScrollTrigger com `scrub`.

```js
gsap.fromTo(".hero-visual",
  { scale: 1.6, transformOrigin: "50% 50%" },
  { scale: 1, duration: 1.6, ease: "power3.out" });
```

## Cuidados
- Não aumente demais: o detalhe precisa ser reconhecível ao final.
- Pare de animar `scale` ao terminar para não deixar o elemento borrado.
