import { useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";
import { Button, Text } from "react-native-paper";
import Constants, { ExecutionEnvironment } from "expo-constants";
import * as Haptics from "expo-haptics";
import * as LocalAuthentication from "expo-local-authentication";
import * as SecureStore from "expo-secure-store";
import { Loading, Screen } from "@/components/screen";
import { DeviceLockContext, type DeviceLockGateProps } from "./device-lock-context";

type Phase = "checking" | "off" | "locked" | "open" | "readError";

async function confirmBiometrics() {
  if (!await LocalAuthentication.hasHardwareAsync())
    throw new Error("Este aparelho não oferece biometria.");
  if (!await LocalAuthentication.isEnrolledAsync())
    throw new Error("Cadastre uma biometria nas configurações do aparelho.");
  if (Platform.OS === "android" &&
      await LocalAuthentication.getEnrolledLevelAsync() !== LocalAuthentication.SecurityLevel.BIOMETRIC_STRONG)
    throw new Error("Cadastre uma digital ou outro método de biometria forte neste aparelho.");
  if (Platform.OS === "ios" && Constants.executionEnvironment === ExecutionEnvironment.StoreClient &&
      (await LocalAuthentication.supportedAuthenticationTypesAsync()).includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION))
    throw new Error("Para usar Face ID, abra a versão instalada da Leperapia fora do Expo Go.");
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: "Confirme sua biometria para acessar a Leperapia",
    cancelLabel: "Cancelar",
    biometricsSecurityLevel: "strong",
    disableDeviceFallback: true,
    fallbackLabel: "",
  });
  if (!result.success) {
    if (["user_cancel", "system_cancel", "app_cancel"].includes(result.error))
      throw new Error("Verificação cancelada. Você pode tentar novamente.");
    throw new Error("A biometria não foi confirmada. Tente novamente ou entre com sua senha.");
  }
}

// The root remounts this gate for each authenticated session, including deep links.
export function DeviceLockGate({ accountId, signedInWithPassword, logout, children }: DeviceLockGateProps) {
  const key = "leperapia.patient.biometric." + accountId;
  const [phase, setPhase] = useState<Phase>("checking");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const activeRequest = useRef(false);
  const backgroundEpoch = useRef(0);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    let current = true;
    const epoch = backgroundEpoch.current;
    const listener = AppState.addEventListener("change", state => {
      if (state !== "background" && !(state === "inactive" && !activeRequest.current)) return;
      backgroundEpoch.current++;
      setPhase(previous => previous === "open" ? "locked" : previous);
    });
    const canUsePasswordLogin = () => signedInWithPassword &&
      backgroundEpoch.current === epoch && AppState.currentState === "active";
    SecureStore.getItemAsync(key).then(stored => {
      if (current) setPhase(stored === null ? "off" : canUsePasswordLogin() ? "open" : "locked");
    }).catch(() => {
      if (current) setPhase(canUsePasswordLogin() ? "open" : "readError");
    });
    return () => {
      current = false;
      mounted.current = false;
      listener.remove();
    };
  }, [key, signedInWithPassword]);

  async function change(action: "enable" | "disable" | "unlock") {
    if (activeRequest.current) return;
    activeRequest.current = true;
    const epoch = backgroundEpoch.current;
    setBusy(true);
    setMessage(null);
    try {
      if (action !== "disable" || !signedInWithPassword) await confirmBiometrics();
      if (!mounted.current || epoch !== backgroundEpoch.current || AppState.currentState === "background") return;
      if (action === "enable")
        await SecureStore.setItemAsync(key, "1", { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
      else if (action === "disable")
        await SecureStore.deleteItemAsync(key);
      if (!mounted.current) return;
      if (action === "disable") setPhase("off");
      else setPhase(epoch === backgroundEpoch.current && AppState.currentState !== "background" ? "open" : "locked");
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    } catch (error) {
      if (mounted.current) setMessage(error instanceof Error && !(error instanceof TypeError)
        ? error.message : "Não foi possível concluir. Tente novamente.");
    } finally {
      activeRequest.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  if (phase === "checking") return <Screen title="Abrindo o aplicativo"><Loading /></Screen>;
  if (phase === "locked" || phase === "readError")
    return (
      <Screen title="Aplicativo bloqueado" subtitle={phase === "readError"
        ? "Entre com a senha da sua conta para recuperar o acesso."
        : "Confirme a biometria deste aparelho para abrir o portal."}>
        {message && <Text accessibilityRole="alert">{message}</Text>}
        {phase === "locked" && <Button mode="contained" icon="fingerprint" loading={busy} disabled={busy}
          onPress={() => void change("unlock")}>Desbloquear com biometria</Button>}
        <Button mode="outlined" onPress={() => void logout()}>Entrar com e-mail e senha</Button>
      </Screen>
    );
  return <DeviceLockContext.Provider value={{
    enabled: phase === "open",
    busy,
    message,
    setEnabled: enabled => change(enabled ? "enable" : "disable"),
    lock: () => { setMessage(null); setPhase("locked"); },
  }}>{children}</DeviceLockContext.Provider>;
}

