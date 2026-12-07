// Objeto 3D que gira conforme o usuário rola a seção.
// O progresso vem do GSAP ScrollTrigger e é lido em useFrame, sem setState a cada scroll.
// Requer: gsap, @gsap/react, @react-three/fiber, @react-three/drei.
import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, useGLTF } from '@react-three/drei';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import type { Group } from 'three';

gsap.registerPlugin(ScrollTrigger);

// Valor compartilhado entre o scroll e a cena, sem re-render do React
const progress = { value: 0 };

function Product({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  const ref = useRef<Group>(null);

  useFrame(() => {
    if (ref.current) {
      ref.current.rotation.y = progress.value * Math.PI * 2;
    }
  });

  return (
    <group ref={ref}>
      <primitive object={scene} />
    </group>
  );
}

export default function ScrollProduct({ modelUrl }: { modelUrl: string }) {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      ScrollTrigger.create({
        trigger: section.current,
        start: 'top top',
        end: 'bottom bottom',
        pin: stage.current, // o palco fica fixo enquanto a seção passa
        scrub: 0.6,         // inércia suave
        onUpdate: (self) => {
          progress.value = self.progress;
        },
      });
    },
    { scope: section }
  );

  return (
    <section ref={section} style={{ height: '250vh', position: 'relative' }}>
      <div
        ref={stage}
        style={{ height: '100vh', position: 'relative', overflow: 'hidden' }}
      >
        <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 4], fov: 35 }}>
          <Product url={modelUrl} />
          <Environment preset="city" />
        </Canvas>
        {/* Texto em camada própria, sempre legível sobre o 3D */}
        <h2 style={{ position: 'absolute', bottom: '10vh', left: '6vw', zIndex: 1 }}>
          Feito para durar
        </h2>
      </div>
    </section>
  );
}
