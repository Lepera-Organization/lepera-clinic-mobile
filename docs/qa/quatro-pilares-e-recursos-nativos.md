# Documento de Arquitetura Mobile, 4 Pilares e Recursos Nativos Exclusivos

Revisão: 30/11/2026 · Versão do Aplicativo: **0.3.0** (`com.leperapia.paciente` · Expo SDK 58 / React Native 0.88).

---

## 1. Justificativa de Instalação: 7 Recursos Nativos Exclusivos (Ausentes na Web)

O aplicativo **Leperapia Paciente** não é um empacotamento WebView do portal web: ele foi construído em **React Native + Expo SDK 58 + React Native Paper 5 (MD3)** e implementa **7 recursos nativos de hardware e sistema operacional** exclusivos para smartphone:

| # | Exigência Obrigatória | Módulo / Pacote Expo | Onde Está Implementado no Código | Comportamento Nativo Exclusivo |
| --- | --- | --- | --- | --- |
| **1** | **Câmera & Leitura Óptica** | `expo-camera` (`CameraView` com `barcodeScannerSettings: { barcodeTypes: ["qr"] }`) | [src/components/visit-tools.native.tsx](../src/components/visit-tools.native.tsx), [src/app/(tabs)/visit.tsx](../src/app/(tabs)/visit.tsx) e [src/lib/visit.ts](../src/lib/visit.ts) | Scanner óptico em tempo real na aba **Visita**: solicita permissão de câmera em primeiro plano, pausa automaticamente quando o app vai para segundo plano (`AppState`), valida criptograficamente o QR oficial da clínica (`isClinicQr`) e aciona resposta háptica e atalho direto. |
| **2** | **Geolocalização & Mapas** | `expo-location` (`requestForegroundPermissionsAsync`, `getCurrentPositionAsync(Accuracy.High)`) + `Linking` (Google Maps / Apple Maps) | [src/components/visit-tools.native.tsx](../src/components/visit-tools.native.tsx) e [src/lib/visit.ts](../src/lib/visit.ts) | Coleta coordenadas GPS de alta precisão (`latitude`, `longitude`, `accuracy`), calcula a **distância geodésica Haversine (`distanceInMetres`)** até a Leperapia Clinic (`CLINIC_COORDINATES`) e até a vaga onde o paciente estacionou (**Onde estacionei**), abrindo navegação passo a passo no aplicativo nativo de mapas. |
| **3** | **Autenticação Biométrica** | `expo-local-authentication` (`hasHardwareAsync`, `isEnrolledAsync`, `authenticateAsync` com `BIOMETRIC_STRONG`) + `expo-secure-store` | [src/providers/device-lock.tsx](../src/providers/device-lock.tsx), [src/app/security.tsx](../src/app/security.tsx) e [src/app/_layout.tsx](../src/app/_layout.tsx) | Portão biométrico (`DeviceLockGate`) vinculado ao ciclo de vida do sistema operacional: ao minimizar ou alternar de aplicativo (`AppState -> background`), o portal é bloqueado imediatamente e exige impressão digital ou reconhecimento facial forte para reexibir os dados do paciente. |
| **4** | **Notificações na Bandeja do SO** | `expo-notifications` (`setNotificationChannelAsync`, `scheduleNotificationAsync`, `SchedulableTriggerInputTypes.DATE`) | [src/lib/appointment-reminders.ts](../src/lib/appointment-reminders.ts), [src/lib/reminder-time.ts](../src/lib/reminder-time.ts) e [src/components/appointment-reminder-button.tsx](../src/components/appointment-reminder-button.tsx) | Canal Android dedicado (`compromissos`) com visibilidade de tela de bloqueio `PRIVATE` (sem expor diagnóstico ou nome do psicólogo na tela bloqueada). Agenda lembretes locais 30 minutos antes da consulta, reconcilia automaticamente se a consulta for cancelada/remarcada e limpa alertas no logout. |
| **5** | **Feedback Tátil & Háptico** | `expo-haptics` (`selectionAsync`, `impactAsync`, `notificationAsync`) | [src/components/visit-tools.native.tsx](../src/components/visit-tools.native.tsx), [src/components/offline-preparation.tsx](../src/components/offline-preparation.tsx), [src/components/appointment-reminder-button.tsx](../src/components/appointment-reminder-button.tsx), [src/app/(tabs)/calendar.tsx](../src/app/(tabs)/calendar.tsx), [src/components/cancel-appointment-dialog.tsx](../src/components/cancel-appointment-dialog.tsx) e [src/providers/device-lock.tsx](../src/providers/device-lock.tsx) | Resposta mecânica tátil diferenciada por criticidade: `selectionAsync` ao marcar itens do checklist e ativar lembretes, `impactAsync(Medium)` ao fixar coordenada GPS, `NotificationFeedbackType.Success` ao reconhecer QR Code / enviar solicitação / salvar rascunho / desbloquear biometria e `Warning` ao confirmar cancelamento de consulta. |
| **6** | **Modo Offline & Cache Local** | `@react-native-async-storage/async-storage` (`AsyncStorage.getItem`, `setItem`, `removeItem`) | [src/components/offline-preparation.tsx](../src/components/offline-preparation.tsx), [src/app/prepare.tsx](../src/app/prepare.tsx), [src/app/login.tsx](../src/app/login.tsx) e [src/app/_layout.tsx](../src/app/_layout.tsx) | Tela **Preparar minha visita** acessível tanto dentro da sessão quanto na tela de login e na tela de reconexão offline (`ReconnectScreen`): persiste localmente no dispositivo o checklist pré-consulta (`leperapia.device.visit-checklist.v1`) e o **rascunho pessoal de anotações para a sessão** (`leperapia.device.visit-draft-note.v1`) sem exigir conexão imediata à internet. |
| **7** | **Ergonomia Mobile-First (Drawer + Tabs + Gestos)** | `react-native-drawer-layout` + `react-native-gesture-handler` + `expo-router` (`Tabs`) + `react-native-safe-area-context` | [src/components/patient-menu.tsx](../src/components/patient-menu.tsx), [src/app/(tabs)/_layout.tsx](../src/app/(tabs)/_layout.tsx) e [src/components/screen.tsx](../src/components/screen.tsx) | Combina **Gaveta Lateral por gesto de arrasto (`Drawer`)** + botão de menu no topo + tratamento do botão físico Voltar do Android (`BackHandler`) com **Barra de Abas Inferior (`Tabs`)** adaptada à área segura (`useSafeAreaInsets`), gesto *pull-to-refresh* (`RefreshControl`) e alvos de toque de no mínimo `44–48dp`. |

