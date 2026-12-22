import { modulos } from "./aulas";
import { LINK_CONTATO, cursoPratica } from "./content";

export default function Aulas() {
  const total = modulos.reduce((n, m) => n + m.aulas.length, 0);
  return (
    <main className="aulas">
      <header className="aulas-topo">
        <a className="marca" href="#/">THRDXI<i /></a>
        <a className="cta mini" href={LINK_CONTATO}>Falar com a gente</a>
      </header>

      <section className="aulas-intro">
        <p className="rotulo">Curso online</p>
        <h1>Curso de IA <em>na prática</em>.</h1>
        <p className="sub">
          {total} aulas divididas em {modulos.length} módulos. Cada aula tem objetivo, passo a passo, fluxo, mapa mental e uma dica para aplicar no mesmo dia. Abaixo está a ementa; o conteúdo completo fica na área de membros depois da compra.
        </p>
        <p className="preco-promo">
          <s>{cursoPratica.de}</s> <b>{cursoPratica.por}</b>
        </p>
        <a className="cta" href={cursoPratica.link}>{cursoPratica.cta}</a>
      </section>

      <nav className="aulas-indice" aria-label="Módulos">
        {modulos.map((m) => (
          <a key={m.id} href={`#${m.id}`}>{m.titulo}</a>
        ))}
      </nav>

      {modulos.map((m, mi) => (
        <section key={m.id} id={m.id} className="modulo">
          <div className="modulo-topo">
            <p className="rotulo">Módulo 0{mi + 1} · {m.ferramenta}</p>
            <h2>{m.titulo}</h2>
            <p>{m.resumo}</p>
          </div>

          {m.aulas.map((a, ai) => (
            <article key={a.id} className="aula">
              <p className="rotulo">Aula {mi + 1}.{ai + 1}</p>
              <h3>{a.titulo}</h3>
              <p className="objetivo"><b>Objetivo:</b> {a.objetivo}</p>
            </article>
          ))}
        </section>
      ))}

      <section className="aulas-fim">
        <p className="rotulo">Pronto para começar?</p>
        <h2>Compre na <em>promoção</em>.</h2>
        <a className="cta" href={cursoPratica.link}>{cursoPratica.cta}</a>
      </section>
      <p className="mini-txt">
        <a href="#/privacidade">Política de Privacidade</a> · <a href="#/termos">Termos de Uso</a>
      </p>
    </main>
  );
}
