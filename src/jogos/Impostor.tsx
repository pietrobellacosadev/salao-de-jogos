import { Button, Input, Switch } from "glisse";
import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { comNome, type Nome, Nomes, novoNome } from "../equipes.tsx";
import { ligaSom, useBaralho, usePersistido } from "../ganchos.ts";
import { Acao, Escolha, Espera, Icone, Minuto, Palavra, Papel, Passos, Regras, Tela } from "../pecas.tsx";

type Carta = { palavra: string; dicas: string[] };
type Minha = Carta & { vezes: number }; // quantas rodadas já usaram esta palavra
const FONTES = { misturar: "Todas", minhas: "Minhas", sorteio: "Do jogo" };
type Fonte = keyof typeof FONTES;
type Rodada = { palavra: string; dica?: string; impostores: string[]; vez: number; revelada?: boolean };

export function Impostor() {
  const baralho = useBaralho<Carta>("impostor");
  const [lista, setLista] = usePersistido<Nome[]>("impostor:pessoas", () => [novoNome(), novoNome(), novoNome()]);
  const [ajustes, setAjustes] = usePersistido("impostor:ajustes", () => ({ impostores: 1, comDica: true, fonte: "misturar" as Fonte }));
  const [minhas, setMinhas] = usePersistido<Minha[]>("impostor:palavras", () => []);
  const [rodada, setRodada] = usePersistido<Rodada | null>("impostor:rodada", () => null);
  const pessoas = comNome(lista, "Pessoa");
  const maximo = pessoas.length - 2; // pelo menos duas pessoas dividem a palavra
  const impostores = Math.min(ajustes.impostores, maximo);
  const comMinhas = minhas.length > 0 && ajustes.fonte !== "sorteio";
  const pronto = !!baralho.carta || comMinhas; // sem internet, dá para jogar com as próprias

  const sorteia = () => {
    const usaMinha = comMinhas && (!baralho.carta || ajustes.fonte === "minhas" || Math.random() < 0.5);
    let carta: Carta;
    if (usaMinha) {
      const menos = Math.min(...minhas.map((m) => m.vezes));
      const daVez = minhas.filter((m) => m.vezes === menos);
      const minha = daVez[Math.floor(Math.random() * daVez.length)];
      setMinhas(minhas.map((m) => (m === minha ? { ...m, vezes: m.vezes + 1 } : m)));
      carta = minha;
    } else {
      carta = baralho.carta!;
      baralho.proxima();
    }
    const naSorte = pessoas.map((p) => ({ id: p.id, ordem: Math.random() })).sort((a, b) => a.ordem - b.ordem);
    setRodada({
      palavra: carta.palavra,
      dica: ajustes.comDica ? carta.dicas[Math.floor(Math.random() * carta.dicas.length)] : undefined,
      impostores: naSorte.slice(0, impostores).map((p) => p.id),
      vez: 0,
    });
  };

  if (!rodada)
    return (
      <Tela jogo="impostor" pe={<Acao disabled={!pronto} onClick={sorteia}>Distribuir cartas</Acao>}>
        <div className="grid gap-4">
          {baralho.erro && !baralho.carta && <Espera {...baralho} />}
          <Nomes titulo="Quem joga, na ordem" padrao="Pessoa" minimo={3} lista={lista} aoMudar={setLista} />
          <Papel className="grid gap-4">
            <div className="flex items-center gap-4">
              <span className="flex-1">Impostores</span>
              <strong className="font-cartaz text-2xl font-black">{impostores}</strong>
              <Passos titulo="Impostores" min={1} max={maximo} valor={impostores} aoMudar={(n) => setAjustes((a) => ({ ...a, impostores: n }))} />
            </div>
            <p className="-mt-3 text-cinza">Até {maximo} com {pessoas.length} pessoas.</p>
            <label className="flex items-center justify-between gap-4">Dar uma dica ao impostor <Switch checked={ajustes.comDica} onCheckedChange={(comDica) => setAjustes((a) => ({ ...a, comDica }))} /></label>
          </Papel>
        </div>
        <div className="grid gap-4">
          <MinhasPalavras minhas={minhas} aoMudar={setMinhas} fonte={ajustes.fonte} aoMudarFonte={(fonte) => setAjustes((a) => ({ ...a, fonte }))} />
          <Regras
            itens={[
              "O celular passa de mão em mão. Cada pessoa segura o botão para ver a própria carta.",
              "Todos recebem a mesma palavra, menos o impostor.",
              "Na ordem, cada um fala uma palavra ligada à secreta, sem entregar demais.",
              "Depois, 1 minuto de conversa. Tocou o alarme: votem em quem é o impostor e toquem em Revelar.",
            ]}
          />
        </div>
      </Tela>
    );

  const muda = (r: Partial<Rodada>) => setRodada({ ...rodada, ...r });
  const cancelar = <Button onClick={() => setRodada(null)}>Cancelar</Button>;
  const pessoa = pessoas[rodada.vez];
  if (pessoa)
    return <CartaSecreta key={pessoa.id} nome={pessoa.nome} seguinte={pessoas[rodada.vez + 1]?.nome} impostor={rodada.impostores.includes(pessoa.id)} rodada={rodada} topo={cancelar} aoPassar={() => muda({ vez: rodada.vez + 1 })} />;

  const culpados = pessoas.filter((p) => rodada.impostores.includes(p.id));
  if (rodada.revelada)
    return (
      <Tela jogo="impostor" fixa pe={<><Button className="acao" onClick={() => setRodada(null)}>Mudar</Button><Acao disabled={!pronto} onClick={sorteia}>Nova rodada</Acao></>}>
        <Papel className="flex min-h-0 flex-1 flex-col justify-center text-center largo:h-full">
          <p className="text-xl">{culpados.length > 1 ? "Os impostores eram" : "O impostor era"}</p>
          {culpados.map((p) => <Palavra key={p.id} className="mt-1 max-h-52 min-h-0 flex-1 text-laranja">{p.nome}</Palavra>)}
        </Papel>
        <Papel className="flex min-h-0 flex-1 flex-col justify-center text-center largo:h-full">
          <p className="text-xl">A palavra era</p>
          <Palavra className="mt-1 max-h-52 min-h-0 flex-1">{rodada.palavra}</Palavra>
        </Papel>
      </Tela>
    );
  return <Conversa pessoas={pessoas} impostores={culpados.length} cancelar={cancelar} aoRevelar={() => muda({ revelada: true })} />;
}

