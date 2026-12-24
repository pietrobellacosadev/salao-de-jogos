import { useEffect, useEffectEvent, useLayoutEffect, useState } from "react";

/** Como useState, mas sobrevive a fechar a página: o celular a descarta quando alguém abre outro aplicativo no meio da partida. */
export function usePersistido<T>(chave: string, inicial: () => T) {
  const [valor, setValor] = useState<T>(() => {
    try {
      const salvo = localStorage.getItem(`salao:${chave}`);
      if (salvo) return JSON.parse(salvo) as T;
    } catch {} // armazenamento bloqueado ou estragado: começa do zero
    return inicial();
  });
  useEffect(() => {
    try {
      localStorage.setItem(`salao:${chave}`, JSON.stringify(valor));
    } catch {} // sem armazenamento, a partida vale só enquanto a página estiver aberta
  }, [chave, valor]);
  return [valor, setValor] as const;
}

/** As cartas da API, uma por vez. A semente e a posição ficam no aparelho: nenhuma carta volta até o baralho acabar, nem em outro dia. */
export function useBaralho<T>(nome: string) {
  const [{ semente, pos }, setMarca] = usePersistido(`baralho:${nome}`, () => ({ semente: Math.floor(Math.random() * 2 ** 31), pos: 0 }));
  const [cartas, setCartas] = useState<T[]>();
  const [erro, setErro] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    const pedido = new AbortController();
    setErro(false);
    fetch(`/api/${nome}?semente=${semente}`, { signal: pedido.signal })
      .then((r) => (r.ok ? (r.json() as Promise<{ cartas: T[] }>) : Promise.reject(r.status)))
      .then((r) => setCartas(r.cartas))
      .catch(() => pedido.signal.aborted || setErro(true));
    return () => pedido.abort();
  }, [nome, semente, tentativa]);
  return {
    carta: cartas?.[pos % cartas.length],
    erro,
    // No fim, dá a volta no mesmo baralho: cada carta só repete depois de todas as outras.
    proxima: () => setMarca((m) => ({ ...m, pos: m.pos + 1 })),
    anterior: () => setMarca((m) => ({ ...m, pos: m.pos - 1 })),
    tentarDeNovo: () => setTentativa((n) => n + 1),
  };
}

/** Segundos que faltam. Conta pelo relógio, porque o navegador atrasa os temporizadores com a tela apagada. `null` não conta. */
export function useCronometro(segundos: number | null, aoAcabar: () => void) {
  const [restante, setRestante] = useState(segundos ?? 0);
  const acabou = useEffectEvent(aoAcabar);
  // Antes de pintar: senão o "0" da contagem anterior pisca na tela ao começar.
  useLayoutEffect(() => {
    if (segundos === null) return;
    setRestante(segundos);
    let visto = segundos;
    const fim = Date.now() + segundos * 1000;
    const t = setInterval(() => {
      const falta = Math.max(0, Math.ceil((fim - Date.now()) / 1000));
      if (falta === visto) return;
      visto = falta;
      setRestante(falta);
      if (falta === 0) {
        clearInterval(t);
        acabou();
      } else if (falta <= 5) som([660]);
    }, 100);
    return () => clearInterval(t);
  }, [segundos]);
  return restante;
}

/** Sem isto a tela apaga no meio da rodada: na testa, ou enquanto a turma pensa, ninguém toca nela. */
export function useTelaAcesa(acesa: boolean) {
  useEffect(() => {
    if (!acesa) return;
    let trava: WakeLockSentinel | undefined;
    let saiu = false;
    const pede = () => {
      if (document.visibilityState !== "visible" || (trava && !trava.released)) return;
      navigator.wakeLock?.request("screen").then((t) => void (saiu ? t.release() : (trava = t)), () => {}); // bateria fraca recusa: a tela apaga como sempre
    };
    pede();
    document.addEventListener("visibilitychange", pede); // trocar de aplicativo solta a trava
    addEventListener("click", pede); // o iOS 16 só aceita o pedido logo depois de um toque
    return () => {
      saiu = true;
      document.removeEventListener("visibilitychange", pede);
      removeEventListener("click", pede);
      trava?.release();
    };
  }, [acesa]);
}

let audio: AudioContext | undefined;
/** Chame dentro do toque que começa a rodada: o iPhone só libera o som a partir de um toque. */
export function ligaSom() {
  // Com a chave do silencioso ligada, o iPhone calaria o alarme.
  const sessao = (navigator as { audioSession?: { type: string } }).audioSession;
  if (sessao) sessao.type = "playback";
  audio ??= new AudioContext();
  void audio.resume();
}
/** Toca as notas (em hertz) em sequência, com pausa onde for 0, e vibra onde o aparelho deixa. */
export function som(notas: number[], forma: OscillatorType = "sine") {
  navigator.vibrate?.(notas.map(() => 90));
  notas.forEach((hz, i) => {
    if (!audio || !hz) return;
    const quando = audio.currentTime + i * 0.13;
    const nota = audio.createOscillator();
    const volume = audio.createGain();
    nota.type = forma;
    nota.frequency.value = hz;
    volume.gain.value = 0.5;
    volume.gain.setValueAtTime(0.5, quando + 0.08);
    volume.gain.exponentialRampToValueAtTime(0.001, quando + 0.2);
    nota.connect(volume).connect(audio.destination);
    nota.start(quando);
    nota.stop(quando + 0.2);
  });
}
export const SOM = { acertou: [660, 990], pulou: [330] };
const BIPES = [1046, 1046, 1046, 1046, 0, 0];
/** Despertador, por mais de 2 segundos: precisa vencer a gritaria da turma. */
export const alarme = () => som([...BIPES, ...BIPES, ...BIPES], "square");
