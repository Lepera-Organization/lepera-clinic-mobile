import { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Button, Card, Icon, Text } from "react-native-paper";
import { useAuth } from "@/providers/auth";
import { useTheme } from "@/providers/theme";
import {
  AppointmentsSchema,
  MODALITY_LABELS,
  RequestsSchema,
  type Appointment,
} from "@/lib/contracts";
import { formatDate, formatDateTime } from "@/lib/dates";
import { useResource } from "@/hooks/use-resource";
import { AppointmentCard } from "@/components/appointment-card";
import {
  EmptyCard,
  ErrorCard,
  Loading,
  Screen,
  SectionHeading,
} from "@/components/screen";
import { StatusPill } from "@/components/status-pill";
import { CancelAppointmentDialog } from "@/components/cancel-appointment-dialog";
import { appointmentFocus } from "@/lib/notifications";
import { reconcileReminders, remindersAvailable } from "@/lib/appointment-reminders";

const SHIFT_LABELS: Record<string, string> = {
  MORNING: "Manhã",
  AFTERNOON: "Tarde",
  EVENING: "Noite",
  INDIFFERENT: "Qualquer turno",
};

function requestDateLabel(item: ReturnType<typeof RequestsSchema.parse>[number]) {
  if (item.requestedStartDatetime) {
    const date = formatDateTime(item.requestedStartDatetime);
    return item.modality ? `${date} · ${MODALITY_LABELS[item.modality]}` : date;
  }

  const date = item.preferredDate
    ? formatDate(`${item.preferredDate.slice(0, 10)}T12:00:00Z`)
    : "Data a combinar";
  const shift = item.preferredShift;
  return shift ? `${date} · ${SHIFT_LABELS[shift] ?? shift}` : date;
}

export default function AppointmentsScreen() {
  const { request } = useAuth();
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ appointment?: string | string[] }>();
  const focused = params.appointment !== undefined;
  const focusedId = appointmentFocus(params.appointment);
  const [selected, setSelected] = useState<Appointment | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const load = useCallback(async () => {
    const [appointments, requests] = await Promise.all([
      request("/appointments/mine"),
      request("/schedule-requests/mine"),
    ]);
    return {
      appointments: AppointmentsSchema.parse(appointments),
      requests: RequestsSchema.parse(requests),
    };
  }, [request]);
  const { data, loading, error, reload } = useResource(load);
  useEffect(() => {
    if (!data || !remindersAvailable) return;
    let subscribed = true;
    void reconcileReminders(data.appointments).catch(() => {
      if (subscribed) setNotice("Não foi possível conferir os lembretes do aparelho. Atualize suas consultas para tentar novamente.");
    });
    return () => { subscribed = false; };
  }, [data]);
  // Always resolve a notice against the patient's own list, never an unrestricted detail endpoint.
  const appointments = data?.appointments.filter(item => !focused || item.id === focusedId) ?? [];
  return (
    <Screen
      title="Minhas consultas"
      subtitle="Acompanhe seus atendimentos e pedidos de horário."
      refreshing={loading}
      onRefresh={reload}
    >
      {notice ? (
        <Card style={{ backgroundColor: colors.primaryContainer }}>
          <Card.Content>
            <Text style={{ color: colors.onPrimaryContainer }} accessibilityRole="alert">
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
          {focused ? (
            <View style={styles.section}>
              <Text variant="titleMedium">Consulta do aviso</Text>
              <Button mode="outlined" onPress={() => router.replace("/appointments")}>Ver todas as consultas</Button>
              <Button onPress={() => router.navigate("/notifications")}>Voltar aos avisos</Button>
            </View>
          ) : null}
          <View style={styles.section} testID="appointments-list">
            <SectionHeading
              title="Consultas"
              subtitle="Próximos atendimentos e histórico"
              count={appointments.length}
            />
            {appointments.length ? (
              appointments.map((item) => (
                <AppointmentCard
                  key={item.id}
                  appointment={item}
                  showReminder
                  onCancel={(appointment) => {
                    setNotice(null);
                    setSelected(appointment);
                  }}
                />
              ))
            ) : (
              <EmptyCard
                title={focused ? "Consulta não disponível" : "Nenhuma consulta cadastrada"}
                description={focused ? "Não encontramos esta consulta no seu cadastro. O aviso pode estar desatualizado. Confira suas consultas ou fale com a recepção." : "Seus agendamentos aparecerão aqui após a confirmação da recepção."}
              />
            )}
          </View>
          {!focused ? <View style={styles.section}>
            <SectionHeading
              title="Solicitações"
              subtitle="Andamento dos pedidos enviados à recepção"
              count={data.requests.length}
            />
            {data.requests.length ? (
              data.requests.map((item) => (
                <Card key={item.id} mode="outlined">
                  <Card.Content style={styles.requestContent}>
                    <StatusPill status={item.status} />
                    <View style={styles.requestRow}>
                      <View
                        accessible={false}
                        aria-hidden
                        style={[
                          styles.requestIcon,
                          { backgroundColor: colors.secondaryContainer },
                        ]}
                      >
                        <Icon
                          source="calendar-clock"
                          size={20}
                          color={colors.onSecondaryContainer}
                        />
                      </View>
                      <View style={styles.requestDetails}>
                        <Text variant="titleMedium">
                          {requestDateLabel(item)}
                        </Text>
                        <Text
                          variant="bodyMedium"
                          style={{ color: colors.onSurfaceVariant }}
                        >
                          {item.preferredDoctor?.user.name ??
                            "Sem preferência de profissional"}
                        </Text>
                      </View>
                    </View>
                    {item.reason ? (
                      <View
                        style={[
                          styles.note,
                          { borderTopColor: colors.outlineVariant },
                        ]}
                      >
                        <Text
                          variant="labelMedium"
                          style={{ color: colors.onSurfaceVariant }}
                        >
                          Observação
                        </Text>
                        <Text variant="bodyMedium">{item.reason}</Text>
                      </View>
                    ) : null}
                  </Card.Content>
                </Card>
              ))
            ) : (
              <EmptyCard
                title="Nenhum pedido enviado"
                description="Escolha um horário livre no calendário para solicitar atendimento."
              />
            )}
          </View> : null}
        </>
      ) : null}
      {selected ? (
        <CancelAppointmentDialog
          key={selected.id}
          appointment={selected}
          onClose={() => {
            setSelected(null);
            void reload();
          }}
          onUpdated={(message) => {
            setSelected(null);
            setNotice(message);
            void reload();
          }}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  requestContent: { gap: 12 },
  requestRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  requestIcon: {
    alignItems: "center",
    justifyContent: "center",
    width: 40,
    height: 40,
    borderRadius: 13,
  },
  requestDetails: { flex: 1, minWidth: 0, gap: 3 },
  note: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 10, gap: 3 },
});