---

## 2. Os 4 Pilares de Engenharia e Divisão de Responsabilidades da Equipe

O desenvolvimento do aplicativo foi organizado em **4 pilares complementares**, garantindo separação limpa entre interface, navegação, estado/persistência e qualidade:

### Pilar 1 — UI/UX & Design System
- **Escopo e Entregas:**
  - Tema Material Design 3 (`React Native Paper 5`) customizado com a paleta institucional verde-petróleo da Leperapia nos modos claro e escuro ([src/providers/theme.tsx](../src/providers/theme.tsx)).
  - Componentes visuais reutilizáveis com ergonomia tátil (`minHeight: 44–48dp`), cabeçalho padronizado com suporte à gaveta lateral e alternância de tema ([src/components/screen.tsx](../src/components/screen.tsx)), pílulas semânticas de status ([src/components/status-pill.tsx](../src/components/status-pill.tsx)) e cartões de consulta com lembrete integrado ([src/components/appointment-card.tsx](../src/components/appointment-card.tsx)).
  - Acessibilidade nativa (`accessibilityRole`, `accessibilityLabel`, `accessibilityLiveRegion="polite"`, `accessibilityState`).

### Pilar 2 — Mobile Frontend Developer (Telas, Fluxos e Navegação)
- **Escopo e Entregas:**
  - Arquitetura de rotas tipadas com **Expo Router** (`typedRoutes: true`), protegendo rotas autenticadas com `Stack.Protected` ([src/app/_layout.tsx](../src/app/_layout.tsx)).
  - Navegação híbrida **Mobile-First**:
    - **Abas Inferiores (`Tabs`):** *Início* (`index`), *Consultas* (`appointments`), *Calendário* (`calendar`), *Visita* (`visit`), *Avisos* (`notifications`) e *Perfil* (`profile`) ([src/app/(tabs)/_layout.tsx](../src/app/(tabs)/_layout.tsx)).
    - **Gaveta Lateral (`Drawer` com gestos touch):** Acesso rápido a *Minha visita (QR e GPS)*, *Preparar visita offline* (`/prepare`) e *Bloqueio biométrico* (`/security`) ([src/components/patient-menu.tsx](../src/components/patient-menu.tsx)).
  - Fluxos de leitura óptica de QR Code e GPS ([src/components/visit-tools.native.tsx](../src/components/visit-tools.native.tsx)), solicitação de horário presencial ([src/app/(tabs)/calendar.tsx](../src/app/(tabs)/calendar.tsx)), cancelamento com antecedência de 24h ([src/components/cancel-appointment-dialog.tsx](../src/components/cancel-appointment-dialog.tsx)), edição agrupada de perfil ([src/components/edit-profile-dialog.tsx](../src/components/edit-profile-dialog.tsx)) e recuperação nativa de senha ([src/app/forgot-password.tsx](../src/app/forgot-password.tsx), [src/app/reset-password.tsx](../src/app/reset-password.tsx)).

