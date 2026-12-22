import { useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";
import { LINK_CONTATO, PRODUTOS_VENDA } from "./content";

function useSessao() {
  const [sessao, setSessao] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSessao(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSessao(s));
    return () => data.subscription.unsubscribe();
  }, []);
  return sessao;
}

function Topo() {
  return (
    <header className="aulas-topo">
      <a className="marca" href="#/">THRDXI<i /></a>
      <a className="cta mini" href={LINK_CONTATO}>Falar com a gente</a>
    </header>
  );
}

function Entrar({ aviso }: { aviso?: string }) {
  const [modo, setModo] = useState<"entrar" | "criar">("entrar");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro("");
    setEnviando(true);
    if (modo === "criar") {
      // A conta é criada no servidor já confirmada, para o aluno entrar na hora.
      let resp: Response | null = null;
      try {
        resp = await fetch("/api/criar-conta", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, senha }),
        });
      } catch { resp = null; }
      if (resp && !resp.ok && resp.status < 500) {
        const j = await resp.json().catch(() => ({}));
        setEnviando(false);
        setErro(j.erro || "Não foi possível criar a conta.");
        return;
      }
      if (!resp || !resp.ok) {
        // Servidor indisponível: cadastro direto no Supabase (pode pedir confirmação por e-mail).
        const r = await supabase.auth.signUp({ email, password: senha });
        setEnviando(false);
        if (r.error) setErro(r.error.message);
        else if (!r.data.session) setErro("Conta criada. Confirme o e-mail que enviamos e depois entre.");
        return;
      }
    }
    const r = await supabase.auth.signInWithPassword({ email, password: senha });
    setEnviando(false);
    if (r.error) setErro("E-mail ou senha não conferem.");
  }

  return (
    <section className="aulas-intro entrar">
      {aviso && <p className="rotulo">{aviso}</p>}
      <h1>{modo === "entrar" ? <>Entre na sua <em>conta</em>.</> : <>Crie a sua <em>conta</em>.</>}</h1>
      <form onSubmit={enviar} className="form-conta">
        <label>E-mail<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>Senha<input type="password" required minLength={8} autoComplete={modo === "entrar" ? "current-password" : "new-password"} value={senha} onChange={(e) => setSenha(e.target.value)} /></label>
        {erro && <p className="form-erro" role="alert">{erro}</p>}
        <button className="cta" type="submit" disabled={enviando}>{enviando ? "Aguarde..." : modo === "entrar" ? "Entrar" : "Criar conta"}</button>
      </form>
      <p className="mini-txt">
        {modo === "entrar" ? "Ainda não tem conta? " : "Já tem conta? "}
        <button type="button" className="link" onClick={() => setModo(modo === "entrar" ? "criar" : "entrar")}>
          {modo === "entrar" ? "Criar conta" : "Entrar"}
        </button>
      </p>
      <p className="mini-txt">Ao criar a conta você concorda com os <a href="#/termos">Termos de Uso</a> e a <a href="#/privacidade">Política de Privacidade</a>.</p>
    </section>
  );
}

