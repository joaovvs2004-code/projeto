import { Environment, Lightformer } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { coreStore } from "./core-store";

const AUTO_SPIN = 0.16;
const FOLLOW = 3.2;
const INERTIA = 2.4;
const BASE_DIAMETER = 3.5;
const LIME = "#d7ff3c";

class TrefoilCurve extends THREE.Curve<THREE.Vector3> {
  constructor() { super(); }
  override getPoint(t: number, target = new THREE.Vector3()) {
    const a = t * Math.PI * 2;
    return target.set(Math.sin(a) + 2 * Math.sin(2 * a), Math.cos(a) - 2 * Math.cos(2 * a), -Math.sin(3 * a) * 1.15).multiplyScalar(0.42);
  }
}
class WeaveCurve extends THREE.Curve<THREE.Vector3> {
  constructor() { super(); }
  override getPoint(t: number, target = new THREE.Vector3()) {
    const a = t * Math.PI * 2;
    const r = 2 + Math.cos(2 * a) * 0.75;
    return target.set(r * Math.cos(3 * a), Math.sin(4 * a) * 0.9, r * Math.sin(3 * a)).multiplyScalar(0.47);
  }
}

function mulberry(seed: number) {
  let s = seed;
  return () => {
    s |= 0; s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function Core({ lite }: { lite: boolean }) {
  const rig = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const orbit = useRef<THREE.Group>(null);
  const halo = useRef<THREE.Mesh>(null);
  const weaveMat = useRef<THREE.MeshPhysicalMaterial>(null);
  const dust = useRef<THREE.Points>(null);
  const light = useRef<THREE.PointLight>(null);
  const anchors = useRef<HTMLElement[]>([]);
  const frame = useRef(0);
  const auto = useRef(0);
  const heat = useRef(0);
  const lastScroll = useRef(0);
  const { size, viewport } = useThree();

  const geo = useMemo(() => {
    const seg = lite ? 180 : 360;
    return {
      main: new THREE.TubeGeometry(new TrefoilCurve(), seg, 0.36, lite ? 18 : 32, true),
      weave: new THREE.TubeGeometry(new WeaveCurve(), seg, 0.085, lite ? 10 : 16, true),
      halo: new THREE.TorusGeometry(2.05, 0.012, 8, lite ? 90 : 220),
    };
  }, [lite]);
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo]);

  const orbs = useMemo(() => {
    const rnd = mulberry(7);
    return Array.from({ length: lite ? 7 : 12 }, (_, i) => ({
      r: 1.75 + rnd() * 0.6, a: rnd() * Math.PI * 2, y: (rnd() - 0.5) * 2.6, s: 0.035 + rnd() * 0.05,
      c: [LIME, "#ffffff", "#f1efe3", "#ff9a3c"][i % 4]!, sp: 0.5 + rnd(),
    }));
  }, [lite]);

  const dustGeo = useMemo(() => {
    const rnd = mulberry(21);
    const n = lite ? 240 : 600;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (rnd() - 0.5) * 16;
      pos[i * 3 + 1] = (rnd() - 0.5) * 10;
      pos[i * 3 + 2] = -1 - rnd() * 7;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, [lite]);
  useEffect(() => () => dustGeo.dispose(), [dustGeo]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const s = coreStore;
    if (frame.current++ % 30 === 0) anchors.current = Array.from(document.querySelectorAll<HTMLElement>("[data-core-anchor]"));

    // A âncora mais próxima do centro da tela define posição e escala.
    let best: DOMRect | null = null;
    let bestD = Infinity;
    for (const el of anchors.current) {
      const r = el.getBoundingClientRect();
      if (r.width === 0) continue;
      const d = Math.abs(r.top + r.height / 2 - size.height / 2);
      if (d < bestD) { bestD = d; best = r; }
    }
    if (rig.current && best) {
      const k = viewport.width / size.width;
      const tx = (best.left + best.width / 2 - size.width / 2) * k;
      const ty = -(best.top + best.height / 2 - size.height / 2) * k;
      const ts = (Math.min(best.width, best.height) * k) / BASE_DIAMETER;
      const f = 1 - Math.exp(-FOLLOW * dt);
      const first = frame.current < 3;
      rig.current.position.x += (tx - rig.current.position.x) * (first ? 1 : f);
      rig.current.position.y += (ty - rig.current.position.y) * (first ? 1 : f);
      const sc = rig.current.scale.x + (ts * (1 + heat.current * 0.06) - rig.current.scale.x) * (first ? 1 : f);
      rig.current.scale.setScalar(sc);
    }

    // Reage ao mouse sobre o núcleo e à velocidade da rolagem.
    heat.current += ((s.hot ? 1 : 0) - heat.current) * (1 - Math.exp(-6 * dt));
    const sy = window.scrollY;
    const scrollVel = Math.min(Math.abs(sy - lastScroll.current) / Math.max(dt, 0.001) / 4000, 1);
    lastScroll.current = sy;

    if (!s.dragging) {
      s.rotX += s.velX * dt; s.rotY += s.velY * dt;
      const damp = Math.exp(-INERTIA * dt);
      s.velX *= damp; s.velY *= damp;
      if (!s.paused) auto.current += (AUTO_SPIN + scrollVel * 0.9 + heat.current * 0.25) * dt;
    }
    const scroll = sy * 0.0009;
    if (spin.current) {
      spin.current.rotation.y = auto.current + s.rotY + scroll + s.px * 0.18;
      spin.current.rotation.x = 0.35 + s.rotX + scroll * 0.5 - s.py * 0.12;
    }
    if (weaveMat.current) weaveMat.current.emissiveIntensity = 0.3 + heat.current * 0.9 + scrollVel * 0.8;
    if (!s.paused) {
      if (orbit.current) orbit.current.rotation.y += dt * (0.12 + heat.current * 0.3);
      if (halo.current) { halo.current.rotation.z += dt * 0.15; halo.current.rotation.x = 1.15 + Math.sin(state.clock.elapsedTime * 0.4) * 0.12; }
      if (dust.current) dust.current.rotation.y += dt * 0.008;
      const t = state.clock.elapsedTime;
      orbit.current?.children.forEach((m, i) => { const o = orbs[i]; if (o) m.position.y = o.y + Math.sin(t * o.sp + i) * 0.18; });
    }
    if (light.current) {
      light.current.position.x += (s.px * 4 - light.current.position.x) * 0.06;
      light.current.position.y += (s.py * 3 + 1 - light.current.position.y) * 0.06;
    }
  });

  return (
    <>
      <points ref={dust} geometry={dustGeo}>
        <pointsMaterial color="#e6ff8a" size={0.028} sizeAttenuation transparent opacity={0.5} depthWrite={false} />
      </points>
      <group ref={rig} scale={0.001}>
        <group ref={spin}>
          <mesh geometry={geo.main}>
            <meshPhysicalMaterial color="#0a0a0c" metalness={1} roughness={0.07} clearcoat={1} clearcoatRoughness={0.04} envMapIntensity={2} iridescence={0.6} iridescenceIOR={1.6} />
          </mesh>
          <mesh geometry={geo.weave} rotation={[0.5, 0.2, 0.9]}>
            <meshPhysicalMaterial ref={weaveMat} color="#1a2204" metalness={0.9} roughness={0.12} clearcoat={1} envMapIntensity={1.6} emissive={LIME} emissiveIntensity={0.3} />
          </mesh>
        </group>
        <mesh ref={halo} geometry={geo.halo} rotation={[1.15, 0, 0]}>
          <meshBasicMaterial color={LIME} transparent opacity={0.55} />
        </mesh>
        <group ref={orbit}>
          {orbs.map((o, i) => (
            <mesh key={i} position={[Math.cos(o.a) * o.r, o.y, Math.sin(o.a) * o.r]}>
              <sphereGeometry args={[o.s, 20, 20]} />
              <meshStandardMaterial color={o.c} emissive={o.c} emissiveIntensity={0.8} roughness={0.25} metalness={0.3} />
            </mesh>
          ))}
        </group>
      </group>
      <ambientLight intensity={0.3} color="#e9ffa8" />
      <pointLight ref={light} position={[0, 1, 4]} intensity={18} color="#d7ff3c" />
      <Environment resolution={lite ? 128 : 256} frames={1}>
        <color attach="background" args={["#050507"]} />
        <Lightformer form="rect" intensity={7} color="#ffffff" position={[0, 5, 2]} rotation-x={Math.PI / 2} scale={[9, 1.1, 1]} />
        <Lightformer form="rect" intensity={5} color="#ffffff" position={[0, 3, -5]} scale={[10, 0.6, 1]} />
        <Lightformer form="rect" intensity={6} color="#d7ff3c" position={[-6, 1, 1]} rotation-y={Math.PI / 2} scale={[8, 1.4, 1]} />
        <Lightformer form="rect" intensity={5} color="#f1efe3" position={[6, -1, 1]} rotation-y={-Math.PI / 2} scale={[8, 1.2, 1]} />
        <Lightformer form="rect" intensity={4} color="#ff9a3c" position={[3, -4, 2]} rotation-x={-Math.PI / 2} scale={[6, 0.7, 1]} />
        <Lightformer form="rect" intensity={3} color="#d7ff3c" position={[-3, 2, 6]} rotation-y={Math.PI} scale={[0.5, 6, 1]} />
        <Lightformer form="circle" intensity={5} color="#ffffff" position={[4, 3, 5]} rotation-y={Math.PI} scale={1.2} />
      </Environment>
    </>
  );
}

function ReadySignal({ onReady }: { onReady: () => void }) {
  const done = useRef(false);
  useFrame(() => {
    if (!done.current) { done.current = true; onReady(); }
  });
  return null;
}

export default function CoreScene({ onReady }: { onReady: () => void }) {
  const lite = useMemo(() => window.matchMedia("(max-width: 820px), (pointer: coarse)").matches, []);
  return (
    <Canvas
      dpr={[1, lite ? 1.5 : 1.75]}
      camera={{ position: [0, 0, 9], fov: 34 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05; }}
    >
      <Core lite={lite} />
      <ReadySignal onReady={onReady} />
    </Canvas>
  );
}
