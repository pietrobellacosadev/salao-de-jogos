import api from "../../worker/index.ts";

/** O Cloudflare Pages chama esta função em tudo o que começa com /api/. */
export const onRequest = ({ request }: { request: Request }) => api.fetch(request);
