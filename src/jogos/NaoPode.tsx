import { Button } from "glisse";
import { useState } from "react";
import { Final, Intervalo, type Mesa, Nomes, usePartida } from "../equipes.tsx";
import { ligaSom, SOM, som, useBaralho } from "../ganchos.ts";
import { Acao, Espera, Icone, Minuto, Palavra, Regras, Tela } from "../pecas.tsx";

type Carta = { palavra: string; proibidas: string[] };
type Contagem = { equipe: string; acertou: number; passou: number };

export function NaoPode() {
  const mesa = usePartida("nao-pode");
  const baralho = useBaralho<Carta>("nao-pode");
  const [jogando, setJogando] = useState(false);
  const [ultima, setUltima] = useState<Contagem>();

  if (!mesa.partida)
    return (
      <Tela jogo="nao-pode" pe={<Acao onClick={() => (setUltima(undefined), mesa.comecar())}>Começar</Acao>}>
        <Nomes titulo="Equipes" padrao="Equipe" minimo={2} lista={mesa.lista} aoMudar={mesa.setLista} />
        <Regras
          itens={[
            "Quem segura o celular explica a palavra para a própria equipe, sem falar nenhuma das 5 proibidas.",
            "Não vale falar a palavra em outro idioma, no diminutivo, nem parte dela.",
            "Acertou: 1 ponto para a equipe.",
            "Passou a carta ou falou o que não podia: 1 ponto para cada equipe adversária.",
            "A vez dura 1 minuto. Tocou o alarme, acabou.",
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
      mesa={mesa} carta={baralho.carta} proxima={baralho.proxima}
      aoFim={(contagem) => {
        baralho.proxima(); // a que ficou na mesa já foi vista
        setUltima(contagem);
        setJogando(false);
        mesa.passaVez();
      }}
    />
  );
}

function Rodada({ mesa, carta, proxima, aoFim }: { mesa: Mesa; carta: Carta; proxima: () => void; aoFim: (c: Contagem) => void }) {
  const [feitas, setFeitas] = useState({ acertou: 0, passou: 0 });
  const termina = () => aoFim({ equipe: mesa.daVez.nome, ...feitas });
  const outras = mesa.equipes.filter((e) => e.id !== mesa.daVez.id);

  const joga = (como: "acertou" | "passou") => {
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
          <Minuto aoAcabar={termina} />
          <Button onClick={termina}>Parar</Button>
        </>
      }
      pe={
        <>
          <Button className="acao flex-1" onClick={() => joga("passou")}>
            <span className="grid grid-cols-1 leading-tight">Passar<small className="truncate text-[15px] font-medium">+1 {outras.length > 1 ? "para os outros" : outras[0].nome}</small></span>
          </Button>
          <Acao icon={<Icone nome="certo" />} onClick={() => joga("acertou")}>Acertou</Acao>
        </>
      }
    >
      <div key={carta.palavra} className="entra flex min-h-0 flex-1 flex-col drop-shadow-xl">
        <div className="destaca-cima flex min-h-0 flex-5 flex-col rounded-t-[28px] bg-white px-5 pt-3 pb-2">
          <p className="text-center text-cinza">Sua palavra é</p>
          <Palavra className="min-h-0 flex-1">{carta.palavra}</Palavra>
        </div>
        {/* As proibidas dividem a altura que têm, e a letra acompanha a altura e a mais comprida delas, para caber em uma linha. Com o celular deitado são blocos, e o rótulo ocupa o primeiro. */}
        <div className="destaca-baixo @container-[size] -mt-px min-h-0 flex-7 rounded-b-[28px] border-t-2 border-dashed border-linha bg-white px-5 pt-3 pb-4 largo:flex-4">
          <div style={{ "--letras": Math.max(...carta.proibidas.map((p) => p.length)) } as React.CSSProperties} className="grid size-full grid-rows-[auto_repeat(5,1fr)] gap-[1.5cqh] text-[min(1.375rem,9cqh,(100cqw-4rem)/(var(--letras)*0.7))] leading-none largo:grid-cols-3 largo:grid-rows-2 largo:gap-[4cqh] largo:text-[min(1.75rem,17cqh)]">
            <p className="titulo pb-[0.5cqh] text-center text-[min(1.25rem,10cqh)] largo:self-center largo:text-[1em]">Não pode falar</p>
            <ul className="contents">
              {carta.proibidas.map((p) => (
                <li key={p} className="flex min-h-0 items-center gap-3 rounded-xl bg-laranja/10 px-4 font-semibold"><span aria-hidden className="h-1 w-5 shrink-0 -rotate-12 rounded bg-laranja" />{p}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </Tela>
  );
}
