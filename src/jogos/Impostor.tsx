import { Button, Input, Switch } from "glisse";
import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { comNome, type Nome, Nomes, novoNome } from "../equipes.tsx";
import { useBaralho, usePersistido } from "../ganchos.ts";
import { Acao, Escolha, Espera, Icone, Palavra, Papel, Passos, Regras, Tela } from "../pecas.tsx";

type Carta = { palavra: string; dicas: string[] };
type Minha = Carta & { saiu?: number }; // quando foi a última rodada com esta palavra
const FONTES = { misturar: "Todas", minhas: "Minhas", sorteio: "Do jogo" };
type Fonte = keyof typeof FONTES;
type Rodada = { palavra: string; dica?: string; impostores: string[]; comeca?: number; vez: number; revelada?: boolean };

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
    // Misturadas, cada palavra da turma sai uma vez por festa: quando ela volta, todos já desconfiam da resposta.
    const novas = minhas.filter((m) => Date.now() - (m.saiu ?? 0) > 12 * 3600e3);
    const usaMinha = comMinhas && (!baralho.carta || ajustes.fonte === "minhas" || (novas.length > 0 && Math.random() < 0.5));
    let carta: Carta;
    if (usaMinha) {
      // Já saíram todas: vale a metade que saiu há mais tempo. A mesma não vem em seguida, e a ordem muda a cada volta.
      const daVez = novas.length ? novas : [...minhas].sort((a, b) => a.saiu! - b.saiu!).slice(0, Math.ceil(minhas.length / 2));
      carta = daVez[Math.floor(Math.random() * daVez.length)];
    } else {
      carta = baralho.carta!;
      baralho.proxima();
    }
    const naSorte = pessoas.map((p) => ({ id: p.id, ordem: Math.random() })).sort((a, b) => a.ordem - b.ordem);
    setRodada({
      palavra: carta.palavra,
      dica: ajustes.comDica ? carta.dicas[Math.floor(Math.random() * carta.dicas.length)] : undefined,
      impostores: naSorte.slice(0, impostores).map((p) => p.id),
      comeca: Math.floor(Math.random() * pessoas.length),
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
              "O celular passa de mão em mão. Cada pessoa segura o dedo na carta para ver a palavra e passa adiante.",
              "Todos recebem a mesma palavra, menos o impostor.",
              "O salão sorteia quem começa. Na ordem, cada um fala uma palavra ligada à secreta, sem entregar demais.",
              "Conversem, votem em quem é o impostor e toquem em Revelar.",
            ]}
          />
        </div>
      </Tela>
    );

  const muda = (r: Partial<Rodada>) => setRodada({ ...rodada, ...r });
  const cancelar = <Button onClick={() => setRodada(null)}>Cancelar</Button>;
  // Só conta como usada quando alguém vê a carta: antes disso a rodada ainda pode ser cancelada.
  const saiu = () => setMinhas(minhas.map((m) => (m.palavra === rodada.palavra ? { ...m, saiu: Date.now() } : m)));
  const pessoa = pessoas[rodada.vez];
  if (pessoa)
    return <CartaSecreta key={pessoa.id} nome={pessoa.nome} seguinte={pessoas[rodada.vez + 1]?.nome} impostor={rodada.impostores.includes(pessoa.id)} rodada={rodada} topo={cancelar} aoVer={saiu} aoPassar={() => muda({ vez: rodada.vez + 1 })} />;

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
  return <Sorteio nomes={pessoas.map((p) => p.nome)} comeca={rodada.comeca ?? 0} impostores={culpados.length} topo={cancelar} aoRevelar={() => muda({ revelada: true })} />;
}

/** Todos já viram a carta: a roda de nomes gira, vai perdendo força e para em quem começa a falar. */
function Sorteio({ nomes, comeca, impostores, topo, aoRevelar }: { nomes: string[]; comeca: number; impostores: number; topo: ReactNode; aoRevelar: () => void }) {
  const [faltam, setFaltam] = useState(() => (matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 16));
  useEffect(() => {
    if (!faltam) return;
    const t = setTimeout(() => setFaltam(faltam - 1), 240 - faltam * 12);
    return () => clearTimeout(t);
  }, [faltam]);
  const roda = nomes.map((_, i) => nomes[(comeca + faltam + i) % nomes.length]);
  return (
    <Tela jogo="impostor" topo={topo} pe={<Acao disabled={faltam > 0} icon={<Icone nome="olho" />} onClick={aoRevelar}>{impostores > 1 ? "Revelar os impostores" : "Revelar o impostor"}</Acao>}>
      <Papel aria-live="polite" aria-busy={faltam > 0} className="flex flex-1 flex-col justify-center text-center largo:h-full">
        <p className="text-xl">{faltam ? "Sorteando..." : "Quem começa a falar é"}</p>
        <Palavra className={`my-1 max-h-64 min-h-24 flex-1 ${faltam ? "" : "text-laranja"}`}>{roda[0]}</Palavra>
        <p className="text-balance text-cinza">{impostores > 1 ? `Há ${impostores} impostores na roda.` : "Há 1 impostor na roda."} Na ordem, cada um fala uma palavra. Depois, votem.</p>
      </Papel>
      <Papel className="largo:my-auto">
        <ol className="grid grid-cols-1 gap-1">
          {roda.map((nome, i) => <li key={i} className="flex items-baseline gap-3 text-xl"><span className="font-cartaz w-7 text-right font-black text-acento">{i + 1}</span><span className="min-w-0 truncate">{nome}</span></li>)}
        </ol>
      </Papel>
    </Tela>
  );
}