### Pilar 3 — Arquitetura, Hooks, Estado e Persistência Local
- **Escopo e Entregas:**
  - Custom Hook `useResource` ([src/hooks/use-resource.ts](../src/hooks/use-resource.ts)) com `useState`, `useEffect` e `useFocusEffect` para recarregamento seguro ao focar abas e prevenção de condições de corrida.
  - Controlador determinístico de sessão ([src/lib/auth-controller.ts](../src/lib/auth-controller.ts)) integrado via `useSyncExternalStore` ([src/providers/auth.tsx](../src/providers/auth.tsx)) e `expo-secure-store` ([src/lib/session.ts](../src/lib/session.ts)), isolando respostas atrasadas por revisão (`revision`) e limpando credenciais e lembretes no logout.
  - Persistência offline com `AsyncStorage` ([src/components/offline-preparation.tsx](../src/components/offline-preparation.tsx)) para checklist e rascunhos pessoais de sessão sem internet.
  - Gerenciador serializado de notificações locais agendadas ([src/lib/appointment-reminders.ts](../src/lib/appointment-reminders.ts)) e bloqueio biométrico por ciclo de `AppState` ([src/providers/device-lock.tsx](../src/providers/device-lock.tsx)).
  - Validação estrita de contratos HTTP com **Zod** ([src/lib/contracts.ts](../src/lib/contracts.ts)).

### Pilar 4 — QA, Testes Automatizados e Documentação
- **Escopo e Entregas:**
  - **50 testes unitários automatizados** (`npm test` via Node Test Runner com TypeScript nativo) cobrindo:
    - Isolamento de sessão, concorrência de login/logout e bloqueio biométrico ([tests/auth-controller.test.mjs](../tests/auth-controller.test.mjs));
    - Regras de 24 horas para cancelamento e limites de payload ([tests/appointment-cancellation.test.mjs](../tests/appointment-cancellation.test.mjs));
    - Validação e diff mínimo de edição de perfil ([tests/profile-form.test.mjs](../tests/profile-form.test.mjs));
    - Contratos e roteamento seguro de avisos ([tests/notifications.test.mjs](../tests/notifications.test.mjs));
    - Recuperação nativa de senha ([tests/password-recovery.test.mjs](../tests/password-recovery.test.mjs));
    - Cálculo de janela de 30 minutos e reconciliação de lembretes locais ([tests/reminder-time.test.mjs](../tests/reminder-time.test.mjs));
    - Validação óptica do QR Code oficial e cálculo geodésico Haversine de proximidade GPS ([tests/visit.test.mjs](../tests/visit.test.mjs)).
  - Pipeline de Integração Contínua ([.github/workflows/ci.yml](../.github/workflows/ci.yml)) validando tipos (`tsc --noEmit`), lint (`expo lint`), 50 testes, `expo-doctor`, `npm audit` e exportação completa dos bundles Web e Android.
  - Roteiros de validação manual no Expo Go e evidências em `docs/qa/`.

---

## 3. Roteiro Rápido de Demonstração no Expo Go / APK (Checklist dos 7 Recursos)

1. **Ergonomia Mobile-First (Tabs + Drawer por Gesto):**
   - Faça login como paciente (`lucas.paciente@email.com` / `Senha@123`).
   - Navegue pelas **6 abas inferiores** (*Início*, *Consultas*, *Calendário*, *Visita*, *Avisos*, *Perfil*) e arraste a borda esquerda da tela (ou toque no ícone `☰` no topo) para abrir a **Gaveta Lateral (Drawer)**.
2. **Câmera & Leitura Óptica (`expo-camera`) + Haptics:**
   - Abra a aba **Visita** (ou pelo Drawer → *Minha visita (QR e GPS)*) e toque em **Ler QR da clínica**.
   - Aponte a câmera para o QR Code de `https://lepera-clinic.vercel.app`: o app vibra (`Haptics.NotificationFeedbackType.Success`), reconhece o domínio oficial e habilita o botão **Abrir site oficial**.
3. **Geolocalização & Mapas (`expo-location`):**
   - Na mesma aba **Visita**, toque em **Marcar onde estacionei (GPS)**.
   - O app coleta as coordenadas GPS de alta precisão, exibe a precisão em metros, calcula a **distância até a clínica** e permite tocar em **Navegar até a clínica no mapa** ou **Abrir rota até meu veículo** no Google Maps / Apple Maps.
4. **Modo Offline & Cache Local (`AsyncStorage`) + Haptics:**
   - Toque em **Abrir preparação offline** (também disponível na tela de login como **Preparar minha visita offline** e na tela de reconexão quando sem internet).
   - Marque os itens do checklist (sentindo o feedback tátil) e escreva uma anotação em **Rascunho offline para a sessão**, tocando em **Salvar rascunho no aparelho**. Feche e reabra a tela para comprovar a persistência local via `AsyncStorage`.
5. **Notificações Locais Agendadas (`expo-notifications`):**
   - Abra a aba **Consultas** e, em uma consulta futura agendada/confirmada, toque em **Lembrar 30 min antes**.
   - O app solicita permissão do sistema operacional, cria o canal privado `compromissos` e agenda o alerta local na bandeja do celular.
6. **Autenticação Biométrica (`expo-local-authentication`):**
   - Abra a aba **Perfil** → **Bloqueio biométrico do aplicativo** (ou Drawer → *Bloqueio biométrico*) e toque em **Ativar biometria**.
   - Confirme sua impressão digital / Face ID e toque em **Bloquear agora** (ou minimize e volte ao app): a tela de bloqueio exige a biometria do aparelho antes de exibir qualquer dado do paciente.
