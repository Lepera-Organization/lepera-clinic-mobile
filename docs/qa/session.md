# Sessão e isolamento entre contas — 16/11/2026

## Problemas corrigidos

Uma chamada iniciada na conta A podia retornar 401 após sair e entrar na conta B; o provedor antigo apagava a nova sessão. O roteiro de interface reproduziu essa falha antes da correção. Outra falha identificada no código era aguardar a exclusão no SecureStore antes de ocultar as telas: se a exclusão falhasse, o paciente continuava na área autenticada.

O controlador de sessão agora identifica cada ciclo de autenticação, descarta respostas antigas (incluindo sucesso), recusa chamadas capturadas de sessões anteriores e ordena leituras/escritas/exclusões do token. Uma exclusão antiga não apaga o token de um login posterior. Login interrompido não pode sobrescrever o mais recente; uma segunda tentativa malsucedida não deixa o token da primeira salvo. O novo login confere papel, presença do paciente e identidade de `/profile/me` antes de persistir o acesso.

Logout e 401 atuais ocultam os dados imediatamente. Falha na exclusão bloqueia a interface e permite tentar concluir a saída; a recuperação não restaura o token pendente de exclusão. Falha ao gravar tenta remover uma escrita parcial. Falha de rede na restauração mantém o token para reconexão, mas não libera telas privadas. A prévia web continua usando somente memória.

O controlador usado pelo provedor React é o mesmo testado com armazenamento substituído por fixtures. Não foram alterados endpoints, duração do token, migrations ou regras de revogação do backend.

## Verificações

| Camada | Resultado |
| --- | --- |
| Tipos, lint e exportações | Aprovados; bundles web/Android, sem APK novo |
| Testes de regras | 39 totais; 18 novos da sessão |
| Restauração | Token válido/expirado, perfil sem paciente ou de equipe, rede offline, contrato malformado, falha de leitura e repetição após reconexão |
| Concorrência | 401/sucesso atrasados, mesma conta/token em ciclos diferentes, chamadas antigas, login concorrente, logout durante gravação, exclusão lenta, restauração atrasada e provedor desmontado |
| Armazenamento simulado | Falha de leitura, escrita parcial, exclusão e combinação de escrita/exclusão; nenhum caso libera uma sessão não confirmada |
| Interface | Seis cenários: 401 antigo, sucesso antigo, 401 atual, login de equipe, identidade divergente e recarga web sem token persistido |
| Regressão de interface | Sete cenários de perfil, cinco de cancelamento e oito de avisos |
| API real local | Login válido/token adulterado, desativação, redefinição de senha, troca de papel e preservação/limpeza: cinco grupos |

A integração criou uma conta adulta em `lepera_native_qa`, `127.0.0.1:51235`. Desativação no banco tornou o token inválido; a próxima chamada do app voltou ao login. Um token sintético de recuperação, restrito à conta criada, foi usado no endpoint real de reset: a senha antiga e o reuso do link foram recusados, e sessões anteriores perderam acesso. Nenhum e-mail foi enviado e nenhum token bruto foi registrado. Trocar o papel dessa conta para recepção retornou um perfil incompatível e encerrou a sessão no aplicativo.

A conta e sua credencial de recuperação foram removidas. Impressões digitais confirmaram a preservação dos usuários, pacientes, telefones, endereços, consultas, prontuários, lista de espera, avisos e credenciais de recuperação anteriores. Nenhuma escrita em produção.

## Reproduzir

```powershell
npx.cmd expo customize tsconfig.json
npm.cmd run check-types
npm.cmd run lint
npm.cmd test
$env:EXPO_PUBLIC_API_URL = 'http://localhost:8082/api'
$env:EXPO_PUBLIC_REQUIRE_API_URL = '1'
npm.cmd run export:web -- --max-workers 2
# Sirva dist-web em localhost:8082 com fallback para as rotas exportadas.
node scripts/qa/session-ui.cjs
node scripts/qa/profile-ui.cjs
node scripts/qa/cancellation-ui.cjs
node scripts/qa/notifications-ui.cjs
npm.cmd run export:android -- --max-workers 2
```

Os testes de interface interceptam todas as chamadas à API e usam fixtures. Configure Playwright/Chromium por `PLAYWRIGHT_MODULE_PATH`/`PLAYWRIGHT_BROWSERS_PATH` se usar instalação externa. Capturas/resultados permanecem ignorados em `work/session-qa/`.

Para `node scripts/qa/session-api.cjs`, configure a API compilada em `127.0.0.1:3338/api`, com envio de e-mails desativado e o banco sintético nomeado acima. A prévia deve encaminhar `/api` à API local. Defina privadamente `SESSION_QA_DATABASE_URL`; o executor recusa outro banco/host/porta. `LEPERA_MONOREPO_PATH` permite localizar o monorepo compilado quando não estiver ao lado deste repositório. Não remover essas proteções para testar em produção.

## Limites que mantêm MOB-09 aberto

- Ainda é necessário testar abertura fria, retomada, conta expirada/desativada, troca de senha, logout/troca de usuário e falhas reais do SecureStore em Android físico. Os testes do controlador simulam o armazenamento; não certificam Keychain/Keystore.
- Esta etapa não adicionou uma barreira de privacidade ao alternar aplicativos nem controle de capturas da tela. A retomada e dados previamente exibidos durante falha de rede precisam de validação própria.
- Se a exclusão persistente continuar falhando e o processo for encerrado, o bloqueio em memória não garante remoção do token salvo. A recuperação desse cenário no aparelho permanece pendente.
- Logout é local; revogação no servidor fora da troca de senha segue como decisão/implementação separada.
- Não houve novo APK; o artefato publicado em `a7fe849` não contém essas correções.

## Referências técnicas

- [SecureStore no SDK 58](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/): persistência e falhas da plataforma.
- [React: useSyncExternalStore](https://react.dev/reference/react/useSyncExternalStore): assinatura do estado do controlador pelo provedor.
- [TypeScript: allowImportingTsExtensions](https://www.typescriptlang.org/tsconfig/allowImportingTsExtensions.html): imports explícitos de TypeScript com `noEmit`, usados também nos testes Node.
