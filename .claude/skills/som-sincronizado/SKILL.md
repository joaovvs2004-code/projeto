---
name: som-sincronizado
description: Sound that accompanies each movement, syncing audio cues to motion. Use when the user wants sound effects on transitions, "som acompanha", whoosh, clique sonoro, or audio feedback on interactions. Trigger for adding sfx to UI or video transitions, with attention to user consent and autoplay rules.
---

# Som (o som acompanha cada movimento)

Um efeito sonoro curto marca um movimento. Em sites, o som só toca depois de ação do usuário.

## Como aplicar (Web Audio)
Carregue o sfx leve e toque no mesmo instante da animação. Não toque sozinho ao carregar a página.

```js
const sfx = new Audio("/sons/whoosh.mp3");
sfx.volume = 0.4;
function tocar() { sfx.currentTime = 0; sfx.play().catch(() => {}); }
// chamar dentro do clique ou do primeiro gesto do usuário
```

## Cuidados
- Autoplay de som é bloqueado pelo navegador: sempre dispare após gesto.
- Ofereça desligar o som; respeite o estado escolhido.
