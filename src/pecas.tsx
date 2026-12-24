import { Button, type ButtonProps, Glass, Spinner, Stepper, type StepperProps } from "glisse";
import { type MouseEvent, type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { alarme, useCronometro, useTelaAcesa } from "./ganchos.ts";

const TRACOS = {
  casa: "M3.5 9.5 10 4l6.500 5.500V16.500H12v-4.500H8v4.500H3.500z",
  mais: "M10 4v12M4 10h12",
  tirar: "M5 5l10 10M15 5 5 15",
  alca: "M4 7h12M4 13h12",
  certo: "M4 10.500 8 14.500 16 5.500",
  passar: "M5 5l5 5-5 5M11 5l5 5-5 5",
  olho: "M2 10c2-3.700 4.700-5.500 8-5.500s6 1.800 8 5.500c-2 3.700-4.700 5.500-8 5.500S4 13.700 2 10zM10 12.400a2.400 2.400 0 1 0 0-4.800 2.400 2.400 0 0 0 0 4.800z",
};
export const Icone = ({ nome }: { nome: keyof typeof TRACOS }) => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={TRACOS[nome]} /></svg>
);

export const JOGOS = {
  "nao-pode": { nome: "Não Pode", frase: "Explique sem falar as proibidas", chao: "laranja" },
  perfil: { nome: "Perfil", frase: "20 dicas até a resposta", chao: "azul" },
  impostor: { nome: "Impostor", frase: "Alguém não sabe a palavra", chao: "azul" },
  "quem-sou-eu": { nome: "Quem Sou Eu", frase: "Celular na testa, 1 minuto", chao: "laranja" },
} as const;
export type Jogo = keyof typeof JOGOS;

let ultimoToque = 0;
/** Dois toques seguidos acertariam também o botão grande que aparece no mesmo lugar: contariam duas cartas, ou mostrariam a carta secreta da pessoa seguinte. */
const umToque = (e: MouseEvent) => {
  if (!(e.target as Element).closest(".acao")) return;
  if (e.timeStamp - ultimoToque < 400) e.stopPropagation();
  if (e.type === "click") ultimoToque = e.timeStamp;
};

/** A moldura de um jogo: o fundo dele, a volta para o salão e, no pé, os botões da vez. `fixa` prende tudo na altura da tela. */
export function Tela({ jogo, topo, pe, fixa, children }: { jogo: Jogo; topo?: ReactNode; pe?: ReactNode; fixa?: boolean; children: ReactNode }) {
  useTelaAcesa();
  return (
    <div data-chao={JOGOS[jogo].chao} onClickCapture={umToque} onPointerDownCapture={umToque} className={`mx-auto flex max-w-lg flex-col overflow-x-clip px-4 ${fixa ? "h-dvh min-h-[480px]" : "min-h-dvh"}`}>
      <img data-glisse-backdrop="" src={`/fundos/${jogo}.svg`} alt="" className="fixed inset-x-0 top-0 -z-10 h-lvh w-full object-cover" style={{ viewTransitionName: jogo }} />
      <header className="flex items-center justify-between gap-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2">
        <Button icon={<Icone nome="casa" />} aria-label="Voltar ao salão" onClick={() => (location.hash = "/")} />
        {topo}
      </header>
      <main className="flex min-h-0 flex-1 flex-col gap-4">{children}</main>
      <footer className="sticky bottom-0 flex gap-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">{pe}</footer>
    </div>
  );
}

/** O minuto da vez, o mesmo em todos os jogos, com alarme no fim. `parado` espera em 1:00. */
export function Minuto({ parado, aoAcabar }: { parado?: boolean; aoAcabar?: () => void }) {
  const conta = useCronometro(parado ? null : 60, () => (alarme(), aoAcabar?.()));
  const restante = parado ? 60 : conta;
  return (
    <Glass variant="regular" role="timer" className={`font-cartaz text-2xl font-black tabular-nums ${restante <= 10 ? "bg-white! text-laranja" : ""}`} style={{ borderRadius: 24, padding: "8px 22px" }}>
      {Math.floor(restante / 60)}:{String(restante % 60).padStart(2, "0")}
    </Glass>
  );
}

/** O que se lê é papel; o que se toca é vidro. O vidro de dentro é fosco: o Glisse leria o fundo do jogo através do papel, e os campos ficariam cor de erro. */
export const Papel = ({ className = "", ...props }: React.HTMLAttributes<HTMLElement>) => <section data-glisse-refraction="off" className={`rounded-[28px] bg-white p-5 shadow-papel ${className}`} {...props} />;

/** O botão principal da tela. */
export const Acao = ({ className = "", ...props }: ButtonProps) => <Button variant="filled" className={`acao flex-1 ${className}`} {...props} />;

