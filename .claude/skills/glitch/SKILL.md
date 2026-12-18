---
name: glitch
description: Glitch effect, a cut that stutters to mark a turning point. Use when the user wants a digital jolt, "glitch", "picotar", "corte nervoso", or emphasis on a change of state. Trigger for short, deliberate stutter effects on headings or transitions, not for constant motion.
---

# Glitch (o corte picota para marcar a virada)

Um curto tremor marca uma mudança. Use com parcimônia: é um acento, não um estado permanente.

## Como aplicar (CSS + GSAP)
Dispare uma sequência curta de deslocamentos e clip.

```js
gsap.timeline()
  .to(".glitch", { x: -4, skewX: 6, duration: 0.05 })
  .to(".glitch", { x: 5, skewX: -4, duration: 0.05 })
  .to(".glitch", { x: 0, skewX: 0, duration: 0.08 });
```

## Cuidados
- Duração total abaixo de 0.3s.
- Desative com `prefers-reduced-motion`.
- Não repita em loop: vira ruído e cansa.
