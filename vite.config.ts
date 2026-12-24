import { readdirSync, readFileSync } from "node:fs";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

/** Publica o src/sw.js com a lista de tudo o que o celular guarda para abrir sem internet. */
const semInternet: Plugin = {
  name: "sem-internet",
  apply: "build",
  applyToEnvironment: (ambiente) => ambiente.name === "client",
  generateBundle(_, pacote) {
    const publicos = readdirSync("public", { recursive: true, encoding: "utf8" }).filter((f) => /\.\w+$/.test(f) && f !== "404.html").map((f) => f.replaceAll("\\", "/"));
    const arquivos = ["", ...publicos, ...Object.keys(pacote).filter((f) => f.startsWith("assets/"))].map((f) => `/${f}`);
    this.emitFile({ type: "asset", fileName: "sw.js", source: `const VERSAO = "${Date.now()}";\nconst ARQUIVOS = ${JSON.stringify(arquivos)};\n${readFileSync("src/sw.js", "utf8")}` });
  },
};

export default defineConfig({ plugins: [react(), tailwindcss(), cloudflare(), semInternet], server: { port: 5174 } });