/** O Glisse dá nome em inglês aos dois botões, e o leitor de tela os leria assim. */
export const Passos = (props: StepperProps) => (
  <Stepper ref={(el) => el?.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-label", i ? "Somar 1" : "Tirar 1"))} {...props} />
);

/** Escolher uma entre poucas opções. */
export const Escolha = <T extends string>({ titulo, opcoes, valor, aoMudar }: { titulo: string; opcoes: Record<T, string>; valor: T; aoMudar: (v: T) => void }) => (
  <fieldset>
    <legend className="titulo">{titulo}</legend>
    <div className="mt-3 grid grid-cols-3 gap-2">
      {(Object.keys(opcoes) as T[]).map((o) => (
        <label key={o} className="grid h-12 cursor-pointer place-items-center rounded-full border-2 border-linha font-semibold has-checked:border-tinta has-checked:bg-tinta has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-tinta">
          <input type="radio" name={titulo} className="sr-only" checked={valor === o} onChange={() => aoMudar(o)} />{opcoes[o]}
        </label>
      ))}
    </div>
  </fieldset>
);

export const Regras = ({ itens }: { itens: ReactNode[] }) => (
  <Papel>
    <h2 className="titulo">Como joga</h2>
    <ol className="mt-3 grid gap-2.5">
      {itens.map((regra, i) => (
        <li key={i} className="flex gap-3 leading-snug"><span className="font-cartaz w-4 shrink-0 font-black text-acento" aria-hidden>{i + 1}</span><span>{regra}</span></li>
      ))}
    </ol>
  </Papel>
);

/** Enquanto as cartas não chegam. */
export const Espera = ({ erro, tentarDeNovo }: { erro: boolean; tentarDeNovo: () => void }) => (
  <Papel className="my-auto grid justify-items-center gap-4 text-center">
    {erro ? (
      <>
        <p role="alert">Não deu para buscar as cartas. Confira a internet.</p>
        <Button onClick={tentarDeNovo}>Tentar de novo</Button>
      </>
    ) : <Spinner size="lg" aria-label="Buscando as cartas" />}
  </Papel>
);

const ESTREITA = 60, LARGA = 150; // font-stretch, em %

/** Escreve no maior corpo que couber na caixa: escolhe onde quebrar e estica cada linha até a largura, como em cartaz de madeira. */
export function Palavra({ children: texto, className = "" }: { children: string; className?: string }) {
  const caixa = useRef<HTMLSpanElement>(null);
  const regua = useRef<HTMLSpanElement>(null);
  const [arranjo, setArranjo] = useState({ corpo: 0, linhas: [] as { texto: string; estica: number }[] });
  useLayoutEffect(() => {
    const [c, r] = [caixa.current!, regua.current!];
    const mede = (t: string, estica: number) => {
      r.style.fontStretch = `${estica}%`;
      r.textContent = t;
      return r.offsetWidth / 100;
    };
    const ajusta = () => {
      const largura = c.clientWidth * 0.98; // folga: a largura da letra não cresce exatamente em linha reta
      const palavras = texto.split(" ");
      let melhor = { corpo: 0, maior: 0, linhas: [] as string[] };
      // Cada bit diz se há quebra depois daquela palavra: com até seis palavras são 32 arranjos.
      for (let quebras = 0; quebras < 2 ** (palavras.length - 1); quebras++) {
        const linhas = [palavras[0]];
        for (let i = 1; i < palavras.length; i++) {
          if (quebras & (1 << (i - 1))) linhas.push(palavras[i]);
          else linhas[linhas.length - 1] += ` ${palavras[i]}`;
        }
        const maior = Math.max(...linhas.map((l) => mede(l, ESTREITA)));
        const corpo = Math.min(c.clientHeight / linhas.length / 1.05, largura / maior);
        // Quando a altura é que limita, vários arranjos empatam: fica o de linhas mais parecidas.
        if (corpo > melhor.corpo || (corpo === melhor.corpo && maior < melhor.maior)) melhor = { corpo, maior, linhas };
      }
      const estica = (l: string) => {
        const [min, max] = [mede(l, ESTREITA), mede(l, LARGA)];
        return Math.min(LARGA, ESTREITA + ((largura / melhor.corpo - min) / (max - min)) * (LARGA - ESTREITA));
      };
      setArranjo({ corpo: melhor.corpo, linhas: melhor.linhas.map((l) => ({ texto: l, estica: estica(l) })) });
    };
    ajusta();
    void document.fonts.ready.then(ajusta);
    const olha = new ResizeObserver(ajusta);
    olha.observe(c);
    return () => olha.disconnect();
  }, [texto]);
  return (
    <span ref={caixa} className={`font-cartaz relative grid content-center overflow-hidden text-center leading-[1.05] font-black whitespace-nowrap uppercase ${className}`} style={{ fontSize: arranjo.corpo }}>
      <span className="sr-only">{texto}</span>
      <span ref={regua} aria-hidden className="invisible absolute text-[100px]" />
      {arranjo.linhas.map((l) => <span key={l.texto} aria-hidden style={{ fontStretch: `${l.estica}%` }}>{l.texto}</span>)}
    </span>
  );
}
