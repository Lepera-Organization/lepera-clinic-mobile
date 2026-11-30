import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Linking, Platform, StyleSheet } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import * as Location from "expo-location";
import { Button, Card, Text } from "react-native-paper";
import {
  CLINIC_ADDRESS_LABEL,
  CLINIC_COORDINATES,
  CLINIC_SITE,
  distanceInMetres,
  formatDistance,
  isClinicQr,
  type Point,
} from "@/lib/visit";
import { Screen } from "./screen";

function ClinicScanner() {
  const [, requestCamera] = useCameraPermissions();
  const [scanning, setScanning] = useState(false);
  const [matched, setMatched] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const consumed = useRef(false);
  const active = useRef(true);
  const [foreground, setForeground] = useState(AppState.currentState === "active");
  useEffect(() => {
    active.current = true;
    const subscription = AppState.addEventListener("change", (state) => setForeground(state === "active"));
    return () => { active.current = false; subscription.remove(); };
  }, []);

  async function start() {
    setPending(true);
    setMatched(false);
    setMessage("");
    try {
      const permission = await requestCamera();
      if (!active.current) return;
      if (!permission.granted) {
        setMessage(permission.canAskAgain ? "Permita a câmera para ler o QR." : "Ative a câmera para este aplicativo nas configurações do celular.");
        return;
      }
      consumed.current = false;
      setScanning(true);
    } catch {
      if (active.current) setMessage("A câmera está indisponível. Tente novamente.");
    } finally {
      if (active.current) setPending(false);
    }
  }

  return (
    <Card mode="outlined">
      <Card.Content style={styles.content}>
        <Text variant="titleLarge">QR da clínica</Text>
        <Text>Leia o código da Leperapia na recepção para confirmar o endereço oficial da clínica.</Text>
        {scanning && foreground && (
          <CameraView style={styles.camera} facing="back" barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
            onMountError={() => { setScanning(false); setMessage("Não foi possível iniciar a câmera."); }}
            onBarcodeScanned={({ data }) => {
              if (consumed.current || !active.current) return;
              consumed.current = true;
              const valid = isClinicQr(data);
              setScanning(false);
              setMatched(valid);
              void Haptics.notificationAsync(
                valid
                  ? Haptics.NotificationFeedbackType.Success
                  : Haptics.NotificationFeedbackType.Warning,
              ).catch(() => undefined);
              setMessage(valid ? "QR reconhecido: lepera-clinic.vercel.app" : "Este QR não é o do site da Leperapia.");
            }}
          />
        )}
        {!!message && <Text accessibilityLiveRegion="polite">{message}</Text>}
        {matched && <Button mode="contained" icon="open-in-new" onPress={() => void Linking.openURL(CLINIC_SITE).catch(() => setMessage("Não foi possível abrir o navegador."))}>Abrir site oficial</Button>}
        <Button mode="outlined" icon={scanning ? "close" : "qrcode-scan"} loading={pending} disabled={pending}
          onPress={scanning ? () => { consumed.current = true; setScanning(false); } : () => void start()}>
          {scanning ? "Fechar câmera" : "Ler QR da clínica"}
        </Button>
      </Card.Content>
    </Card>
  );
}

type Mark = Point & { accuracy: number | null };

