import { StrictMode, useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import "./estilo.css";
import { useTelaAcesa } from "./ganchos.ts";
import { Inicio } from "./Inicio.tsx";
import { Impostor } from "./jogos/Impostor.tsx";
import { NaoPode } from "./jogos/NaoPode.tsx";
import { Perfil } from "./jogos/Perfil.tsx";
import { QuemSouEu } from "./jogos/QuemSouEu.tsx";
import type { Jogo } from "./pecas.tsx";

const TELAS: Record<Jogo, () => React.JSX.Element> = { "nao-pode": NaoPode, perfil: Perfil, impostor: Impostor, "quem-sou-eu": QuemSouEu };
const rota = () => location.hash.slice(2);

function App() {
  const [atual, setAtual] = useState(rota);
  useEffect(() => {
    const troca = () => (flushSync(() => setAtual(rota())), scrollTo(0, 0));
    const muda = () => {
      if (document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.startViewTransition(troca);
      else troca();
    };
    addEventListener("hashchange", muda);
    return () => removeEventListener("hashchange", muda);
  }, []);
  const emJogo = Object.hasOwn(TELAS, atual);
  useTelaAcesa(emJogo);
  const Pagina = emJogo ? TELAS[atual as Jogo] : Inicio;
  return <Pagina />;
}

if (import.meta.env.PROD) navigator.serviceWorker?.register("/sw.js").catch(() => {}); // sem ele, o salão só não abre sem internet

createRoot(document.getElementById("app")!).render(<StrictMode><App /></StrictMode>);
