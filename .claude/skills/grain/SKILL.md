---
name: grain
description: Film grain overlay that removes the flat digital look. Use when the user says the visual looks too clean, "cara de digital", "textura", "grão", or wants a tactile filmic finish. Trigger for finishing passes on dark UI or video that feels sterile.
---

# Grain (o grão tira a cara de digital)

Uma textura leve de ruído quebra o liso do digital e dá acabamento de filme.

## Como aplicar (CSS, já existe no projeto)
Um pseudo-elemento com ruído SVG em `opacity` baixa, com `mix-blend-mode`.

```css
body::after {
  content: "";
  position: fixed; inset: 0; pointer-events: none;
  opacity: 0.04; mix-blend-mode: overlay;
  background-image: url("data:image/svg+xml,...feTurbulence...");
}
```

## Cuidados
- Mantenha entre 0.03 e 0.06 de opacidade: mais que isso suja a leitura.
- Não anime o grão a menos que peçam; movimento constante cansa.
