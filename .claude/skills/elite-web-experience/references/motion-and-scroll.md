# Animação e Scroll

Leia este arquivo ao criar animações de entrada, scroll-driven, parallax, transições de seção ou de página.

## 1. Escolha a ferramenta

| Caso | Ferramenta preferida |
|---|---|
| Animação simples de entrada ou hover, sem sequência complexa | CSS transitions/keyframes |
| Progresso ligado ao scroll, sem JavaScript pesado | CSS scroll-driven animations (`animation-timeline: view()` ou `scroll()`) |
| Sequências complexas, timelines, pin, scrub, parallax | GSAP + ScrollTrigger |
| Componentes React com enter/exit, layout animado, gestos | Motion (`motion/react`) |
| Suavização da rolagem | Lenis (uma instância global) |
| Revelar elementos quando entram na tela | Intersection Observer (ou `whileInView` do Motion) |

Regra: não use duas bibliotecas de animação de scroll no mesmo trecho da página. Escolha GSAP ou Motion para a mesma seção. Se o projeto já tem uma, use-a.

Verifique compatibilidade: versões de React e Next.js com a versão do Motion/GSAP, e se o projeto usa SSR (ver seção 6).

## 2. Padrões de animação com propósito

Cada padrão abaixo tem um motivo. Use apenas se o motivo existir no conteúdo.

- **Revelação em sequência de cards.** Motivo: mostrar que há itens relacionados e guiar o olhar. Stagger de 60 a 120 ms.
- **Texto palavra por palavra.** Motivo: ênfase em frase de impacto. Limite a títulos curtos, nunca a parágrafos longos (cansa e atrapalha a leitura).
- **Parallax.** Motivo: profundidade. Diferença de velocidade pequena (10 a 30%). Nunca em texto corrido.
- **Pin com scrub.** Motivo: contar uma história em etapas ou mostrar um produto por ângulos. A seção fica fixa enquanto o conteúdo avança. Limite a uma ou duas por página.
- **Mudança de cor de fundo por seção.** Motivo: marcar a transição de contexto. Use tokens e confira contraste.
- **Transição entre páginas.** Motivo: continuidade. Duração curta (200 a 400 ms) e nunca bloqueie a navegação.

Antipadrões: animação que roda em loop sem função, elemento que se move enquanto o usuário lê, scroll que "trava" a página por mais de uma tela sem indicação, e entradas com mais de 800 ms.

## 3. Lenis (suavização)

- Uma instância global, criada uma vez.
- Integre ao ticker do GSAP para evitar dois loops de animação competindo:

```js
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const lenis = new Lenis({ duration: 1.1, smoothWheel: true });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);
```

- Desligue ou reduza o Lenis quando `prefers-reduced-motion` estiver ativo, e em dispositivos touch se o nativo já for bom. Teste em iOS e Android; o smooth scroll nativo costuma ser melhor em mobile.
- Não use Lenis com elementos que têm scroll interno (modais, sidebars) sem configurar `data-lenis-prevent`.

## 4. GSAP ScrollTrigger

- Em React, use `useGSAP` (`@gsap/react`) com escopo no container. Ele limpa automaticamente no unmount.
- `scrub: true` ou um número (ex.: `scrub: 0.6`) liga a animação ao scroll. Números dão inércia.
- `pin: true` só quando necessário. Pin cria espaço extra e pode quebrar o layout se o pai tiver altura fixa.
- Chame `ScrollTrigger.refresh()` depois de carregar imagens ou fontes que mudam alturas.
- Em Next.js, registre plugins no cliente, nunca no módulo do servidor.

Ver `examples/gsap-scroll-section.tsx`.

## 5. CSS scroll-driven animations

Para progresso simples, prefira CSS: roda na thread de composição, sem JavaScript.

```css
.reveal {
  animation: fade-up linear both;
  animation-timeline: view();
  animation-range: entry 0% cover 30%;
}

@keyframes fade-up {
  from { opacity: 0; transform: translateY(40px); }
  to   { opacity: 1; transform: none; }
}

@supports not (animation-timeline: view()) {
  .reveal { animation: none; } /* conteúdo já visível */
}
```

Atenção: sem suporte, o `@supports` deve deixar o conteúdo visível, e não invisível. Verifique a compatibilidade atual com o público antes de depender do recurso sem fallback.

## 6. Motion em React

- Use `motion/react` (pacote atual) e não o antigo `framer-motion` em projetos novos, salvo se o projeto já usa o antigo.
- Para entrada de lista, use `variants` com `staggerChildren`.
- `AnimatePresence` para saída de componentes. Só funciona com filhos diretos com `key` estável.
- Evite animar `width`, `height` ou `top`/`left`. Prefira `transform` e `opacity`. Para mudança de layout, use a prop `layout`.

Ver `examples/motion-reveal.tsx`.

## 7. SSR e hidratação

- Animações que dependem de medidas do DOM rodam só após o mount (`useEffect` / `useGSAP`).
- Não esconda conteúdo com `opacity: 0` no CSS inicial sem ter um script que o revele. Se o JavaScript falhar, o conteúdo some. Use a classe de animação aplicada pelo JavaScript, com fallback visível.
- Evite diferença entre servidor e cliente: não gere números aleatórios ou medidas durante o render.

## 8. Performance de animação

- Anime apenas `transform` e `opacity` sempre que possível. Elas rodam na GPU.
- Use `will-change` com parcimônia e somente durante a animação. Deixar `will-change` permanente consome memória.
- Evite `box-shadow` e `filter` animados em listas grandes.
- Meça com o painel Performance do DevTools: frames acima de 16 ms em rolagem são sinal de problema.

## 9. Reduced motion

Obrigatório em toda animação de scroll:

```js
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduce) {
  // Mostre o conteúdo final, sem movimento. Não remova o conteúdo.
}
```

Em CSS:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

Em GSAP, use `gsap.matchMedia()` para definir animações diferentes por preferência.
