import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { LINK_MEMBROS, LINK_CONTATO, produtos, cursos, portfolio, assinatura } from "./content";

gsap.registerPlugin(ScrollTrigger, useGSAP);

async function pagarMP(produtoId: string) {
  const r = await fetch("/api/mp-preference", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ produtoId }),
  });
  if (!r.ok) return alert("Pagamento indisponível agora. Tente de novo em instantes.");
  const { url } = (await r.json()) as { url: string };
  window.location.href = url;
}

export default function App() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".linha", { yPercent: 110, duration: 1.1, ease: "power4.out", stagger: 0.12, delay: 0.1 });
        gsap.from(".entrada", { opacity: 0, y: 24, duration: 0.9, ease: "power3.out", stagger: 0.08, delay: 0.6 });
        gsap.utils.toArray<HTMLElement>(".revela").forEach((el) => {
          gsap.from(el, {
            opacity: 0,
            y: 40,
            duration: 0.9,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 85%", toggleActions: "play none none none" },
          });
        });
        gsap.to(".faixa-track", { xPercent: -50, duration: 30, ease: "none", repeat: -1 });
      });
      return () => mm.revert();
    },
    { scope: root }
  );

  return (
    <div ref={root}>
      <header className="topo">
        <strong className="marca">THRDXI</strong>
        <nav>
          <a href="#produtos">Produtos</a>
          <a href="#cursos">Cursos</a>
          <a href="#portfolio">Portfólio</a>
          <a href={LINK_MEMBROS}>Área de membros</a>
        </nav>
      </header>

      <section className="hero">
        <p className="etiqueta entrada">Cursos · Produtos · Projetos com IA</p>
        <h1>
          <span className="linha-wrap"><span className="linha">Use IA para</span></span>
          <span className="linha-wrap"><span className="linha">trabalhar <em>melhor.</em></span></span>
        </h1>
        <p className="sub entrada">
          A THRDXI ensina e constrói automação, criação de conteúdo e desenvolvimento com inteligência artificial, sem enrolação.
        </p>
        <div className="botoes entrada">
          <a className="botao" href="#cursos">Ver cursos</a>
          <a className="botao secundario" href="#produtos">Ver produtos</a>
        </div>
      </section>

      <div className="faixa" aria-hidden="true">
        <div className="faixa-track">
          {[...produtos, ...produtos].map((p, i) => (
            <span key={i}>{p.titulo} <b>/</b> </span>
          ))}
        </div>
      </div>

      <section id="produtos" className="bloco">
        <header className="cabeca revela">
          <p className="numero">01</p>
          <h2>Produtos</h2>
        </header>
        <ul className="lista">
          {produtos.map((p, i) => (
            <li className="item revela" key={p.titulo}>
              <span className="idx">0{i + 1}</span>
              <h3>{p.titulo}</h3>
              <p>{p.texto}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="cursos" className="bloco fundo">
        <header className="cabeca revela">
          <p className="numero">02</p>
          <h2>Cursos</h2>
        </header>
        <article className="cartao revela assinatura">
          <h3>{assinatura.titulo}</h3>
          <p>{assinatura.texto}</p>
          <p className="preco">{assinatura.mensal} ou {assinatura.anual}</p>
          <a className="botao" href={assinatura.linkAnual}>Assinar</a>
        </article>
        <div className="grade">
          {cursos.map((c) => (
            <article className="cartao revela" key={c.titulo}>
              <h3>{c.titulo}</h3>
              <p>{c.texto}</p>
              <p className="preco">{c.preco}</p>
              <a className="botao" href={c.link}>Comprar</a>
              <button className="botao secundario" type="button" onClick={() => pagarMP(c.id)}>Pagar com Mercado Pago</button>
            </article>
          ))}
        </div>
      </section>

      <section id="portfolio" className="bloco">
        <header className="cabeca revela">
          <p className="numero">03</p>
          <h2>Portfólio</h2>
        </header>
        <div className="grade">
          {portfolio.map((p) => (
            <article className="cartao revela" key={p.titulo}>
              <h3>{p.titulo}</h3>
              <p>{p.texto}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="bloco fundo acesso revela">
        <h2>Já é aluno?</h2>
        <p>Entre na área de membros para acessar seus cursos.</p>
        <a className="botao" href={LINK_MEMBROS}>Acessar área de membros</a>
      </section>

      <footer>
        <p>THRDXI · <a href={LINK_CONTATO}>contato@thrdxi.com</a></p>
      </footer>
    </div>
  );
}
