# Leperapia Paciente · Mobile

Aplicativo **nativo para pacientes**, separado do monorepo da clínica. Expo + React Native + Expo Router com componentes **React Native Paper 5 (Material Design 3)**. Sem WebView, imagens de referência ou dados simulados na interface.

## O que já está implementado

- Login com a conta existente de paciente. Contas da equipe são recusadas no aplicativo.
- Início com próxima consulta e contadores reais de consultas e pedidos.
- Lista de consultas e andamento das solicitações.
- Calendário semanal com consultas próprias por dia, horários livres da equipe e envio de uma solicitação após confirmação.
- Perfil com dados reais, CPF parcialmente oculto e encerramento de sessão.
- Temas claro e escuro seguindo o sistema, com botão para alternar durante o uso.
- Carregamento, mensagens de erro, atualização ao voltar para uma aba e gesto de puxar para atualizar.

**Uma solicitação não reserva a vaga.** A recepção analisa o pedido e confirma o agendamento no sistema existente. O horário escolhido é enviado como preferência no motivo, pois a API atual recebe uma data e um turno.

## Tecnologia e versão

| Parte            | Base                                                    |
| ---------------- | ------------------------------------------------------- |
| Expo             | SDK 57, template oficial `expo-template-default@sdk-57` |
| React Native     | Versão compatível definida pelo template oficial        |
| Navegação        | Expo Router, abas e rotas protegidas                    |
| Interface        | React Native Paper 5 + tema MD3 verde-petróleo          |
| Sessão nativa    | Expo SecureStore (Keychain/Keystore)                    |
| Respostas da API | Validação com Zod e TypeScript estrito                  |

O SDK 57 foi escolhido para uso com **Expo Go** durante a transição do SDK 58. As versões exatas instaladas estão em `package-lock.json`; não substitua versões nativas por `latest` manualmente. Use `npx expo install` ao adicionar módulos.

## Rodar no celular com Expo Go

Pré-requisitos: Node.js **22.13 ou superior** (prefira uma versão LTS), npm, Expo Go compatível com SDK 57 no celular e computador/celular na mesma rede Wi-Fi.

```powershell
cd F:\projeto\lepera-clinic-mobile
npm ci
Copy-Item .env.example .env
npm start
```

Leia o QR code com Expo Go no Android ou com a câmera/Expo Go no iPhone. Se o Expo Go pedir identificação, entre com a conta Expo usada para abrir o projeto. Se a rede impedir a conexão LAN, tente `npx expo start --tunnel` seguindo a orientação do terminal.

Por padrão, o aplicativo usa o backend já publicado:

```dotenv
EXPO_PUBLIC_API_URL=https://lepera-clinic-backend.vercel.app/api
```

Essa URL **inclui `/api`** e não precisa de barra no final. A variável é pública e embarcada no aplicativo: nunca coloque senhas, chaves privadas ou credenciais de banco em `EXPO_PUBLIC_*`.

Use a conta de paciente já fornecida pela clínica. Não crie um seed ou outro banco para o aplicativo: ele utiliza a mesma API e os mesmos dados do portal. Não há senha predefinida no código.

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

## Sessão e privacidade

Em Android/iOS, **somente o token** é persistido no SecureStore; a senha nunca é salva pelo aplicativo. Na abertura, a conta é confirmada novamente com `GET /profile/me`. Um retorno 401 em chamada autenticada encerra a sessão local. Falhas de conexão ao restaurar a sessão permitem tentar novamente sem apagar o token.

A prévia web mantém o token apenas em memória: recarregar a página exige novo login. Isso evita representar armazenamento de navegador como equivalente ao Keychain/Keystore. O backend continua responsável por autenticação e permissões dos dados.

## Integração existente

| Método e rota                                                     | Uso                                         |
| ----------------------------------------------------------------- | ------------------------------------------- |
| `POST /auth/login`                                                | Autenticação                                |
| `GET /profile/me`                                                 | Conta e perfil do paciente                  |
| `GET /appointments/mine`                                          | Consultas próprias                          |
| `GET /schedule-requests/mine`                                     | Solicitações próprias                       |
| `GET /appointments/available-slots?from=AAAA-MM-DD&to=AAAA-MM-DD` | Horários livres, com limite final exclusivo |
| `POST /schedule-requests`                                         | Pedido revisado pela recepção               |

Todas as rotas acima são relativas à base terminada em `/api`. Datas e horários da clínica são exibidos em `America/Sao_Paulo`, inclusive quando o aparelho usa outro fuso.

## Comandos de desenvolvimento

```powershell
npm run check-types
npm run lint
npx expo install --check
npx expo-doctor
npm run export:web
npm run export:android
```

`export:web` confere o empacotamento web; não substitui abrir o aplicativo no Expo Go ou validar uma compilação Android/iOS. A primeira entrega ainda precisa de conferência em aparelho físico, avaliação de acessibilidade com leitor de tela e testes de teclado/rede reais. Este repositório não publica APK ou aplicação em lojas automaticamente.

## Verificações desta entrega

Em 19/10/2026 passaram a conferência de tipos, o lint, `expo install --check`, os **21 itens do Expo Doctor**, a exportação web e o empacotamento JavaScript Android/Hermes. A exportação Android não é um APK e não significa que o aplicativo já foi executado em aparelho físico. A conferência no Expo Go e em emulador/dispositivo permanece como próxima validação prática.

## Dependências e manutenção

A conferência inicial do SDK57 encontrou avisos de segurança transitivos no ecossistema Expo/Metro (braces, decode-uri-component, node-forge e uuid), propagados para 29 entradas no `npm audit`. As sugestões automáticas incluíam regressões incompatíveis de Expo/React Native; não foi aplicado `npm audit fix --force`. A revisão dessas dependências e a atualização coordenada do SDK fazem parte da preparação para distribuição. Isso não equivale a declarar o aplicativo auditado ou pronto para uso com dados clínicos reais.

## Organização

```text
src/app/                  Telas e navegação Expo Router
src/components/           Componentes nativos compartilhados
src/hooks/                Carregamento ao focar uma tela
src/lib/                  API, contratos, datas e armazenamento
src/providers/            Sessão e tema
```

Próximas etapas: edição de perfil, cancelamento de consulta com confirmação, fluxo completo de recuperação de senha após o serviço de e-mail estar disponível, notificações e compilação de distribuição.

## Referências

- [Criar projeto Expo](https://docs.expo.dev/get-started/create-a-project/)
- [Documentação do SDK 57](https://docs.expo.dev/versions/v57.0.0/)
- [SecureStore](https://docs.expo.dev/versions/v57.0.0/sdk/securestore/)
- [Autenticação e rotas protegidas](https://docs.expo.dev/router/advanced/authentication/)
- [React Native Paper](https://github.com/callstack/react-native-paper)
