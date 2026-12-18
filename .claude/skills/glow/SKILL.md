---
name: glow
description: Glow effect that highlights what matters without washing out the design. Use when the user wants something to stand out, "brilho", "destacar", a soft halo on a key element or CTA. Trigger when emphasis is needed on one element, not on every card.
---

# Glow (destaca o que importa)

Um halo suave no elemento que deve ser visto primeiro. O efeito funciona quando é raro.

## Como aplicar (CSS)
Use `box-shadow` com cor de destaque baixa; reserve para um elemento por seção.

```css
.destaque {
  box-shadow: 0 0 0 1px rgba(215, 255, 60, 0.25), 0 18px 40px -18px rgba(215, 255, 60, 0.45);
}
```

## Cuidados
- No máximo um glow forte por seção.
- Glow em tudo é o clichê de template: cortar é melhor que repetir.
