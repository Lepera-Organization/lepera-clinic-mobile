# Edição de perfil no aplicativo — 15/11/2026

## Entrega

Em **Perfil → Editar meus dados**, o paciente atualiza nome, nascimento, telefone principal, endereço principal, convênio e contato de emergência/responsável. O formulário agrupa os campos e mostra erros junto deles, com foco no primeiro campo inválido. Fechar com alterações pede confirmação de descarte; o envio bloqueia novos toques e fechamento.

O CPF já cadastrado fica parcialmente oculto e bloqueado. Para cadastros legados sem CPF, o campo é obrigatório e verifica os dígitos antes da definição inicial. E-mail, papel, identificadores, profissional responsável e dados clínicos não entram no PATCH. O formulário segue limites dos DTOs atuais e exige contato do responsável para menores, como no cadastro; a política de menores e sua revisão completa na API permanecem em DEC-10.

`PATCH /patients/me` recebe somente os campos alterados. Campos opcionais removidos são enviados como `null`; telefone/data existentes não são apagados silenciosamente, e o endereço existente precisa continuar completo. A API atual não oferece exclusão do endereço nesse fluxo. Nenhuma migration ou regra de backend foi alterada nesta etapa.

Antes de gravar, uma leitura confere os campos editados. Se algum deles mudou na clínica, o usuário precisa carregar o cadastro atual e refazer a edição. Campos não editados são preservados. Após gravar, uma nova leitura confirma os valores e atualiza a sessão em memória, inclusive o nome na tela inicial. Erro de conexão após envio oferece **Conferir dados salvos** antes de reenviar; se a gravação ocorreu, o app reconhece isso sem um segundo PATCH.

## Verificações realizadas

| Verificação | Resultado |
| --- | --- |
| Tipos/lint | Aprovados |
| Testes unitários | 15 no total: nove do perfil e seis do cancelamento |
| Regras do perfil | CPF obrigatório/bloqueado, datas reais e limites, maioridade, telefone, campos opcionais, endereço, payload limitado e comparação de alterações |
| Interface | Sete cenários: sucesso, alteração concorrente detectável, resposta de gravação perdida, falha ao reler após sucesso, envio não realizado por falha de rede, rejeição 400 e sessão 401 |
| Uso da interface | 320 px claro/390 px escuro, foco no erro, confirmação de descarte, CPF bloqueado, duplo toque, preservação do formulário e nome atualizado no início |
| Integração real | API NestJS + PostgreSQL em loopback; todos os grupos de campos persistidos e reabertos no editor |
| Negativas da API | Outro paciente 403; troca de CPF 400; papel adicional 400; telefone/data inválidos 400; anônimo 401 |
| Limpeza | Conta temporária removida; conferidas impressões digitais dos usuários, perfis, telefones, endereços, consultas, prontuários e lista de espera anteriores |
| Regressão | Cinco cenários de cancelamento repetidos após a alteração no provedor da sessão |
| Exportações | Bundles web e Android gerados; não são um APK novo |

## Reproduzir

```powershell
npm.cmd run check-types
npm.cmd run lint
npm.cmd test
$env:EXPO_PUBLIC_API_URL = 'http://localhost:8082/api'
$env:EXPO_PUBLIC_REQUIRE_API_URL = '1'
npm.cmd run export:web -- --max-workers 2
# Sirva dist-web em localhost:8082 com fallback para as rotas exportadas.
node scripts/qa/profile-ui.cjs
npm.cmd run export:android -- --max-workers 2
```

O roteiro de interface intercepta **todas** as chamadas `/api/**` e usa somente fixtures sintéticas. Configure Playwright/Chromium no ambiente de QA; `PLAYWRIGHT_MODULE_PATH` e `PLAYWRIGHT_BROWSERS_PATH` permitem usar uma instalação externa. Resultados e capturas são gravados em `work/profile-qa/`, ignorado pelo Git.

O roteiro `scripts/qa/profile-api.cjs` faz escritas reais apenas no banco sintético **`lepera_native_qa` em `127.0.0.1:51235`**; ele recusa outro destino. Prepare API NestJS em `127.0.0.1:3338/api`, com e-mails desativados e esse mesmo banco, mais uma prévia local que encaminhe `/api` para essa API. Informe `PROFILE_QA_DATABASE_URL` de forma privada no ambiente, incluindo a senha local. `LEPERA_MONOREPO_PATH` indica o monorepo compilado, caso não esteja ao lado deste repositório. Execute `node scripts/qa/profile-api.cjs`; ele cria sua própria conta adulta temporária e a remove ao final. Não executar sobre uma base real nem modificar as proteções para apontar à produção.

## Limites e próximos passos

- A comparação antes/depois reduz sobrescritas, mas **não é controle atômico de versão**: uma alteração simultânea no mesmo campo entre a leitura e o PATCH ainda precisa de proteção no servidor. Este limite está registrado em ACC-06/QA-04 na checklist principal.
- Android físico, TalkBack, teclado, gesto de voltar e rede real ainda precisam de aceite. A prévia web não comprova todos os comportamentos nativos.
- O APK `v0.1.0-preview.1` continua anterior ao perfil editável e ao cancelamento. Uma nova build de distribuição permanece pendente.
- CPF existente, e-mail, credenciais e desativação não são alterados por este formulário.
