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

Abra [localhost:3000](http://localhost:3000). A demonstração tem um perfil fictício, 36 jogos e tempos de jogo simulados. Não requer chave.

## Consultar a Steam

1. Obtenha uma [chave pessoal da Steam Web API](https://steamcommunity.com/dev/apikey).
2. Em uma instalação local de confiança, selecione **Conectar Steam** e informe o SteamID64 ou o link do perfil, junto com a chave. Exemplos de formatos aceitos são `https://steamcommunity.com/id/apelido/` e `https://steamcommunity.com/profiles/76561198000000000/`.
3. Mantenha o perfil, os detalhes dos jogos e o tempo de jogo visíveis para a consulta. A chave identifica a aplicação e o link identifica o jogador.

Para evitar preencher a chave em cada consulta, copie `.env.example` para `.env` na raiz e reinicie o Nuxt.

```dotenv
NUXT_STEAM_API_KEY=
NUXT_STEAM_PROFILE=
```

A primeira variável faz o servidor usar a própria chave e ocultar o campo na interface. A segunda é opcional e carrega o perfil ao abrir o site quando as duas estão preenchidas. Esse perfil ficará visível para qualquer visitante da instância.

O formulário envia a chave no corpo de uma requisição POST. O servidor a repassa à Steam no cabeçalho `x-webapi-key`. O aplicativo não persiste a chave digitada, nem a inclui nos arquivos exportados. Não envie a chave pelo chat, não versione o arquivo `.env` e use HTTPS fora de localhost. Para uma instância compartilhada com chave configurada, restrinja o acesso e limite as requisições no proxy para proteger sua cota. Evite registrar corpos de requisições.

## Biblioteca

- **Não jogados** corresponde a zero minutos em `playtime_forever`. A busca ignora maiúsculas e acentos.
- A visualização em lista e a grade mostram 36 itens por vez. O sorteio e a exportação consideram todos os resultados dos filtros, inclusive os que ainda não aparecem na tela.
- **Sortear outro** evita repetir o jogo anterior quando há alternativas.
- O Markdown inclui links da loja. O JSON traz perfil, filtros, jogos, minutos e horário da última sessão em segundos Unix, quando disponível.
- O tema e os IDs de favoritos por perfil são salvos no armazenamento local do navegador.

## Verificar e publicar

```sh
npm test
npm run typecheck
npm run build
npm run preview
```

Em produção, configure as variáveis no ambiente do servidor e execute `node .output/server/index.mjs`. A consulta real exige um servidor Nuxt. O comando de build não incorpora o arquivo `.env` às configurações privadas de execução.

### Publicar a demonstração no GitHub Pages

O [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages) hospeda arquivos estáticos. A demonstração inclui as capas, a busca, os filtros, os favoritos, o sorteio e a exportação. Ela não solicita uma chave nem executa a rota `POST /api/library`. Para consultar perfis reais, publique a aplicação completa em um serviço com suporte ao servidor Node.js e configure `NUXT_STEAM_API_KEY` no servidor.

Em uma conta pessoal, [o Pages para repositórios privados exige GitHub Pro](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site). No plano Free, use um repositório público. O site pode ficar acessível ao público mesmo que o código seja privado.

1. Envie o [workflow de publicação](.github/workflows/pages.yml) e as alterações do aplicativo para a branch `main`.
2. Em **Settings → Pages → Build and deployment**, selecione **GitHub Actions** em **Source**.
3. Em **Actions → Publicar demonstração no Pages**, clique em **Run workflow**, selecione `main` e confirme.
4. Abra o endereço exibido na etapa de publicação. Para este projeto, o endereço padrão é `https://luizfiuzaa.github.io/SteamShelf/`.

Repita o passo 3 para atualizar a demonstração. O workflow executa os testes, usa o [preset do Nuxt para GitHub Pages](https://nuxt.com/deploy/github-pages) e publica somente `.output/public`. Nenhum segredo da Steam é necessário.

## Créditos

A integração usa [ISteamUser](https://partner.steamgames.com/doc/webapi/ISteamUser) e [IPlayerService](https://partner.steamgames.com/doc/webapi/IPlayerService). As capas locais da demonstração vêm da CDN da Steam e pertencem aos respectivos titulares. Para outros jogos o navegador consulta a CDN e tenta a imagem horizontal se faltar a capa vertical. SteamShelf é um projeto independente, sem afiliação com a Valve.
