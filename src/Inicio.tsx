import { Glass } from "glisse";
import { type Jogo, JOGOS, Palavra } from "./pecas.tsx";

export const Inicio = () => (
  <main className="mx-auto flex h-dvh min-h-[480px] max-w-lg flex-col gap-4 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
    <h1><Palavra className="h-[21dvh] text-azul">Salão de Jogos</Palavra></h1>
    <nav aria-label="Jogos" className="grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-3">
      {(Object.keys(JOGOS) as Jogo[]).map((id) => (
        <a key={id} href={`#/${id}`} className="relative flex items-end overflow-hidden rounded-[30px] p-2 transition-transform active:scale-97">
          <img data-glisse-backdrop="" src={`/capas/${id}.svg`} alt="" className="absolute inset-0 size-full object-cover object-top" style={{ viewTransitionName: id }} />
          <Glass variant="regular" className="w-full" style={{ borderRadius: 23, padding: "11px 13px 12px" }}>
            <h2 className="titulo text-[clamp(1rem,5.3vw,1.25rem)] leading-none">{JOGOS[id].nome}</h2>
            <p className="mt-1.5 text-[15px] leading-tight">{JOGOS[id].frase}</p>
          </Glass>
        </a>
      ))}
    </nav>
  </main>
);
