// Regras que toda carta precisa cumprir. Usado por `npm test` e também direto, em um arquivo só:
//   node test/confere.mjs perfil|palavras|quem-sou-eu caminho/do/arquivo.json
import { readFileSync } from "node:fs";

const limpo = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const VAZIAS = new Set(
  ("a o as os e de da do das dos em no na nos nas um uma uns umas para por pelo pela pelos pelas com sem que se eu me meu minha meus minhas ja mais muito muita " +
    "sou fui era foi ser tenho ano anos como ao aos ou entre sobre ate quando onde the of and").split(" "),
);
const termos = (t) => (limpo(t).match(/[a-z0-9]+/g) ?? []).filter((p) => !VAZIAS.has(p));

/** A palavra, ou uma derivada dela: "parisiense" entrega "Paris", "churrasqueira" entrega "churrasco". */
const entrega = (resposta, texto) =>
  termos(texto).find((p) => termos(resposta).some((r) => p === r || (r.length >= 5 && p.startsWith(r.slice(0, Math.max(5, r.length - 2))))));

const LETRAS = /\b(come[cç]\w* (com|pel[ao]) (a letra|letra|vogal)|termin\w* (com|em) (a letra|letra|vogal)|letras no (meu )?nome|\w+ letras\b(?! d)|s[ií]labas?|rim[ao] com|anagrama|iniciais)/i;

const repetidos = (lista) => lista.filter((x, i) => lista.findIndex((y) => limpo(y) === limpo(x)) !== i);

export function perfil(cartas) {
  const erros = repetidos(cartas.map((c) => c.resposta)).map((r) => `${r}: resposta repetida`);
  for (const { resposta, dicas } of cartas) {
    const erro = (i, m) => erros.push(`${resposta}, dica ${i + 1}: ${m} -> ${dicas[i]}`);
    if (dicas?.length !== 20) {
      erros.push(`${resposta}: precisa de 20 dicas, tem ${dicas?.length}`);
      continue;
    }
    dicas.forEach((d, i) => {
      if (d.length < 15 || d.length > 130) erro(i, `tamanho ${d.length} (de 15 a 130)`);
      if (LETRAS.test(d)) erro(i, "fala de letras do nome");
      const p = entrega(resposta, d);
      if (p) erro(i, `contém "${p}", da resposta`);
      const minha = new Set(termos(d));
      for (let j = 0; j < i; j++) {
        const outra = new Set(termos(dicas[j]));
        const iguais = [...minha].filter((t) => outra.has(t)).length;
        if (iguais / Math.min(minha.size, outra.size) > 0.7 && iguais > 1) erro(i, `quase igual à dica ${j + 1}`);
      }
    });
  }
  return erros;
}

export function palavras(cartas) {
  const erros = repetidos(cartas.map((c) => c.palavra)).map((p) => `${p}: palavra repetida`);
  for (const { palavra, proibidas, dicas } of cartas) {
    if (proibidas?.length !== 5) erros.push(`${palavra}: precisa de 5 proibidas`);
    if (repetidos(proibidas ?? []).length) erros.push(`${palavra}: proibida repetida`);
    for (const p of proibidas ?? []) if (entrega(palavra, p)) erros.push(`${palavra}: a proibida "${p}" já é parte da palavra`);
    if (dicas?.length !== 2) erros.push(`${palavra}: precisa de 2 dicas para o impostor`);
    for (const d of dicas ?? []) {
      if (entrega(palavra, d)) erros.push(`${palavra}: a dica "${d}" contém a palavra`);
      if ((proibidas ?? []).some((p) => limpo(p) === limpo(d))) erros.push(`${palavra}: a dica "${d}" é uma das proibidas`);
      if (d.length > 28) erros.push(`${palavra}: dica longa demais "${d}"`);
    }
  }
  return erros;
}

export function quemSouEu(temas) {
  const todas = Object.values(temas).flat();
  const erros = repetidos(todas).map((p) => `${p}: repetida`);
  for (const [tema, lista] of Object.entries(temas)) if (lista.length < 100) erros.push(`${tema}: só ${lista.length} palavras`);
  for (const p of todas) if (p.length > 26) erros.push(`${p}: longa demais para a tela (${p.length} letras)`);
  return erros;
}

const [, comando, tipo, arquivo] = process.argv;
if (comando?.endsWith("confere.mjs") && arquivo) {
  const erros = { perfil, palavras, "quem-sou-eu": quemSouEu }[tipo](JSON.parse(readFileSync(arquivo, "utf8")));
  console.log(erros.length ? erros.join("\n") : "Tudo certo.");
  process.exitCode = erros.length ? 1 : 0;
}