/** Todos já viram a carta. O minuto só corre quando a turma manda, depois que cada um falou a sua palavra. */
function Conversa({ pessoas, impostores, cancelar, aoRevelar }: { pessoas: Nome[]; impostores: number; cancelar: ReactNode; aoRevelar: () => void }) {
  const [fase, setFase] = useState<"palavras" | "conversa" | "voto">("palavras");
  return (
    <Tela
      jogo="impostor" topo={<><Minuto parado={fase === "palavras"} aoAcabar={() => setFase("voto")} />{cancelar}</>}
      pe={fase === "palavras" ? <Acao onClick={() => (ligaSom(), setFase("conversa"))}>Começar a conversa</Acao> : <Acao icon={<Icone nome="olho" />} onClick={aoRevelar}>Revelar</Acao>}
    >
      <Papel className="flex min-h-0 flex-1 flex-col justify-center text-center largo:h-full">
        <h2 aria-live="polite" className="flex min-h-24 flex-1 max-h-64"><Palavra className="flex-1">{{ palavras: "Falem na ordem", conversa: impostores > 1 ? "Quem são os impostores?" : "Quem é o impostor?", voto: "Votem agora!" }[fase]}</Palavra></h2>
        <p className="mt-3 text-balance text-cinza">{impostores > 1 ? `Há ${impostores} impostores na roda.` : "Há 1 impostor na roda."}{fase === "palavras" && " Cada um fala uma palavra. Depois, 1 minuto de conversa."}</p>
      </Papel>
      <Papel className="largo:my-auto">
        <ol className="grid grid-cols-1 gap-1">
          {pessoas.map((p, i) => <li key={p.id} className="flex items-baseline gap-3 text-xl"><span className="font-cartaz w-7 text-right font-black text-acento">{i + 1}</span><span className="min-w-0 truncate">{p.nome}</span></li>)}
        </ol>
      </Papel>
    </Tela>
  );
}

