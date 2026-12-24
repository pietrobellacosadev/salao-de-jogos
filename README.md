<p align="center"><img src="public/icone-192.png" width="96" alt=""></p>

<h1 align="center">Salão de Jogos</h1>

<p align="center">Quatro jogos de festa para a turma toda, em um celular só.<br>Abre no navegador, instala como aplicativo e funciona sem internet.<br><b><a href="https://salao-de-jogos.pages.dev">Jogar em salao-de-jogos.pages.dev</a></b></p>

<p align="center">
  <img src="docs/menu.webp" width="24%" alt="Menu com os quatro jogos">
  <img src="docs/nao-pode.webp" width="24%" alt="Não Pode: a palavra Brigadeiro e as cinco proibidas">
  <img src="docs/perfil.webp" width="24%" alt="Perfil: a carta Monte Everest com as 20 dicas">
  <img src="docs/impostor-sorteio.webp" width="24%" alt="Impostor: Carla foi sorteada para começar a falar">
</p>

## Os jogos

### Não Pode

Explique a palavra para a sua equipe sem falar nenhuma das 5 proibidas.

- A vez dura 1 minuto, até tocar o alarme.
- Acertou: 1 ponto para a equipe.
- Passou a carta ou falou o que não podia: 1 ponto para cada equipe adversária.

### Perfil

Vinte dicas, da mais difícil para a mais fácil, até alguém descobrir a resposta. As cartas são de quatro categorias: Digital, Pessoa, Lugar e Ano.

- Uma equipe lê a carta e as outras adivinham, com 1 minuto por dica.
- A carta vale 20 pontos. Quem leu ganha 1 por dica usada, e quem acertou ganha 1 por dica que sobrou: com 6 dicas usadas, são 6 para quem leu e 14 para quem acertou.
- Quem acertou lê a próxima carta. Se ninguém acertar, quem leu fica com os pontos das dicas usadas e a equipe seguinte lê.
- Antes de fechar a carta dá para corrigir quantas dicas foram usadas. Depois, dá para desfazer.

<p><img src="docs/perfil-pontos.webp" width="24%" alt="Perfil: quem acertou e quantas dicas foram usadas"></p>

### Impostor

Todos recebem a mesma palavra, menos o impostor.

- O celular passa de mão em mão, e a palavra só aparece com o dedo na carta.
- Quando todos já viram, o jogo sorteia quem começa. Cada um fala uma palavra ligada à secreta, a turma vota e um botão revela o impostor.
- Dá para mudar a ordem das pessoas, ter mais de um impostor, dar ou não uma dica a ele e cadastrar palavras e dicas próprias. Junto com as do jogo, cada palavra própria sai uma vez por festa.
- É o único sem cronômetro.

<p>
  <img src="docs/impostor.webp" width="24%" alt="Impostor: carta virada, com o aviso Segure para ver">
  <img src="docs/impostor-palavra.webp" width="24%" alt="Impostor: a palavra aparece com o dedo na carta">
</p>

### Quem Sou Eu

Uma pessoa põe o celular deitado na testa e a equipe descreve o que está escrito, por 1 minuto.

- Temas: Esporte, Filmes, Pessoas, Lugares, Animais ou Mix.
- Tela para cima: acertou, 1 ponto.
- Tela para baixo: pula, sem ponto para ninguém.
- Em aparelho sem sensor de movimento aparecem botões no lugar do gesto.

<p>
  <img src="docs/quem-sou-eu.webp" width="40%" alt="Quem Sou Eu: Tamanduá-bandeira em letras grandes">
  <img src="docs/quem-sou-eu-acertou.webp" width="40%" alt="Quem Sou Eu: tela azul com Acertou!">
</p>

## Instalar no celular

1. Abra https://salao-de-jogos.pages.dev no celular.
2. No Android, pelo Chrome: menu ⋮ e **Adicionar à tela inicial** (ou **Instalar app**).
   No iPhone, pelo Safari: botão Compartilhar e **Adicionar à Tela de Início**.
3. Abra pelo ícone uma vez ainda com internet. O celular guarda o site e um baralho de cada jogo, e daí em diante joga sem ela.

Precisa de iPhone com iOS 16.4 ou mais novo, ou Android com Chrome 111 ou mais novo. No iPhone com iOS 16.4 a 18.3 o ícone abre no Safari, de propósito: instalado como aplicativo, uma falha da Apple deixaria a tela apagar no meio da rodada. Em troca, nesses aparelhos o Safari apaga nomes, palavras próprias e o modo sem internet depois de 7 dias sem uso.

