---
name: parallax
description: Parallax, layers moving at different speeds to create depth. Use when the user wants depth, "profundidade", camadas, a background that moves slower than the foreground, or a hero with layered elements. Trigger when building scroll-linked layered sections in React/GSAP.
---

# Parallax (camadas em velocidades diferentes)

Camadas mais distantes se movem mais devagar. Isso cria profundidade sem 3D pesado.

## Como aplicar (GSAP ScrollTrigger)
Cada camada recebe um `yPercent` diferente, com `scrub`.

```js
gsap.utils.toArray(".camada").forEach((el) => {
  const v = Number(el.dataset.velocidade ?? 20);
  gsap.to(el, {
    yPercent: -v,
    ease: "none",
    scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true },
  });
});
```

## Cuidados
- Use poucas camadas (2–3). Muitas viram ruído.
- Não aplique parallax em elementos que precisam ser lidos com precisão, como textos de preço.
