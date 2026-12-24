import { Button, type ButtonProps, Glass, Spinner } from "glisse";
import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { alarme, useCronometro } from "./ganchos.ts";

const TRACOS = {
  casa: "M3.5 9.5 10 4l6.500 5.500V16.500H12v-4.500H8v4.500H3.500z",
  mais: "M10 4v12M4 10h12",
  menos: "M4 10h12",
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
  "nao-pode": { nome: "Não Pode", frase: "Explique sem as proibidas", chao: "laranja" },
  perfil: { nome: "Perfil", frase: "20 dicas até a resposta", chao: "azul" },
  impostor: { nome: "Impostor", frase: "Alguém não sabe a palavra", chao: "azul" },
  "quem-sou-eu": { nome: "Quem Sou Eu", frase: "Celular na testa, 1 minuto", chao: "laranja" },
} as const;
export type Jogo = keyof typeof JOGOS;

let ultimoToque = 0;
let foiNoX = false;
/** Dois toques seguidos acertariam também o botão que aparece no mesmo lugar: contariam duas cartas ou duas dicas, e "Parar" viraria "Encerrar". */
addEventListener("click", (e) => {
  const alvo = (e.target as Element).closest("a, button, label");
  // No × das listas, toques seguidos tiram um nome cada. Só o "Adicionar", que sobe para o lugar da última linha, espera.
  const noX = !!alvo?.matches("[data-seguidos]");
  const seguido = e.timeStamp - ultimoToque < 400 && !(noX && foiNoX);
  if (alvo && seguido) (e.stopPropagation(), e.preventDefault());
  // Não armam a espera: o + e o − (toques seguidos são para mais de um), a carta do Impostor (quem solta já pode passar) e o botão que o Enter do teclado aciona.
  if (seguido || alvo?.matches("a, button:not([role=group] *, .touch-none, [type=submit])")) (ultimoToque = Math.max(ultimoToque, e.timeStamp), foiNoX = noX);
}, true);
/** Quem ia tocar em "Acertou" bem na hora do alarme acertaria o botão que entra no lugar, e começaria a vez da outra equipe. */
export const ignoraToques = () => void (ultimoToque = performance.now() + 400);

/** A moldura de um jogo: o fundo dele, a volta para o salão, o nome (ou o `topo` da vez) e, no pé, os botões. Na tela larga cada filho vira uma coluna. `fixa` prende tudo na altura da tela. */
export function Tela({ jogo, topo, pe, fixa, children }: { jogo: Jogo; topo?: ReactNode; pe?: ReactNode; fixa?: boolean; children: ReactNode }) {
  useLayoutEffect(() => void scrollTo(0, 0), []); // senão a tela nova abre rolada até onde a anterior estava
  return (
    <div data-chao={JOGOS[jogo].chao} className={`flex flex-col overflow-x-clip px-[max(1rem,50%-21rem)] largo:px-[max(1rem,50%-32rem,env(safe-area-inset-left),env(safe-area-inset-right))] ${fixa ? "h-dvh min-h-[480px] largo:min-h-[300px]" : "min-h-dvh"}`}>
      <meta name="theme-color" content={JOGOS[jogo].chao === "azul" ? "#0085ce" : "#ff4d20"} />{/* a barra do alto do celular, da cor do jogo */}
      <img data-glisse-backdrop="" src={`/fundos/${jogo}.svg`} alt="" className="fixed inset-x-0 top-0 -z-10 h-lvh w-full object-cover" style={{ viewTransitionName: jogo }} />
      <header className="flex items-center justify-between gap-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2">
        <Button icon={<Icone nome="casa" />} aria-label="Voltar ao salão" onClick={() => (location.hash = "/")} />
        {topo ?? <h1 className="min-w-0 flex-1 pr-15"><Palavra className="h-12 text-white">{JOGOS[jogo].nome}</Palavra></h1>}
      </header>
      <main className={`flex min-h-0 flex-1 flex-col gap-3 sm:gap-4 largo:grid largo:auto-cols-fr largo:grid-flow-col ${fixa ? "" : "largo:items-start"}`}>{children}</main>
      <footer className={`sticky bottom-0 flex gap-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] ${fixa ? "" : "before:absolute before:inset-x-[calc(50%-50vw)] before:inset-y-0 before:-z-10 before:bg-linear-to-t before:from-chao before:from-60% before:to-transparent"}`}>{pe}</footer>
    </div>
  );
}

