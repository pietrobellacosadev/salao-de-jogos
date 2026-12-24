import { Button, Input } from "glisse";
import { type KeyboardEvent, type PointerEvent, type ReactNode, useRef, useState } from "react";
import { usePersistido } from "./ganchos.ts";
import { Acao, Icone, type Jogo, Palavra, Papel, Passos, Tela } from "./pecas.tsx";

export type Nome = { id: string; nome: string };
export const novoNome = (): Nome => ({ id: Math.random().toString(36).slice(2), nome: "" });

/** Quem ficou sem nome aparece como "Equipe 1", "Pessoa 2"... */
export const comNome = (lista: Nome[], padrao: string) => lista.map((n, i) => ({ id: n.id, nome: n.nome.trim() || `${padrao} ${i + 1}` }));

/** Lista de nomes para preencher. A ordem muda arrastando pela alça, ou com as setas do teclado nela. */
export function Nomes({ titulo, padrao, minimo, lista, aoMudar }: { titulo: string; padrao: string; minimo: number; lista: Nome[]; aoMudar: (lista: Nome[]) => void }) {
  const [arrastado, setArrastado] = useState<string>();
  const campos = useRef<HTMLOListElement>(null);
  const nomes = comNome(lista, padrao);
  const leva = (id: string, para: number) => {
    const de = lista.findIndex((n) => n.id === id);
    if (para < 0 || para >= lista.length || para === de) return;
    aoMudar(lista.toSpliced(de, 1).toSpliced(para, 0, lista[de]));
  };
  // O gesto é seguido pela lista inteira: a linha arrastada muda de lugar na página, e ela perderia o dedo no caminho.
  const arrasta = (e: PointerEvent<HTMLOListElement>) => {
    if (!arrastado) return;
    const embaixo = [...e.currentTarget.children].findIndex((li) => e.clientY < li.getBoundingClientRect().bottom);
    leva(arrastado, embaixo < 0 ? lista.length - 1 : embaixo);
  };
  const adiciona = () => {
    aoMudar([...lista, novoNome()]);
    requestAnimationFrame(() => campos.current?.querySelector<HTMLInputElement>("li:last-child input")?.focus());
  };
  const enter = (e: KeyboardEvent, i: number) => {
    if (e.key !== "Enter") return;
    if (i === lista.length - 1) adiciona();
    else campos.current?.querySelectorAll("input")[i + 1]?.focus();
  };
  return (
    <Papel>
      <h2 className="titulo">{titulo}</h2>
      <ol ref={campos} className="mt-3 grid grid-cols-1 gap-2" onPointerMove={arrasta} onPointerUp={() => setArrastado(undefined)} onPointerCancel={() => setArrastado(undefined)}>
        {lista.map((n, i) => (
          <li key={n.id} className={`-mx-2 flex items-center gap-1 rounded-full ${arrastado === n.id ? "bg-linha" : ""}`}>
            <button
              type="button" aria-label={`Mudar a posição de ${nomes[i].nome}`} className="grid h-12 w-10 shrink-0 cursor-grab touch-none place-items-center rounded-full text-cinza [&>svg]:size-6"
              onPointerDown={(e) => {
                setArrastado(n.id);
                campos.current!.setPointerCapture(e.pointerId);
              }}
              onKeyDown={(e) => {
                const passo = { ArrowUp: -1, ArrowDown: 1 }[e.key];
                if (!passo) return;
                e.preventDefault();
                leva(n.id, i + passo);
              }}
            ><Icone nome="alca" /></button>
            <Input
              className="min-w-0 flex-1" aria-label={`${padrao} ${i + 1}`} placeholder={`${padrao} ${i + 1}`} maxLength={18} value={n.nome} enterKeyHint="next" autoComplete="off"
              onValueChange={(nome) => aoMudar(lista.map((x) => (x.id === n.id ? { ...x, nome } : x)))} onKeyDown={(e) => enter(e, i)}
            />
            <button
              type="button" aria-label={`Tirar ${nomes[i].nome}`} disabled={lista.length <= minimo} onClick={() => aoMudar(lista.filter((x) => x.id !== n.id))}
              className="grid h-12 w-10 shrink-0 place-items-center rounded-full text-cinza disabled:opacity-25 [&>svg]:size-5"
            ><Icone nome="tirar" /></button>
          </li>
        ))}
      </ol>
      <Button icon={<Icone nome="mais" />} className="mt-3 w-full" onClick={adiciona}>Adicionar {padrao.toLowerCase()}</Button>
    </Papel>
  );
}

