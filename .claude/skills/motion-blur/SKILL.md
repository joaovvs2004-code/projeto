---
name: motion-blur
description: Motion blur, the streak that shows speed on a moving element. Use when the user wants movement to feel fast, when a fast transition looks like it teleports, or asks for "rastro", "blur de movimento", "velocidade". Trigger for CSS or GSAP work where elements move quickly and the motion needs visible trail.
---

# Motion blur (rastro de velocidade)

O rastro mostra que o objeto está rápido. Sem ele, um movimento rápido parece um salto.

## Como aplicar (CSS, sem custo pesado)
Use `filter: blur()` só durante o movimento rápido e remova ao parar.

```js
gsap.fromTo(".cartao",
  { x: -120, filter: "blur(12px)", opacity: 0 },
  { x: 0, filter: "blur(0px)", opacity: 1, duration: 0.6, ease: "power3.out" });
```

## Cuidados
- `filter` em muitos elementos pesa na performance: use em poucos itens de cada vez.
- Respeite `prefers-reduced-motion`: não aplique blur animado nesse caso.
