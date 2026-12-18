// Objeto 3D que inclina suavemente conforme o ponteiro.
// Requer: @react-three/fiber, @react-three/drei, maath (opcional, para damp).
// Uso: <TiltObject modelUrl="/models/produto.glb" fallbackImage="/img/produto.webp" />
import { Suspense, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, useGLTF } from '@react-three/drei';
import { damp } from 'maath/easing';
import type { Group } from 'three';

const MAX_TILT = 0.21; // ~12 graus, em radianos

function Model({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  const group = useRef<Group>(null);

  useFrame((state, delta) => {
    if (!group.current) return;
    // Posição do ponteiro normalizada entre -1 e 1
    const { x, y } = state.pointer;
    damp(group.current.rotation, 'x', -y * MAX_TILT, 0.25, delta);
    damp(group.current.rotation, 'y', x * MAX_TILT, 0.25, delta);
  });

  return (
    <group ref={group}>
      <primitive object={scene} />
    </group>
  );
}

export default function TiltObject({
  modelUrl,
  fallbackImage,
}: {
  modelUrl: string;
  fallbackImage: string;
}) {
  return (
    <div style={{ position: 'relative', width: '100%', aspectRatio: '1 / 1' }}>
      {/* Poster exibido até o 3D carregar, e para quem não tem WebGL */}
      <img
        src={fallbackImage}
        alt="Produto"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }}
      />
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 4], fov: 35 }}
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      >
        <Suspense fallback={null}>
          <Model url={modelUrl} />
          <Environment preset="studio" />
        </Suspense>
      </Canvas>
    </div>
  );
}

useGLTF.preload('/models/produto.glb');
