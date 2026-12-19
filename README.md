<h1 align="center">
  <img src="./public/mark.svg" alt="" width="72" height="64"><br>
  SteamShelf
</h1>

Aplicação em português para consultar uma biblioteca Steam. Usa Nuxt 4, Vue 3, shadcn-vue, Reka UI e Tailwind CSS. O Nuxt serve a interface e a rota `POST /api/library`.

## Executar

Use Node.js 24.15+ da série 24 ou uma versão compatível indicada em `package.json`.

```sh
npm ci
npm run dev
```

Abra [localhost:3000](http://localhost:3000). A biblioteca só aparece após a consulta à Steam.

## Consultar a Steam

1. Obtenha uma [chave pessoal da Steam Web API](https://steamcommunity.com/dev/apikey).
2. Na sua instalação de confiança, informe o SteamID64 ou o link do perfil e a chave. Selecione **Carregar biblioteca**. Exemplos de formatos aceitos são `https://steamcommunity.com/id/apelido/` e `https://steamcommunity.com/profiles/76561198000000000/`.
3. Mantenha o perfil, os detalhes dos jogos e o tempo de jogo visíveis para a consulta. A chave identifica a aplicação e o link identifica o jogador.

A biblioteca e o perfil ficam salvos no navegador. Ao voltar ao site, o SteamShelf exibe o cache imediatamente e atualiza os dados da Steam. Também consulta atualizações a cada cinco minutos enquanto a página está visível. Use o botão de atualização para consultar na hora; para remover os dados da conta, selecione **Trocar perfil → Desconectar**.

Para configurar uma chave fixa no servidor, copie `.env.example` para `.env` na raiz e reinicie o Nuxt.

```dotenv
NUXT_STEAM_API_KEY=
NUXT_STEAM_PROFILE=
NUXT_STEAM_SESSION_SECRET=
```

A primeira variável faz o servidor usar a própria chave e ocultar o campo na interface. A segunda é opcional e carrega o perfil ao abrir o site quando as duas estão preenchidas. Esse perfil ficará visível para qualquer visitante da instância. A terceira é obrigatória para guardar chaves pessoais: gere um segredo aleatório de 32 bytes com `node -p "require('node:crypto').randomBytes(32).toString('hex')"` e configure o resultado no `.env` local ou como Secret no ambiente de produção. Mantenha esse segredo estável entre deploys para preservar as sessões.

O formulário envia a chave no corpo de uma requisição POST. O servidor a repassa à Steam no cabeçalho `x-webapi-key`. Após uma consulta bem-sucedida, a chave pessoal é criptografada com AES-256-GCM e armazenada em um cookie HttpOnly restrito à API, com validade de até um ano. A mesma chave pode ser reutilizada ao trocar de perfil, substituída ao informar outra ou removida ao desconectar. O segredo de criptografia fica exclusivamente no servidor. A chave não entra no armazenamento local nem nos arquivos exportados. Não envie a chave pelo chat, não versione o arquivo `.env` e use HTTPS fora de localhost. Para uma instância compartilhada com chave configurada, restrinja o acesso e limite as requisições no proxy para proteger sua cota. Evite registrar corpos de requisições.

## Biblioteca

- **Não jogados** corresponde a zero minutos em `playtime_forever`. A busca ignora maiúsculas e acentos.
- A visualização em lista e a grade mostram 36 itens por vez. O sorteio e a exportação consideram todos os resultados dos filtros, inclusive os que ainda não aparecem na tela.
- **Sortear outro** evita repetir o jogo anterior quando há alternativas.
- O Markdown inclui links da loja. O JSON traz perfil, filtros, jogos, minutos e horário da última sessão em segundos Unix, quando disponível.
- O tema, os IDs de favoritos por perfil, a biblioteca e o fundo do perfil atual são salvos no armazenamento local do navegador.

## Verificar e publicar

```sh
npm test
npm run typecheck
npm run build
npm run preview
```

Em produção, configure as variáveis no ambiente do servidor e execute `node .output/server/index.mjs`. A consulta real exige um servidor Nuxt. O comando de build não incorpora o arquivo `.env` às configurações privadas de execução.

### Publicar na Vercel

Importe o repositório como um projeto Nuxt na Vercel. Use Node.js 24, a raiz do repositório e o comando `npm run build`. Mantenha a saída padrão do Nuxt para incluir a função `POST /api/library`. Sem a variável `NUXT_STEAM_API_KEY`, o formulário pede a chave na primeira consulta e reutiliza a chave salva ao trocar de perfil. Configure uma chave fixa apenas em uma instância com acesso restrito.

### Manter o endereço do GitHub Pages

O [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) hospeda arquivos estáticos. Para encaminhar visitantes à aplicação completa, selecione **GitHub Actions** em **Settings → Pages → Source**. Em **Actions → Direcionar Pages para o SteamShelf**, execute **Run workflow** na `main` com a URL de produção estável do seu projeto (`https://…vercel.app`). O [workflow](.github/workflows/pages.yml) verifica a página e a rota da biblioteca antes de publicar o redirecionamento. A chave da Steam nunca entra no workflow.

## Créditos

A integração usa [ISteamUser](https://partner.steamgames.com/doc/webapi/ISteamUser) e [IPlayerService](https://partner.steamgames.com/doc/webapi/IPlayerService). As capas vêm da CDN da Steam e pertencem aos respectivos titulares. O navegador tenta a imagem horizontal se faltar a capa vertical. SteamShelf é um projeto independente, sem afiliação com a Valve.
