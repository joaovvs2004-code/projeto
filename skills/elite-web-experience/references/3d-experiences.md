# Experiências 3D

Leia este arquivo ao adicionar qualquer elemento tridimensional. O 3D deve complementar o design, nunca competir com o texto.

## 1. Escolha a tecnologia pela necessidade

| Necessidade | Ferramenta |
|---|---|
| Objeto 3D simples que gira com o mouse ou o scroll | React Three Fiber + Drei, ou Three.js puro |
| Produto (GLB/GLTF) com iluminação realista | Three.js / R3F com `Environment` e `useGLTF` |
| Cena com 3D que o designer já criou no Spline | `@splinetool/react-spline` ou `@splinetool/runtime` |
| Profundidade decorativa leve (cards, planos) | CSS 3D Transforms (`perspective`, `transform-style: preserve-3d`) |
| Ambiente de cenário com câmera guiada pelo scroll | R3F + GSAP ScrollTrigger |

Se o projeto já usa Three.js, não introduza Spline sem motivo, e vice-versa.

Se o projeto é um site leve de conteúdo (blog, institucional simples), prefira CSS 3D ou uma imagem renderizada. Não carregue WebGL para decorar um cabeçalho.

## 2. Regras de ouro

- **Carregamento assíncrono.** A cena nunca bloqueia o primeiro render do texto. Use `React.lazy` ou `dynamic(() => import(...), { ssr: false })` no Next.js.
- **Fallback estático.** Antes do 3D carregar, e para dispositivos sem WebGL ou com pouca potência, mostre uma imagem (poster) com as mesmas proporções.
- **Limite o DPR.** `dpr={[1, 1.5]}` no Canvas. Em telas de 3x, o custo de pixels explode sem ganho visual.
- **Pare o loop quando não está visível.** Use `frameloop="demand"` para cenas estáticas, ou pause com IntersectionObserver.
- **Dispose ao desmontar.** Geometrias, materiais e texturas criadas manualmente precisam de `dispose()`.
- **Tamanho de modelo.** GLB com menos de 2-3 MB para um produto em destaque. Comprima com `gltf-transform` (Draco ou Meshopt) e texturas em WebP ou KTX2.
- **Texto acima, 3D atrás.** O conteúdo lido fica em camada própria com `position: relative; z-index`. O Canvas é `position: absolute` ou `fixed` com `pointer-events: none` quando não é interativo.

## 3. Exemplo: objeto que segue o mouse (R3F)

Ver `examples/r3f-tilt-object.tsx`. Pontos importantes:
- O movimento é suavizado com `damp` (Maath) ou lerp, nunca com salto direto.
- A rotação é limitada (ex.: ±12°), senão o objeto parece descontrolado.
- No mobile, sem `pointermove`, use o giroscópio apenas com permissão, ou uma animação idle suave.

## 4. Exemplo: cena controlada pelo scroll

Ver `examples/scroll-driven-3d.tsx`. A rolagem alimenta um valor de progresso (GSAP ScrollTrigger ou `scrollYProgress` do Motion), e o objeto 3D lê esse valor a cada frame via `useFrame`, sem `setState` por scroll (isso causa re-render em excesso).

## 5. Iluminação e materiais

- Um `Environment` com HDR (`preset="city"` ou `preset="studio"` do Drei) dá a iluminação de base mais realista com menos custo que várias luzes.
- Uma luz direcional principal com sombra suave, no máximo. Sombras são caras.
- Materiais físicos (`MeshPhysicalMaterial`) para vidro, metal e cerâmica. `roughness` e `metalness` ajustados à referência.
- Evite muitas luzes pontuais e `castShadow` em todos os objetos.

## 6. Quando NÃO usar 3D

- Em telas de formulário, checkout ou dashboard de dados.
- Quando o 3D ocupa o fundo inteiro e reduz o contraste do texto.
- Quando o público tem dispositivos fracos e o 3D é o único conteúdo visual.
- Quando um vídeo renderizado ou uma imagem resolvem com a mesma qualidade e custo muito menor.

## 7. Checklist antes de entregar

- [ ] A página é legível sem o 3D (fallback funciona).
- [ ] O Canvas não bloqueia cliques em botões e links.
- [ ] `prefers-reduced-motion` desliga o movimento automático.
- [ ] O modelo carrega com a rede lenta (teste com throttling no DevTools).
- [ ] Não há erro de WebGL no console em navegadores sem suporte.
- [ ] Os recursos são liberados ao sair da página.
