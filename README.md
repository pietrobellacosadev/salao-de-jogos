# Salão de Jogos

Quatro jogos de festa para a turma toda jogar em um celular só: Não Pode, Perfil, Impostor e Quem Sou Eu.

React, TypeScript, Tailwind e [Glisse](https://github.com/0kzh/glisse), hospedado como um Worker da Cloudflare.

```sh
npm install
npm run dev      # http://localhost:5174
npm test         # confere as regras das cartas, o sorteio e a leitura da inclinação
npm run deploy   # testa, compila e publica na Cloudflare (pede login na primeira vez)
```

O gesto do Quem Sou Eu usa o sensor de movimento, que os celulares só entregam em página `https`: teste no endereço publicado. No computador, e em celular sem sensor, aparecem botões no lugar.

## Onde fica cada coisa

| | |
|---|---|
| `worker/index.ts` | A API que sorteia as cartas |
| `worker/cartas/*.json` | As cartas. Para acrescentar, siga o formato das que estão lá e rode `npm test` |
| `src/jogos/` | Um arquivo por jogo |
| `src/equipes.tsx` | Equipes, placar, vez e fim de partida, comuns a três jogos |
| `src/pecas.tsx` | Moldura das telas, a palavra que se ajusta à caixa e as outras peças visuais |
| `src/ganchos.ts` | Baralho, cronômetro, tela acesa, som e o que fica salvo no celular |
| `src/inclinacao.ts` | O gesto do Quem Sou Eu |

## A API

`GET /api/<baralho>?semente=<número inteiro>` devolve o baralho inteiro, embaralhado por aquela semente. O celular guarda a semente e a posição, então nenhuma carta se repete até o baralho acabar.

Baralhos: `nao-pode`, `perfil`, `impostor` e `quem-sou-eu/` seguido de `esporte`, `filmes`, `pessoas`, `lugares`, `animais` ou `mix`.

Equipes, pontos e palavras próprias ficam só no celular de quem joga.
