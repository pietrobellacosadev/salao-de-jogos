const RAD = Math.PI / 180;

/** Para que lado do celular fica o teto: `x` é a direita da tela, `z` é para fora dela. Junta os dois ângulos porque cada um, sozinho, troca de sinal com o celular em pé. */
export const teto = (beta: number, gamma: number) => ({
  x: -Math.cos(beta * RAD) * Math.sin(gamma * RAD),
  z: Math.cos(beta * RAD) * Math.cos(gamma * RAD),
});

export type Gesto = "acertou" | "pulou";

// Em graus. A folga entre os dois impede que a mão tremendo conte duas vezes.
const VIROU = 50;
const VOLTOU = 35;

/** Tela para o teto, acertou; para o chão, pulou. Vale um gesto por vez, e o próximo só depois de o celular voltar para a testa ("voltou"). */
export function leitor() {
  let naTesta = false; // na mão, antes de ir para a testa, a tela está virada para cima
  let pico = 90; // até onde foi o último gesto; no começo, o caminho da mão até a testa
  return (beta: number, gamma: number): Gesto | "voltou" | undefined => {
    const graus = Math.asin(teto(beta, gamma).z) / RAD;
    pico = Math.max(pico, Math.abs(graus));
    // Com a cabeça encostada no sofá a testa nem chega aos 35: depois de um gesto inteiro, basta voltar quase até lá.
    if (!naTesta && Math.abs(graus) < Math.max(VOLTOU, Math.min(45, pico - 25))) {
      naTesta = true;
      return "voltou";
    }
    if (naTesta && Math.abs(graus) > VIROU) {
      naTesta = false;
      pico = Math.abs(graus);
      return graus > 0 ? "acertou" : "pulou";
    }
  };
}
