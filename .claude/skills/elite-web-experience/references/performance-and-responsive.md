# Performance e Responsividade

Leia este arquivo em qualquer tarefa que envolva animação, 3D, imagens ou layout para diferentes telas.

## 1. Metas

Use estas metas como referência. Ajuste ao projeto e registre quando não forem atingidas:
- LCP (maior elemento visível) abaixo de 2,5 s em conexão média.
- INP abaixo de 200 ms.
- CLS abaixo de 0,1: nenhuma imagem ou fonte deve empurrar o conteúdo ao carregar.
- Frames de animação estáveis, sem quedas perceptíveis em rolagem em celular intermediário.

## 2. Imagens

- Formatos modernos: AVIF ou WebP com fallback quando necessário. Use `<picture>` ou o componente de imagem do framework.
- Sempre defina `width` e `height` (ou `aspect-ratio`) para evitar CLS.
- `loading="lazy"` em imagens abaixo da dobra. Imagem principal acima da dobra: `fetchpriority="high"`, sem lazy.
- Tamanhos responsivos com `srcset` e `sizes`. Não envie imagem de 3000 px para um cartão de 300 px.
- `alt` descritivo em imagens informativas, `alt=""` em decorativas.

## 3. Fontes

- Limite o número de famílias e pesos.
- `font-display: swap`, ou `optional` para textos secundários.
- Pré-carregue apenas a fonte usada no primeiro render.
- Subconjunto para o idioma do projeto (ex.: latino com acentos para português).

## 4. JavaScript e bibliotecas

- Carregue bibliotecas pesadas (Three.js, player de vídeo, editor) sob demanda.
- Importe só o que usa: `import { gsap } from 'gsap'`, não bibliotecas inteiras.
- Verifique o tamanho do bundle após adicionar dependência (`npm run build` mostra, ou use `source-map-explorer`).
- Evite bibliotecas com a mesma função. Um só carrossel, um só modal.

## 5. Responsividade

Teste pelo menos nestas larguras:
- 360 px (Android comum), 390 px (iPhone), 768 px (tablet), 1024 px (tablet landscape e notebook pequeno), 1280 px e 1440 px (notebook e desktop), 1920 px (monitor).
- Orientação retrato e paisagem em mobile.

Princípios:
- Mobile-first no CSS. Use `min-width` nos breakpoints.
- Use `clamp()` para tipografia e espaçamento fluidos, em vez de muitos breakpoints.
- Use `100dvh` em vez de `100vh` para evitar saltos com a barra do navegador no celular.
- Grade com `grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr))` para cards que se ajustam sozinhos.
- Nenhum texto deve estourar o container: teste com palavras longas e nomes compridos.
- Áreas de toque de 44 px, com espaçamento suficiente entre elas.

## 6. Dispositivos fracos e detecção

Ofereça alternativa para dispositivos com pouca potência:
- Detecte com `navigator.hardwareConcurrency`, `navigator.deviceMemory` (quando disponível), largura da tela e preferências do usuário.
- Em dispositivos fracos: desligue parallax e pin, reduza DPR do 3D, troque vídeo de fundo por imagem.
- Não confie em user-agent para decidir isso. Prefira detecção de capacidade.

## 7. Animações e GPU

- Prefira `transform` e `opacity`.
- Não anime propriedades de layout (`width`, `height`, `top`, `left`, `margin`).
- Limite o número de elementos animados simultaneamente. Dezenas de cards com stagger são aceitáveis; centenas não.
- Remova `will-change` após a animação.
- Pause animações fora da tela com IntersectionObserver quando forem contínuas.

## 8. Compatibilidade de navegadores

- Teste em Chrome, Safari (especialmente iOS), Firefox e Edge atuais.
- Safari iOS tem particularidades: `backdrop-filter` precisa de `-webkit-` em versões antigas, `100vh` se comporta mal, e algumas APIs de vídeo exigem interação do usuário para autoplay.
- Use `@supports` para recursos novos e forneça fallback.

## 9. Checklist de entrega

- [ ] Build sem erros ou avisos novos.
- [ ] Imagens com dimensão definida e formato adequado.
- [ ] Nenhuma animação de propriedade de layout.
- [ ] 3D e animações pesadas com fallback e carregamento assíncrono.
- [ ] `prefers-reduced-motion` respeitado.
- [ ] Layout verificado nas larguras listadas.
- [ ] Sem scroll horizontal indesejado em mobile.
