import { Button, Glass, Sheet } from "glisse";
import { useLayoutEffect, useRef, useState } from "react";
import { Final, Intervalo, Nomes, usePartida } from "../equipes.tsx";
import { ligaSom, useBaralho, usePersistido } from "../ganchos.ts";
import { Acao, Espera, Icone, Minuto, Palavra, Passos, Regras, Tela } from "../pecas.tsx";

const CATEGORIAS = { digital: "Digital", pessoa: "Pessoa", lugar: "Lugar", ano: "Ano" };
const TOTAL = 20; // pontos da carta, um por dica: os das usadas são de quem leu, os das que sobraram são de quem acertou
type Carta = { categoria: keyof typeof CATEGORIAS; resposta: string; dicas: string[] };
type Fechada = { leu: string; acertou?: string; dadas: number; desfaz: () => void };

export function Perfil() {
  const mesa = usePartida("perfil");
  const baralho = useBaralho<Carta>("perfil");
  const [usadas, setUsadas] = usePersistido<number[]>("perfil:usadas", () => []);
  const [aberta, setAberta] = useState(false);
  const [perguntando, setPerguntando] = useState(false);
  const [dadas, setDadas] = useState(0); // dicas que entram na conta: as marcadas, ou o que a turma corrigir ao fechar a carta
  const [ultima, setUltima] = useState<Fechada>();
  const { carta } = baralho;

  if (!mesa.partida)
    return (
      <Tela
        jogo="perfil"
        pe={
          <Acao
            onClick={() => {
              if (usadas.length) (setUsadas([]), baralho.proxima()); // a carta largada pela metade na partida anterior
              setUltima(undefined);
              mesa.comecar();
            }}
          >Começar</Acao>
        }
      >
        <Nomes titulo="Equipes" padrao="Equipe" minimo={2} lista={mesa.lista} aoMudar={mesa.setLista} />
        <Regras
          itens={[
            "Uma equipe lê a carta e as outras adivinham. Só quem lê olha a tela.",
            "As dicas vão da mais difícil para a mais fácil. Leia a que está grande e toque nela: a equipe da vez tem 1 minuto para o palpite.",
            "Para reler uma dica, ou escolher outra pelo número, toque nela: a letra aumenta.",
            "Errou, ou tocou o alarme: leia mais uma dica, agora para a equipe seguinte.",
            "A carta vale 20 pontos: 1 por dica usada para quem leu, 1 por dica que sobrou para quem acertou.",
            "Quem acertou lê a próxima carta. Se ninguém acertar, lê a equipe seguinte.",
          ]}
        />
      </Tela>
    );
  if (mesa.partida.acabou) return <Final mesa={mesa} />;
  if (!carta) return <Tela jogo="perfil"><Espera {...baralho} /></Tela>;

  const leitora = mesa.daVez;
  // As outras, na ordem, a partir da seguinte. Cada dica lida passa o palpite adiante.
  const adivinham = mesa.equipes.slice(1).map((_, i) => mesa.equipes[(mesa.vez + 1 + i) % mesa.equipes.length]);
  const palpite = adivinham[Math.max(0, usadas.length - 1) % adivinham.length];
  if (!aberta)
    return (
      <Intervalo
        mesa={mesa} rotulo="Quem lê a carta é" destaque={leitora.nome} aviso={<>Categoria: <strong>{CATEGORIAS[carta.categoria]}</strong>. O palpite é de <strong>{palpite.nome}</strong>.</>}
        resumo={
          ultima && (
            <div className="flex items-center gap-3">
              <p className="min-w-0 flex-1">{ultima.acertou ? <><strong>{ultima.acertou}</strong> acertou: +{TOTAL - ultima.dadas}</> : "Ninguém acertou"}. <strong>{ultima.leu}</strong> leu: +{ultima.dadas}.</p>
              <Button onClick={ultima.desfaz}>Desfazer</Button>
            </div>
          )
        }
        botao={usadas.length ? "Voltar à carta" : "Abrir a carta"} aoComecar={() => (ligaSom(), setAberta(true))}
      />
    );

  const fecha = (certa?: (typeof adivinham)[number]) => {
    if (certa) mesa.soma(certa.id, TOTAL - dadas);
    mesa.soma(leitora.id, dadas);
    setUltima({
      leu: leitora.nome, acertou: certa?.nome, dadas,
      desfaz: () => {
        mesa.volta(mesa.partida!);
        setUsadas(usadas);
        baralho.anterior();
        setUltima(undefined);
        setAberta(true);
      },
    });
    setPerguntando(false);
    setAberta(false);
    setUsadas([]);
    baralho.proxima();
    mesa.passaVez(certa?.id);
  };
  return (
    <Tela
      jogo="perfil" fixa
      topo={
        <>
          <Minuto key={usadas.length} parado={!usadas.length || perguntando} />
          <Glass variant="regular" className="font-cartaz text-lg font-black" style={{ borderRadius: 24, padding: "10px 20px" }}>Vale {TOTAL - Math.max(1, usadas.length)}</Glass>
        </>
      }
      pe={<Acao icon={<Icone nome="passar" />} onClick={() => (setDadas(usadas.length), setPerguntando(true))}>Próxima carta</Acao>}
    >
      <section className="flex min-h-0 max-sm:-mx-2 flex-1 flex-col overflow-hidden rounded-[28px] bg-white shadow-papel">
        <header className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 border-b-2 border-dashed border-linha px-4 pt-2 pb-1 text-[15px] leading-tight largo:grid-cols-[1fr_2fr_1fr] largo:items-center">
          <p aria-live="polite">{CATEGORIAS[carta.categoria]}, <strong>{usadas.length}</strong> de {TOTAL} dicas</p>
          <p aria-live="polite" className="truncate text-right largo:order-last">Vez de <strong>{palpite.nome}</strong></p>
          <Palavra className="col-span-2 h-[clamp(2.5rem,7dvh,5rem)] largo:col-span-1">{carta.resposta}</Palavra>
        </header>
        <Dicas dicas={carta.dicas} usadas={usadas} aoMarcar={(i) => setUsadas((u) => (u.includes(i) ? u.filter((x) => x !== i) : [...u, i]))} />
      </section>
      <Sheet open={perguntando} onOpenChange={setPerguntando} title="Quem acertou?">
        {/* no-drag: senão um toque que escorrega 3 px arrasta a folha em vez de valer no botão */}
        <div data-glisse-refraction="off" data-lg-no-drag className="grid grid-cols-1 gap-3">
          <div className="mb-1 flex items-center gap-4">
            <p className="min-w-0 flex-1 leading-tight">Dicas usadas<small className="block truncate text-[15px] text-cinza">+{dadas} para {leitora.nome}</small></p>
            <strong className="font-cartaz text-3xl font-black tabular-nums">{dadas}</strong>
            <Passos titulo="Dicas usadas" min={0} max={TOTAL} valor={dadas} aoMudar={setDadas} />
          </div>
          <div className="grid grid-cols-1 gap-3 largo:grid-cols-2">
            {adivinham.map((e) => <Acao key={e.id} onClick={() => fecha(e)}><span className="truncate">{e.nome}</span> +{TOTAL - dadas}</Acao>)}
          </div>
          <div className="flex gap-3">
            <Button className="acao flex-1" onClick={() => setPerguntando(false)}>Voltar</Button>
            <Button className="acao flex-1" onClick={() => fecha()}>Ninguém</Button>
          </div>
        </div>
      </Sheet>
    </Tela>
  );
}

