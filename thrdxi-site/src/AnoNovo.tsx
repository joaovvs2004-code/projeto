import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

import { CoreAnchor } from "./three/CoreStage";
import { coreStore } from "./three/core-store";
import { cursos, promocao } from "./content";

const VIRADA = new Date("2027-01-01T00:00:00-03:00").getTime();
const emReais = (n: number) => `R$ ${n.toFixed(2).replace(".", ",")}`;
const valor = (s: string) => Number(s.replace(/[^\d,]/g, "").replace(",", "."));

function Contagem() {
  const [agora, setAgora] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const s = Math.floor((VIRADA - agora) / 1000);
  if (s <= 0) return <p className="virada-feliz">Feliz 2027!</p>;
  const partes: [number, string][] = [[Math.floor(s / 86400), "dias"], [Math.floor(s / 3600) % 24, "horas"], [Math.floor(s / 60) % 60, "min"], [s % 60, "seg"]];
  return (
    <div className="contagem" role="timer" aria-label={`Faltam ${partes[0]![0]} dias para 2027`}>
      <p>Faltam para 2027</p>
      <ul aria-hidden="true">
        {partes.map(([n, nome]) => <li key={nome}><b>{String(n).padStart(2, "0")}</b><span>{nome}</span></li>)}
      </ul>
    </div>
  );
}

/** Presente de Ano Novo: abre sozinho ao aparecer; tocar nele repete a abertura. */
export default function AnoNovo() {
  const curso = cursos[0]!;
  const palco = useRef<HTMLButtonElement>(null);
  const preco = useRef<HTMLSpanElement>(null);

  const queda = useRef<gsap.core.Tween>();

  const abrir = () => {
    coreStore.abertura = 0;
    coreStore.aberto = 1;
    if (coreStore.paused || !preco.current) return;
    const p = { v: valor(promocao.de) };
    queda.current?.kill(); // um toque no meio da queda recomeça do preço cheio
    gsap.killTweensOf(preco.current);
    preco.current.textContent = emReais(p.v);
    queda.current = gsap.to(p, { v: valor(promocao.por), duration: 1.3, delay: 0.5, ease: "power3.inOut", onUpdate: () => { if (preco.current) preco.current.textContent = emReais(p.v); } });
    gsap.fromTo(preco.current, { scale: 1 }, { scale: 1.12, duration: 0.16, delay: 1.75, yoyo: true, repeat: 1, ease: "power2.out" });
  };

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      io.disconnect();
      abrir();
    }, { threshold: 0.6 });
    if (palco.current) io.observe(palco.current);
    return () => { io.disconnect(); queda.current?.kill(); };
  }, []);

  return (
    <section id="promocao" className="bloco">
      <div className="anonovo">
        <button ref={palco} type="button" className="anonovo-palco" onClick={abrir} aria-label="Abrir o presente de novo">
          <CoreAnchor modelo="presente" interactive={false} className="presente-core" />
        </button>
        <div className="anonovo-texto">
          <p className="rotulo">Promoção de Ano Novo</p>
          <h2>Comece 2027 <em>usando IA</em>.</h2>
          <p className="anonovo-curso"><b>{curso.titulo}.</b> {curso.texto}</p>
          <p className="anonovo-preco">
            <span className="de">De <s>{promocao.de}</s> por</span>
            <span className="por" ref={preco}>{promocao.por}</span>
          </p>
          <a className="cta" href={curso.link}>{promocao.cta}</a>
          <Contagem />
        </div>
      </div>
    </section>
  );
}
