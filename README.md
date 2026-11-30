# Leperapia Paciente · Mobile

Aplicativo **nativo para pacientes**, separado do monorepo da clínica. Expo + React Native + Expo Router com componentes **React Native Paper 5 (Material Design 3)**. Sem WebView, imagens de referência ou dados simulados na interface.

**[⬇️ Baixar APK 0.2.0 conectado à API publicada](https://github.com/GuxtavoPereira/lepera-clinic/releases/download/android-v0.2.0-online.1/leperapia-paciente-0.2.0-online.apk)** · [Release e checksum](https://github.com/GuxtavoPereira/lepera-clinic/releases/tag/android-v0.2.0-online.1)

Validação funcional pelo usuário, conforme solicitação de 23/11. O APK não está homologado em aparelho físico. [Registro da build](docs/qa/android-online.md).

## O que já está implementado

- **7 Recursos Nativos Exclusivos de Smartphone (Ausentes na Web):**
  1. **Câmera & Leitura Óptica (`expo-camera`):** Scanner de QR Code em tempo real na aba **Visita** para validar o QR oficial da clínica na recepção, com pausa automática em segundo plano e feedback háptico.
  2. **Geolocalização & Mapas (`expo-location`):** Coleta de coordenadas GPS de alta precisão, cálculo geodésico Haversine de distância até a clínica e até o ponto onde o paciente estacionou (**Onde estacionei**), com abertura direta de rota no Google Maps / Apple Maps.
  3. **Autenticação Biométrica (`expo-local-authentication` + `expo-secure-store`):** Bloqueio automático do aplicativo ao ir para segundo plano (`DeviceLockGate`) e desbloqueio via impressão digital ou reconhecimento facial forte (`/security`).
  4. **Notificações Locais Agendadas (`expo-notifications`):** Agendamento de lembretes na bandeja do sistema operacional 30 minutos antes da consulta (`AppointmentReminderButton`), com canal privado na tela de bloqueio, reconciliação automática e limpeza no logout.
  5. **Feedback Tátil & Háptico (`expo-haptics`):** Vibrações mecânicas em confirmações críticas (leitura de QR, fixação de GPS, agendamento, cancelamento, desbloqueio biométrico, checklist e lembretes).
  6. **Modo Offline & Cache Local (`@react-native-async-storage/async-storage`):** Tela **Preparar minha visita** (`/prepare`, acessível inclusive sem login ou sem conexão à internet) com checklist pré-consulta e rascunho pessoal de anotações para a sessão persistidos localmente no aparelho.
  7. **Ergonomia Mobile-First (`react-native-drawer-layout` + `react-native-gesture-handler` + `Tabs`):** Navegação combinando gaveta lateral por gesto de arrasto (*Drawer*), barra de 6 abas inferiores (*Tabs*), *pull-to-refresh* e integração com o botão físico Voltar do Android.
- **Documento Completo dos 4 Pilares e Divisão de Responsabilidades:** consulte [docs/qa/quatro-pilares-e-recursos-nativos.md](docs/qa/quatro-pilares-e-recursos-nativos.md).
- Login com a conta existente de paciente, cadastro no site e recuperação de senha dentro do aplicativo. O link recebido por e-mail pode ser colado na tela nativa para definir a nova senha.
- Início com a próxima sessão em destaque, acesso ao perfil e contadores reais de consultas e pedidos.
- Lista de consultas e andamento das solicitações.
- Cancelamento em **Minhas consultas**, com confirmação, motivo opcional e antecedência mínima de 24 horas. Após erro de envio, o app consulta a situação antes de permitir uma nova tentativa.
- Calendário semanal com consultas próprias por dia, horários livres da equipe e envio de uma solicitação após confirmação.
- Perfil com dados reais, CPF parcialmente oculto, edição agrupada de dados pessoais/contato/endereço/convênio/emergência e encerramento de sessão. Erros aparecem nos campos; gravações são conferidas no servidor antes da confirmação.
- Aba **Avisos** e atalho no início, com contagem de não lidos, filtro, leitura individual e acesso à consulta própria ou ao calendário. Avisos e estado de leitura usam a mesma API do portal.
- Temas claro e escuro seguindo o sistema, com botão para alternar durante o uso.
- Carregamento, mensagens de erro, atualização ao voltar para uma aba e gesto de puxar para atualizar.

A recepção recebe o horário escolhido e a modalidade solicitada. A vaga é confirmada após a análise do pedido.

O login e o início adaptam os modelos do Clinical Project à identidade verde-petróleo da Leperapia. [Login no Figma](https://www.figma.com/design/ULPrWNUl7Fo9ITcJCmuNIC/Clinical-Project?node-id=357-99) · [Início do paciente no Figma](https://www.figma.com/design/ULPrWNUl7Fo9ITcJCmuNIC/Clinical-Project?node-id=366-326)

## Tecnologia e versão

| Parte            | Base                                                    |
| ---------------- | ------------------------------------------------------- |
| Expo             | SDK 58                                                  |
| React Native     | 0.88                                                    |
| Navegação        | Expo Router, abas e rotas protegidas                    |
| Interface        | React Native Paper 5 + tema MD3 verde-petróleo          |
| Sessão nativa    | Expo SecureStore (Keychain/Keystore)                    |
| Respostas da API | Validação com Zod e TypeScript estrito                  |

As versões exatas estão no `package-lock.json`. Use `npx expo install` para adicionar módulos compatíveis com o SDK. [Notas do SDK 58](https://expo.dev/changelog/sdk-58)

## Rodar no celular com Expo Go

Use Node.js 22.13+, 24.3+ ou 26+, npm e uma versão do Expo Go compatível com o SDK 58. Mantenha o celular e o computador na mesma rede. [Requisitos do SDK 58](https://expo.dev/changelog/sdk-58#tool-version-bumps)

```powershell
cd F:\projeto\lepera-clinic-mobile
npm ci
Copy-Item .env.example .env
npm start -- --go --lan
```

Leia o QR code com Expo Go no Android ou com a câmera no iPhone. No iPhone físico, use a mesma conta no Expo Go e no Expo CLI. Se precisar de túnel, rode `npx expo start --go --tunnel`. [Guia do Expo Go](https://docs.expo.dev/get-started/start-developing/)

Por padrão, o aplicativo usa o backend já publicado:

```dotenv
EXPO_PUBLIC_API_URL=https://lepera-clinic-backend.vercel.app/api
```

Essa URL **inclui `/api`** e não precisa de barra no final. A variável é pública e embarcada no aplicativo: nunca coloque senhas, chaves privadas ou credenciais de banco em `EXPO_PUBLIC_*`.

Use um perfil de paciente provisionado no ambiente da API escolhido. Para desenvolvimento, configure uma instância isolada da API com dados de demonstração.

## Backend local, Android e iOS

Inicie a API no monorepo original seguindo o README dele. Depois ajuste somente `.env` deste aplicativo e reinicie o Expo:

| Onde o aplicativo roda           | Exemplo de `EXPO_PUBLIC_API_URL`                               |
| -------------------------------- | -------------------------------------------------------------- |
| Celular físico na mesma rede     | `http://192.168.1.100:3333/api` (troque pelo IP do computador) |
| Emulador Android padrão          | `http://10.0.2.2:3333/api`                                     |
| Simulador iOS no Mac             | `http://localhost:3333/api`                                    |
| Prévia web no próprio computador | `http://localhost:3333/api`                                    |

`localhost` no celular representa o próprio celular. Para acesso pela rede, a API precisa aceitar conexões na interface de rede, e o firewall precisa permitir a porta. Em uma futura compilação instalada, prefira HTTPS; exceções de HTTP local podem exigir configuração nativa própria.

```powershell
npm run android # Emulador Android preparado ou dispositivo conectado
npm run ios     # Simulador iOS requer macOS
npm run web     # Prévia no navegador
```

Para a prévia web com autenticação, configure `WEB_URL` na API local com a origem aberta no navegador.

## Perfis de build Android

### APK conectado à clínica publicada

O perfil **online** gera um APK com `https://lepera-clinic-backend.vercel.app/api` embarcado. Ele funciona pela internet, sem computador ligado, Expo Go ou API local. Use a mesma conta de **paciente** do site. Contas de administração, recepção e profissionais continuam no portal web.

```powershell
npx eas-cli@latest build --platform android --profile online
```

A edição online usa `com.leperapia.paciente`, versão **0.2.0 (2)**. A antiga prévia LAN usa outro identificador (`com.leperapia.paciente.preview`) e pode ser desinstalada após instalar a nova. Trocar um arquivo `.env` no computador **não altera um APK já instalado**.

Alternativa local: `scripts/build-android-online.ps1` prepara a API publicada e compila o APK assinado. Execute em uma cópia isolada com dependências, Java e Android SDK instalados; forneça `LEPERAPIA_KEYSTORE`, `LEPERAPIA_STORE_PASSWORD`, `LEPERAPIA_KEY_ALIAS` e `LEPERAPIA_KEY_PASSWORD` somente no ambiente privado. O script recusa assinatura ausente. Não versione a chave nem as senhas. O pacote sai em `android/app/build/outputs/apk/release/app-release.apk`; O padrão inclui ARM64 (celulares) e x86_64 (emuladores). [Compilação local assinada](https://docs.expo.dev/guides/local-app-production/).

No Windows com scripts bloqueados, use `powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\build-android-online.ps1` nesta execução, sem alterar a política do computador.

### Ambientes de desenvolvimento

Vincule o repositório ao projeto EAS da equipe com `npx eas-cli@latest init`. Configure `EXPO_PUBLIC_API_URL` com a API isolada nos ambientes `development` e `preview` do EAS. Esses perfis exigem uma URL explícita. [Ambientes do EAS](https://docs.expo.dev/eas/environment-variables/)

```powershell
npx eas-cli@latest build --platform android --profile development
npx eas-cli@latest build --platform android --profile preview
npx eas-cli@latest build --platform android --profile production
```

`development` gera um cliente para abrir o projeto com `npm start -- --dev-client --lan`. `preview` gera um APK de distribuição interna. `production` gera um AAB com numeração remota do Android. Registre o commit junto ao APK entregue para teste. [Configuração do EAS Build](https://docs.expo.dev/build/eas-json/)

### APK de demonstração na rede local

Quando houver um APK em [Releases](https://github.com/GuxtavoPereira/lepera-clinic-mobile/releases), baixe o arquivo no Android e abra-o para instalar **Leperapia Paciente (Prévia)**. A instalação é separada da edição normal. O aplicativo abre sem Expo Go ou Metro. Para entrar e consultar horários, mantenha o dispositivo na rede da API de demonstração indicada na release. Use somente contas fictícias.

Para recompilar com seu próprio banco de demonstração, prepare o Android SDK e o Java conforme a documentação do Expo. Use uma cópia limpa do repositório para que os arquivos nativos sejam gerados para a variante certa. Com a API isolada já acessível na rede local, rode no PowerShell:

```powershell
npm.cmd ci
$env:EXPO_PUBLIC_LEPERAPIA_LAN_PREVIEW = "1"
$env:EXPO_PUBLIC_REQUIRE_API_URL = "1"
$env:EXPO_PUBLIC_API_URL = "http://192.168.1.100:3333/api"
npx.cmd expo prebuild --platform android --no-install
Push-Location android
.\gradlew.bat :app:assembleRelease
Pop-Location
```

Troque o IP e a porta pelos da sua API. O APK sai em `android/app/build/outputs/apk/release/`. A opção de prévia permite HTTP apenas no IP privado configurado, oculta os links de cadastro e recuperação que abririam o site público e impede o uso da API padrão. A assinatura local serve para testes. [Compilação local do Expo](https://docs.expo.dev/guides/local-app-development/) · [API, migrações e seed de demonstração](https://github.com/GuxtavoPereira/lepera-clinic)

## Sessão e privacidade

Em Android/iOS, **somente o token** é persistido no SecureStore; a senha nunca é salva pelo aplicativo. Na abertura, a conta é confirmada novamente com `GET /profile/me`. Um retorno 401 em chamada autenticada encerra a sessão local. Falhas de conexão ao restaurar a sessão permitem tentar novamente sem apagar o token.

As operações de sessão têm identificação própria e acesso ordenado ao armazenamento. Respostas atrasadas de uma conta anterior não encerram o login atual nem entregam dados às telas. **Sair da conta** remove o acesso às telas imediatamente; se o aparelho não conseguir apagar o token, o app fica bloqueado com opção de tentar novamente. Essa tentativa conclui a limpeza e não restaura o acesso anterior. Antes de aceitar um login, o app verifica se a identidade e o perfil de paciente correspondem à resposta de autenticação.

Falhas do SecureStore foram simuladas em testes do controlador; a comprovação no Android real permanece pendente. Se o armazenamento continuar falhando e o processo for encerrado, não há garantia de exclusão persistente do token. O logout atual é local e não revoga um token copiado no servidor. [Evidências e limites da sessão](docs/qa/session.md).

A prévia web mantém o token apenas em memória: recarregar a página exige novo login. Isso evita representar armazenamento de navegador como equivalente ao Keychain/Keystore. O backend continua responsável por autenticação e permissões dos dados.

## Integração existente

| Método e rota                                                     | Uso                                         |
| ----------------------------------------------------------------- | ------------------------------------------- |
| `POST /auth/login`                                                | Autenticação                                |
| `GET /profile/me`                                                 | Conta e perfil do paciente                  |
| `PATCH /patients/me`                                              | Atualizar somente os próprios dados alterados |
| `PATCH /appointments/:id/cancel`                                  | Cancelar consulta própria elegível          |
| `GET /appointments/mine`                                          | Consultas próprias                          |
| `GET /schedule-requests/mine`                                     | Solicitações próprias                       |
| `GET /notifications`                                             | Até 50 avisos próprios mais recentes         |
| `GET /notifications/unread-count`                                | Total de avisos próprios não lidos           |
| `PATCH /notifications/:id/read`                                  | Marcar um aviso próprio como lido            |
| `GET /appointments/available-slots?from=AAAA-MM-DD&to=AAAA-MM-DD` | Horários livres, com limite final exclusivo |
| `POST /schedule-requests`                                         | Pedido revisado pela recepção               |

Todas as rotas acima são relativas à base terminada em `/api`. Datas e horários da clínica são exibidos em `America/Sao_Paulo`, inclusive quando o aparelho usa outro fuso.

## Comandos de desenvolvimento

```powershell
npx expo customize tsconfig.json # Gera os tipos de rotas em um clone limpo
npm run check-types
npm run lint
npm test
npx expo install --check
npx expo-doctor
npm run export:web
npm run export:android
```

`export:web` confere o empacotamento web; não substitui abrir o aplicativo no Expo Go ou validar uma compilação Android/iOS. A primeira entrega ainda precisa de conferência em aparelho físico, avaliação de acessibilidade com leitor de tela e testes de teclado/rede reais. Este repositório não publica APK ou aplicação em lojas automaticamente.

## Verificações desta entrega

Em 09/11/2026, o Expo 58.0.23 passou na tipagem, no lint, nos 20 checks do Expo Doctor e nas exportações web e Android. A prévia web autenticou uma conta fictícia no banco isolado. O teste do calendário conferiu horário exato, modalidade, conflito de vaga e leitura de solicitações antigas.

A validação em dispositivo físico e a conferência do APK de distribuição fazem parte do aceite móvel da versão 1.2.

Na rodada de 14/11, consolidada em **15/11/2026**, o cancelamento passou em seis testes de regras, cinco cenários de interface (320/390 px, claro/escuro) e integração com a API real em PostgreSQL sintético. Foram conferidos autorização, antecedência, motivo, liberação de vaga, auditoria, notificação, duplo envio e recuperação após falha de conexão. [Evidências e reprodução](docs/qa/cancellation.md).

O APK `v0.1.0-preview.1` publicado corresponde ao commit `a7fe849` e **ainda não inclui o cancelamento, a edição de perfil nem os avisos**. Essas melhorias podem ser visualizadas executando o código atualizado no Expo; uma nova build Android será necessária para disponibilizá-las no APK. A exportação Android verifica o bundle, mas não gera um APK instalado.

Em 15/11/2026, as dependências foram alinhadas ao **Expo 58.0.25**. Lint, tipos, seis testes de regras, cinco cenários de interface, Expo Doctor 20/20 e exportações web/Android passaram novamente. A auditoria não encontrou alertas altos/críticos; os dez alertas moderados transitivos estão registrados nas [evidências](docs/qa/cancellation.md#limites).

Na etapa seguinte de 15/11, a edição de perfil passou em nove testes unitários adicionais (**15 totais**), sete cenários de interface e integração real em banco sintético. Todos os grupos de campos foram salvos/reabertos; conferidos limites, CPF bloqueado, dados de outro paciente e preservação dos registros anteriores. Cinco cenários de cancelamento passaram novamente. [Reprodução, evidências e limites do perfil](docs/qa/profile.md).

Em **16/11/2026**, os avisos passaram em seis testes unitários adicionais (**21 totais**), oito cenários de interface (320/390 px, claro/escuro) e seis grupos de integração/preservação com NestJS/PostgreSQL local. Leitura persistida, acesso por paciente, consulta específica, avisos antigos, sessão expirada, falhas de rede e atualização entre acessos foram conferidos. Os sete cenários de perfil e cinco de cancelamento passaram novamente, assim como lint, tipos e bundles web/Android. [Reprodução, evidências e limites dos avisos](docs/qa/notifications.md).

Os avisos atualizam ao abrir a aba, retornar ao aplicativo e usar **Atualizar avisos** ou puxar para atualizar. O contador inclui todos os não lidos, embora a lista mostre apenas os 50 mais recentes. Não há atualização em tempo real, push, permissão de notificações do aparelho ou lembretes programados nesta entrega.

Na revisão de sessão de **16/11/2026**, foram acrescentados 18 testes (**39 totais**), seis cenários de interface e cinco grupos de integração/preservação com a API real local. O erro de uma resposta 401 antiga derrubar um novo login foi reproduzido antes da correção. Desativação, troca de papel e redefinição real de senha encerraram as telas privadas na próxima verificação; resposta antiga, troca de conta e armazenamento com falhas foram conferidos. Os 20 cenários anteriores de perfil/cancelamento/avisos passaram novamente. [Roteiros reproduzíveis e validações ainda pendentes](docs/qa/session.md).

## Organização

```text
src/app/                  Telas e navegação Expo Router
src/components/           Componentes nativos compartilhados
src/hooks/                Carregamento ao focar uma tela
src/lib/                  API, contratos, datas e armazenamento
src/providers/            Sessão, tema e contagem de avisos
```

Próximas etapas incluem recuperação de senha dentro do aplicativo, push se aprovado no escopo, teste do perfil/cancelamento/avisos em aparelho físico e nova compilação de distribuição. A edição faz conferência de alterações antes de salvar, mas controle atômico de concorrência no servidor ainda é pendente.

## Referências

- [Criar projeto Expo](https://docs.expo.dev/get-started/create-a-project/)
- [Documentação do SDK 58](https://docs.expo.dev/versions/v58.0.0/)
- [SecureStore](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/)
- [Autenticação e rotas protegidas](https://docs.expo.dev/router/advanced/authentication/)
- [React Native Paper](https://github.com/callstack/react-native-paper)
