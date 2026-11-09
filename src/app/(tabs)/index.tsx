import { useCallback } from "react";
import { router } from "expo-router";
import { View } from "react-native";
import { Button, Card, Text } from "react-native-paper";
import { useAuth } from "@/providers/auth";
import { AppointmentsSchema, RequestsSchema } from "@/lib/contracts";
import { useResource } from "@/hooks/use-resource";
import { AppointmentCard } from "@/components/appointment-card";
import { EmptyCard, ErrorCard, Loading, Screen } from "@/components/screen";
export default function HomeScreen() {
  const { session, request } = useAuth();
  const load = useCallback(async () => {
    const [rawAppointments, rawRequests] = await Promise.all([
      request("/appointments/mine"),
      request("/schedule-requests/mine"),
    ]);
    return {
      fetchedAt: Date.now(),
      appointments: AppointmentsSchema.parse(rawAppointments),
      requests: RequestsSchema.parse(rawRequests),
    };
  }, [request]);
  const { data, error, loading, reload } = useResource(load);
  const upcoming =
    data?.appointments
      .filter(
        (item) =>
          ["SCHEDULED", "CONFIRMED"].includes(item.status) &&
          new Date(item.startDatetime).getTime() >= data.fetchedAt,
      )
      .sort(
        (a, b) => Date.parse(a.startDatetime) - Date.parse(b.startDatetime),
      ) ?? [];
  const counts = [
    ["Consultas futuras", upcoming.length],
    [
      "Realizadas",
      data?.appointments.filter((item) => item.status === "COMPLETED").length ??
        0,
    ],
    [
      "Pedidos em análise",
      data?.requests.filter((item) => item.status === "PENDING").length ?? 0,
    ],
  ] as const;
  return (
    <Screen
      branded
      onProfilePress={() => router.navigate("/profile")}
      title={`Olá, ${session?.user.name.trim().split(/\s+/)[0] || "paciente"}!`}
      subtitle="Que bom te ver por aqui. Sua jornada de cuidado continua."
      refreshing={loading}
      onRefresh={reload}
    >
      {loading && !data ? (
        <Loading />
      ) : error ? (
        <ErrorCard message={error} retry={reload} />
      ) : data ? (
        <>
          <Text variant="titleLarge" accessibilityRole="header">
            Sua próxima sessão
          </Text>
          {upcoming[0] ? (
            <AppointmentCard appointment={upcoming[0]} featured />
          ) : (
            <EmptyCard
              title="Agenda livre por enquanto"
              description="Consulte os horários livres e envie uma solicitação para a recepção."
            />
          )}
          <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
            {counts.map(([label, value]) => (
              <Card key={label} style={{ flexGrow: 1, flexBasis: 110 }}>
                <Card.Content style={{ gap: 6 }}>
                  <Text variant="headlineMedium">{value}</Text>
                  <Text variant="labelMedium">{label}</Text>
                </Card.Content>
              </Card>
            ))}
          </View>
          <Button
            mode="contained"
            icon="calendar-search"
            contentStyle={{ minHeight: 48 }}
            onPress={() => router.navigate("/calendar")}
          >
            Ver calendário e horários livres
          </Button>
          <Button
            mode="outlined"
            contentStyle={{ minHeight: 44 }}
            onPress={() => router.navigate("/appointments")}
          >
            Acompanhar minhas solicitações
          </Button>
        </>
      ) : null}
    </Screen>
  );
}
