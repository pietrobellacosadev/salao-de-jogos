import palavras from "./cartas/palavras.json" with { type: "json" };
import perfil from "./cartas/perfil.json" with { type: "json" };
import temas from "./cartas/quem-sou-eu.json" with { type: "json" };

/** Mesma semente, mesma ordem: o celular guarda só a semente e onde parou, e nenhuma carta se repete até o baralho acabar. */
function embaralha<T>(lista: readonly T[], semente: number): T[] {
  const cartas = [...lista];
  let s = semente;
  const sorteio = () => {
    // mulberry32
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
  for (let i = cartas.length - 1; i > 0; i--) {
    const j = Math.floor(sorteio() * (i + 1));
    [cartas[i], cartas[j]] = [cartas[j], cartas[i]];
  }
  return cartas;
}

/** Uma carta de cada categoria por vez: digital, pessoa, lugar, ano, digital... */
function alternadas(semente: number) {
  const grupos = Object.values(Object.groupBy(perfil, (c) => c.categoria)).map((g, i) => embaralha(g!, semente + i));
  const ordem = embaralha(grupos, semente);
  return Array.from({ length: Math.max(...ordem.map((g) => g.length)) }, (_, i) => ordem.map((g) => g[i])).flat().filter(Boolean);
}

const BARALHOS: Record<string, (semente: number) => unknown[]> = {
  "nao-pode": (s) => embaralha(palavras, s).map(({ palavra, proibidas }) => ({ palavra, proibidas })),
  impostor: (s) => embaralha(palavras, s).map(({ palavra, dicas }) => ({ palavra, dicas })),
  perfil: alternadas,
  "quem-sou-eu/mix": (s) => embaralha(Object.values(temas).flat(), s),
  ...Object.fromEntries(Object.entries(temas).map(([tema, lista]) => [`quem-sou-eu/${tema}`, (s: number) => embaralha(lista, s)])),
};

export default {
  /** GET /api/<baralho>?semente=<inteiro> devolve o baralho embaralhado por aquela semente. */
  fetch(req: Request): Response {
    const { pathname, searchParams } = new URL(req.url);
    const nome = pathname.replace(/^\/api\//, "");
    if (!Object.hasOwn(BARALHOS, nome)) return Response.json({ erro: "Baralho não encontrado." }, { status: 404 });
    const semente = Number(searchParams.get("semente") || NaN);
    if (!Number.isInteger(semente)) return Response.json({ erro: "Informe a semente, um número inteiro." }, { status: 400 });
    // A resposta de uma semente não muda: o celular guarda, e quem volta para a partida não espera de novo.
    return Response.json({ cartas: BARALHOS[nome](semente) }, { headers: { "cache-control": "public, max-age=86400" } });
  },
};
