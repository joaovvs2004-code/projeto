# Design System

Use este arquivo para qualquer decisão de layout, cor, tipografia, profundidade e componente.

## 1. Descubra antes de decidir

- Se o projeto já tem tema, tokens ou design system, use-os. Não crie uma segunda fonte de verdade.
- Se não tem, derive a partir do público e da marca. Pergunte se o usuário forneceu referências visuais (prints, vídeos, sites). Analise-as pelos atributos abaixo, nunca copie.

Para referências visuais, extraia:
- Layout: grade, densidade, respiro, proporção de seções.
- Tipografia: família (serifada, geométrica, grotesca), peso, contraste de tamanho, espaçamento entre letras.
- Cor: uma cor de marca, neutros, uma cor de destaque, uso de gradiente.
- Profundidade: sombras, bordas finas, vidro (blur), luz de fundo.
- Movimento: o que entra, em que ordem, com que velocidade.

Depois reproduza o *conceito* no projeto, com a identidade dele.

## 2. Tokens base

Defina tokens antes de estilizar componentes. Exemplo em CSS custom properties:

```css
:root {
  /* Superfícies: três níveis de profundidade */
  --surface-0: #0b0d12;   /* fundo da página */
  --surface-1: #12151d;   /* cards */
  --surface-2: #1a1e29;   /* elementos elevados, hover */

  /* Texto */
  --text-primary: #f4f5f7;
  --text-secondary: #a3a9b8;  /* mínimo 4.5:1 sobre surface-0 */
  --text-muted: #7a8193;       /* só para metadados, nunca texto corrido */

  /* Destaque (uma cor de marca, duas variações) */
  --accent: #7c8cff;
  --accent-strong: #5a6bf0;

  /* Escala de espaçamento (múltiplos de 4) */
  --space-1: 4px;  --space-2: 8px;  --space-3: 12px; --space-4: 16px;
  --space-6: 24px; --space-8: 32px; --space-12: 48px; --space-16: 64px;
  --space-24: 96px;

  /* Raios */
  --radius-sm: 8px; --radius-md: 14px; --radius-lg: 22px;

  /* Sombras em camadas, mais realistas que uma sombra única */
  --shadow-card:
    0 1px 0 rgba(255,255,255,0.04) inset,
    0 1px 2px rgba(0,0,0,0.3),
    0 12px 32px -12px rgba(0,0,0,0.5);

  /* Movimento */
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
  --dur-fast: 180ms;
  --dur-base: 320ms;
  --dur-slow: 720ms;
}
```

Os valores são ponto de partida. Ajuste à marca, mas mantenha a estrutura: poucas cores, escala de espaçamento, três níveis de superfície.

## 3. Tipografia

- Use no máximo duas famílias: uma para títulos, uma para texto. Uma só é frequentemente melhor.
- Escala modular com razão entre 1.2 e 1.333. Ex.: 14, 16, 19, 24, 32, 42, 56, 72 px.
- Títulos grandes: letter-spacing levemente negativo (`-0.02em` a `-0.04em`). Texto corrido: `0` ou levemente positivo em caixa alta pequena.
- Largura de linha de leitura: 60 a 75 caracteres (`max-width: 65ch`).
- `line-height`: 1.1 a 1.2 para títulos, 1.5 a 1.7 para corpo.
- Use `clamp()` para tamanhos fluidos: `font-size: clamp(2.5rem, 1.5rem + 4vw, 5.5rem);`
- Carregue fontes com `font-display: swap` e subconjunto quando possível.

## 4. Cor e gradiente

- Use gradientes sutis, com no máximo duas ou três paradas, de tons próximos do mesmo matiz.
- Gradiente de texto (`background-clip: text`) só em títulos curtos e grandes, nunca em corpo de texto.
- Fundos que mudam de cor com o scroll: troque tokens, não cores hardcoded, e confira contraste em todos os estados.
- Verifique contraste WCAG AA: 4.5:1 para texto normal, 3:1 para texto grande e elementos de interface.

## 5. Espaçamento e grade

- Use a escala de espaçamento. Evite valores avulsos como `13px` ou `37px`.
- Seções: `padding-block: clamp(var(--space-16), 10vw, var(--space-24))`.
- Grade de conteúdo com `max-width` de 1120 a 1280 px e margens laterais fluidas.
- Mais espaço é quase sempre a solução para "parece poluído".

## 6. Componentes

**Card premium.** Fundo `surface-1`, borda de 1 px com opacidade baixa (`rgba(255,255,255,0.08)`), raio `radius-lg`, sombra `shadow-card`. Hover: elevar com `translateY(-2px)` e clarear a borda, em `dur-fast`. Nunca mais de um efeito de hover por card.

**Botão.** Um primário, um secundário. Altura mínima 44 px (alvo de toque). Estados: hover, focus-visible (anel visível), active, disabled. Ícone e texto alinhados e com o mesmo peso visual.

**Ícones.** Use uma só biblioteca (ex.: Lucide, Phosphor, Heroicons) e um só estilo de traço e espessura. Tamanhos de 16, 20 ou 24 px.

**Vidro (glassmorphism).** Use com moderação, em uma ou duas superfícies por tela, para sobrepor conteúdo a imagens ou 3D. `backdrop-filter: blur(16px) saturate(140%)` com fundo semitransparente. Sempre com fallback sólido quando `backdrop-filter` não for suportado.

**Microinterações.** Duração de 120 a 240 ms, easing `ease-out`. Confirmação de ação, transição de estado, feedback de hover. Não anime o que o usuário não precisa notar.

## 7. Hierarquia visual

Uma tela deve ter um foco principal. Teste:
- Olhando por dois segundos, o usuário sabe o que é a página e qual é a ação principal?
- Há apenas um elemento com o maior peso visual?
- O texto secundário está visivelmente secundário?

Se não, reduza cores, peso e quantidade de elementos concorrendo.

## 8. O que evitar

- Gradientes arco-íris, sombras pesadas de cor saturada, bordas neon sem motivo.
- Mais de três fontes ou mais de quatro pesos por família.
- Cards idênticos em grade com ícone, título e texto genérico, sem hierarquia.
- Textos sobre imagem sem overlay de contraste.
- Efeitos de hover que mudam layout (causam saltos).
- Stock photos genéricas quando o projeto pode usar produto, pessoa ou conteúdo real.
- Placeholders "Lorem ipsum" entregues como se fossem finais. Se o texto real não existe, escreva um texto plausível e marque-o como provisório.
