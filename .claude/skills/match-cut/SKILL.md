---
name: match-cut
description: Match cut, where a shape or position in one scene continues into the next. Use when the user wants a seamless transition between sections, "corte que continua", "forma que vira outra", or a morph-like handoff between two layouts. Trigger for section transitions that should feel like one continuous shot.
---

# Match cut (a forma continua na próxima cena)

Um elemento da cena atual vira, por posição ou forma, o elemento da próxima. O olho segue sem perceber o corte.

## Como aplicar (GSAP Flip ou transform)
Guarde a posição do elemento de saída e anime o de entrada a partir dela.

```js
// posição do elemento que sai, usada como ponto de partida do que entra
const r = origem.getBoundingClientRect();
gsap.fromTo(destino,
  { x: r.left - destino.getBoundingClientRect().left, y: r.top - destino.getBoundingClientRect().top, scale: r.width / destino.offsetWidth },
  { x: 0, y: 0, scale: 1, duration: 0.8, ease: "power3.inOut" });
```

## Cuidados
- Só funciona se os dois elementos estiverem visíveis na mesma tela.
