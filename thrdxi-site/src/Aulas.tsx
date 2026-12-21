import { modulos, type Aula } from "./aulas";
import { LINK_CONTATO, cursoPratica } from "./content";

function MapaMental({ mapa }: { mapa: Aula["mapa"] }) {
  return (
    <div className="mapa" aria-label={`Mapa mental: ${mapa.centro}`}>
      <span className="mapa-centro">{mapa.centro}</span>
      <ul className="mapa-ramos">
        {mapa.ramos.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
    </div>
  );
}

function Fluxo({ passos }: { passos: string[] }) {
  return (
    <ol className="fluxo" aria-label="Fluxo da aula">
      {passos.map((p, i) => (
        <li key={p}>
          <span>{p}</span>
          {i < passos.length - 1 && <i aria-hidden="true" />}
        </li>
      ))}
    </ol>
  );
}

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
          {total} aulas divididas em {modulos.length} módulos. Cada aula tem objetivo, passo a passo, fluxo, mapa mental e uma dica para aplicar no mesmo dia.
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

              <div className="aula-grade">
                <div>
                  <h4>Passo a passo</h4>
                  <ol className="passos-aula">
                    {a.passos.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ol>
                </div>
                <div>
                  <h4>Mapa mental</h4>
                  <MapaMental mapa={a.mapa} />
                  <h4>Fluxo</h4>
                  <Fluxo passos={a.fluxo} />
                </div>
              </div>

              <p className="dica"><b>Dica:</b> {a.dica}</p>
            </article>
          ))}
        </section>
      ))}

      <section className="aulas-fim">
        <p className="rotulo">Pronto para começar?</p>
        <h2>Compre na <em>promoção</em>.</h2>
        <a className="cta" href={cursoPratica.link}>{cursoPratica.cta}</a>
      </section>
    </main>
  );
}