## Rodar no computador

Com o [Node](https://nodejs.org) 22.19 ou mais novo:

```sh
npm install
npm run dev      # http://localhost:5174
npm test         # cartas, API, modo sem internet e gesto de inclinar
npm run build    # confere os tipos e compila em dist/
```

Os celulares só entregam o sensor de movimento em página `https`: o gesto do Quem Sou Eu se testa no [endereço publicado](https://salao-de-jogos.pages.dev).

## Publicar na Cloudflare

```sh
npm run deploy
```

Testa, compila e publica o site e a API juntos no Cloudflare Pages, em https://salao-de-jogos.pages.dev. Em um computador novo, pede antes para entrar na sua conta da Cloudflare. Cada celular baixa a versão nova sozinho ao abrir com internet, e passa a usá-la na abertura seguinte.

## Como é feito

| | |
|---|---|
| Telas | React 19 e TypeScript 7 |
| Estilo | Tailwind CSS 4 e os componentes do [Glisse](https://github.com/0kzh/glisse) |
| Letra dos cartazes | [Anybody](https://fontsource.org/fonts/anybody), que estica até encher a largura |
| API e hospedagem | Cloudflare Pages |
| Compilação | Vite 8 |

### Onde fica cada coisa

| Caminho | O que tem |
|---|---|
| `src/Inicio.tsx` | O menu |
| `src/jogos/` | Um arquivo por jogo |
| `src/equipes.tsx` | Nomes, equipes, placar, vez e fim de partida |
| `src/pecas.tsx` | Moldura das telas, botões, cronômetro e a palavra que se ajusta à caixa |
| `src/ganchos.ts` | Baralho, contagem do tempo, tela acesa, sons e o que fica salvo no celular |
| `src/inclinacao.ts` | O gesto do Quem Sou Eu |
| `src/sw.js` | O modo sem internet |
| `worker/index.ts` | A API que embaralha as cartas |
| `worker/cartas/` | As cartas |
| `functions/api/` | A porta de entrada da API no Cloudflare Pages |
| `public/` | Ícones, capas, fundos e o manifesto do aplicativo |
| `test/` | Os testes e as regras que toda carta cumpre |

## A API

`GET /api/<baralho>?semente=<número inteiro>` devolve `{ "cartas": [...] }`: o baralho inteiro, na ordem daquela semente. O celular guarda a semente e onde parou, e assim nenhuma carta se repete até o baralho acabar.

| Baralho | Cartas |
|---|---|
| `nao-pode` | 500 palavras, cada uma com 5 proibidas |
| `impostor` | As mesmas 500, com 2 dicas para o impostor |
| `perfil` | 160 cartas de 20 dicas, 40 por categoria |
| `quem-sou-eu/esporte`, `filmes`, `pessoas`, `lugares`, `animais` | 130 por tema |
| `quem-sou-eu/mix` | Os cinco temas juntos, 650 |

## Acrescentar cartas

Edite os arquivos de `worker/cartas/` e rode `npm test`: ele diz qual carta tem problema e por quê.

```jsonc
// palavras.json: serve ao Não Pode (proibidas) e ao Impostor (dicas)
{ "palavra": "PIZZA", "proibidas": ["QUEIJO", "FATIA", "FORNO", "MUSSARELA", "BORDA"], "dicas": ["Sábado à noite", "Dividir com todos"] }

// perfil.json: categoria digital, pessoa, lugar ou ano, e 20 dicas da mais difícil para a mais fácil
{ "categoria": "lugar", "resposta": "Monte Everest", "dicas": ["Fui batizado em homenagem a um topógrafo que não queria a homenagem.", "..."] }

// quem-sou-eu.json: uma lista por tema
{ "animais": ["Cachorro", "Gato"], "esporte": ["Futebol", "Vôlei"] }
```

O teste recusa carta repetida, dica ou proibida que entrega a resposta, dica quase igual a outra da mesma carta e texto comprido demais para a tela.

## Bom saber

- Equipes, pontos, partida em andamento e palavras próprias ficam só no celular de quem joga. Não há conta nem cadastro.
- No iPhone, a música que estiver tocando no mesmo aparelho para quando a rodada começa: é o que faz o alarme tocar mesmo com a chave do silencioso ligada.
- As cartas do Perfil são de dezembro de 2026, e fatos recentes envelhecem. Achou um erro? É só corrigir em `worker/cartas/perfil.json`.
