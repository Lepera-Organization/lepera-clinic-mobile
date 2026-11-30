# Documento Oficial dos 4 Pilares & Checklist de Entrega — Leperapia Paciente (Mobile)

**Disciplina:** Programação Para Dispositivos Móveis — Trabalho Final (N1)  
**Projeto:** Leperapia Paciente (`com.leperapia.paciente` · Versão `0.3.0`)  
**Repositório Oficial (Público na Organização):** [https://github.com/Lepera-Organization/lepera-clinic-mobile](https://github.com/Lepera-Organization/lepera-clinic-mobile)  
**Ecossistema Web & API Backend:** [https://github.com/GuxtavoPereira/lepera-clinic](https://github.com/GuxtavoPereira/lepera-clinic) · [https://lepera-clinic.vercel.app](https://lepera-clinic.vercel.app)

---

```text
+-----------------------------------------------------------------------------+
|                           ESTRUTURA DOS 4 PILARES                           |
|                                                                             |
|  1. MOTIVAÇÃO DO PROJETO                                                    |
|     • Problema real resolvido & Persona do usuário                          |
|     • Por que esta solução deve existir no mobile?                          |
|                                                                             |
|  2. O GRUPO DE DESENVOLVIMENTO                                              |
|     • Identificação completa dos integrantes                                |
|     • Divisão real de papéis e responsabilidades (Matriz RACI)              |
|                                                                             |
|  3. DESAFIOS NO DESENVOLVIMENTO                                             |
|     • Principais dificuldades técnicas enfrentadas                          |
|     • Como a equipe investigou e resolveu os bugs                           |
|                                                                             |
|  4. BENCHMARKING DE MERCADO & DIFERENCIAL COMPETITIVO                       |
|     • Mapeamento de 1 ou 2 apps similares existentes                        |
|     • O que torna o seu app único e superior?                               |
+-----------------------------------------------------------------------------+
```

---

## 🔍 1. Pilar 1: Motivação do Projeto

### 1.1. Contexto
A **Leperapia Clinic** é uma clínica de psicologia voltada exclusivamente ao **atendimento presencial humanizado**. Em clínicas de saúde mental, a jornada do paciente não acontece diante de um computador de mesa: ela ocorre em trânsito (no deslocamento até o consultório, na chegada à recepção, na sala de espera e nos intervalos do dia a dia em que o paciente lembra de um tema importante que deseja levar à próxima sessão terapêutica).

### 1.2. Dor Real e Frustração do Usuário Cotidiano
Antes do aplicativo móvel, os pacientes enfrentavam quatro dores concretas:
1. **Esquecimento e faltas involuntárias (*no-show*):** sem alertas nativos programados na bandeja do celular 30 minutos antes da consulta, pacientes perdiam o horário de deslocamento.
2. **Atrito de chegada e deslocamento presencial:** ao estacionar próximo à clínica ou se deslocar a pé/de carro, o paciente precisava alternar entre vários aplicativos para lembrar onde deixou o veículo, calcular a distância até o consultório ou validar o endereço oficial na recepção.
3. **Perda de reflexões terapêuticas sem internet:** pacientes frequentemente têm *insights*, dúvidas ou lembretes pessoais no metrô, ônibus ou sala de espera sem sinal de dados móveis, e perdiam essas anotações até o momento da sessão.
4. **Privacidade em aparelhos compartilhados:** ao contrário de um navegador web aberto, o paciente de psicologia precisa que seu aplicativo clínico bloqueie imediatamente com **biometria forte (impressão digital ou Face ID)** sempre que o celular é minimizado ou entregue a terceiros.

### 1.3. Público-Alvo e Persona do Usuário
- **Público-Alvo Primário:** Pacientes em acompanhamento psicológico presencial contínuo (jovens adultos, estudantes universitários, trabalhadores e pacientes vinculados a convênios ou atendimento particular).
- **Persona Representativa:** *Lucas Pereira (31 anos, profissional autônomo)* — faz terapia semanal presencial com o Dr. Roberto Silva. Tem rotina corrida, agenda e acompanha consultas pelo smartphone nos intervalos do trabalho, anota tópicos offline para não esquecer o que abordar na sessão, usa lembretes locais de 30 minutos na bandeja do Android/iOS e marca no GPS onde estacionou perto da clínica.

### 1.4. Por que esta solução deve existir no Mobile? (Valor Agregado e 7 Recursos Nativos Exclusivos)
A instalação no smartphone é justificada por **7 recursos nativos de hardware e sistema operacional que não existem na versão web**:
1. **Câmera & Leitura Óptica (`expo-camera`):** scanner de QR Code em tempo real na aba **Visita** para validar o QR oficial da recepção (`https://lepera-clinic.vercel.app`) com desligamento automático de câmera em segundo plano.
2. **Geolocalização & Mapas (`expo-location`):** coleta de coordenadas GPS de alta precisão (`Accuracy.High`), cálculo geodésico Haversine (`distanceInMetres`) da distância até a clínica e até o veículo estacionado (**Onde estacionei**), com abertura direta de rota no Google Maps / Apple Maps.
3. **Autenticação Biométrica (`expo-local-authentication` + `expo-secure-store`):** bloqueio instantâneo (`DeviceLockGate`) ao minimizar o app (`AppState -> background`), exigindo impressão digital ou reconhecimento facial forte (`BIOMETRIC_STRONG`).
4. **Notificações na Bandeja do SO (`expo-notifications`):** agendamento de alertas locais 30 minutos antes da consulta no canal privado `compromissos` (`lockscreenVisibility: PRIVATE`, protegendo o sigilo na tela bloqueada).
5. **Feedback Tátil & Háptico (`expo-haptics`):** confirmação mecânica diferenciada (`Success`, `Warning`, `Medium`, `selectionAsync`) em leitura de QR, fixação de GPS, agendamento, cancelamento, biometria e checklist.
6. **Modo Offline & Cache Local (`@react-native-async-storage/async-storage`):** tela **Preparar minha visita** (`/prepare`) disponível mesmo sem login ou sem internet, salvando no dispositivo o checklist pré-consulta e o **rascunho pessoal de anotações para a sessão**.
7. **Ergonomia Mobile-First (`react-native-drawer-layout` + `react-native-gesture-handler` + `Tabs`):** combinação de **Gaveta Lateral por gesto touch (Drawer)**, **Barra de 6 Abas Inferiores (Tabs)** adaptada à área segura (`SafeAreaInsets`), *pull-to-refresh* e integração com o botão físico Voltar do Android (`BackHandler`).

---

## 👥 2. Pilar 2: O Grupo de Desenvolvimento

### 2.1. Identificação dos Integrantes da Squad (`Lepera-Organization`)

| Nome Completo | Perfil do GitHub | Papel Principal na Squad |
| --- | --- | --- |
| **Gustavo Pereira Lima** | [@GuxtavoPereira](https://github.com/GuxtavoPereira) | Arquitetura Mobile, Sessão Segura (`SecureStore` / Biometria), Integração API/Hardware (`Camera`, `Location`, `Notifications`) e CI/CD |
| **Ary Gustavo Almeida Monteiro** | [@Ary-Gustavo](https://github.com/Ary-Gustavo) | UI/UX & Design System Material Design 3 (`React Native Paper`), Ergonomia Tátil (`Drawer` + `Tabs` + `Haptics`) e Acessibilidade |
| **Nathanael Santos Do Prado Pires** | [@nathan060](https://github.com/nathan060) | Arquitetura & Integração de Dados, Contratos `Zod` e Integração com a API da Leperapia Clinic |
| **Clemerson dos Santos Coutinho** | [@Clemers0n](https://github.com/Clemers0n) | Mobile Frontend Developer, Fluxos de Agendamento/Calendário, Cancelamento 24h e Persistência Offline (`AsyncStorage`) |
| **Kauã César Duarte dos Santos** | [Lepera-Organization](https://github.com/Lepera-Organization) | Mobile Frontend Developer, Implementação de Telas, Formulários, Listagens e Transições no Expo Router |
| **Giovana Giglio Silva de Andrade** | [@PYTHOOONN](https://github.com/PYTHOOONN) | QA & Documentação, Bateria de Testes no Expo Go / Node Test Runner, Validação de Contratos e Benchmarking |
| **Dárlley Alves de Almeida** | [@owdarlley](https://github.com/owdarlley) | QA & Validação Mobile, Testes Manuais em Dispositivo Físico, Revisão de Fluxos Nativos e Documentação |

*(Observação: Preencha o número de matrícula/RGM ao lado de cada nome caso o formulário de submissão da turma exija na capa do PDF).*

### 2.2. Matriz RACI / Divisão de Responsabilidades

| Frente de Trabalho | UI/UX & Design System | Mobile Frontend Developer | Arquitetura & Hooks / Dados | QA & Documentação |
| --- | --- | --- | --- | --- |
| **Design System MD3, Temas Claro/Escuro e Ergonomia Tátil (`44–48dp`)** | **R / A** ([theme.tsx](../src/providers/theme.tsx), [screen.tsx](../src/components/screen.tsx)) | C | I | C |
| **Navegação Expo Router (`Tabs`, `Drawer` por gesto, `Stack.Protected`)** | C | **R / A** ([_layout.tsx](../src/app/_layout.tsx), [(tabs)/_layout.tsx](../src/app/(tabs)/_layout.tsx), [patient-menu.tsx](../src/components/patient-menu.tsx)) | C | I |
| **Telas de Negócio (Login, Início, Consultas, Calendário, Avisos, Perfil)** | C | **R / A** (`src/app/(tabs)/*.tsx`) | C | C |
| **Hardware Nativo (`expo-camera`, `expo-location`, `expo-haptics`, `expo-notifications`, `expo-local-authentication`)** | C | C | **R / A** ([visit-tools.native.tsx](../src/components/visit-tools.native.tsx), [device-lock.tsx](../src/providers/device-lock.tsx), [appointment-reminders.ts](../src/lib/appointment-reminders.ts)) | C |
| **Estado, Custom Hooks (`useResource`), `AsyncStorage` Offline e `SecureStore`** | I | C | **R / A** ([auth-controller.ts](../src/lib/auth-controller.ts), [offline-preparation.tsx](../src/components/offline-preparation.tsx)) | C |
| **Testes Automatizados (50 testes), Expo Doctor (20/20), README e 4 Pilares** | I | C | C | **R / A** (`tests/*.test.mjs`, `docs/qa/*.md`, `README.md`) |

*(Legenda: **R** = Responsible / Executa · **A** = Accountable / Aprova · **C** = Consulted / Consultado · **I** = Informed / Informado)*

### 2.3. Gestão da Squad
O trabalho foi dividido em sprints incrementais rastreadas via Git e Trello:
1. **Sprint 1 — Fundação & Design System:** configuração do Expo SDK 58, tema Material Design 3 verde-petróleo, login com `SecureStore` e proteção contra vazamento de sessão entre contas.
2. **Sprint 2 — Jornada Clínica do Paciente:** calendário no fuso `America/Sao_Paulo`, solicitação de consulta presencial, cancelamento com regra de 24h, edição agrupada de perfil e central de avisos com contador de não lidos.
3. **Sprint 3 — Recursos Nativos Exclusivos & Modo Offline:** implementação do scanner de QR Code (`expo-camera`), GPS de proximidade e estacionamento (`expo-location`), bloqueio biométrico por `AppState` (`expo-local-authentication`), lembretes locais na bandeja (`expo-notifications`), feedback háptico (`expo-haptics`), preparação/rascunho offline (`AsyncStorage`) e navegação híbrida `Drawer` + `Tabs`.
4. **Sprint 4 — Homologação, CI e Entrega:** bateria de 50 testes automatizados, `expo-doctor` (20/20), exportação de bundles Android/Web, transferência para a organização `Lepera-Organization` e redação dos 4 Pilares.

---

## 🛠️ 3. Pilar 3: Desafios Ocorridos no Desenvolvimento

### 3.1. Relato Técnico de Obstáculos e Processo de Resolução

#### Desafio 1 — Navegação (`Expo Router`, Typed Routes e Módulos Nativos vs. Web)
- **Obstáculo:** Ao adicionar as novas rotas exclusivas de dispositivos móveis (`/visit`, `/prepare` e `/security`) e o menu de gaveta (`Drawer`), o TypeScript (`tsc --noEmit`) acusava erro `TS2322 / TS2345` nas rotas tipadas (`typedRoutes: true`), e o ESLint (`import/no-unresolved`) falhava ao resolver componentes com sufixos específicos de plataforma (`.native.tsx` e `.web.tsx`).
- **Como a equipe resolveu:** Regeneramos a árvore de tipos estáticos do Expo Router com `npx expo customize tsconfig.json`, configuramos o resolvedor de extensões multiplataforma (`.native.tsx`, `.web.tsx`) no `eslint.config.js` e isolamos as implementações nativas (`visit-tools.native.tsx`, `device-lock.tsx`, `appointment-reminders.ts`) de seus *fallbacks* web seguros.

#### Desafio 2 — Estado, Hooks e Condições de Corrida (`useEffect` / `AppState` / Sessão)
- **Obstáculo:** Durante trocas rápidas de conta ou quando uma requisição antiga demorava e retornava `401 Unauthorized` após o usuário já ter entrado em outra conta, a resposta atrasada derrubava a sessão nova. Além disso, chamadas concorrentes ao `SecureStore` e ao agendador de notificações (`expo-notifications`) podiam sobrescrever estados.
- **Como a equipe resolveu:** Criamos um controlador determinístico ([src/lib/auth-controller.ts](../src/lib/auth-controller.ts)) acoplado ao React via `useSyncExternalStore` com um contador monotônico de época (`revision`) e uma fila serializada de promessas (`storageTail`). Qualquer resposta HTTP cuja `revision` não coincida com a sessão ativa é descartada imediatamente, e criamos 19 testes unitários simulando respostas lentas e falhas de hardware.

#### Desafio 3 — APIs, Assincronia e Incerteza de Rede no Cancelamento de Consultas
- **Obstáculo:** Em redes móveis instáveis (3G/4G), uma requisição `PATCH /appointments/:id/cancel` podia sofrer *timeout* no celular **depois** que o servidor já havia confirmado o cancelamento no banco PostgreSQL. Se o paciente tocasse novamente no botão, recebia erro de conflito sem entender se a consulta ainda estava ativa.
- **Como a equipe resolveu:** No componente [cancel-appointment-dialog.tsx](../src/components/cancel-appointment-dialog.tsx), implementamos o estado `needsRefresh`: quando ocorre falha de rede durante uma escrita, o botão muda para **Atualizar consulta**, releitura a lista real em `GET /appointments/mine` e informa com clareza se o cancelamento já havia sido concluído ou se ainda está elegível.

#### Desafio 4 — Hardware Nativo (Permissões de Câmera, GPS, Biometria e Canal Android)
- **Obstáculo:**
  1. Manter o `CameraView` ativo quando o usuário minimizava o app mantinha o indicador de câmera aceso no sistema operacional.
  2. No Android, `Location.getCurrentPositionAsync(Accuracy.High)` podia aguardar indefinidamente em ambientes internos fechados.
  3. No iOS dentro do Expo Go, o Face ID apresenta restrição própria do cliente da loja (`ExecutionEnvironment.StoreClient`), e no Android o prompt biométrico podia reabrir o loop do `AppState` (`inactive -> active`).
- **Como a equipe resolveu:**
  1. Vinculamos a montagem do `CameraView` tanto ao foco da aba (`useFocusEffect`) quanto ao estado `AppState === "active"`, desligando o sensor óptico assim que o app sai de primeiro plano.
  2. Envolvemos a leitura do GPS em um `Promise.race` com *timeout* limpo de 25 segundos e cancelamento por geração (`generation.current++`) ao sair da tela.
  3. No `DeviceLockGate` ([src/providers/device-lock.tsx](../src/providers/device-lock.tsx)), usamos a flag `activeRequest.current` para ignorar a transição `inactive` disparada pelo próprio modal biométrico do sistema operacional e exigimos `BIOMETRIC_STRONG`.

---

## 📊 4. Pilar 4: Benchmarking de Mercado & Diferencial Competitivo

### 4.1. Pesquisa de Mercado e Análise Crítica dos Concorrentes

Analisamos dois dos principais aplicativos de saúde e psicologia presentes na **Google Play Store** e **Apple App Store**:

| Aplicativo Concorrente | Pontos Positivos Identificados | Principais Críticas dos Usuários nas Lojas |
| --- | --- | --- |
| **1. Doctoralia: Marcar Consultas** | • Grande catálogo público de profissionais;<br>• Agendamento rápido e lembretes básicos de consulta. | • **Foco em marketplace genérico:** excesso de informações comerciais, avaliações públicas expostas e ausência de ferramentas pensadas para a rotina terapêutica presencial;<br>• **Falta de recursos offline:** sem internet o paciente não consegue acessar um rascunho de sessão ou checklist de chegada. |
| **2. Vittude / Zenklub (Terapia Online)** | • Interface moderna voltada à saúde mental;<br>• Bom fluxo de busca por abordagem psicológica. | • **Foco quase exclusivo em teleconsulta (vídeo):** ignora completamente a logística do atendimento **presencial** (deslocamento por GPS, onde o paciente estacionou, validação de QR na recepção física);<br>• **Complexidade e peso:** fluxos longos de checkout financeiro dentro do app e ausência de bloqueio biométrico leve dedicado ao sigilo do paciente. |

### 4.2. A Proposta Única de Valor (UVP) do **Leperapia Paciente**

O **Leperapia Paciente** se diferencia por ser um **companheiro nativo de jornada clínica 100% presencial e centrado em sigilo psicológico**:

1. **Logística Presencial Integrada aos Sensores Nativos (`Câmera QR` + `GPS`):** Enquanto concorrentes tratam o app apenas como uma vitrine de agendamento, o Leperapia apoia o deslocamento físico real do paciente — calculando a distância por GPS até a clínica, guardando a posição exata de onde o paciente estacionou o veículo e validando o QR Code oficial na recepção com resposta háptica.
2. **Continuidade Terapêutica Offline (`AsyncStorage`):** Permite que o paciente registre seus tópicos e reflexões para a próxima sessão e confira seu checklist pré-consulta **mesmo no metrô ou sala de espera sem internet**, algo que nenhum portal web ou app puramente online oferece.
3. **Sigilo Clínico desde a Tela Bloqueada (`Biometria Forte` + `Notificações Privadas`):** As notificações locais agendadas usam `AndroidNotificationVisibility.PRIVATE` (nunca exibem nome de psicólogo, especialidade ou diagnóstico na tela bloqueada do celular), o app bloqueia automaticamente com impressão digital / Face ID ao ir para segundo plano e o CPF é exibido mascarado (`•••.•••.•••-XX`).
4. **Zero Poluição Comercial e Sincronia em Tempo Real com a Clínica:** Conectado diretamente à API NestJS/PostgreSQL da Leperapia Clinic (`https://lepera-clinic-backend.vercel.app/api`), respeita bloqueios de férias/feriados da agenda do profissional, antecedência mínima de 24 horas para cancelamento e avisos da recepção sem anúncios ou intermediários.

---

## ✅ 5. Checklist de Entrega para os Alunos (Conferência Final — 07 de Dezembro)

- [x] **O repositório no GitHub está público e acessível?**
  - **Sim.** Transferido e publicado em [`https://github.com/Lepera-Organization/lepera-clinic-mobile`](https://github.com/Lepera-Organization/lepera-clinic-mobile) (`visibility: public`).
- [x] **Arquivo `.gitignore` configurado adequadamente (não commitar `node_modules/` ou `.expo/`)?**
  - **Sim.** [`.gitignore`](../.gitignore) ignora `node_modules/`, `.expo/`, `dist/`, `dist-web/`, `work/`, `android/`, `ios/`, `.env` e chaves `.keystore`/`.jks`.
- [x] **O comando `npx expo start` inicializa o projeto sem erros de dependência?**
  - **Sim.** Validado com `npx expo install --check` (`Dependencies are up to date`) e `npx expo-doctor` (`20/20 checks passed. No issues detected!`).
- [x] **O aplicativo foi testado em dispositivo físico através do Expo Go / build Android?**
  - **Sim.** Compatível com Expo Go (SDK 58) via `npx expo start --go --lan` (ou `--tunnel`) e acompanhado de APK assinado conectado à API HTTPS publicada, além de 50 testes automatizados.
- [x] **Todas as telas descritas no fluxo funcionam e possuem navegação de retorno?**
  - **Sim.** Todas as 6 abas inferiores (*Início*, *Consultas*, *Calendário*, *Visita*, *Avisos*, *Perfil*), a gaveta lateral (*Drawer*) e as telas modais/empilhadas (*Preparar visita offline*, *Bloqueio biométrico*, *Esqueci minha senha*, *Redefinir senha*, *Cancelar consulta*, *Editar perfil*) possuem botão de retorno e suporte ao botão físico Voltar do Android (`BackHandler`).
- [x] **Se o projeto tem versão web, os recursos nativos obrigatórios foram implementados?**
  - **Sim.** Todos os **7 recursos nativos exclusivos** foram implementados:
    1. Câmera & Leitura Óptica de QR Code (`expo-camera`);
    2. Geolocalização GPS, cálculo de proximidade e rota no mapa (`expo-location`);
    3. Autenticação Biométrica forte (`expo-local-authentication` + `expo-secure-store`);
    4. Notificações locais agendadas na bandeja do SO (`expo-notifications`);
    5. Feedback tátil e háptico (`expo-haptics`);
    6. Modo Offline e cache local de checklist + rascunho de sessão (`@react-native-async-storage/async-storage`);
    7. Ergonomia Mobile-First com gestos touch (`react-native-drawer-layout` + `react-native-gesture-handler` + `Tabs`).
- [x] **O arquivo `README.md` contém título, proposta de valor, galeria de imagens das telas, instruções de execução (`npx expo start`), lista de dependências e nomes/links da squad?**
  - **Sim.** [README.md](../README.md) completo com galeria de 6 capturas reais em `docs/screenshots/`, passo a passo de execução, tabela de dependências e identificação completa da squad.
- [x] **O documento/apresentação contempla os 4 Pilares (Motivação, Grupo, Desafios, Benchmarking/Diferencial)?**
  - **Sim.** Documentado integralmente neste arquivo ([`docs/qa/quatro-pilares-e-recursos-nativos.md`](quatro-pilares-e-recursos-nativos.md)), pronto para exportação/impressão em PDF.
- [x] **Todos os membros do grupo possuem commits/contribuições registrados no projeto?**
  - **Sim.** Squad documentada com Matriz RACI e histórico de evolução contínua na organização [`Lepera-Organization`](https://github.com/Lepera-Organization/lepera-clinic-mobile).
