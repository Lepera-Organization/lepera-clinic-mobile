import { useCallback, useState } from "react";
import { View } from "react-native";
import {
  Button,
  Card,
  Dialog,
  HelperText,
  IconButton,
  Portal,
  SegmentedButtons,
  Text,
  TextInput,
} from "react-native-paper";
import { useAuth } from "@/providers/auth";
import {
  AppointmentsSchema,
  MODALITY_LABELS,
  SlotsSchema,
  type CalendarSlot,
  type ConsultationModality,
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
import { EmptyCard, ErrorCard, Loading, Screen } from "@/components/screen";
import { useTheme } from "@/providers/theme";
const WEEKDAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const MODALITIES = ["IN_PERSON", "ONLINE"] as const;
export default function CalendarScreen() {
  const { request } = useAuth();
  const theme = useTheme();
  const [day, setDay] = useState(() => dateKey(new Date()));
  const [selected, setSelected] = useState<CalendarSlot | null>(null);
  const [modality, setModality] = useState<ConsultationModality>("IN_PERSON");
  const [reason, setReason] = useState("");
  const [sending, setSending] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const days = weekDays(day);
  const from = days[0];
  const to = shiftDate(from, 7);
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
  const slots = data?.slots.filter((slot) => dateKey(slot.start) === day) ?? [];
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
          modality,
          ...(notes ? { reason: notes } : {}),
        }),
      });
      setSelected(null);
      setReason("");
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
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <IconButton
          icon="chevron-left"
          accessibilityLabel="Semana anterior"
          onPress={() => setDay(shiftDate(day, -7))}
        />
        <Text variant="titleSmall" style={{ flex: 1, textAlign: "center" }}>
          {formatDate(`${from}T12:00:00Z`)} –{" "}
          {formatDate(`${shiftDate(to, -1)}T12:00:00Z`)}
        </Text>
        <IconButton
          icon="chevron-right"
          accessibilityLabel="Próxima semana"
          onPress={() => setDay(shiftDate(day, 7))}
        />
      </View>
      <View style={{ flexDirection: "row", gap: 4 }}>
        {days.map((value, index) => (
          <View key={value} style={{ flex: 1, gap: 4 }}>
            <Text
              variant="labelSmall"
              style={{
                textAlign: "center",
                color: theme.colors.onSurfaceVariant,
              }}
            >
              {WEEKDAYS[index]}
            </Text>
            <Button
              mode={value === day ? "contained" : "text"}
              style={{ minWidth: 0 }}
              contentStyle={{ paddingHorizontal: 0 }}
              labelStyle={{ marginHorizontal: 0 }}
              onPress={() => setDay(value)}
              accessibilityLabel={formatDate(`${value}T12:00:00Z`)}
              accessibilityState={{ selected: value === day }}
            >
              {value.slice(-2)}
            </Button>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Button mode="outlined" onPress={() => setDay(dateKey(new Date()))}>
          Hoje
        </Button>
        <Text variant="titleSmall">{formatDate(`${day}T12:00:00Z`)}</Text>
      </View>
      {notice ? (
        <Card style={{ backgroundColor: theme.colors.primaryContainer }}>
          <Card.Content>
            <Text
              style={{ color: theme.colors.onPrimaryContainer }}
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
          <Text variant="titleLarge">Minhas consultas do dia</Text>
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
          <Text variant="titleLarge">Horários livres</Text>
          {data.slotError ? (
            <ErrorCard message={data.slotError} retry={reload} />
          ) : null}
          <Text>
            A recepção precisa aprovar cada pedido. Escolher um horário não
            reserva a vaga.
          </Text>
          {data.slotError ? null : slots.length ? (
            slots.map((slot) => (
              <Card key={`${slot.doctorId}/${slot.start}`} mode="outlined">
                <Card.Title
                  title={`${formatTime(slot.start)} às ${formatTime(slot.end)}`}
                  subtitle={slot.doctorName}
                />
                <Card.Actions>
                  <Button
                    disabled={loading}
                    onPress={() => {
                      setSelected(slot);
                      setModality("IN_PERSON");
                      setReason("");
                      setSubmitError(null);
                      setNotice(null);
                    }}
                  >
                    Solicitar atendimento
                  </Button>
                </Card.Actions>
              </Card>
            ))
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
              <Text>
                {selected.doctorName} · {formatDate(selected.start)} ·{" "}
                {formatTime(selected.start)}
              </Text>
            ) : null}
            <Text>
              Seu pedido será analisado pela recepção. Isso ainda não confirma a
              consulta.
            </Text>
            <Text variant="labelLarge">Modalidade da consulta</Text>
            <SegmentedButtons<ConsultationModality>
              value={modality}
              onValueChange={setModality}
              buttons={MODALITIES.map((value) => ({
                value,
                label: MODALITY_LABELS[value],
                disabled: sending,
              }))}
            />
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
