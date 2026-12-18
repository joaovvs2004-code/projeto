import { LINK_COMPRA, LINK_MEMBROS, LINK_CONTATO, produtos, cursos, portfolio } from "./content";

export default function App() {
  return (
    <>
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
        <p className="etiqueta">IA para quem cria, automatiza e constrói</p>
        <h1>Transforme IA em resultado no seu trabalho.</h1>
        <p className="sub">
          Cursos, produtos e projetos da THRDXI em automação, criação de conteúdo e desenvolvimento.
        </p>
        <div className="botoes">
          <a className="botao" href="#cursos">Ver cursos</a>
          <a className="botao secundario" href="#produtos">Ver produtos</a>
        </div>
      </section>

      <section id="produtos" className="bloco">
        <h2>Produtos</h2>
        <div className="grade">
          {produtos.map((p) => (
            <article className="cartao" key={p.titulo}>
              <h3>{p.titulo}</h3>
              <p>{p.texto}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="cursos" className="bloco fundo">
        <h2>Cursos</h2>
        <div className="grade">
          {cursos.map((c) => (
            <article className="cartao" key={c.titulo}>
              <h3>{c.titulo}</h3>
              <p>{c.texto}</p>
              <p className="preco">{c.preco}</p>
              <a className="botao" href={LINK_COMPRA}>Comprar</a>
            </article>
          ))}
        </div>
      </section>

      <section id="portfolio" className="bloco">
        <h2>Portfólio</h2>
        <div className="grade">
          {portfolio.map((p) => (
            <article className="cartao" key={p.titulo}>
              <h3>{p.titulo}</h3>
              <p>{p.texto}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="bloco fundo acesso">
        <h2>Já é aluno?</h2>
        <p>Entre na área de membros para acessar seus cursos.</p>
        <a className="botao" href={LINK_MEMBROS}>Acessar área de membros</a>
      </section>

      <footer>
        <p>THRDXI · <a href={LINK_CONTATO}>contato@thrdxi.com</a></p>
      </footer>
    </>
  );
}
