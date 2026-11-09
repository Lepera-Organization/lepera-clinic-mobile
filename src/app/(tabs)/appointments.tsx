import { useCallback } from "react";
import { Card, Chip, Text } from "react-native-paper";
import { useAuth } from "@/providers/auth";
import {
  AppointmentsSchema,
  MODALITY_LABELS,
  RequestsSchema,
  STATUS_LABELS,
} from "@/lib/contracts";
import { formatDate, formatDateTime } from "@/lib/dates";
import { useResource } from "@/hooks/use-resource";
import { AppointmentCard } from "@/components/appointment-card";
import { EmptyCard, ErrorCard, Loading, Screen } from "@/components/screen";
const SHIFT_LABELS: Record<string, string> = {
  MORNING: "Manhã",
  AFTERNOON: "Tarde",
  EVENING: "Noite",
  INDIFFERENT: "Qualquer turno",
};
export default function AppointmentsScreen() {
  const { request } = useAuth();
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
  return (
    <Screen
      title="Minhas consultas"
      subtitle="Consultas confirmadas e andamento dos seus pedidos."
      refreshing={loading}
      onRefresh={reload}
    >
      {loading && !data ? (
        <Loading />
      ) : error ? (
        <ErrorCard message={error} retry={reload} />
      ) : data ? (
        <>
          <Text variant="titleLarge">Consultas</Text>
          {data.appointments.length ? (
            data.appointments.map((item) => (
              <AppointmentCard key={item.id} appointment={item} />
            ))
          ) : (
            <EmptyCard
              title="Nenhuma consulta cadastrada"
              description="Seus agendamentos aparecerão aqui após a confirmação da recepção."
            />
          )}
          <Text variant="titleLarge">Solicitações</Text>
          {data.requests.length ? (
            data.requests.map((item) => (
              <Card key={item.id} mode="outlined">
                <Card.Content style={{ gap: 8 }}>
                  <Chip compact style={{ alignSelf: "flex-start" }}>
                    {STATUS_LABELS[item.status]}
                  </Chip>
                  <Text variant="titleMedium">
                    {item.preferredDoctor?.user.name ??
                      "Sem preferência de profissional"}
                  </Text>
                  {item.requestedStartDatetime ? (
                    <Text>
                      {formatDateTime(item.requestedStartDatetime)}
                      {item.modality ? ` · ${MODALITY_LABELS[item.modality]}` : ""}
                    </Text>
                  ) : (
                    <Text>
                      {item.preferredDate
                        ? formatDate(`${item.preferredDate.slice(0, 10)}T12:00:00Z`)
                        : "Data a combinar"}
                      {item.preferredShift
                        ? ` · ${SHIFT_LABELS[item.preferredShift] ?? item.preferredShift}`
                        : ""}
                    </Text>
                  )}
                  {item.reason ? <Text>{item.reason}</Text> : null}
                </Card.Content>
              </Card>
            ))
          ) : (
            <EmptyCard
              title="Nenhum pedido enviado"
              description="Escolha um horário livre no calendário para solicitar atendimento."
            />
          )}
        </>
      ) : null}
    </Screen>
  );
}
