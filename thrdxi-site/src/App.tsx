import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { CoreAnchor, CoreBackdrop, MotionToggle } from "./three/CoreStage";
import { LINK_MEMBROS, LINK_CONTATO, produtos, cursos, portfolio, assinatura, passos, promocao } from "./content";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const Seta = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
    <path d="M3 11 11 3M5 3h6v6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export default function App() {
  const root = useRef<HTMLDivElement>(null);
  const [anual, setAnual] = useState(true);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".linha", { yPercent: 115, duration: 1.2, ease: "power4.out", stagger: 0.1, delay: 0.15 });
        gsap.from(".entrada", { opacity: 0, y: 24, duration: 0.9, ease: "power3.out", stagger: 0.08, delay: 0.7 });
        gsap.from(".pilula", { y: -30, opacity: 0, duration: 0.9, ease: "power3.out", delay: 0.2 });
        gsap.to(".faixa-track", { xPercent: -50, duration: 32, ease: "none", repeat: -1 });

        gsap.utils.toArray<HTMLElement>(".revela").forEach((el) => {
          gsap.from(el, {
            opacity: 0,
            y: 44,
            duration: 0.9,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 88%" },
          });
        });
        // mask-reveal: títulos de seção se revelam de baixo para cima, como o hero
        gsap.utils.toArray<HTMLElement>(".titulo h2").forEach((h) => {
          gsap.fromTo(
            h,
            { clipPath: "inset(0 0 100% 0)" },
            { clipPath: "inset(0 0 0% 0)", duration: 1, ease: "power4.out", scrollTrigger: { trigger: h, start: "top 88%" } }
          );
        });
        gsap.from(".fio-fill", {
          scaleY: 0,
          transformOrigin: "top",
          ease: "none",
          scrollTrigger: { trigger: ".passos", start: "top 70%", end: "bottom 60%", scrub: true },
        });
      });
      return () => mm.revert();
    },
    { scope: root }
  );

  return (
    <div ref={root}>
      <CoreBackdrop />
      <header className="pilula">
        <a className="marca" href="#topo">THRDXI<i /></a>
        <nav>
          <a href="#produtos">Produtos</a>
          <a href="#cursos">Cursos</a>
          <a href="#promocao">Promoção</a>
          <a href="#portfolio">Portfólio</a>
        </nav>
        <a className="cta mini" href={LINK_MEMBROS}>Área de membros <Seta /></a>
      </header>

      <section id="topo" className="hero">
        <div className="guias" aria-hidden="true"><span /><span /><span /></div>
        <CoreAnchor className="hero-core" />
        <p className="rotulo entrada">Cursos · Produtos · Projetos com IA</p>
        <h1>
          <span className="linha-wrap"><span className="linha">Use IA para</span></span>
          <span className="linha-wrap"><span className="linha">trabalhar</span></span>
          <span className="linha-wrap"><span className="linha"><em>melhor.</em></span></span>
        </h1>
        <div className="hero-base">
          <p className="sub entrada">
            A THRDXI ensina e constrói automação, criação de conteúdo e desenvolvimento com inteligência artificial. Direto ao ponto, sem enrolação.
          </p>
          <div className="botoes entrada">
            <a className="cta" href="#cursos">Ver cursos <Seta /></a>
            <a className="cta vazado" href="#produtos">Ver produtos</a>
            <MotionToggle />
          </div>
        </div>
        <ul className="fatos entrada">
          <li className="creme"><b>3</b><span>cursos prontos para começar hoje</span></li>
          <li className="vidro"><b>1</b><span>área de membros com aulas e e-book</span></li>
          <li className="vidro"><b>4</b><span>formas de pagar: cartão, Pix, boleto, Apple Pay</span></li>
        </ul>
      </section>

      <div className="faixa" aria-hidden="true">
        <div className="faixa-track">
          {[...produtos, ...produtos, ...produtos, ...produtos].map((p, i) => (
            <span key={i}>{p.titulo}<i /></span>
          ))}
        </div>
      </div>

      <section id="produtos" className="bloco">
        <div className="titulo revela">
          <p className="rotulo">O que fazemos</p>
          <h2>Construímos o que <em>funciona</em>, sem enfeite.</h2>
        </div>
        <ul className="bento">
          {produtos.map((p, i) => (
            <li className={`bento-${i} revela`} key={p.titulo}>
              <span className="idx">0{i + 1}</span>
              <h3>{p.titulo}</h3>
              <p>{p.texto}</p>
              <span className="canto"><Seta /></span>
            </li>
          ))}
        </ul>
      </section>

      <section className="bloco">
        <div className="titulo revela">
          <p className="rotulo">Como funciona</p>
          <h2>Da compra ao primeiro <em>acesso</em>.</h2>
        </div>
        <CoreAnchor interactive={false} className="passos-core" />
        <ol className="passos">
          <span className="fio"><span className="fio-fill" /></span>
          {passos.map((p) => (
            <li className="passo revela" key={p.n}>
              <span className="no" />
              <div className="caixa">
                <p className="rotulo">Passo {p.n}</p>
                <h3>{p.titulo}</h3>
                <p>{p.texto}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id="cursos" className="bloco">
        <div className="titulo revela">
          <p className="rotulo">Cursos</p>
          <h2>Escolha o seu <em>caminho</em>.</h2>
        </div>
        <div className="cursos">
          {cursos.map((c, i) => (
            <article className={`curso revela ${i === 0 ? "creme" : "vidro"}`} key={c.titulo}>
              <p className="rotulo">Curso 0{i + 1}</p>
              <h3>{c.titulo}</h3>
              <p>{c.texto}</p>
              <div className="curso-base">
                <p className="preco">{c.preco}</p>
                <a className="cta" href={c.link}>Comprar <Seta /></a>
              </div>
            </article>
          ))}
        </div>

        <article className="assina revela">
          <div>
            <p className="rotulo">Assinatura</p>
            <h3>{assinatura.titulo}</h3>
            <p>{assinatura.texto}</p>
            <div className="alterna" role="group" aria-label="Periodo da assinatura">
              <button type="button" className={!anual ? "on" : ""} onClick={() => setAnual(false)}>Mensal</button>
              <button type="button" className={anual ? "on" : ""} onClick={() => setAnual(true)}>Anual</button>
            </div>
          </div>
          <div className="assina-preco">
            <p className="preco grande">{anual ? assinatura.anual : assinatura.mensal}</p>
            <a className="cta" href={anual ? assinatura.linkAnual : assinatura.linkMensal}>Assinar agora <Seta /></a>
          </div>
        </article>
      </section>

      <section id="promocao" className="bloco">
        <div className="titulo revela">
          <p className="rotulo">Promoção de fim de ano</p>
          <h2>Um curso, <em>quase de graça</em>.</h2>
        </div>
        <article className="promo revela">
          <div>
            <p className="rotulo">Oferta por tempo limitado</p>
            <h3>{promocao.titulo}</h3>
            <p>{promocao.texto}</p>
            <a className="cta vazado" href={promocao.rota}>Ver as aulas <Seta /></a>
          </div>
          <div className="promo-preco">
            <p className="de">De <s>{promocao.de}</s></p>
            <p className="por"><span>por</span> {promocao.por}</p>
            <a className="cta" href={promocao.link}>{promocao.cta} <Seta /></a>
          </div>
        </article>
      </section>

      <section id="portfolio" className="bloco">
        <div className="titulo revela">
          <p className="rotulo">Portfólio</p>
          <h2>Exemplos do que <em>entregamos</em>.</h2>
        </div>
        <div className="portf">
          {portfolio.map((p, i) => (
            <article className="vidro revela" key={p.titulo}>
              <span className="idx">0{i + 1}</span>
              <h3>{p.titulo}</h3>
              <p>{p.texto}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="final revela">
        <CoreAnchor interactive={false} className="final-core" />
        <p className="rotulo">Já é aluno?</p>
        <h2>Suas aulas esperam <em>por você</em>.</h2>
        <a className="cta" href={LINK_MEMBROS}>Acessar área de membros <Seta /></a>
      </section>

      <footer className="rodape">
        <div className="rodape-topo">
          <p className="rodape-marca">THRDXI</p>
          <nav className="rodape-links" aria-label="Rodapé">
            <a href="#cursos">Cursos</a>
            <a href="#produtos">Produtos</a>
            <a href="#portfolio">Portfólio</a>
            <a href={LINK_MEMBROS}>Área de membros</a>
            <a href={LINK_CONTATO}>Contato</a>
          </nav>
        </div>
        <p className="gigante" aria-hidden="true">THRDXI</p>
        <p className="mini-txt">© THRDXI · <a href={LINK_CONTATO}>thrdxi0@gmail.com</a></p>
      </footer>
    </div>
  );
}