/** O minuto da vez, com alarme no fim. `parado` segura o tempo onde ele está. */
export function Minuto({ parado, aoAcabar }: { parado?: boolean; aoAcabar?: () => void }) {
  const [de, setDe] = useState(60);
  const [antes, setAntes] = useState(parado);
  const conta = useCronometro(parado ? null : de, () => (ignoraToques(), alarme(), aoAcabar?.()));
  if (parado !== antes) (setAntes(parado), parado && setDe(conta));
  const restante = parado ? de : conta;
  return (
    <Glass variant="regular" role="timer" className={`font-cartaz text-2xl font-black tabular-nums ${restante <= 10 ? "bg-white! text-laranja" : ""}`} style={{ borderRadius: 24, padding: "8px 22px" }}>
      {Math.floor(restante / 60)}:{String(restante % 60).padStart(2, "0")}
    </Glass>
  );
}

/** O que se lê é papel; o que se toca é vidro. O vidro de dentro é fosco: o Glisse leria o fundo do jogo através do papel, e os campos ficariam cor de erro. */
export const Papel = ({ className = "", ...props }: React.HTMLAttributes<HTMLElement>) => <section data-glisse-refraction="off" className={`rounded-[28px] bg-white p-4 shadow-papel sm:p-5 ${className}`} {...props} />;

/** O botão principal da tela. */
export const Acao = ({ className = "", ...props }: ButtonProps) => <Button variant="filled" className={`acao flex-1 ${className}`} {...props} />;

/** Tirar ou somar 1. Não é o Stepper do Glisse porque ele soma assim que o dedo encosta: começar a rolar a tela em cima dele mudaria o placar. */
export const Passos = ({ titulo, min, max = Infinity, valor, aoMudar }: { titulo: string; min: number; max?: number; valor: number; aoMudar: (v: number) => void }) => (
  <div role="group" aria-label={titulo} className="flex gap-1 [--lg-control-size:44px]">
    <Button icon={<Icone nome="menos" />} aria-label="Tirar 1" disabled={valor <= min} onClick={() => aoMudar(valor - 1)} />
    <Button icon={<Icone nome="mais" />} aria-label="Somar 1" disabled={valor >= max} onClick={() => aoMudar(valor + 1)} />
  </div>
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
  <Papel className="my-auto grid justify-items-center gap-4 self-center text-center max-largo:w-full">
    {erro ? (
      <>
        <p role="alert">Não deu para buscar as cartas. Confira a internet.</p>
        <Button onClick={tentarDeNovo}>Tentar de novo</Button>
      </>
    ) : <Spinner size="lg" aria-label="Buscando as cartas" />}
  </Papel>
);

const ESTREITA = 60, LARGA = 150; // font-stretch, em %

/** Escreve no maior corpo que couber na caixa: escolhe onde quebrar e estica cada linha até a largura, como em cartaz de madeira. O respiro no alto é do acento das maiúsculas, e o `contain-size` impede que a letra, ao crescer, aumente a caixa que ela mede. */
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
      let melhor = { mancha: 0, corpo: 0, linhas: [] as string[] };
      // Cada bit diz se há quebra depois daquela palavra: com até seis palavras são 32 arranjos.
      for (let quebras = 0; quebras < 2 ** (palavras.length - 1); quebras++) {
        const linhas = [palavras[0]];
        for (let i = 1; i < palavras.length; i++) {
          if (quebras & (1 << (i - 1))) linhas.push(palavras[i]);
          else linhas[linhas.length - 1] += ` ${palavras[i]}`;
        }
        const corpo = Math.min(c.clientHeight / (linhas.length * 1.05 + 0.1), largura / Math.max(...linhas.map((l) => mede(l, ESTREITA))));
        // Conta a letra alta e também a largura que ela enche: duas linhas largas se leem melhor que uma espremida.
        const mancha = corpo ** 1.5 * linhas.reduce((soma, l) => soma + Math.min(largura, corpo * mede(l, LARGA)), 0);
        if (mancha > melhor.mancha) melhor = { mancha, corpo, linhas };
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
    <span ref={caixa} className={`font-cartaz relative grid content-center overflow-hidden contain-size text-center pt-[0.1em] leading-[1.05] font-black whitespace-nowrap uppercase ${className}`} style={{ fontSize: arranjo.corpo }}>
      <span className="sr-only">{texto}</span>
      <span ref={regua} aria-hidden className="invisible absolute text-[100px]" />
      {arranjo.linhas.map((l, i) => <span key={i} aria-hidden style={{ fontStretch: `${l.estica}%` }}>{l.texto}</span>)}
    </span>
  );
}
