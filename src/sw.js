// Faz o salão abrir sem internet. O vite.config.ts escreve no topo a VERSAO e os ARQUIVOS de cada compilação.
const BARALHOS = ["nao-pode", "perfil", "impostor", "quem-sou-eu/esporte", "quem-sou-eu/filmes", "quem-sou-eu/pessoas", "quem-sou-eu/lugares", "quem-sou-eu/animais", "quem-sou-eu/mix"];

// Na primeira visita o celular guarda o site inteiro e um baralho de cada jogo.
addEventListener("install", (e) => {
  skipWaiting();
  const tudo = [...ARQUIVOS, ...BARALHOS.map((b) => `/api/${b}?semente=1`)];
  e.waitUntil(caches.open(VERSAO).then(async (c) => {
    await c.addAll(tudo.map((t) => new Request(t, { cache: "reload" })));
    // Durante uma publicação, a página pode vir da versão velha e o resto da nova, e o salão abriria em branco. Recusada aqui, a instalação se repete na próxima visita.
    const pagina = await (await c.match("/")).text();
    if (!ARQUIVOS.every((a) => !a.startsWith("/assets/index-") || pagina.includes(a))) throw new Error("versões misturadas");
  }));
});
addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((nomes) => Promise.all(nomes.filter((n) => n !== VERSAO).map((n) => caches.delete(n)))).then(() => clients.claim()));
});

// A página pede o código com o cabeçalho Origin, e a cópia foi guardada sem ele: sem o ignoreVary, o cache recusaria a própria cópia.
const guardado = (pedido, ignoreSearch) => caches.match(pedido, { ignoreSearch, ignoreVary: true });

const busca = async (pedido, modo, espera = 5000) => {
  const r = await fetch(pedido, { ...modo, signal: AbortSignal.timeout(espera) });
  if (!r.ok) throw r.status;
  return new Response(await r.blob(), r);
};
// O baralho em uso não muda, então vale o guardado, sem esperar a rede. Um baralho novo vem dela. Sem rede, ou com ela lenta, outro do mesmo jogo fica
// no lugar dele, e fica de vez: senão a carta trocaria no meio da partida quando a internet voltasse.
const cartas = async (pedido) => {
  const meu = await guardado(pedido, false);
  if (meu) return meu;
  // Na primeira visita, o baralho chegou antes deste arquivo e só o navegador tem a cópia. Lida antes de ir à rede, porque um pedido que estoura o tempo a apaga.
  // Com ela na mão, a rede tem só 1 segundo para trazer uma mais nova, com alguma carta corrigida.
  const daVisita = await busca(pedido, { cache: "only-if-cached", mode: "same-origin" }).catch(() => {});
  const resposta = await busca(pedido, { cache: "reload" }, daVisita ? 1000 : 5000).catch(() => daVisita ?? guardado(pedido, true));
  if (!resposta) return Response.error();
  (await caches.open(VERSAO)).put(pedido, resposta.clone());
  return resposta;
};
addEventListener("fetch", (e) => {
  const { origin, pathname } = new URL(e.request.url);
  if (origin !== location.origin || e.request.method !== "GET") return;
  e.respondWith(pathname.startsWith("/api/") ? cartas(e.request) : guardado(e.request, true).then((r) => r ?? fetch(e.request)));
});