/** A carta só aparece com o dedo no botão. A do impostor é igual às outras de longe: mesma cor e mesmo arranjo, para ninguém descobrir de relance. */
function CartaSecreta({ nome, seguinte, impostor, rodada, topo, aoPassar }: { nome: string; seguinte?: string; impostor: boolean; rodada: Rodada; topo: ReactNode; aoPassar: () => void }) {
  const [vendo, setVendo] = useState(false);
  const [viu, setViu] = useState(false);
  const guardada = viu && !vendo;
  const mostra = () => (setVendo(true), setViu(true));
  useEffect(() => {
    if (!vendo) return;
    const esconde = () => setVendo(false);
    const eventos = ["pointerup", "pointercancel", "keyup", "blur"];
    for (const e of eventos) addEventListener(e, esconde);
    return () => eventos.forEach((e) => removeEventListener(e, esconde));
  }, [vendo]);
  return (
    <Tela
      jogo="impostor" fixa topo={topo}
      pe={
        <>
          <Button
            variant={guardada ? "glass" : "filled"} icon={<Icone nome="olho" />} className="acao flex-1 touch-none!" onContextMenu={(e) => e.preventDefault()}
            onTouchEnd={(e) => e.preventDefault()} // senão, no Android, um toque curto acionaria também o "Já vi" que nasce embaixo do dedo
            onPointerDown={mostra} onKeyDown={(e) => [" ", "Enter"].includes(e.key) && mostra()}
          >{vendo ? "Solte para esconder" : viu ? "Ver de novo" : "Segure para ver"}</Button>
          {guardada && (
            <Acao onClick={aoPassar}>
              <span className="grid grid-cols-1 leading-tight">Já vi<small className="truncate text-[15px] font-medium">{seguinte ? `passar para ${seguinte}` : "todos viram"}</small></span>
            </Acao>
          )}
        </>
      }
    >
      <div className="text-center text-white largo:my-auto">
        {/* O nome da próxima pessoa só aparece grande depois do "Já vi": antes dele, "Ver de novo" ainda mostra a carta desta. */}
        <p className="text-xl font-bold">{viu ? "Guarde segredo," : "Este celular agora é de"}</p>
        <Palavra className="mt-1 h-20 largo:h-[35dvh]">{nome}</Palavra>
      </div>
      <Papel className="flex min-h-0 flex-1 flex-col justify-center text-center select-none" aria-live="polite">
        {vendo ? (
          <>
            <p>{impostor ? "Você é o" : "A palavra é"}</p>
            <Palavra className="my-2 max-h-64 min-h-0 flex-1">{impostor ? "Impostor" : rodada.palavra}</Palavra>
            <p className="min-h-[3lh]">{!impostor ? "Não deixe o impostor perceber qual é." : rodada.dica ? <>Sua dica: <strong>{rodada.dica}</strong></> : "Sem dica nesta rodada. Finja que sabe."}</p>
          </>
        ) : <img src="/capas/verso.svg" alt="Carta virada para baixo" className="pointer-events-none size-full min-h-0 rounded-2xl object-cover" />}
      </Papel>
    </Tela>
  );
}

function MinhasPalavras({ minhas, aoMudar, fonte, aoMudarFonte }: { minhas: Minha[]; aoMudar: (m: Minha[]) => void; fonte: Fonte; aoMudarFonte: (f: Fonte) => void }) {
  const [palavra, setPalavra] = useState("");
  const [dicas, setDicas] = useState("");
  const salva = (e: FormEvent) => {
    e.preventDefault();
    const nova = { palavra: palavra.trim(), dicas: dicas.split(",").map((d) => d.trim()).filter(Boolean), vezes: 0 };
    if (!nova.palavra) return;
    // Escrever de novo uma palavra troca as dicas dela.
    aoMudar([nova, ...minhas.filter((m) => m.palavra.toLowerCase() !== nova.palavra.toLowerCase())]);
    setPalavra("");
    setDicas("");
  };
  return (
    <Papel>
      <h2 className="titulo">Minhas palavras</h2>
      <form onSubmit={salva} className="mt-3 grid grid-cols-1 gap-2">
        <Input className="w-full!" aria-label="Palavra" placeholder="Palavra" maxLength={30} value={palavra} onValueChange={setPalavra} autoComplete="off" />
        <Input className="w-full!" aria-label="Dicas para o impostor, separadas por vírgula" placeholder="Dicas, separadas por vírgula" value={dicas} onValueChange={setDicas} autoComplete="off" />
        <Button type="submit" icon={<Icone nome="mais" />} disabled={!palavra.trim()}>Adicionar palavra</Button>
      </form>
      {minhas.length > 0 && (
        <>
          <ul className="mt-4 grid grid-cols-1 gap-1">
            {minhas.map((m) => (
              <li key={m.palavra} className="flex items-center gap-3">
                <span className="min-w-0 flex-1 leading-snug"><strong>{m.palavra}</strong> <span className="text-cinza">{m.dicas.join(", ") || "sem dica"}</span></span>
                <button type="button" aria-label={`Apagar ${m.palavra}`} onClick={() => aoMudar(minhas.filter((x) => x !== m))} className="grid size-11 shrink-0 place-items-center rounded-full text-cinza [&>svg]:size-5"><Icone nome="tirar" /></button>
              </li>
            ))}
          </ul>
          <div className="mt-5"><Escolha titulo="Jogar com" opcoes={FONTES} valor={fonte} aoMudar={aoMudarFonte} /></div>
        </>
      )}
    </Papel>
  );
}
