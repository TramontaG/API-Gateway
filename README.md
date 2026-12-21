# API Gateway do servidor

Processo PM2: `api-gateway`, porta 8000. O TLS externo é gerenciado pela
infraestrutura. Os proxies são configurados em `src/Router/routes.ts`, arquivo
local ignorado pelo Git; preserve suas rotas ao alterar a configuração.

A central privada do Gramonta usa `/wpp/`, encaminhada para `127.0.0.1:4890`
sem alterar o Host. `/wpp` redireciona para `/wpp/`. A aplicação executa dentro de
`kozz-bot`. O acesso usa e-mail e senha pelo endereço HTTPS externo.
Ver [operação e segurança](../kozz/instances/kozz-gramonta-bot/src/Services/OwnerPanel/README.md).

O MCP remoto usa `https://gramont.digital/wpp/mcp`. Duas rotas de discovery OAuth,
`/.well-known/oauth-protected-resource/wpp/mcp` e
`/.well-known/oauth-authorization-server/wpp/oauth`, também são encaminhadas para
127.0.0.1:4890, preservando Host e caminho. Estão declaradas em `src/index.ts`, antes
das rotas locais. URLs de `/wpp` e discovery OAuth são registradas apenas pelo
caminho, sem parâmetros de query que poderiam conter códigos OAuth ou state.
Ver [conexão e validação](../kozz/instances/kozz-gramonta-bot/src/Services/OwnerMCP/README.md).

Após alterar fontes ou rotas, execute `npm run build` e reinicie somente
`pm2 restart api-gateway`, verificando o estado online depois. Para mudanças no
painel, compile e reinicie também `kozz-bot`. Não altere os nomes dos processos,
as outras rotas ou as sessões WhatsApp durante esse procedimento.

O WebSocket do Kozz Automate usa `/wpp/automate/v1/events`. O upgrade desse
caminho passa pelo proxy explícito em `src/index.ts` até
`127.0.0.1:4890/automate/v1/events`. O cabeçalho `Authorization` chega ao Kozz
Connect, que verifica a chave da instância. As chamadas REST usam o proxy
`/wpp` existente.
[Contrato da integração](../kozz/instances/kozz-gramonta-bot/src/Services/OwnerPanel/README.md#kozz-automate).

A integração MCP de clientes do Kozz Connect usa `/wpp/connect/mcp` e o issuer
`/wpp/connect/oauth`. O proxy também encaminha a descoberta
`/.well-known/oauth-protected-resource/wpp/connect/mcp` e
`/.well-known/oauth-authorization-server/wpp/connect/oauth` ao painel em 4890.

## Migração do Kozz Connect

A opção `KOZZ_API_ENABLED=true` encaminha as rotas de conta selecionadas por
`../kozz/instances/kozz-api/src/gateway.cjs` para a porta local 4891. O padrão
preserva o encaminhamento anterior. Habilitar somente após conferir o novo
processo. O WebSocket e as rotas que dependem da memória do bot continuam em
4890. [Roteamento e reversão](../kozz/instances/kozz-api/README.md).
