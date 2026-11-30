import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import * as Haptics from "expo-haptics";
import {
  Button,
  Card,
  Dialog,
  HelperText,
  Icon,
  IconButton,
  Portal,
  Text,
  TextInput,
  TouchableRipple,
} from "react-native-paper";
import { useAuth } from "@/providers/auth";
import {
  AppointmentsSchema,
  SlotsSchema,
  type CalendarSlot,
} from "@/lib/contracts";
import {
  dateKey,
  formatDate,
  formatTime,
  shiftDate,
  weekDays,
} from "@/lib/dates";
import { ApiError, messageFor } from "@/lib/api";
import { useResource } from "@/hooks/use-resource";
import { AppointmentCard } from "@/components/appointment-card";
import {
  EmptyCard,
  ErrorCard,
  Loading,
  Screen,
  SectionHeading,
} from "@/components/screen";
import { useTheme } from "@/providers/theme";

const WEEKDAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const shortDate = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "UTC",
  day: "2-digit",
  month: "short",
});

export default function CalendarScreen() {
  const { request } = useAuth();
  const theme = useTheme();
  const [day, setDay] = useState(() => dateKey(new Date()));
  const [selected, setSelected] = useState<CalendarSlot | null>(null);
  const [reason, setReason] = useState("");
  const [sending, setSending] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const days = weekDays(day);
  const from = days[0];
  const today = dateKey(new Date());
  const selectedDate = formatDate(`${day}T12:00:00Z`);
  const load = useCallback(async () => {
    const requestedFrom = weekDays(day)[0];
    const params = new URLSearchParams({
      from: requestedFrom,
      to: shiftDate(requestedFrom, 7),
    });
    const [own, available] = await Promise.allSettled([
      request("/appointments/mine"),
      request(`/appointments/available-slots?${params}`),
    ]);
    if (own.status === "rejected") throw own.reason;
    let slots: CalendarSlot[] = [];
    let slotError: string | null = null;
    if (available.status === "fulfilled") {
      try {
        slots = SlotsSchema.parse(available.value).items;
      } catch (issue) {
        slotError = messageFor(issue);
      }
    } else slotError = messageFor(available.reason);
    return {
      appointments: AppointmentsSchema.parse(own.value),
      slots,
      slotError,
    };
  }, [request, day]);
  const { data, loading, error, reload } = useResource(load);
  const own =
    data?.appointments
      .filter((item) => dateKey(item.startDatetime) === day)
      .sort(
        (a, b) => Date.parse(a.startDatetime) - Date.parse(b.startDatetime),
      ) ?? [];
  const slots =
    data?.slots
      .filter((slot) => dateKey(slot.start) === day)
      .sort((a, b) => Date.parse(a.start) - Date.parse(b.start)) ?? [];
  const canSend =
    selected !== null &&
    !loading &&
    slots.some(
      (slot) =>
        slot.doctorId === selected.doctorId && slot.start === selected.start,
    );
  async function sendRequest() {
    if (!selected || sending || !canSend) return;
    setSending(true);
    setSubmitError(null);
    try {
      const notes = reason.trim();
      await request("/schedule-requests", {
        method: "POST",
        body: JSON.stringify({
          type: "novo_paciente",
          mode: "EXACT",
          preferredDoctorId: selected.doctorId,
          requestedStartDatetime: selected.start,
          modality: "IN_PERSON",
          ...(notes ? { reason: notes } : {}),
        }),
      });
      setSelected(null);
      setReason("");
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      setNotice(
        "Solicitação enviada. Aguarde a análise da recepção; o horário ainda não está reservado.",
      );
      void reload();
    } catch (issue) {
      setSubmitError(messageFor(issue));
      if (issue instanceof ApiError && issue.status === 409) void reload();
    } finally {
      setSending(false);
    }
  }
  return (
    <Screen
      title="Meu calendário"
      subtitle="Horários e datas no fuso de Brasília."
      refreshing={loading}
      onRefresh={reload}
    >
      <Card mode="outlined" style={{ backgroundColor: theme.colors.surface }}>
        <View style={styles.weekPanel}>
          <View style={styles.weekNavigation}>
            <IconButton
              icon="chevron-left"
              accessibilityLabel="Semana anterior"
              onPress={() => setDay(shiftDate(day, -7))}
              style={styles.weekArrow}
            />
            <View style={styles.weekTitle}>
              <Text variant="labelSmall" style={{ color: theme.colors.primary }}>
                SEMANA
              </Text>
              <Text variant="titleSmall" style={styles.centeredText}>
                {shortDate.format(new Date(`${from}T12:00:00Z`))} –{" "}
                {shortDate.format(new Date(`${days[6]}T12:00:00Z`))}
              </Text>
            </View>
            <IconButton
              icon="chevron-right"
              accessibilityLabel="Próxima semana"
              onPress={() => setDay(shiftDate(day, 7))}
              style={styles.weekArrow}
            />
          </View>
          <View style={styles.weekDays}>
            {days.map((value, index) => {
              const active = value === day;
              const isToday = value === today;
              const color = active
                ? theme.colors.onPrimary
                : theme.colors.onSurface;

              return (
                <TouchableRipple
                  key={value}
                  accessibilityRole="button"
                  accessibilityLabel={`${formatDate(`${value}T12:00:00Z`)}${isToday ? ", hoje" : ""}`}
                  accessibilityState={{ selected: active }}
                  onPress={() => setDay(value)}
                  style={[
                    styles.dayButton,
                    active && { backgroundColor: theme.colors.primary },
                    isToday && !active && { borderColor: theme.colors.primary },
                  ]}
                >
                  <View style={styles.dayContent}>
                    <Text variant="labelSmall" style={{ color }}>
                      {WEEKDAYS[index]}
                    </Text>
                    <Text variant="titleSmall" style={{ color }}>
                      {value.slice(-2)}
                    </Text>
                  </View>
                </TouchableRipple>
              );
            })}
          </View>
          <View
            style={[
              styles.selectedDate,
              { borderTopColor: theme.colors.outlineVariant },
            ]}
          >
            <Icon
              source="calendar-check-outline"
              size={18}
              color={theme.colors.primary}
            />
            <Text
              variant="labelLarge"
              style={styles.flexText}
              accessibilityLiveRegion="polite"
            >
              {selectedDate}
            </Text>
            <Button compact mode="text" onPress={() => setDay(today)}>
              Hoje
            </Button>
          </View>
        </View>
      </Card>
      {notice ? (
        <Card style={{ backgroundColor: theme.colors.primaryContainer }}>
          <Card.Content style={styles.inlineMessage}>
            <Icon
              source="check-circle-outline"
              size={20}
              color={theme.colors.onPrimaryContainer}
            />
            <Text
              style={[
                styles.flexText,
                { color: theme.colors.onPrimaryContainer },
              ]}
              accessibilityRole="alert"
            >
              {notice}
            </Text>
          </Card.Content>
        </Card>
      ) : null}
      {loading && !data ? (
        <Loading />
      ) : error ? (
        <ErrorCard message={error} retry={reload} />
      ) : data ? (
        <>
          <SectionHeading title="Minhas consultas do dia" count={own.length} />
          {own.length ? (
            own.map((item) => (
              <AppointmentCard key={item.id} appointment={item} />
            ))
          ) : (
            <EmptyCard
              title="Sem consultas neste dia"
              description="Você pode consultar outros dias ou escolher uma disponibilidade abaixo."
            />
          )}
          <SectionHeading
            title="Horários livres"
            count={data.slotError ? undefined : slots.length}
          />
          {data.slotError ? (
            <ErrorCard message={data.slotError} retry={reload} />
          ) : slots.length ? (
            <>
              <View
                style={[
                  styles.note,
                  { backgroundColor: theme.colors.surfaceVariant },
                ]}
              >
                <Icon
                  source="information-outline"
                  size={18}
                  color={theme.colors.onSurfaceVariant}
                />
                <Text
                  variant="bodySmall"
                  style={[
                    styles.flexText,
                    { color: theme.colors.onSurfaceVariant },
                  ]}
                >
                  A recepção analisa seu pedido antes de confirmar o horário.
                </Text>
              </View>
              {slots.map((slot) => (
                <Card
                  key={`${slot.doctorId}/${slot.start}`}
                  mode="outlined"
                  style={{ backgroundColor: theme.colors.surface }}
                >
                  <Card.Content style={styles.slotContent}>
                    <Text
                      variant="titleMedium"
                      style={{ color: theme.colors.primary }}
                    >
                      {formatTime(slot.start)} às {formatTime(slot.end)}
                    </Text>
                    <Text variant="bodyMedium">{slot.doctorName}</Text>
                    <Button
                      mode="outlined"
                      icon="calendar-plus"
                      disabled={loading}
                      onPress={() => {
                        setSelected(slot);
                        setReason("");
                        setSubmitError(null);
                        setNotice(null);
                      }}
                    >
                      Solicitar atendimento
                    </Button>
                  </Card.Content>
                </Card>
              ))}
            </>
          ) : (
            <EmptyCard
              title="Nenhum horário livre informado"
              description="Confira os próximos dias. A clínica publica os horários conforme a disponibilidade dos profissionais."
            />
          )}
        </>
      ) : null}
      <Portal>
        <Dialog
          visible={Boolean(selected)}
          onDismiss={() => {
            if (!sending) setSelected(null);
          }}
          dismissable={!sending}
        >
          <Dialog.Title>Solicitar atendimento</Dialog.Title>
          <Dialog.Content style={{ gap: 12 }}>
            {selected ? (
              <View
                style={[
                  styles.bookingSummary,
                  { backgroundColor: theme.colors.primaryContainer },
                ]}
              >
                <Text
                  variant="titleSmall"
                  style={{ color: theme.colors.onPrimaryContainer }}
                >
                  {selected.doctorName}
                </Text>
                <Text
                  variant="bodySmall"
                  style={{ color: theme.colors.onPrimaryContainer }}
                >
                  {formatDate(selected.start)} · {formatTime(selected.start)}
                </Text>
              </View>
            ) : null}
            <Text>
              Seu pedido será analisado pela recepção. Isso ainda não confirma a
              consulta.
            </Text>
            <Text variant="labelLarge">Atendimento presencial</Text>
            <TextInput
              mode="outlined"
              label="Observação (opcional)"
              multiline
              maxLength={450}
              value={reason}
              onChangeText={setReason}
              disabled={sending}
            />
            {submitError ? (
              <HelperText type="error" visible accessibilityRole="alert">
                {submitError}
              </HelperText>
            ) : null}
          </Dialog.Content>
          <Dialog.Actions>
            <Button disabled={sending} onPress={() => setSelected(null)}>
              Voltar
            </Button>
            <Button
              mode="contained"
              loading={sending}
              disabled={sending || !canSend}
              onPress={() => void sendRequest()}
            >
              Enviar pedido
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  weekPanel: { padding: 10, gap: 10 },
  weekNavigation: { flexDirection: "row", alignItems: "center" },
  weekArrow: { width: 44, height: 44, margin: 0 },
  weekTitle: { flex: 1, alignItems: "center", gap: 2 },
  centeredText: { textAlign: "center" },
  weekDays: { flexDirection: "row", gap: 3 },
  dayButton: {
    flex: 1,
    minHeight: 56,
    borderWidth: 1,
    borderColor: "transparent",
    borderRadius: 12,
    overflow: "hidden",
    justifyContent: "center",
  },
  dayContent: { alignItems: "center", gap: 2 },
  selectedDate: {
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 4,
    paddingHorizontal: 4,
  },
  flexText: { flex: 1 },
  inlineMessage: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  note: { padding: 12, borderRadius: 12, flexDirection: "row", gap: 8 },
  slotContent: { gap: 8 },
  bookingSummary: { borderRadius: 12, padding: 12, gap: 4 },
});
