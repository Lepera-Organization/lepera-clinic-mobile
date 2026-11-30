import { useCallback } from "react";
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Button, Card, Icon, Text } from "react-native-paper";
import { useAuth } from "@/providers/auth";
import { AppointmentsSchema, RequestsSchema } from "@/lib/contracts";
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
import { useNotifications } from "@/providers/notifications";
import { unreadLabel } from "@/lib/notifications";
export default function HomeScreen() {
  const { session, request } = useAuth();
  const { colors } = useTheme();
  const { count, countError, reloadCount } = useNotifications();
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
    ["Consultas futuras", upcoming.length, "calendar-outline"],
    [
      "Realizadas",
      data?.appointments.filter((item) => item.status === "COMPLETED").length ??
        0,
      "check-circle-outline",
    ],
    [
      "Pedidos em análise",
      data?.requests.filter((item) => item.status === "PENDING").length ?? 0,
      "clock-outline",
    ],
  ] as const;
  return (
    <Screen
      branded
      onProfilePress={() => router.navigate("/profile")}
      title={`Olá, ${session?.user.name.trim().split(/\s+/)[0] || "paciente"}!`}
      subtitle="Que bom te ver por aqui. Sua jornada de cuidado continua."
      refreshing={loading}
      onRefresh={() => { void reload(); void reloadCount(); }}
    >
      <Card mode="outlined">
        <Card.Content style={styles.section}>
          <Text variant="titleMedium">Avisos da clínica</Text>
          <Text variant="bodyMedium">{unreadLabel(count)}</Text>
          {countError ? <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>Abra os avisos para tentar atualizar a contagem.</Text> : null}
          <Button mode="outlined" icon="bell-outline" onPress={() => router.navigate("/notifications")}>Ver meus avisos</Button>
        </Card.Content>
      </Card>
      {loading && !data ? (
        <Loading />
      ) : error ? (
        <ErrorCard message={error} retry={reload} />
      ) : data ? (
        <>
          <View style={styles.section}>
            <SectionHeading title="Sua próxima sessão" />
            {upcoming[0] ? (
              <AppointmentCard appointment={upcoming[0]} featured />
            ) : (
              <EmptyCard
                title="Agenda livre por enquanto"
                description="Consulte os horários livres e envie uma solicitação para a recepção."
              />
            )}
          </View>
          <View style={styles.actions}>
            <Button
              mode="contained"
              icon="calendar-search"
              style={styles.button}
              contentStyle={styles.primaryButton}
              onPress={() => router.navigate("/calendar")}
            >
              Ver calendário e horários livres
            </Button>
            <Button
              mode="outlined"
              icon="clipboard-text-outline"
              style={[styles.button, { borderColor: colors.outlineVariant }]}
              contentStyle={styles.secondaryButton}
              onPress={() => router.navigate("/appointments")}
            >
              Acompanhar minhas solicitações
            </Button>
            <Button
              mode="outlined"
              icon="qrcode-scan"
              style={[styles.button, { borderColor: colors.outlineVariant }]}
              contentStyle={styles.secondaryButton}
              onPress={() => router.navigate("/visit")}
            >
              Minha visita (QR, GPS e modo offline)
            </Button>
          </View>
          <View style={styles.section}>
            <SectionHeading title="Seu acompanhamento" />
            <View style={styles.metrics}>
              {counts.map(([label, value, icon]) => (
                <Card
                  key={label}
                  mode="outlined"
                  style={[
                    styles.metric,
                    { borderColor: colors.outlineVariant },
                  ]}
                >
                  <Card.Content style={styles.metricContent}>
                    <Icon source={icon} size={18} color={colors.primary} />
                    <Text variant="headlineSmall" style={styles.metricValue}>
                      {value}
                    </Text>
                    <Text
                      variant="labelMedium"
                      style={{ color: colors.onSurfaceVariant }}
                    >
                      {label}
                    </Text>
                  </Card.Content>
                </Card>
              ))}
            </View>
          </View>
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  actions: { gap: 8 },
  button: { borderRadius: 14 },
  primaryButton: { minHeight: 48 },
  secondaryButton: { minHeight: 44 },
  metrics: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  metric: { flexGrow: 1, flexBasis: 84, borderRadius: 16 },
  metricContent: { gap: 4, paddingHorizontal: 10, paddingVertical: 10 },
  metricValue: { fontWeight: "700", fontVariant: ["tabular-nums"] },
});
