import { Button } from "glisse";
import { useEffect, useEffectEvent, useState } from "react";
import { Final, Intervalo, type Mesa, Nomes, usePartida } from "../equipes.tsx";
import { ligaSom, SOM, som, useBaralho, useCronometro, usePersistido, useTelaAcesa } from "../ganchos.ts";
import { type Gesto, leitor, teto } from "../inclinacao.ts";
import { Acao, Escolha, Espera, Icone, Palavra, Papel, Regras, Tela } from "../pecas.tsx";

const TEMAS = { esporte: "Esporte", filmes: "Filmes", pessoas: "Pessoas", lugares: "Lugares", animais: "Animais", mix: "Mix" };
type Tema = keyof typeof TEMAS;
type Jogada = { palavra: string; gesto: Gesto };

/** O iPhone só entrega o sensor depois de perguntar, e só pergunta dentro de um toque. Se a pessoa negar, os botões da tela fazem o mesmo. */
const pedeSensor = async () => (window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined)?.requestPermission?.().catch(() => {});

export function QuemSouEu() {
  const mesa = usePartida("quem-sou-eu");
  const [tema, setTema] = usePersistido<Tema>("quem-sou-eu:tema", () => "mix");
  const [jogando, setJogando] = useState(false);
  const [ultima, setUltima] = useState<Jogada[]>();

  if (!mesa.partida)
    return (
      <Tela jogo="quem-sou-eu" pe={<Acao onClick={mesa.comecar}>Começar</Acao>}>
        <Nomes titulo="Equipes" padrao="Equipe" minimo={2} lista={mesa.lista} aoMudar={mesa.setLista} />
        <Regras
          itens={[
            "Uma pessoa da equipe põe o celular deitado na testa, com a tela virada para os outros.",
            "A equipe descreve e imita, sem falar a palavra. Vale 1 minuto.",
            "Acertou: vire a tela para cima. É 1 ponto para a equipe.",
            "Quer pular: vire a tela para baixo. Ninguém ganha ponto.",
            "Depois de cada uma, volte o celular para a testa. Os botões na tela fazem o mesmo.",
          ]}
        />
      </Tela>
    );
  if (mesa.partida.acabou) return <Final mesa={mesa} />;
  if (jogando)
    return (
      <Rodada
        mesa={mesa} tema={tema}
        aoFim={(jogadas) => {
          setUltima(jogadas);
          setJogando(false);
          mesa.passaVez();
        }}
      />
    );
  return (
    <Intervalo
      mesa={mesa} rotulo="Vez de" destaque={mesa.daVez.nome} aviso="Escolham o tema. Ao começar, você tem 5 segundos para pôr o celular na testa."
      resumo={
        ultima && (
          <>
            <h2 className="titulo">Última rodada: {ultima.filter((j) => j.gesto === "acertou").length} {ultima.filter((j) => j.gesto === "acertou").length === 1 ? "ponto" : "pontos"}</h2>
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {ultima.map((j) => (
                <li key={j.palavra} className={`flex items-center gap-1.5 [&>svg]:size-4.5 [&>svg]:shrink-0 ${j.gesto === "acertou" ? "font-semibold [&>svg]:text-azul" : "text-cinza"}`}>
                  <Icone nome={j.gesto === "acertou" ? "certo" : "passar"} />{j.palavra}<span className="sr-only">{j.gesto === "acertou" ? ", acertou" : ", pulou"}</span>
                </li>
              ))}
            </ul>
          </>
        )
      }
      botao="Pôr na testa"
      aoComecar={async () => {
        ligaSom();
        await pedeSensor(); // a contagem só começa depois da resposta
        setJogando(true);
      }}
    >
      <Papel><Escolha titulo="Tema" opcoes={TEMAS} valor={tema} aoMudar={setTema} /></Papel>
    </Intervalo>
  );
}

function Rodada({ mesa, tema, aoFim }: { mesa: Mesa; tema: Tema; aoFim: (jogadas: Jogada[]) => void }) {
  useTelaAcesa();
  const baralho = useBaralho<string>(`quem-sou-eu/${tema}`);
  const [valendo, setValendo] = useState(false);
  const [jogadas, setJogadas] = useState<Jogada[]>([]);
  const [gesto, setGesto] = useState<Gesto>(); // o da palavra que acabou de sair, até a próxima aparecer
  const [lado, setLado] = useState(1);
  const pronto = baralho.carta !== undefined;
  const contagem = useCronometro(pronto && !valendo ? 5 : null, () => (som(SOM.acertou), setValendo(true)));
  const restante = useCronometro(valendo ? 60 : null, () => {
    som(SOM.tempo);
    if (!gesto) baralho.proxima(); // a que ficou na tela já foi vista
    aoFim(jogadas);
  });

  const registra = (g: Gesto) => {
    if (gesto || !valendo) return false;
    setGesto(g);
    setJogadas([...jogadas, { palavra: baralho.carta!, gesto: g }]);
    if (g === "acertou") mesa.soma(mesa.daVez.id, 1);
    som(SOM[g]);
    baralho.proxima();
    return true;
  };
  const peloBotao = (g: Gesto) => registra(g) && setTimeout(() => setGesto(undefined), 700);

  const aoInclinar = useEffectEvent((leitura: Gesto | "voltou") => (leitura === "voltou" ? setGesto(undefined) : registra(leitura)));
  useEffect(() => {
    const ler = leitor();
    const ouve = ({ beta, gamma }: DeviceOrientationEvent) => {
      if (beta === null || gamma === null) return; // computador sem sensor
      const { x } = teto(beta, gamma);
      if (Math.abs(x) > 0.5) setLado(Math.sign(x));
      const leitura = ler(beta, gamma);
      if (leitura) aoInclinar(leitura);
    };
    addEventListener("deviceorientation", ouve);
    return () => removeEventListener("deviceorientation", ouve);
  }, []);

  if (!pronto) return <Tela jogo="quem-sou-eu"><Espera {...baralho} /></Tela>;
  const cor = gesto === "acertou" ? "bg-azul text-white" : gesto === "pulou" ? "bg-laranja text-white" : "bg-white";
  return (
    <div className={`fixed inset-0 overflow-hidden ${cor}`} data-glisse-refraction="off">
      <div className="testa flex flex-col" style={{ "--lado": lado } as React.CSSProperties}>
        {valendo ? (
          <>
            <p role="timer" className={`font-cartaz text-center text-[9vmin] leading-none font-black tabular-nums ${!gesto && restante <= 10 ? "text-laranja" : ""}`}>{restante}</p>
            <Palavra className="min-h-0 flex-1">{gesto === "acertou" ? "Acertou!" : gesto === "pulou" ? "Pulou" : baralho.carta!}</Palavra>
            <div className="flex justify-center gap-4">
              <Button onClick={() => peloBotao("pulou")}>Pular</Button>
              <Button onClick={() => peloBotao("acertou")}>Acertou</Button>
            </div>
          </>
        ) : (
          <>
            <p className="text-center text-[7vmin] font-bold">Celular deitado na testa, tela para a equipe</p>
            <Palavra className="min-h-0 flex-1 text-azul">{String(contagem)}</Palavra>
          </>
        )}
      </div>
    </div>
  );
}
