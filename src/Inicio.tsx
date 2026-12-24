import { type Jogo, JOGOS, Palavra } from "./pecas.tsx";

/** Cada jogo é um cartaz: em pé quando o espaço é alto, deitado no celular. O desenho sangra na borda de baixo. */
export const Inicio = () => (
  <main className="flex h-dvh min-h-[480px] flex-col gap-3 pt-[max(0.75rem,env(safe-area-inset-top))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] landscape:min-h-[300px]">
    <meta name="theme-color" content="#ffffff" />
    <h1><Palavra className="h-[min(14dvh,19vw)] text-azul">Salão de Jogos</Palavra></h1>
    <nav aria-label="Jogos" className="grid min-h-0 flex-1 auto-rows-fr gap-3 portrait:sm:grid-cols-2 landscape:grid-cols-2 landscape:sm:grid-cols-4">
      {(Object.keys(JOGOS) as Jogo[]).map((id) => (
        <a key={id} href={`#/${id}`} data-chao={JOGOS[id].chao} className="group @container-[size] overflow-hidden rounded-[30px] bg-chao text-white transition-transform active:scale-98" style={{ viewTransitionName: id }}>
          <div className="flex size-full empe:flex-col">
            <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 pr-3 pl-5 empe:flex-none empe:p-5 empe:pb-4">
              <h2><Palavra className="h-[min(42cqh,19cqw)] content-end! empe:h-[min(24cqh,60cqw)]">{JOGOS[id].nome}</Palavra></h2>
              <p className="text-[1.17rem] leading-tight font-bold text-balance">{JOGOS[id].frase}</p>
            </div>
            <img src={`/capas/${id}.svg`} alt="" className="h-full w-[44%] origin-bottom object-cover object-top transition-transform duration-300 group-hover:scale-105 empe:mt-auto empe:h-auto empe:max-h-[140cqw] empe:min-h-0 empe:w-full empe:flex-1" />
          </div>
        </a>
      ))}
    </nav>
  </main>
);
