---
name: easy-motion
description: Easing that makes motion accelerate and decelerate like a real object (ease-in-out with weight). Use whenever the user asks for natural, physical, non-robotic movement, "easy", "ease", "movimento que freia", or when a transition feels mechanical or linear. Also trigger when reviewing GSAP/CSS animations that use linear or default easing for UI motion.
---

# Easy (movimento que acelera e freia)

Objetos reais não andam em velocidade constante: saem devagar, ganham velocidade e freiam antes de parar. Um easing "easy" reproduz isso.

## Como aplicar no projeto (GSAP, thrdxi-site)
- Use `ease: "power3.out"` para entradas (chega e freia) e `"power3.inOut"` para movimentos que vão e voltam.
- Evite `"none"` (linear) em qualquer coisa que o olho vê parar.
- Durações curtas para UI (0.4–0.9s); longas só para entradas de página.

```js
gsap.from(".cartao", { y: 40, opacity: 0, duration: 0.9, ease: "power3.out" });
```

## Verificação
Compare o movimento com e sem o easing. Se o início e o fim parecem "colados" no mecânico, o easing está certo.
