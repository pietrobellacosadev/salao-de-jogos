import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { leitor, teto } from "../src/inclinacao.ts";
import palavras from "../worker/cartas/palavras.json" with { type: "json" };
import perfil from "../worker/cartas/perfil.json" with { type: "json" };
import temas from "../worker/cartas/quem-sou-eu.json" with { type: "json" };
import api from "../worker/index.ts";
import * as confere from "./confere.mjs";

const pede = (caminho: string) => api.fetch(new Request(`https://salao/api/${caminho}`));
const cartas = async (caminho: string) => ((await pede(caminho).json()) as { cartas: any[] }).cartas;

test("as cartas cumprem as regras", () => {
  assert.deepEqual(confere.palavras(palavras), []);
  assert.deepEqual(confere.perfil(perfil), []);
  assert.deepEqual(confere.quemSouEu(temas), []);
});

test("cada semente dá uma ordem, sempre a mesma, com todas as cartas uma vez só", async () => {
  const tamanhos = { "nao-pode": palavras.length, impostor: palavras.length, perfil: perfil.length, "quem-sou-eu/mix": Object.values(temas).flat().length, "quem-sou-eu/filmes": temas.filmes.length };
  for (const [nome, total] of Object.entries(tamanhos)) {
    const a = await cartas(`${nome}?semente=1`);
    assert.equal(new Set(a.map((c) => JSON.stringify(c))).size, total, nome);
    assert.deepEqual(await cartas(`${nome}?semente=1`), a, nome);
    assert.notDeepEqual(await cartas(`${nome}?semente=2`), a, nome);
  }
});

test("o Perfil embaralha as dicas de cada carta, sem perder nenhuma", async () => {
  const lugar: number[] = []; // onde caiu a dica mais fácil, a última do arquivo
  for (const carta of await cartas("perfil?semente=5")) {
    const { dicas } = perfil.find((c) => c.resposta === carta.resposta)!;
    assert.deepEqual(carta.dicas.toSorted(), dicas.toSorted(), carta.resposta);
    lugar.push(carta.dicas.indexOf(dicas[19]));
  }
  assert.equal(new Set(lugar).size, 20);
});

test("pedido errado não derruba a API", () => {
  for (const [caminho, status] of [["nada?semente=1", 404], ["constructor?semente=1", 404], ["perfil", 400], ["perfil?semente=", 400], ["perfil?semente=abc", 400], ["perfil?semente=1.5", 400]] as const)
    assert.equal(pede(caminho).status, status, caminho);
});

test("o celular guarda todos os baralhos para jogar sem internet", () => {
  const guardados = JSON.parse(/const BARALHOS = (\[.+?\]);/.exec(readFileSync("src/sw.js", "utf8"))![1]);
  // Um nome errado aqui faria a instalação inteira falhar, em silêncio.
  assert.deepEqual(new Set(guardados), new Set(["nao-pode", "perfil", "impostor", ...["mix", ...Object.keys(temas)].map((tema) => `quem-sou-eu/${tema}`)]));
});

test("inclinar o celular conta uma vez por gesto", () => {
  const le = (...angulos: [number, number][]) => {
    const ler = leitor();
    return angulos.map(([beta, gamma]) => ler(beta, gamma)).filter(Boolean);
  };
  // Na mão, tela para cima: ainda não é gesto. Depois testa, teto (e fica lá), testa, chão.
  assert.deepEqual(le([30, 0], [10, -40], [0, -88], [0, -60], [0, -20], [0, 0], [0, -45], [0, -85], [180, 80], [180, 30], [180, 0], [180, 88]), ["voltou", "acertou", "voltou", "pulou", "voltou"]);
  // Deitado para o outro lado dá no mesmo.
  assert.deepEqual(le([0, 88], [0, 20], [0, 88], [180, -80], [180, -20]), ["voltou", "acertou", "voltou", "pulou"]);
  // Mão tremendo em volta do limite não conta de novo.
  assert.deepEqual(le([0, -90], [0, -39], [0, -42], [0, -38], [0, -43]), ["voltou", "acertou"]);
  // Cabeça encostada no sofá, com a testa 40 graus para trás: continua contando.
  assert.deepEqual(le([0, -88], [0, -10], [0, -50], [0, -10], [0, -50], [180, 10]), ["voltou", "acertou", "voltou", "acertou", "voltou", "pulou"]);
  // Recostado desde o começo da vez: conta também.
  assert.deepEqual(le([30, 0], [0, -50], [0, -10], [0, -50], [180, 10]), ["voltou", "acertou", "voltou", "pulou"]);
  // Direita da tela para o teto, e esquerda.
  assert.ok(teto(0, -90).x > 0.99 && teto(0, 90).x < -0.99);
  // O ângulo salta de -90 para 90 quando a tela passa a olhar para o chão, e o lado de cima não pode trocar.
  assert.ok(teto(180, 85).x > 0.9);
});
