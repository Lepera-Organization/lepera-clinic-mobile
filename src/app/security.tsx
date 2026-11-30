import { router } from "expo-router";
import { Button, Card, Text } from "react-native-paper";
import { Screen } from "@/components/screen";
import { useDeviceLock } from "@/providers/device-lock-context";

export default function DeviceSecurityScreen() {
  const lock = useDeviceLock();
  return (
    <Screen title="Bloqueio do aplicativo">
      {lock && <Card mode="outlined">
        <Card.Content style={{ gap: 12 }}>
          <Text variant="titleMedium">Biometria {lock.enabled ? "ativada" : "desativada"}</Text>
          <Text>Use a digital ou o rosto cadastrados neste aparelho para abrir o portal depois de sair do aplicativo.</Text>
          {lock.message && <Text accessibilityRole="alert">{lock.message}</Text>}
          <Button mode="contained" icon="fingerprint" loading={lock.busy} disabled={lock.busy}
            onPress={() => void lock.setEnabled(!lock.enabled)}>
            {lock.enabled ? "Desativar biometria" : "Ativar biometria"}
          </Button>
          {lock.enabled && <Button mode="outlined" onPress={lock.lock} disabled={lock.busy}>Bloquear agora</Button>}
        </Card.Content>
      </Card>}
      <Button onPress={() => router.canGoBack() ? router.back() : router.replace("/profile")}>Voltar</Button>
    </Screen>
  );
}

