import { Button, Glass, Switch } from "glisse";
import { useRef, useState } from "react";
import { Final, Intervalo, type Mesa, Nomes, usePartida } from "../equipes.tsx";
import { ligaSom, SOM, som, useBaralho, useCronometro, usePersistido } from "../ganchos.ts";
import { Acao, Espera, Icone, Palavra, Papel, Regras, Tela } from "../pecas.tsx";

type Carta = { palavra: string; proibidas: string[] };
type Contagem = { equipe: string; acertou: number; passou: number };

export function NaoPode() {
  const mesa = usePartida("nao-pode");
  const baralho = useBaralho<Carta>("nao-pode");
  const [cronometro, setCronometro] = usePersistido("nao-pode:cronometro", () => true);
  const [jogando, setJogando] = useState(false);
  const [ultima, setUltima] = useState<Contagem>();

  if (!mesa.partida)
    return (
      <Tela jogo="nao-pode" pe={<Acao onClick={mesa.comecar}>Começar</Acao>}>
        <Nomes titulo="Equipes" padrao="Equipe" minimo={2} lista={mesa.lista} aoMudar={mesa.setLista} />
        <Papel>
          <label className="flex items-center justify-between gap-4">Cronômetro de 1 minuto <Switch checked={cronometro} onCheckedChange={setCronometro} /></label>
        </Papel>
        <Regras
          itens={[
            "Quem segura o celular explica a palavra para a própria equipe, sem falar nenhuma das 5 proibidas.",
            "Não vale falar a palavra em outro idioma, no diminutivo, nem parte dela.",
            "Acertou: 1 ponto para a equipe.",
            "Passou a carta ou falou o que não podia: 1 ponto para o outro time.",
          ]}
        />
      </Tela>
    );
  if (mesa.partida.acabou) return <Final mesa={mesa} />;
  if (!jogando)
    return (
      <Intervalo
        mesa={mesa} rotulo="Vez de" destaque={mesa.daVez.nome} aviso="Quem vai explicar pega o celular. Os adversários ficam de olho nas proibidas."
        resumo={ultima && <>{ultima.equipe} acertou <strong>{ultima.acertou}</strong> e passou <strong>{ultima.passou}</strong>.</>}
        botao="Começar a vez" aoComecar={() => (ligaSom(), setJogando(true))}
      />
    );
  if (!baralho.carta) return <Tela jogo="nao-pode"><Espera {...baralho} /></Tela>;
  return (
    <Rodada
      mesa={mesa} carta={baralho.carta} proxima={baralho.proxima} segundos={cronometro ? 60 : null}
      aoFim={(contagem) => {
        baralho.proxima(); // a que ficou na mesa já foi vista
        setUltima(contagem);
        setJogando(false);
        mesa.passaVez();
      }}
    />
  );
}

function Rodada({ mesa, carta, proxima, segundos, aoFim }: { mesa: Mesa; carta: Carta; proxima: () => void; segundos: number | null; aoFim: (c: Contagem) => void }) {
  const [feitas, setFeitas] = useState({ acertou: 0, passou: 0 });
  const trocou = useRef(0);
  const termina = () => aoFim({ equipe: mesa.daVez.nome, ...feitas });
  const restante = useCronometro(segundos, () => (som(SOM.tempo), termina()));
  const outras = mesa.equipes.filter((e) => e.id !== mesa.daVez.id);

  const joga = (como: "acertou" | "passou") => {
    if (performance.now() - trocou.current < 400) return; // dois toques seguidos contariam duas cartas
    trocou.current = performance.now();
    som(como === "acertou" ? SOM.acertou : SOM.pulou);
    for (const e of como === "acertou" ? [mesa.daVez] : outras) mesa.soma(e.id, 1);
    setFeitas((f) => ({ ...f, [como]: f[como] + 1 }));
    proxima();
  };

  return (
    <Tela
      jogo="nao-pode" fixa
      topo={
        <>
          <Glass variant="regular" role="timer" className={`font-cartaz text-2xl font-black tabular-nums ${segundos && restante <= 10 ? "bg-white! text-laranja" : ""}`} style={{ borderRadius: 24, padding: "8px 22px" }}>
            {segundos ? `${Math.floor(restante / 60)}:${String(restante % 60).padStart(2, "0")}` : `${feitas.acertou} certas`}
          </Glass>
          <Button onClick={termina}>Parar</Button>
        </>
      }
      pe={
        <>
          <Button className="acao flex-1" onClick={() => joga("passou")}>
            <span className="grid leading-tight">Passar<small className="truncate text-[15px] font-medium">+1 {outras.length > 1 ? "para os outros" : outras[0].nome}</small></span>
          </Button>
          <Acao icon={<Icone nome="certo" />} onClick={() => joga("acertou")}>Acertou</Acao>
        </>
      }
    >
      <div key={carta.palavra} className="entra flex min-h-0 flex-1 flex-col drop-shadow-xl">
        <div className="destaca-cima flex min-h-0 flex-1 flex-col rounded-t-[28px] bg-white px-5 pt-4 pb-3">
          <p className="text-center text-cinza">Sua palavra é</p>
          <Palavra className="mt-1 min-h-0 flex-1">{carta.palavra}</Palavra>
        </div>
        <div className="destaca-baixo -mt-px rounded-b-[28px] border-t-2 border-dashed border-linha bg-white px-5 pt-4 pb-5">
          <p className="titulo text-center">Não pode falar</p>
          <ul className="mt-2.5 grid gap-1.5">
            {carta.proibidas.map((p) => (
              <li key={p} className="flex items-center gap-3 rounded-xl bg-laranja/10 px-4 py-2 text-lg font-semibold"><span aria-hidden className="h-1 w-5 shrink-0 -rotate-12 rounded bg-laranja" />{p}</li>
            ))}
          </ul>
        </div>
      </div>
    </Tela>
  );
}