/** As 20 dicas inteiras na tela, sem rolar, na maior letra que couber. Uma fica grande: a próxima, ou a que a pessoa tocou. Só ela marca, porque nas pequenas é fácil errar a linha. */
function Dicas({ dicas, usadas, aoMarcar }: { dicas: string[]; usadas: number[]; aoMarcar: (i: number) => void }) {
  const lista = useRef<HTMLOListElement>(null);
  const [tocada, setTocada] = useState<number>();
  const grande = tocada ?? dicas.findIndex((_, i) => !usadas.includes(i));
  useLayoutEffect(() => {
    const ol = lista.current!;
    const ajusta = () => {
      let [cabe, estoura] = [6, 24];
      while (estoura - cabe > 0.2) {
        const letra = (cabe + estoura) / 2;
        ol.style.fontSize = `${letra}px`;
        if (ol.scrollHeight > ol.clientHeight) estoura = letra;
        else cabe = letra;
      }
      ol.style.fontSize = `${cabe}px`;
    };
    ajusta();
    const olha = new ResizeObserver(ajusta);
    olha.observe(ol);
    return () => olha.disconnect();
  }, [dicas, grande]);
  return (
    <ol ref={lista} className="flex min-h-0 flex-1 flex-col justify-between overflow-y-auto p-1.5 leading-[1.15] [scrollbar-width:none] largo:grid largo:grid-flow-col largo:grid-cols-2 largo:grid-rows-[repeat(11,auto)] largo:content-between largo:gap-x-4 largo:px-3">
      {dicas.map((dica, i) => (
        <li key={i} className={`flex items-center rounded-xl ${i === grande ? "bg-azul/12 text-[max(1rem,1.3em)] font-semibold largo:col-span-full largo:row-start-1" : usadas.includes(i) ? "text-cinza" : ""}`}>
          <button
            type="button" aria-current={i === grande} className={`flex flex-1 items-center gap-[0.5em] rounded-xl px-1.5 text-left ${i === grande ? "py-[0.3em]" : "py-[0.1em]"}`}
            onClick={() => {
              setTocada(i === grande ? undefined : i);
              if (i === grande && !usadas.includes(i)) aoMarcar(i);
            }}
          >
            <span className={`font-cartaz grid shrink-0 place-items-center text-[0.85em] font-extrabold ${i === grande ? "size-[2em] rounded-full bg-azul text-white" : "w-[1.7em] text-azul"} [&>svg]:size-[1.2em]`}>{usadas.includes(i) ? <Icone nome="certo" /> : i + 1}</span>
            <span>{usadas.includes(i) && <span className="sr-only">Lida: </span>}{dica}</span>
          </button>
          {i === tocada && usadas.includes(i) && <button type="button" className="p-2 text-[15px] font-normal underline" onClick={() => (setTocada(undefined), aoMarcar(i))}>Desmarcar</button>}
        </li>
      ))}
    </ol>
  );
}
