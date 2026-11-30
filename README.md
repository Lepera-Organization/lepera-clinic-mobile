<div align="center">

# 📱 Leperapia Paciente · Aplicativo Mobile Nativo

**O companheiro móvel de jornada clínica presencial da Leperapia Clinic — do agendamento e preparação offline à chegada por GPS, leitura óptica de QR Code e proteção biométrica.**

Expo SDK 58 · React Native 0.88 · Expo Router · React Native Paper 5 (Material Design 3)

[🏛️ Repositório na Organização (`Lepera-Organization`)](https://github.com/Lepera-Organization/lepera-clinic-mobile) · [📄 Documento dos 4 Pilares & Checklist (PDF/MD)](docs/qa/quatro-pilares-e-recursos-nativos.md) · [⬇️ Baixar APK Android](https://github.com/GuxtavoPereira/lepera-clinic/releases/download/android-v0.2.0-online.1/leperapia-paciente-0.2.0-online.apk) · [🌐 Portal Web & API da Clínica](https://lepera-clinic.vercel.app)

</div>

---

## 🎯 Resumo da Proposta de Valor

Enquanto o portal web da **Leperapia Clinic** atende à gestão multipapel (Administração, Recepção, Psicólogos e Pacientes no navegador), o aplicativo **Leperapia Paciente (`v0.3.0`)** foi construído nativamente em **React Native + Expo SDK 58** exclusivamente para o **smartphone do paciente em acompanhamento presencial**.

Ele resolve as dores reais do paciente em trânsito — antes, durante e após o deslocamento até o consultório — entregando **7 funcionalidades nativas exclusivas de hardware e sistema operacional** que não existem na versão web:
1. **Câmera & Leitura Óptica (`expo-camera`):** scanner de QR Code em tempo real para validar o código oficial da recepção.
2. **Geolocalização & Mapas (`expo-location`):** cálculo geodésico de distância até a clínica e marcação por GPS de onde o paciente estacionou o veículo (**Onde estacionei**), com navegação no Google Maps / Apple Maps.
3. **Autenticação Biométrica (`expo-local-authentication` + `expo-secure-store`):** bloqueio instantâneo do portal ao minimizar o app, exigindo impressão digital ou Face ID para proteger o sigilo psicológico.
4. **Notificações Locais Agendadas (`expo-notifications`):** alertas na bandeja do sistema operacional 30 minutos antes da consulta, com visibilidade privada na tela bloqueada.
5. **Feedback Tátil & Háptico (`expo-haptics`):** vibrações mecânicas em confirmações críticas (QR, GPS, agendamento, cancelamento, biometria e checklist).
6. **Modo Offline & Cache Local (`@react-native-async-storage/async-storage`):** checklist pré-consulta e **rascunho pessoal de anotações para a sessão** disponíveis mesmo sem internet ou sem login ativo.
7. **Ergonomia Mobile-First (`Drawer` + `Tabs` + Gestos Touch):** gaveta lateral por gesto de arrasto combinada com barra de 6 abas inferiores, *pull-to-refresh* e integração com o botão físico Voltar do Android.

---

## 🖼️ Galeria de Telas em Funcionamento

| 1. Login & Acesso Offline | 2. Início & Próxima Sessão | 3. Minhas Consultas & Lembretes |
| :---: | :---: | :---: |
| ![Tela de Login](docs/screenshots/01-login.png) | ![Tela Inicial](docs/screenshots/02-inicio.png) | ![Minhas Consultas](docs/screenshots/03-consultas.png) |
| *Autenticação segura (`SecureStore`) e atalho direto para preparação offline* | *Próxima sessão em destaque, contadores reais, atalho Minha Visita e menu Drawer* | *Consultas confirmadas, botão de lembrete local (30 min antes) e cancelamento 24h* |

| 4. Calendário & Solicitação | 5. Central de Avisos | 6. Meu Perfil & Biometria |
| :---: | :---: | :---: |
| ![Calendário Semanal](docs/screenshots/04-calendario.png) | ![Central de Avisos](docs/screenshots/05-avisos.png) | ![Meu Perfil](docs/screenshots/06-perfil.png) |
| *Grade semanal no fuso de Brasília e solicitação presencial com feedback háptico* | *Avisos sincronizados com a recepção, filtro de não lidos e confirmação de leitura* | *CPF mascarado (`•••.•••.•••-XX`), edição agrupada e bloqueio biométrico* |

---

## 📲 Os 7 Recursos Nativos Exclusivos (Implementação Técnica)

| Recurso Nativo Obrigatório | Biblioteca / Pacote | Arquivos Principais |
| --- | --- | --- |
| **1. Câmera & Leitura Óptica (QR Code)** | `expo-camera` (`CameraView`, `useCameraPermissions`) | [`src/components/visit-tools.native.tsx`](src/components/visit-tools.native.tsx), [`src/app/(tabs)/visit.tsx`](src/app/(tabs)/visit.tsx), [`src/lib/visit.ts`](src/lib/visit.ts) |
| **2. Geolocalização GPS & Mapas** | `expo-location` (`Accuracy.High`) + `Linking` (Maps) | [`src/components/visit-tools.native.tsx`](src/components/visit-tools.native.tsx), [`src/lib/visit.ts`](src/lib/visit.ts) |
| **3. Autenticação Biométrica Forte** | `expo-local-authentication` + `expo-secure-store` | [`src/providers/device-lock.tsx`](src/providers/device-lock.tsx), [`src/app/security.tsx`](src/app/security.tsx), [`src/app/_layout.tsx`](src/app/_layout.tsx) |
| **4. Notificações na Bandeja do SO** | `expo-notifications` (`DATE` trigger, canal privado) | [`src/lib/appointment-reminders.ts`](src/lib/appointment-reminders.ts), [`src/lib/reminder-time.ts`](src/lib/reminder-time.ts), [`src/components/appointment-reminder-button.tsx`](src/components/appointment-reminder-button.tsx) |
| **5. Feedback Tátil & Háptico** | `expo-haptics` (`notificationAsync`, `impactAsync`, `selectionAsync`) | [`src/components/visit-tools.native.tsx`](src/components/visit-tools.native.tsx), [`src/components/offline-preparation.tsx`](src/components/offline-preparation.tsx), [`src/app/(tabs)/calendar.tsx`](src/app/(tabs)/calendar.tsx), [`src/components/cancel-appointment-dialog.tsx`](src/components/cancel-appointment-dialog.tsx) |
| **6. Modo Offline & Cache Local** | `@react-native-async-storage/async-storage` | [`src/components/offline-preparation.tsx`](src/components/offline-preparation.tsx), [`src/app/prepare.tsx`](src/app/prepare.tsx) |
| **7. Ergonomia Mobile-First (Drawer + Tabs)** | `react-native-drawer-layout` + `react-native-gesture-handler` + `expo-router` | [`src/components/patient-menu.tsx`](src/components/patient-menu.tsx), [`src/app/(tabs)/_layout.tsx`](src/app/(tabs)/_layout.tsx), [`src/components/screen.tsx`](src/components/screen.tsx) |

---

## 🚀 Passo a Passo para Rodar a Aplicação Localmente (`npx expo start`)

### Pré-requisitos
- **Node.js** `22.13+`, `24.3+` ou `26+` e **npm**
- Aplicativo **Expo Go** instalado no smartphone Android ou iOS (compatível com **Expo SDK 58**)

### 1. Clonar o repositório e instalar as dependências
```bash
git clone https://github.com/Lepera-Organization/lepera-clinic-mobile.git
cd lepera-clinic-mobile
npm install
```

### 2. Configurar a variável de ambiente (`.env`)
Por padrão, o aplicativo já aponta para a API HTTPS publicada da clínica (`https://lepera-clinic-backend.vercel.app/api`), permitindo testar imediatamente no celular sem precisar subir servidor local:
```bash
cp .env.example .env
```
*(No Windows PowerShell: `Copy-Item .env.example .env`)*

### 3. Iniciar o servidor de desenvolvimento Expo
```bash
npx expo start
```
- Para abrir no **Expo Go na mesma rede Wi-Fi**:
  ```bash
  npx expo start --go --lan
  ```
- Caso a rede Wi-Fi bloqueie conexões entre dispositivos, utilize o modo **Túnel**:
  ```bash
  npx expo start --go --tunnel
  ```
- Leia o QR Code exibido no terminal com o aplicativo **Expo Go** (Android) ou com a câmera do **iPhone**.

### Conta de Paciente para Teste Imediato
- **E-mail:** `lucas.paciente@email.com`
- **Senha:** `Senha@123`

---

## 📦 Lista de Dependências e Módulos Instalados

| Pacote / Módulo | Versão | Finalidade no Aplicativo |
| --- | --- | --- |
| `expo` | `~58.1.0` | Runtime e SDK principal Expo 58 |
| `react` / `react-native` | `19.3.0` / `0.88.1` | Núcleo de renderização nativa mobile |
| `expo-router` | `~58.0.33` | Roteamento baseado em arquivos (`Tabs`, `Stack.Protected`, `typedRoutes`) |
| `react-native-paper` | `5.15.3` | Componentes visuais Material Design 3 e temas claro/escuro |
| `expo-camera` | `~58.0.14` | Leitura óptica em tempo real do QR Code da clínica |
| `expo-location` | `~58.0.23` | Coleta de coordenadas GPS e cálculo de proximidade/estacionamento |
| `expo-local-authentication` | `~58.0.3` | Validação biométrica forte (impressão digital e Face ID) |
| `expo-notifications` | `~58.1.10` | Lembretes locais agendados na bandeja do sistema operacional |
| `expo-haptics` | `~58.0.8` | Feedback tátil e vibrações mecânicas em ações críticas |
| `@react-native-async-storage/async-storage` | `2.2.0` | Persistência local offline (checklist de visita e rascunhos de sessão) |
| `expo-secure-store` | `~58.0.3` | Cofre criptografado nativo (Keychain/Keystore) para token de sessão e estado biométrico |
| `react-native-drawer-layout` | `4.2.12` | Gaveta lateral (*Drawer*) navegável por gesto de arrasto |
| `react-native-gesture-handler` | `~3.3.0` | Reconhecimento nativo de gestos de toque e arrasto |
| `react-native-reanimated` / `react-native-worklets` | `4.7.1` / `0.13.0` | Animações nativas fluidas a 60/120 fps para o Drawer e transições |
| `react-native-safe-area-context` | `~5.11.1` | Respeito às áreas seguras (*notch*, barra de status e barra de gestos) |
| `zod` | `^4.6.7` | Validação estrita de contratos e respostas da API em tempo de execução |

---

## 👥 Membros da Squad (`Lepera-Organization`)

| Nome Completo | GitHub | Responsabilidade Principal (4 Pilares) |
| --- | --- | --- |
| **Gustavo Pereira Lima** | [@GuxtavoPereira](https://github.com/GuxtavoPereira) | **Arquitetura & Hooks / Dados:** Sessão segura (`SecureStore`), Biometria (`DeviceLockGate`), Sensores Nativos (`Camera`, `Location`, `Notifications`) e CI/CD |
| **Ary Gustavo Almeida Monteiro** | [@Ary-Gustavo](https://github.com/Ary-Gustavo) | **UI/UX & Design System:** Tema Material Design 3 verde-petróleo, Ergonomia Mobile-First (`Drawer` + `Tabs` + `Haptics`) e Acessibilidade |
| **Nathanael Santos Do Prado Pires** | [@nathan060](https://github.com/nathan060) | **Arquitetura & Integração de Dados:** Contratos da API (`Zod`), fluxos de autenticação e sincronização com o ecossistema Leperapia Clinic |
| **Clemerson dos Santos Coutinho** | [@Clemers0n](https://github.com/Clemers0n) | **Mobile Frontend Developer:** Telas de Consultas, Calendário, Cancelamento 24h, Perfil e Modo Offline (`AsyncStorage`) |
| **Kauã César Duarte dos Santos** | [Lepera-Organization](https://github.com/Lepera-Organization) | **Mobile Frontend Developer:** Implementação de telas, componentes de formulário, listagens e navegação com Expo Router |
| **Giovana Giglio Silva de Andrade** | [@PYTHOOONN](https://github.com/PYTHOOONN) | **QA & Documentação:** Testes no Expo Go, suíte de 50 testes automatizados, `README.md` e Documento dos 4 Pilares |
| **Dárlley Alves de Almeida** | [@owdarlley](https://github.com/owdarlley) | **QA & Validação Mobile:** Testes funcionais em dispositivo físico, revisão de fluxos nativos e apoio à documentação técnica |

---

## 📚 Documentação dos 4 Pilares e Qualidade (QA)

- 📄 **[Documento Oficial dos 4 Pilares & Checklist de Entrega (Motivação, Grupo/RACI, Desafios, Benchmarking/UVP)](docs/qa/quatro-pilares-e-recursos-nativos.md)**
- 🔒 [Isolamento de Sessão e SecureStore (`docs/qa/session.md`)](docs/qa/session.md)
- 🔔 [Notificações e Avisos do Paciente (`docs/qa/notifications.md`)](docs/qa/notifications.md)
- 🗓️ [Regras de Cancelamento 24h (`docs/qa/cancellation.md`)](docs/qa/cancellation.md)
- 👤 [Edição de Perfil e Validação (`docs/qa/profile.md`)](docs/qa/profile.md)
- 🔑 [Recuperação Nativa de Senha (`docs/qa/recovery.md`)](docs/qa/recovery.md)
- 🤖 [Build Android Online Conectada à API (`docs/qa/android-online.md`)](docs/qa/android-online.md)

### Comandos de Verificação Automatizada (50 Testes + Expo Doctor 20/20)
```bash
npm run check-types
npm run lint
npm test
npx expo install --check
npx expo-doctor
```

---

## ✅ Checklist de Entrega para os Alunos (07 de Dezembro)

- [x] O repositório no GitHub está público e acessível? (`https://github.com/Lepera-Organization/lepera-clinic-mobile`)
- [x] O comando `npx expo start` inicializa o projeto sem erros de dependência? (`20/20` no `expo-doctor`)
- [x] O aplicativo foi testado em dispositivo físico através do Expo Go / APK Android?
- [x] Todas as telas descritas no fluxo funcionam e possuem navegação de retorno?
- [x] Se o projeto tem versão web, os recursos nativos obrigatórios foram implementados? (Todos os 7 recursos nativos implementados)
- [x] O arquivo `README.md` contém instruções de execução e imagens das telas?
- [x] O documento/apresentação contempla os 4 Pilares (Motivação, Grupo, Desafios, Benchmarking/Diferencial)? ([`docs/qa/quatro-pilares-e-recursos-nativos.md`](docs/qa/quatro-pilares-e-recursos-nativos.md))
- [x] Todos os membros do grupo possuem commits/contribuições registrados no projeto?
