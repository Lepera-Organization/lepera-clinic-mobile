import { useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { Button, Card, HelperText, Text, TextInput } from "react-native-paper";
import { useAuth } from "@/providers/auth";
import { useTheme } from "@/providers/theme";
import { messageFor } from "@/lib/api";
import {
  AppointmentsSchema,
  CancellationResultSchema,
  MODALITY_LABELS,
  type Appointment,
} from "@/lib/contracts";
import {
  CANCEL_REASON_MAX_LENGTH,
  cancellationPayload,
  patientCancellationState,
} from "@/lib/appointment-cancellation";
import { formatDateTime } from "@/lib/dates";
import { disableReminder } from "@/lib/appointment-reminders";

export function CancelAppointmentDialog({
  appointment,
  onClose,
  onUpdated,
}: {
  appointment: Appointment;
  onClose: () => void;
  onUpdated: (message: string) => void;
}) {
  const { request } = useAuth();
  const { colors } = useTheme();
  const [current, setCurrent] = useState(appointment);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsRefresh, setNeedsRefresh] = useState(false);
  const inFlight = useRef(false);
  const eligible = patientCancellationState(current) === "available";

  function close() {
    if (!inFlight.current) onClose();
  }

  async function confirm() {
    if (inFlight.current || needsRefresh) return;
    if (patientCancellationState(current) !== "available") {
      setError("O cancelamento pelo aplicativo exige pelo menos 24 horas de antecedência. Fale com a recepção.");
      setNeedsRefresh(true);
      return;
    }
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      const result = CancellationResultSchema.parse(
        await request(`/appointments/${encodeURIComponent(current.id)}/cancel`, {
          method: "PATCH",
          body: JSON.stringify(cancellationPayload(reason)),
        }),
      );
      if (result.id !== current.id) {
        throw new Error("Não foi possível confirmar a situação desta consulta.");
      }
      const reminderRemoved = await disableReminder(current).then(() => true, () => false);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined);
      onUpdated(reminderRemoved ? "Consulta cancelada. O horário foi liberado e a equipe foi avisada."
        : "Consulta cancelada. Atualize a lista para remover o lembrete deste aparelho.");
    } catch (cause) {
      // A timeout may happen after the server commits. Read before allowing another write.
      setNeedsRefresh(true);
      setError(messageFor(cause));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function refresh() {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      const items = AppointmentsSchema.parse(await request("/appointments/mine"));
      const latest = items.find((item) => item.id === current.id);
      if (!latest) {
        onUpdated("Esta consulta não está mais disponível na sua lista. Confira seus atendimentos.");
      } else if (latest.status === "CANCELLED") {
        onUpdated("A consulta já consta como cancelada. Sua lista foi atualizada.");
      } else if (patientCancellationState(latest) !== "available") {
        onUpdated("A consulta foi atualizada e não pode ser cancelada pelo aplicativo. Confira a situação ou fale com a recepção.");
      } else {
        setCurrent(latest);
        setNeedsRefresh(false);
      }
    } catch (cause) {
      setError(messageFor(cause));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <SafeAreaView style={styles.backdrop}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <ScrollView
            contentContainerStyle={styles.container}
            keyboardShouldPersistTaps="handled"
          >
            <Card style={[styles.card, { backgroundColor: colors.surface }]}>
              <Card.Content style={styles.content}>
                <Text variant="headlineSmall" accessibilityRole="header">
                  Cancelar esta consulta?
                </Text>
                <View style={[styles.summary, { backgroundColor: colors.surfaceVariant }]}>
                  <Text variant="titleMedium">{formatDateTime(current.startDatetime)}</Text>
                  <Text variant="bodyLarge">{current.doctor.user.name}</Text>
                  <Text variant="bodyMedium">
                    {current.durationMinutes} minutos · {MODALITY_LABELS[current.modality]}
                  </Text>
                </View>
                <Text variant="bodyMedium">
                  Ao confirmar, o horário será liberado e a equipe será avisada.
                  Para marcar novamente, você precisará solicitar outro horário.
                </Text>
                <TextInput
                  label="Motivo (opcional)"
                  accessibilityLabel="Motivo do cancelamento (opcional)"
                  mode="outlined"
                  multiline
                  maxLength={CANCEL_REASON_MAX_LENGTH}
                  value={reason}
                  onChangeText={setReason}
                  disabled={busy || needsRefresh}
                />
                <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                  {reason.length}/{CANCEL_REASON_MAX_LENGTH} caracteres. Evite incluir informações clínicas.
                </Text>
                {!eligible && !needsRefresh ? (
                  <HelperText type="error" visible>
                    Para cancelar com menos de 24 horas, fale com a recepção.
                  </HelperText>
                ) : null}
                {error ? (
                  <Text style={{ color: colors.error }} accessibilityRole="alert">
                    {error}
                  </Text>
                ) : null}
                {needsRefresh ? (
                  <Text variant="bodyMedium" accessibilityLiveRegion="polite">
                    Confira a situação da consulta antes de tentar novamente. Se o
                    cancelamento já foi registrado, ele aparecerá na atualização.
                  </Text>
                ) : null}
                <View style={styles.actions}>
                  {needsRefresh ? (
                    <Button mode="contained" onPress={() => void refresh()} loading={busy} disabled={busy}>
                      Atualizar consulta
                    </Button>
                  ) : (
                    <Button
                      mode="contained"
                      buttonColor={colors.error}
                      textColor={colors.onError}
                      onPress={() => void confirm()}
                      loading={busy}
                      disabled={busy || !eligible}
                    >
                      Confirmar cancelamento
                    </Button>
                  )}
                  <Button mode="outlined" onPress={close} disabled={busy}>
                    {needsRefresh ? "Voltar às consultas" : "Manter consulta"}
                  </Button>
                </View>
              </Card.Content>
            </Card>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: "rgba(0, 0, 0, 0.55)" },
  container: { flexGrow: 1, justifyContent: "center", padding: 20 },
  card: { width: "100%", maxWidth: 520, alignSelf: "center" },
  content: { gap: 14 },
  summary: { gap: 6, padding: 14, borderRadius: 12 },
  actions: { gap: 10 },
});
