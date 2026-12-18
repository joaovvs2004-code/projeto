import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import App from "./App";
import Aulas from "./Aulas";
import "./styles.css";

// Roteamento mínimo por hash: #/aulas mostra a página de aulas; o resto é o site.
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
  return rota === "#/aulas" ? <Aulas /> : <App />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Root />
  </StrictMode>
);
