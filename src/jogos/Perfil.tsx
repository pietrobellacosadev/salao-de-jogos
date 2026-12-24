import { Button, Glass, Sheet } from "glisse";
import { useState } from "react";
import { Final, Intervalo, Nomes, usePartida } from "../equipes.tsx";
import { ligaSom, useBaralho, usePersistido } from "../ganchos.ts";
import { Acao, Espera, Icone, Minuto, Palavra, Regras, Tela } from "../pecas.tsx";

const CATEGORIAS = { digital: "Digital", pessoa: "Pessoa", lugar: "Lugar", ano: "Ano" };
type Carta = { categoria: keyof typeof CATEGORIAS; resposta: string; dicas: string[] };

export function Perfil() {
  const mesa = usePartida("perfil");
  const baralho = useBaralho<Carta>("perfil");
  const [usadas, setUsadas] = usePersistido<number[]>("perfil:usadas", () => []);
  const [aberta, setAberta] = useState(false);
  const [perguntando, setPerguntando] = useState(false);
  const { carta } = baralho;

  if (!mesa.partida)
    return (
      <Tela jogo="perfil" pe={<Acao onClick={mesa.comecar}>Começar</Acao>}>
        <Nomes titulo="Equipes" padrao="Equipe" minimo={2} lista={mesa.lista} aoMudar={mesa.setLista} />
        <Regras
          itens={[
            "Uma pessoa lê a carta e não responde. Só ela olha a tela. Troquem de leitor a cada carta.",
            "As dicas vão da mais difícil para a mais fácil. Leia uma e marque: a equipe da vez tem 1 minuto para o palpite.",
            "Errou, ou tocou o alarme: a vez passa para a equipe seguinte.",
            "Acertar na primeira dica vale 20 pontos. Cada dica a mais tira 1.",
          ]}
        />
      </Tela>
    );
  if (mesa.partida.acabou) return <Final mesa={mesa} />;
  if (!carta) return <Tela jogo="perfil"><Espera {...baralho} /></Tela>;
  if (!aberta)
    return (
      <Intervalo
        mesa={mesa} rotulo="A próxima carta é" destaque={CATEGORIAS[carta.categoria]} aviso={<>Passe o celular para quem vai ler. <strong>{mesa.daVez.nome}</strong> dá o primeiro palpite.</>}
        botao="Abrir a carta" aoComecar={() => (ligaSom(), setAberta(true))}
      />
    );

  const vale = Math.min(20, 21 - usadas.length);
  // Cada dica lida passa o palpite para a equipe seguinte, a partir da que abriu a carta.
  const palpite = mesa.equipes[(mesa.vez + Math.max(0, usadas.length - 1)) % mesa.equipes.length];
  const fecha = (equipe?: string) => {
    if (equipe) mesa.soma(equipe, vale);
    setPerguntando(false);
    setAberta(false);
    setUsadas([]);
    baralho.proxima();
    mesa.passaVez();
  };
  return (
    <Tela
      jogo="perfil" fixa
      topo={
        <>
          <Minuto key={usadas.length} parado={!usadas.length || perguntando} />
          <Glass variant="regular" className="font-cartaz text-lg font-black" style={{ borderRadius: 24, padding: "10px 20px" }}>Vale {vale}</Glass>
        </>
      }
      pe={<Acao icon={<Icone nome="passar" />} onClick={() => setPerguntando(true)}>Próxima carta</Acao>}
    >
      <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[28px] bg-white shadow-papel">
        <header className="border-b-2 border-dashed border-linha px-5 pt-4 pb-3">
          <p className="text-center text-cinza">{CATEGORIAS[carta.categoria]}</p>
          <Palavra className="h-20">{carta.resposta}</Palavra>
          <p className="mt-2 flex justify-between gap-3" aria-live="polite"><span className="shrink-0"><strong>{usadas.length}</strong> de 20 dicas</span><span className="truncate">Vez de <strong>{palpite.nome}</strong></span></p>
        </header>
        <ol className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-2">
          {carta.dicas.map((dica, i) => (
            <li key={i}>
              <label className="flex cursor-pointer items-start gap-3 px-5 py-2.5 leading-snug has-checked:text-cinza has-focus-visible:bg-linha/50">
                <input type="checkbox" className="peer sr-only" checked={usadas.includes(i)} onChange={() => setUsadas((u) => (u.includes(i) ? u.filter((x) => x !== i) : [...u, i]))} />
                <span className="font-cartaz grid size-9 shrink-0 place-items-center rounded-full border-2 border-azul font-extrabold peer-checked:bg-azul peer-checked:text-white [&>svg]:size-5">{usadas.includes(i) ? <Icone nome="certo" /> : i + 1}</span>
                <span className="pt-1.5">{dica}</span>
              </label>
            </li>
          ))}
        </ol>
      </section>
      <Sheet open={perguntando} onOpenChange={setPerguntando} title="Quem acertou?">
        <p className="mb-4 text-center">A carta vale <strong>{vale}</strong> {vale === 1 ? "ponto" : "pontos"}.</p>
        <div className="grid gap-3">
          {mesa.equipes.map((e) => <Button key={e.id} variant="filled" className="acao" onClick={() => fecha(e.id)}>{e.nome}</Button>)}
          <div className="flex gap-3">
            <Button className="acao flex-1" onClick={() => setPerguntando(false)}>Voltar</Button>
            <Button className="acao flex-1" onClick={() => fecha()}>Ninguém</Button>
          </div>
        </div>
      </Sheet>
    </Tela>
  );
}
