---
name: wipe
description: Wipe transition, where one scene pushes the other out of the way. Use when the user wants a section change that slides or sweeps, "cena empurra a outra", "transição lateral", or a page-level change between states. Trigger for transitions between full-screen states or slides.
---

# Wipe (uma cena empurra a outra)

A nova cena entra e empurra a anterior numa direção.

## Como aplicar (GSAP)
Anime duas camadas em sentidos opostos, com `clip-path` ou posição.

```js
const tl = gsap.timeline();
tl.to(".cena-atual", { xPercent: -100, duration: 0.8, ease: "power3.inOut" })
  .fromTo(".cena-nova", { xPercent: 100 }, { xPercent: 0, duration: 0.8, ease: "power3.inOut" }, "<");
```

## Cuidados
- Use uma direção coerente em todo o site.
- Não use em scroll contínuo sem `scrub`: fica truncado.
