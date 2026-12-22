import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import App from "./App";
import Aulas from "./Aulas";
import { Privacidade, Termos } from "./Legal";
import { Comprar, CursoMembro, Membros } from "./Membros";
import "./styles.css";

// Roteamento mínimo por hash: aulas, privacidade, termos, área de membros, curso e compra têm página própria; o resto é o site.
function Root() {
  const [rota, setRota] = useState(window.location.hash);
  useEffect(() => {
    const ouve = () => {
      setRota(window.location.hash);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", ouve);
    return () => window.removeEventListener("hashchange", ouve);
  }, []);
  if (rota === "#/aulas") return <Aulas />;
  if (rota === "#/privacidade") return <Privacidade />;
  if (rota === "#/termos") return <Termos />;
  const caminho = rota.split("?")[0];
  if (caminho === "#/membros") return <Membros />;
  if (caminho.startsWith("#/curso/")) return <CursoMembro id={decodeURIComponent(caminho.slice(8))} />;
  if (caminho.startsWith("#/comprar/")) return <Comprar produto={decodeURIComponent(caminho.slice(10))} />;
  return <App />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Root />
  </StrictMode>
);
