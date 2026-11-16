# Avisos no aplicativo — 16/11/2026

## Entrega

A aba **Avisos** reúne as atualizações do próprio paciente, com contador na navegação, atalho no início, filtros Todos/Não lidos e leitura individual. A lista usa `GET /notifications`, o contador usa `GET /notifications/unread-count` e a leitura usa `PATCH /notifications/:id/read`. Os contratos são validados com Zod. Não houve alteração de backend ou migration.

O estado de leitura é compartilhado com o portal pela API. A aba consulta os dados ao receber foco, no retorno ao aplicativo e por atualização manual; não há polling nem canal em tempo real. O contador considera todos os não lidos, e a lista contém até 50 avisos recentes. O filtro vazio não afirma que avisos mais antigos estejam todos lidos. O badge limita a apresentação a `99+`, preservando o total textual.

Confirmação, cancelamento e remarcação abrem a consulta indicada, resolvida **somente sobre `/appointments/mine`**. Nenhum detalhe de outro paciente é consultado. Avisos antigos sem referência levam à lista própria; referência ausente da lista mostra “Consulta não disponível”. Há opções para retornar aos avisos e ver todas as consultas. Vaga liberada ou solicitação não aprovada levam ao calendário; tipos desconhecidos não criam atalhos.

Abrir um atalho não marca o aviso como lido. A ação explícita bloqueia duplo envio, aguarda confirmação e relê lista/contador. Falha após o PATCH exige atualizar antes de repetir; uma resposta perdida não produz sucesso presumido. Uma sessão expirada volta ao login. Os avisos não são persistidos no dispositivo, e o provedor é recriado por conta autenticada.

## Verificações realizadas

| Verificação | Resultado |
| --- | --- |
| Tipos e lint | Aprovados; geração oficial de tipos das rotas incluída na CI para clones limpos |
| Testes unitários | 21 totais: seis de avisos, nove de perfil e seis de cancelamento |
| Regras dos avisos | Atalhos por tipo, referência antiga/inválida, ID malformado, contador/99+, contratos de leitura/data/resposta |
| Interface | Oito cenários: sucesso/atalhos, mudança em outro acesso, resposta perdida, aviso removido, sessão expirada/troca de conta, falha de contador, falha de listagem e total maior que a lista |
| Visual | 320/390 px, claro/escuro, sem rolagem horizontal; capturas conferidas após as animações de navegação |
| Integração real | Seis grupos com NestJS/PostgreSQL em loopback, incluindo limpeza e preservação |
| Persistência | Leitura pela interface conferida no banco, contagem coerente, segundo cliente de API refletido no app e marcação repetida idempotente |
| Isolamento | Anônimo 401, aviso alheio/inexistente 404, somente avisos próprios; referência a consulta alheia não abre nem busca seu detalhe |
| Limite da lista | 51 avisos não lidos na base, 50 retornados em ordem e contador total 51 |
| Regressão | Sete cenários de perfil e cinco de cancelamento aprovados novamente |
| Exportações | Web e Android gerados; exportar bundle não gera APK |

## Reprodução

```powershell
npx.cmd expo customize tsconfig.json
npm.cmd run check-types
npm.cmd run lint
npm.cmd test
$env:EXPO_PUBLIC_API_URL = 'http://localhost:8082/api'
$env:EXPO_PUBLIC_REQUIRE_API_URL = '1'
npm.cmd run export:web -- --max-workers 2
# Sirva dist-web em localhost:8082 com fallback para as rotas exportadas.
node scripts/qa/notifications-ui.cjs
node scripts/qa/profile-ui.cjs
node scripts/qa/cancellation-ui.cjs
npm.cmd run export:android -- --max-workers 2
```

Os testes de interface interceptam todas as chamadas `/api/**` com fixtures sintéticas. Configure Playwright/Chromium no ambiente de QA; `PLAYWRIGHT_MODULE_PATH` e `PLAYWRIGHT_BROWSERS_PATH` permitem usar instalação externa. Capturas e resultados permanecem em `work/notifications-qa/`, ignorado pelo Git.

`scripts/qa/notifications-api.cjs` permite escrita apenas em **`lepera_native_qa`, `127.0.0.1:51235`**. Prepare a API compilada em `127.0.0.1:3338/api`, com o mesmo banco e envio de e-mails desativado; configure a prévia para encaminhar `/api` a essa API. Defina `NOTIFICATIONS_QA_DATABASE_URL` privadamente no ambiente. `LEPERA_MONOREPO_PATH` localiza o monorepo compilado quando não estiver ao lado do mobile. Execute `node scripts/qa/notifications-api.cjs`.

O roteiro cria duas contas adultas, três consultas e avisos sintéticos; remove seus registros ao terminar. Impressões digitais confirmaram que usuários, pacientes, telefones, endereços, consultas, prontuários, lista de espera e avisos/estados de leitura anteriores foram preservados. Nenhuma escrita foi feita no banco publicado. Não adaptar as proteções para produção.

## Limites

- Android físico, TalkBack, retomada nativa e rede real ainda precisam de aceite. A prévia web não comprova todos os comportamentos nativos.
- A sincronização foi conferida com um segundo cliente da mesma API; não houve teste visual simultâneo do portal web nesta rodada.
- Push, lembretes programados, paginação de avisos antigos e “marcar todos” não foram implementados no aplicativo nesta etapa.
- O APK `v0.1.0-preview.1`, do commit `a7fe849`, permanece anterior ao cancelamento, perfil editável e avisos. É necessária nova build para essas funções no APK.
- Os testes de troca de conta não substituem a auditoria completa de sessão e armazenamento prevista em MOB-09.
