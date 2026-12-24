// Faz o salão abrir sem internet. O vite.config.ts escreve no topo a VERSAO e os ARQUIVOS de cada compilação.
const BARALHOS = ["nao-pode", "perfil", "impostor", "quem-sou-eu/esporte", "quem-sou-eu/filmes", "quem-sou-eu/pessoas", "quem-sou-eu/lugares", "quem-sou-eu/animais", "quem-sou-eu/mix"];

// Na primeira visita o celular guarda o site inteiro e um baralho de cada jogo.
addEventListener("install", (e) => {
  skipWaiting();
  const tudo = [...ARQUIVOS, ...BARALHOS.map((b) => `/api/${b}?semente=1`)];
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(tudo.map((t) => new Request(t, { cache: "reload" })))));
});
addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((nomes) => Promise.all(nomes.filter((n) => n !== VERSAO).map((n) => caches.delete(n)))).then(() => clients.claim()));
});

// A página pede o código com o cabeçalho Origin, e a cópia foi guardada sem ele: sem o ignoreVary, o cache recusaria a própria cópia.
const guardado = (pedido, ignoreSearch) => caches.match(pedido, { ignoreSearch, ignoreVary: true });

// As cartas vêm da rede. Sem ela, ou com ela lenta, valem as guardadas: o baralho em uso ou, na falta dele, outro do mesmo jogo.
const cartas = async (pedido) => {
  try {
    const r = await fetch(pedido, { signal: AbortSignal.timeout(5000) });
    if (!r.ok) throw r.status;
    const resposta = new Response(await r.blob(), r);
    (await caches.open(VERSAO)).put(pedido, resposta.clone());
    return resposta;
  } catch {
    return (await guardado(pedido, false)) ?? (await guardado(pedido, true)) ?? Response.error();
  }
};
addEventListener("fetch", (e) => {
  const { origin, pathname } = new URL(e.request.url);
  if (origin !== location.origin || e.request.method !== "GET") return;
  e.respondWith(pathname.startsWith("/api/") ? cartas(e.request) : guardado(e.request, true).then((r) => r ?? fetch(e.request)));
});
