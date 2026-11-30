import { useRef, useState, useSyncExternalStore } from "react";
import { View } from "react-native";
import { Button, Text } from "react-native-paper";
import * as Haptics from "expo-haptics";
import type { Appointment } from "@/lib/contracts";
import { reminderId, reminderTime } from "@/lib/reminder-time";
import { disableReminder, enableReminder, getReminderSnapshot, remindersAvailable, subscribeToReminders } from "@/lib/appointment-reminders";

export function AppointmentReminderButton({ appointment }: { appointment: Appointment }) {
  const ids = useSyncExternalStore(subscribeToReminders, getReminderSnapshot, getReminderSnapshot);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [error, setError] = useState("");
  const fire = reminderTime(appointment);
  const active = ids.has(reminderId(appointment));
  if (!remindersAvailable || fire === null) return null;
  const label = active ? "Desativar lembrete" : fire === Date.parse(appointment.startDatetime) ? "Lembrar no horário" : "Lembrar 30 min antes";
  async function toggle() {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      if (active) await disableReminder(appointment);
      else await enableReminder(appointment);
      void Haptics.selectionAsync().catch(() => undefined);
    } catch (cause) {
      setError(cause instanceof Error && /^(Ative|Para usar|Sua sessão|Escolha)/.test(cause.message)
        ? cause.message : "Não foi possível alterar o lembrete neste aparelho. Tente novamente.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return <View>
    <Button mode="outlined" icon={active ? "bell-check-outline" : "bell-outline"} loading={busy}
      disabled={busy} onPress={() => void toggle()}>{label}</Button>
    {error ? <Text variant="bodySmall" accessibilityRole="alert">{error}</Text> : null}
  </View>;
}
