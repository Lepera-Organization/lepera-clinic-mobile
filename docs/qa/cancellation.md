# Cancelamento de consultas pelo paciente

Rodada de 14/11, consolidada em **15/11/2026**. Implementação com Expo SDK 58; API compatível com o monorepo Leperapia da revisão `db5747d`.

## Comportamento implementado

Em **Minhas consultas**, consultas agendadas/confirmadas futuras com pelo menos 24 horas de antecedência oferecem **Cancelar consulta**. A confirmação mostra data, profissional e modalidade; motivo opcional de até 500 caracteres. **Manter consulta** fecha sem enviar cancelamento.

O app usa `PATCH /appointments/:id/cancel` com autenticação de paciente e corpo `{ reason?: string }`. A API continua responsável por autorização, horário e concorrência. O sucesso exige resposta com o mesmo ID e status `CANCELLED`; a lista é recarregada, e início/calendário atualizam ao receber foco.

Enquanto envia, botões e fechamento ficam bloqueados. Após resposta de erro ou perda de conexão, o app oferece **Atualizar consulta** antes de permitir outro envio: uma resposta perdida pode ocorrer depois de o servidor ter gravado o cancelamento. Se a consulta já estiver cancelada ou tiver sido remarcada, informa a situação observada sem anunciar sucesso indevido. Uma resposta 401 encerra a sessão.

## Evidências

| Verificação | Resultado |
| --- | --- |
| Regras unitárias | 6 testes: limite exato de 24h/um milissegundo antes, equivalência de fusos, estados finais/desconhecidos, datas inválidas/passadas, motivo opcional/trim e limite de 500 |
| Interface com respostas controladas | 5 cenários: sucesso com motivo, sucesso sem motivo, conflito 409, resposta perdida após gravação e sessão 401 |
| Visual | 320 px claro e 390 px escuro; confirmação, textos, ações, scroll e ausência de rolagem horizontal conferidos |
| Integração real | 8 grupos HTTP/interface em API NestJS e PostgreSQL local sintético; mais verificação final de preservação/limpeza |
| Banco | Cancelamento e motivo persistidos; auditoria com autor; aviso ao profissional; vaga exata liberada; segundo cancelamento recusado sem duplicação |
| Negativas | Outra consulta de paciente: 404; menos de 24h: 400; anônimo: 401; motivo acima do limite: 400 |
| Preservação | Somente consultas temporárias do teste foram canceladas; fixtures/avisos temporários removidos; consultas, prontuários e lista de espera anteriores preservados |

## Reproduzir as verificações locais

```powershell
npm.cmd run check-types
npm.cmd run lint
npm.cmd test
npm.cmd run export:android -- --max-workers 2
```

O roteiro versionado `scripts/qa/cancellation-ui.cjs` usa Playwright em uma prévia **local** do aplicativo exportado. Ele intercepta todas as chamadas `/api/**` com dados sintéticos; não usa contas reais nem acessa uma API de produção. Instale/configure Playwright e seu Chromium no ambiente de QA. Se estiver fora do `node_modules` deste repositório, informe `PLAYWRIGHT_MODULE_PATH` com o caminho do módulo.

```powershell
$env:EXPO_PUBLIC_API_URL = 'http://localhost:8082/api'
$env:EXPO_PUBLIC_REQUIRE_API_URL = '1'
npm.cmd run export:web -- --max-workers 2
# Sirva dist-web em localhost:8082 com suporte a rotas como /appointments.
$env:MOBILE_PREVIEW_URL = 'http://localhost:8082'
node scripts/qa/cancellation-ui.cjs
```

Resultados/capturas locais ficam em `work/cancellation-qa/`, ignorados pelo Git. As chamadas de integração usaram exclusivamente `lepera_native_qa` em loopback, fixtures próprias e verificação de preservação. A carga de demonstração não foi executada em produção.

## Limites

Em 15/11, a compatibilidade passou a exigir as correções do Expo **58.0.25**. O lockfile foi atualizado com `expo install --fix`, e os plugins oficiais de splash/status bar foram declarados no `app.json`. Tipos, lint, seis testes, compatibilidade de dependências, Expo Doctor **20/20** e exportações web/Android passaram novamente. A auditoria não encontrou nível alto/crítico; há **10 alertas moderados** na árvore de dependências (`minimatch` via ferramentas Expo/ESLint), ainda pendentes de avaliação/correção sem rebaixar o SDK.

- A prévia web e os testes da API não substituem Android físico, TalkBack, teclado e rede reais. Esse aceite continua pendente.
- O APK publicado `v0.1.0-preview.1` não foi recompilado nesta etapa e não contém esta função.
- O cancelamento só aparece em **Minhas consultas**; as demais abas recarregam os dados ao serem abertas.
- O aplicativo não cancela em nome de outro paciente nem altera a regra de 24 horas existente no backend.