// As duas primeiras são as cores do salão, porque quase sempre são duas equipes.
const CORES = ["#0085ce", "#ff4d20", "#06202e", "#7fc4e8", "#ffb19c", "#8a9aa3"];

type Partida = { pontos: Record<string, number>; vez: number; acabou?: boolean };

/** As equipes valem para os três jogos; os pontos e a vez são de cada um. */
export function usePartida(jogo: Jogo) {
  const [lista, setLista] = usePersistido<Nome[]>("equipes", () => [novoNome(), novoNome()]);
  const [partida, setPartida] = usePersistido<Partida | null>(`partida:${jogo}`, () => null);
  const equipes = comNome(lista, "Equipe").map((e, i) => ({ ...e, cor: CORES[i % CORES.length], pontos: partida?.pontos[e.id] ?? 0 }));
  const muda = (f: (p: Partida) => Partial<Partida>) => setPartida((p) => p && { ...p, ...f(p) });
  return {
    jogo, lista, setLista, partida, equipes,
    vez: partida?.vez ?? 0,
    daVez: equipes[(partida?.vez ?? 0) % equipes.length],
    comecar: () => setPartida({ pontos: {}, vez: 0 }),
    soma: (id: string, n: number) => muda((p) => ({ pontos: { ...p.pontos, [id]: Math.max(0, (p.pontos[id] ?? 0) + n) } })),
    passaVez: () => muda((p) => ({ vez: p.vez + 1 })),
    acaba: (acabou: boolean) => muda(() => ({ acabou })),
    zera: () => setPartida(null),
  };
}
export type Mesa = ReturnType<typeof usePartida>;

/** O placar, com os botões de corrigir: no calor da partida alguém toca no lugar errado. */
export const Placar = ({ mesa, ordenado }: { mesa: Mesa; ordenado?: boolean }) => (
  <ul className="grid grid-cols-1 gap-2.5">
    {(ordenado ? mesa.equipes.toSorted((a, b) => b.pontos - a.pontos) : mesa.equipes).map((e) => (
      <li key={e.id} className="flex items-center gap-3">
        <span className="size-4 shrink-0 rounded-full" style={{ background: e.cor }} />
        <span className="min-w-0 flex-1 truncate">{e.nome}</span>
        <strong className="font-cartaz text-2xl font-black tabular-nums">{e.pontos}</strong>
        <Passos aria-label={`Corrigir os pontos de ${e.nome}`} size="md" min={0} value={e.pontos} onValueChange={(v) => mesa.soma(e.id, v - e.pontos)} />
      </li>
    ))}
  </ul>
);

/** Entre uma vez e outra: quem joga agora (ou qual é a próxima carta), o que houve na última vez e o placar. */
export const Intervalo = ({ mesa, rotulo, destaque, aviso, resumo, botao, aoComecar, children }: {
  mesa: Mesa; rotulo: string; destaque: string; aviso: ReactNode; resumo?: ReactNode; botao: string; aoComecar: () => void; children?: ReactNode;
}) => (
  <Tela jogo={mesa.jogo} topo={<Button onClick={() => mesa.acaba(true)}>Encerrar</Button>} pe={<Acao onClick={aoComecar}>{botao}</Acao>}>
    {resumo && <Papel>{resumo}</Papel>}
    <Papel className="text-center">
      <p>{rotulo}</p>
      <Palavra className="mt-1 h-24">{destaque}</Palavra>
      <p className="mt-2 text-cinza">{aviso}</p>
    </Papel>
    {children}
    <Papel><Placar mesa={mesa} /></Papel>
  </Tela>
);

export function Final({ mesa }: { mesa: Mesa }) {
  const maior = Math.max(...mesa.equipes.map((e) => e.pontos));
  const venceram = mesa.equipes.filter((e) => e.pontos === maior);
  return (
    <Tela
      jogo={mesa.jogo}
      pe={<><Button className="acao" onClick={() => mesa.acaba(false)}>Voltar</Button><Acao onClick={mesa.zera}>Nova partida</Acao></>}
    >
      <Papel className="my-auto">
        <p className="text-center">{venceram.length > 1 ? "Empate entre" : "Venceu"}</p>
        {venceram.map((e) => <Palavra key={e.id} className="mt-1 h-28 text-acento">{e.nome}</Palavra>)}
        <div className="mt-5"><Placar mesa={mesa} ordenado /></div>
      </Papel>
    </Tela>
  );
}
