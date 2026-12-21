import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { cursos, promocao } from "../content";
import { coreStore } from "./core-store";
import { engrenagens, estudio, livros, presente, type Modelo } from "./modelos";

const FOLLOW = 3.2;
const INERTIA = 2.4;

function liberar(m: Modelo) {
  m.g.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.Points) o.geometry.dispose(); });
}

/** Um só canvas: cada modelo segue as âncoras do seu tipo na página. */
function Cena({ lite }: { lite: boolean }) {
  const { size, viewport, gl, scene } = useThree();
  const luz = useRef<THREE.PointLight>(null);
  const poeira = useRef<THREE.Points>(null);
  const ancoras = useRef<Record<string, HTMLElement[]>>({});
  const quadro = useRef(0);
  const giro = useRef(0.4);
  const tempo = useRef(1.4);
  const calor = useRef(0);
  const ultimoY = useRef(window.scrollY);

  const modelos = useMemo(
    () => ({
      engrenagens: { m: engrenagens(), diametro: 4.1 },
      presente: { m: presente(cursos[0]!.titulo, promocao.por), diametro: 5 },
      livros: { m: livros(cursos.map((c) => c.titulo)), diametro: 3.7 },
    }),
    []
  );
  useEffect(() => () => Object.values(modelos).forEach((x) => liberar(x.m)), [modelos]);
  useEffect(() => {
    const env = estudio(gl);
    scene.environment = env;
    return () => { scene.environment = null; env.dispose(); };
  }, [gl, scene]);

  const geoPoeira = useMemo(() => {
    const n = lite ? 240 : 600;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) pos.set([(Math.random() - 0.5) * 16, (Math.random() - 0.5) * 10, -1 - Math.random() * 7], i * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, [lite]);
  useEffect(() => () => geoPoeira.dispose(), [geoPoeira]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const s = coreStore;
    const primeiro = quadro.current < 3;
    if (quadro.current++ % 30 === 0) {
      ancoras.current = {};
      document.querySelectorAll<HTMLElement>("[data-core-anchor]").forEach((el) => (ancoras.current[el.dataset.coreAnchor!] ??= []).push(el));
    }
    const k = viewport.width / size.width;

    for (const [nome, { m, diametro }] of Object.entries(modelos)) {
      // A âncora mais próxima do centro da tela define posição e escala.
      let r: DOMRect | null = null, menor = Infinity;
      for (const el of ancoras.current[nome] ?? []) {
        const q = el.getBoundingClientRect(), d = Math.abs(q.top + q.height / 2 - size.height / 2);
        if (q.width > 0 && d < menor) { menor = d; r = q; }
      }
      m.g.visible = !!r && r.bottom > -size.height * 0.4 && r.top < size.height * 1.4;
      if (!r || !m.g.visible) continue;
      const f = nome === "engrenagens" && !primeiro ? 1 - Math.exp(-FOLLOW * dt) : 1; // só a engrenagem viaja entre seções
      m.g.position.x += ((r.left + r.width / 2 - size.width / 2) * k - m.g.position.x) * f;
      m.g.position.y += (-(r.top + r.height / 2 - size.height / 2) * k - m.g.position.y) * f;
      m.g.scale.setScalar(m.g.scale.x + ((Math.min(r.width, r.height) * k) / diametro - m.g.scale.x) * f);
    }

    calor.current += ((s.hot ? 1 : 0) - calor.current) * (1 - Math.exp(-6 * dt));
    const sy = window.scrollY, rolou = sy - ultimoY.current;
    ultimoY.current = sy;
    if (!s.dragging) {
      s.rotX += s.velX * dt; s.rotY += s.velY * dt;
      const freio = Math.exp(-INERTIA * dt);
      s.velX *= freio; s.velY *= freio;
    }
    if (!s.paused) {
      tempo.current += dt;
      giro.current += (0.32 + calor.current * 0.7) * dt + rolou * 0.0012; // rolar a página move as engrenagens
      if (poeira.current) poeira.current.rotation.y += dt * 0.008;
    }
    const t = tempo.current;
    s.abertura = s.paused ? s.aberto : s.abertura + (s.aberto - s.abertura) * Math.min(1, s.aberto ? dt * 1.5 : 1);
    if (s.aberto && s.abertura > 0.995) s.abertura = 1;

    const { engrenagens: e, presente: p, livros: l } = modelos;
    if (e.m.g.visible) { e.m.tick(giro.current); e.m.g.rotation.set(-0.3 + s.rotX - s.py * 0.12, -0.45 + s.rotY + s.px * 0.18 + Math.sin(t * 0.45) * 0.22, 0); }
    if (p.m.g.visible) { p.m.tick(t, s.abertura); p.m.g.rotation.set(-s.py * 0.05, s.px * 0.12 + Math.sin(t * 0.5) * 0.07, 0); }
    if (l.m.g.visible) { l.m.tick(t); l.m.g.rotation.set(0.3 - s.py * 0.06, -0.42 + s.px * 0.15 + Math.sin(t * 0.45) * 0.25, 0); }

    if (luz.current) {
      luz.current.position.x += (s.px * 4 - luz.current.position.x) * 0.06;
      luz.current.position.y += (s.py * 3 + 1 - luz.current.position.y) * 0.06;
    }
  });

  return (
    <>
      <directionalLight position={[-3, 5, 5]} intensity={2} />
      <pointLight ref={luz} position={[0, 1, 4]} intensity={12} color="#f1ffc0" />
      <points ref={poeira} geometry={geoPoeira}>
        <pointsMaterial color="#e6ff8a" size={0.028} sizeAttenuation transparent opacity={0.5} depthWrite={false} />
      </points>
      {Object.entries(modelos).map(([nome, { m }]) => <primitive key={nome} object={m.g} />)}
    </>
  );
}

export default function CoreScene() {
  const lite = useMemo(() => window.matchMedia("(max-width: 820px), (pointer: coarse)").matches, []);
  return (
    <Canvas
      dpr={[1, lite ? 1.5 : 1.75]}
      camera={{ position: [0, 0, 9], fov: 34 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance", toneMapping: THREE.NeutralToneMapping }}
    >
      <Cena lite={lite} />
    </Canvas>
  );
}