/** #/comprar/<produto>: pede login se precisar e abre o pagamento do Mercado Pago. */
export function Comprar({ produto }: { produto: string }) {
  const sessao = useSessao();
  const [erro, setErro] = useState("");
  const item = PRODUTOS_VENDA[produto];

  useEffect(() => {
    if (!sessao || !item) return;
    (async () => {
      const r = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessao.access_token}` },
        body: JSON.stringify({ produto }),
      });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.url) window.location.href = d.url;
      else setErro(d.erro || "Não foi possível abrir o pagamento agora. Tente de novo em alguns minutos.");
    })();
  }, [sessao, produto, item]);

  return (
    <main className="aulas legal">
      <Topo />
      {!item ? (
        <section className="aulas-intro"><h1>Produto não encontrado.</h1><a className="cta" href="#/">Voltar ao site</a></section>
      ) : sessao === null ? (
        <Entrar aviso={`Para comprar ${item.titulo} (${item.preco}), entre ou crie sua conta.`} />
      ) : (
        <section className="aulas-intro">
          <p className="rotulo">{item.titulo} · {item.preco}</p>
          <h1>{erro ? "Algo deu errado." : <>Abrindo o <em>pagamento</em>...</>}</h1>
          <p className="sub">{erro || "Você vai para o Mercado Pago, onde paga com Pix, cartão ou boleto."}</p>
          {erro && <a className="cta" href="#/membros">Ir para a área de membros</a>}
        </section>
      )}
    </main>
  );
}

type Curso = { id: string; titulo: string; descricao: string | null };
type Acesso = { curso_id: string; expira_em: string | null };

/** #/membros: cursos liberados para o aluno, e os que ele ainda pode comprar. */
export function Membros() {
  const sessao = useSessao();
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [acessos, setAcessos] = useState<Acesso[]>([]);
  const params = new URLSearchParams(window.location.hash.split("?")[1] || "");

  useEffect(() => {
    if (!sessao) return;
    supabase.from("cursos").select("id,titulo,descricao").order("ordem").then(({ data }) => setCursos(data || []));
    supabase.from("acessos").select("curso_id,expira_em").then(({ data }) => setAcessos(data || []));
  }, [sessao]);

  const valido = (id: string) => acessos.some((a) => a.curso_id === id && (!a.expira_em || Date.parse(a.expira_em) > Date.now()));

  return (
    <main className="aulas legal">
      <Topo />
      {sessao === undefined ? null : sessao === null ? (
        <Entrar aviso="Área de membros" />
      ) : (
        <>
          <section className="aulas-intro">
            <p className="rotulo">Área de membros · {sessao.user.email}</p>
            <h1>Seus <em>cursos</em>.</h1>
            {params.get("pago") && <p className="sub">Pagamento recebido. Se o curso ainda não apareceu, atualize a página em alguns segundos.</p>}
            {params.get("pendente") && <p className="sub">Seu pagamento está em análise ou aguardando o Pix/boleto. O curso aparece aqui assim que for aprovado.</p>}
            {params.get("erro") && <p className="sub">O pagamento não foi concluído. Você pode tentar de novo.</p>}
          </section>
          <div className="portf membros-lista">
            {cursos.map((c) => (
              <article className="vidro" key={c.id}>
                <h3>{c.titulo}</h3>
                <p>{c.descricao}</p>
                {valido(c.id)
                  ? <a className="cta" href={`#/curso/${c.id}`}>Abrir curso</a>
                  : <a className="cta vazado" href={`#/comprar/${c.id}`}>Comprar {PRODUTOS_VENDA[c.id]?.preco}</a>}
              </article>
            ))}
          </div>
          <p className="mini-txt">
            <button type="button" className="link" onClick={() => supabase.auth.signOut()}>Sair da conta</button>
          </p>
        </>
      )}
    </main>
  );
}

type Aula = { id: string; modulo_id: string; titulo: string; conteudo_html: string; ordem: number };
type Modulo = { id: string; titulo: string; ordem: number };

/** #/curso/<id>: aulas do curso. O banco só devolve as aulas se o aluno tiver acesso. */
export function CursoMembro({ id }: { id: string }) {
  const sessao = useSessao();
  const [modulos, setModulos] = useState<Modulo[]>([]);
  const [aulas, setAulas] = useState<Aula[] | null>(null);
  const [aberta, setAberta] = useState<string | null>(null);

  useEffect(() => {
    if (!sessao) return;
    supabase.from("modulos").select("id,titulo,ordem").eq("curso_id", id).order("ordem").then(({ data }) => setModulos(data || []));
    supabase.from("aulas").select("id,modulo_id,titulo,conteudo_html,ordem").eq("curso_id", id).order("ordem").then(({ data }) => setAulas(data || []));
  }, [sessao, id]);

  return (
    <main className="aulas">
      <Topo />
      {sessao === undefined ? null : sessao === null ? (
        <Entrar aviso="Entre para ver as aulas" />
      ) : aulas && aulas.length === 0 ? (
        <section className="aulas-intro">
          <h1>Este curso ainda não está liberado na sua conta.</h1>
          <a className="cta" href="#/membros">Voltar aos seus cursos</a>
        </section>
      ) : (
        <>
          <p className="mini-txt"><a href="#/membros">← Seus cursos</a></p>
          {modulos.map((m) => (
            <section key={m.id} className="modulo">
              <div className="modulo-topo"><h2>{m.titulo}</h2></div>
              {(aulas || []).filter((a) => a.modulo_id === m.id).map((a) => (
                <article key={a.id} className="aula">
                  <button type="button" className="aula-titulo" aria-expanded={aberta === a.id} onClick={() => setAberta(aberta === a.id ? null : a.id)}>
                    <h3>{a.titulo}</h3>
                  </button>
                  {/* Conteúdo escrito pela THRDXI e guardado no banco; só quem tem acesso recebe. */}
                  {aberta === a.id && <div className="aula-conteudo" dangerouslySetInnerHTML={{ __html: a.conteudo_html }} />}
                </article>
              ))}
            </section>
          ))}
        </>
      )}
    </main>
  );
}
