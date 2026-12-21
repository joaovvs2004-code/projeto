import { Suspense, lazy, useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";

import { coreStore, hasWebGL } from "./core-store";

const CoreScene = lazy(() => import("./CoreScene"));

function useWebGL() {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => setOk(hasWebGL()), []);
  return ok;
}

/** Canvas fixo atrás do conteúdo: os modelos 3D seguem as âncoras das seções. */
export function CoreBackdrop() {
  const ok = useWebGL();
  useEffect(() => {
    const move = (e: PointerEvent) => {
      coreStore.px = (e.clientX / window.innerWidth) * 2 - 1;
      coreStore.py = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, []);
  return (
    <div aria-hidden="true" className="core-backdrop">
      {ok && (
        <Suspense fallback={null}>
          <CoreScene />
        </Suspense>
      )}
    </div>
  );
}

type NomeModelo = "engrenagens" | "presente" | "livros";

/** Área onde um modelo se posiciona; arrastar gira a engrenagem. */
export function CoreAnchor({ className = "", interactive = true, modelo = "engrenagens" }: { className?: string; interactive?: boolean; modelo?: NomeModelo }) {
  const ok = useWebGL();
  const last = useRef<{ x: number; y: number; t: number } | null>(null);

  const down = (e: RPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    last.current = { x: e.clientX, y: e.clientY, t: performance.now() };
    coreStore.dragging = true;
    coreStore.velX = 0; coreStore.velY = 0;
  };
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    const l = last.current;
    if (!l) return;
    const now = performance.now();
    const dx = e.clientX - l.x;
    const dy = e.clientY - l.y;
    const dt = Math.max((now - l.t) / 1000, 0.001);
    coreStore.rotY += dx * 0.009;
    coreStore.rotX += dy * 0.009;
    coreStore.velY = (dx * 0.009) / dt;
    coreStore.velX = (dy * 0.009) / dt;
    last.current = { x: e.clientX, y: e.clientY, t: now };
  };
  const up = () => { last.current = null; coreStore.dragging = false; };

  return (
    <div
      data-core-anchor={modelo}
      {...(interactive
        ? {
            onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up,
            onPointerEnter: () => { coreStore.hot = true; }, onPointerLeave: () => { coreStore.hot = false; },
            role: "img", "aria-label": "Engrenagens 3D da THRDXI. Arraste para girar.",
          }
        : { "aria-hidden": true })}
      className={`core-anchor ${interactive ? "core-live" : ""} ${className}`}
    >
      {ok === false && <div className="core-fallback" />}
    </div>
  );
}

export function MotionToggle() {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPaused(reduce);
    coreStore.paused = reduce;
    return () => { coreStore.paused = false; };
  }, []);
  return (
    <button type="button" className="mover" aria-pressed={paused} onClick={() => { coreStore.paused = !paused; setPaused(!paused); }}>
      {paused ? "Retomar movimento" : "Pausar movimento"}
    </button>
  );
}