/** A palavra só aparece com o dedo na carta. A do impostor é igual às outras de longe: mesma cor e mesmo arranjo, para ninguém descobrir de relance. */
function CartaSecreta({ nome, seguinte, impostor, rodada, topo, aoVer, aoPassar }: { nome: string; seguinte?: string; impostor: boolean; rodada: Rodada; topo: ReactNode; aoVer: () => void; aoPassar: () => void }) {
  const [vendo, setVendo] = useState(false);
  const [viu, setViu] = useState(false);
  const mostra = () => (setVendo(true), setViu(true), aoVer());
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
        <Acao disabled={!viu || vendo} onClick={aoPassar}>
          {seguinte ? <span className="grid grid-cols-1 leading-tight">Passar a carta<small className="truncate text-[15px] font-medium">para {seguinte}</small></span> : "Sortear quem começa"}
        </Acao>
      }
    >
      <div className="text-center text-white largo:my-auto">
        <p className="text-xl font-bold">{viu ? "Guarde segredo," : "Este celular agora é de"}</p>
        <Palavra className="mt-1 h-20 largo:h-[35dvh]">{nome}</Palavra>
      </div>
      <button
        type="button" aria-live="polite" aria-label={vendo ? undefined : "Segure a carta para ver"} className="flex min-h-0 flex-1 touch-none flex-col justify-center rounded-[28px] bg-white p-4 text-center shadow-papel select-none [-webkit-touch-callout:none]"
        onPointerDown={mostra} onKeyDown={(e) => [" ", "Enter"].includes(e.key) && mostra()} onContextMenu={(e) => e.preventDefault()}
      >
        {vendo ? (
          <>
            <span>{impostor ? "Você é o" : "A palavra é"}</span>
            <Palavra className="my-2 max-h-64 min-h-0 flex-1">{impostor ? "Impostor" : rodada.palavra}</Palavra>
            <span className="min-h-[3lh]">{!impostor ? "Não deixe o impostor perceber qual é." : rodada.dica ? <>Sua dica: <strong>{rodada.dica}</strong></> : "Sem dica nesta rodada. Finja que sabe."}</span>
          </>
        ) : (
          <span className="grid min-h-0 flex-1 place-items-center overflow-hidden rounded-2xl bg-[url(/capas/verso.svg)] bg-cover bg-center">
            <span className="titulo rounded-full bg-laranja px-5 py-3 whitespace-nowrap text-white ring-10 ring-azul">Segure para ver</span>
          </span>
        )}
      </button>
    </Tela>
  );
}

function MinhasPalavras({ minhas, aoMudar, fonte, aoMudarFonte }: { minhas: Minha[]; aoMudar: (m: Minha[]) => void; fonte: Fonte; aoMudarFonte: (f: Fonte) => void }) {
  const [palavra, setPalavra] = useState("");
  const [dicas, setDicas] = useState("");
  const salva = (e: FormEvent) => {
    e.preventDefault();
    const nova = { palavra: palavra.trim(), dicas: dicas.split(",").map((d) => d.trim()).filter(Boolean) };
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
        <Input
          className="w-full!" aria-label="Palavra" placeholder="Palavra" maxLength={30} value={palavra} onValueChange={setPalavra} autoComplete="off" enterKeyHint="next"
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault(); // enviaria a palavra ainda sem as dicas
            e.currentTarget.form!.querySelectorAll("input")[1].focus();
          }}
        />
        <Input className="w-full!" aria-label="Dicas para o impostor, separadas por vírgula" placeholder="Dicas, separadas por vírgula" value={dicas} onValueChange={setDicas} autoComplete="off" enterKeyHint="done" />
        <Button type="submit" icon={<Icone nome="mais" />} disabled={!palavra.trim()}>Adicionar palavra</Button>
      </form>
      {minhas.length > 0 && (
        <>
          <ul className="mt-4 grid grid-cols-1 gap-1">
            {minhas.map((m) => (
              <li key={m.palavra} className="flex items-center gap-3">
                <span className="min-w-0 flex-1 leading-snug"><strong>{m.palavra}</strong> <span className="text-cinza">{m.dicas.join(", ") || "sem dica"}</span></span>
                <button type="button" data-seguidos="" aria-label={`Apagar ${m.palavra}`} onClick={() => aoMudar(minhas.filter((x) => x !== m))} className="grid size-11 shrink-0 place-items-center rounded-full text-cinza [&>svg]:size-5"><Icone nome="tirar" /></button>
              </li>
            ))}
          </ul>
          <div className="mt-5"><Escolha titulo="Jogar com" opcoes={FONTES} valor={fonte} aoMudar={aoMudarFonte} /></div>
        </>
      )}
    </Papel>
  );
}
