---
name: split-text
description: Split text animation, where words animate one by one in time with a voice or narration. Use when the user wants word-by-word reveals, "palavra por palavra", texto sincronizado com voz, or captions that build in time with speech. Trigger for narrated videos, legendas animadas, or headlines that should build word by word.
---

# Split text (palavra por palavra no tempo da voz)

Cada palavra entra no seu momento. Quando há voz, o tempo vem dos timestamps da narração.

## Como aplicar (GSAP SplitText ou divisão manual)
Divida por palavra e use `stagger`. Para narração, passe os tempos reais.

```js
const palavras = el.textContent.split(" ").map((w) => `<span class="palavra">${w}</span>`);
el.innerHTML = palavras.join(" ");
gsap.from(".palavra", { opacity: 0, y: 12, duration: 0.4, stagger: 0.06, ease: "power2.out" });
```

## Cuidados
- Mantenha o texto acessível: o conteúdo lido pelo leitor de tela deve ser o original.
- Com voz, use os tempos exatos da narração, não um stagger fixo.