export function VisitTools() {
  const [focused, setFocused] = useState(false);
  const [mark, setMark] = useState<Mark | null>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const [clinicDistance, setClinicDistance] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const generation = useRef(0);
  const busy = useRef(false);

  useFocusEffect(useCallback(() => {
    setFocused(true);
    return () => {
      generation.current++;
      busy.current = false;
      setPending(false);
      setFocused(false);
    };
  }, []));

  async function locate() {
    if (busy.current) return;
    busy.current = true;
    const attempt = ++generation.current;
    setPending(true);
    setMessage("");
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (generation.current !== attempt) return;
      if (!permission.granted) {
        setMessage(permission.canAskAgain ? "Permita a localização durante o uso para marcar ou medir o ponto." : "Ative a localização para este aplicativo nas configurações do celular.");
        return;
      }
      if (!(await Location.hasServicesEnabledAsync())) {
        if (generation.current === attempt) setMessage("Ligue a localização do celular e tente novamente.");
        return;
      }
      if (generation.current !== attempt) return;
      const fix = await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
        new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("timeout")), 25000); }),
      ]);
      if (generation.current !== attempt) return;
      setClinicDistance(distanceInMetres(CLINIC_COORDINATES, fix.coords));
      if (mark) {
        setDistance(distanceInMetres(mark, fix.coords));
      } else {
        setMark({ latitude: fix.coords.latitude, longitude: fix.coords.longitude, accuracy: fix.coords.accuracy });
      }
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
    } catch {
      if (generation.current === attempt) setMessage("Não foi possível obter sua posição. Tente novamente em um local aberto.");
    } finally {
      clearTimeout(timer);
      if (generation.current === attempt) {
        busy.current = false;
        setPending(false);
      }
    }
  }

  async function openMap(point: Point, mode: "walking" | "driving" = "walking") {
    const destination = `${point.latitude},${point.longitude}`;
    const url = Platform.OS === "ios"
      ? `https://maps.apple.com/?daddr=${destination}&dirflg=${mode === "walking" ? "w" : "d"}`
      : `https://www.google.com/maps/dir/?api=1&destination=${destination}&travelmode=${mode}`;
    try { await Linking.openURL(url); }
    catch { setMessage("Não foi possível abrir o mapa no celular."); }
  }

  return (
    <Screen title="Minha visita" subtitle="Ferramentas nativas de câmera, GPS e preparação offline para o seu atendimento presencial.">
      {focused && <ClinicScanner />}
      <Card mode="outlined">
        <Card.Content style={styles.content}>
          <Text variant="titleLarge">Proximidade da clínica e estacionamento</Text>
          <Text variant="bodySmall">{CLINIC_ADDRESS_LABEL}</Text>
          <Text>{mark ? "Ponto marcado neste aparelho. Abra o mapa para traçar o caminho de volta ou até a clínica." : "Marque sua posição via GPS ao estacionar e calcule sua distância até a clínica."}</Text>
          {clinicDistance !== null && (
            <Text accessibilityLiveRegion="polite">
              Distância até a clínica: {formatDistance(clinicDistance)}.
            </Text>
          )}
          {mark?.accuracy != null && <Text>Precisão do GPS ao marcar: cerca de {Math.round(mark.accuracy)} m.</Text>}
          {distance !== null && <Text accessibilityLiveRegion="polite">Distância até onde estacionou: {formatDistance(distance)}.</Text>}
          {!!message && <Text accessibilityLiveRegion="polite">{message}</Text>}
          <Button mode={mark ? "outlined" : "contained"} icon="crosshairs-gps" loading={pending} disabled={pending} onPress={() => void locate()}>
            {mark ? "Atualizar distância por GPS" : "Marcar onde estacionei (GPS)"}
          </Button>
          <Button mode="outlined" icon="hospital-building" onPress={() => void openMap(CLINIC_COORDINATES, "driving")}>
            Navegar até a clínica no mapa
          </Button>
          {mark && (
            <>
              <Button mode="contained" icon="map-marker-path" onPress={() => void openMap(mark, "walking")}>Abrir rota até meu veículo</Button>
              <Button disabled={pending} onPress={() => { setMark(null); setDistance(null); setMessage(""); }}>Apagar ponto salvo</Button>
            </>
          )}
        </Card.Content>
      </Card>
      <Card mode="outlined">
        <Card.Content style={styles.content}>
          <Text variant="titleLarge">Checklist e rascunho offline</Text>
          <Text>Prepare documentos e anote tópicos para levar à sessão mesmo sem conexão com a internet.</Text>
          <Button mode="outlined" icon="checkbox-marked-outline" onPress={() => router.navigate("/prepare")}>
            Abrir preparação offline
          </Button>
        </Card.Content>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 12 },
  camera: { width: "100%", height: 240, borderRadius: 12, overflow: "hidden" },
});
