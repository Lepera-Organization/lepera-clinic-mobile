import { useCallback, useRef, useState } from "react";
import { AppState, StyleSheet, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Button, Card, Icon, SegmentedButtons, Text } from "react-native-paper";
import { useAuth } from "@/providers/auth";
import { useTheme } from "@/providers/theme";
import { useNotifications } from "@/providers/notifications";
import { useResource } from "@/hooks/use-resource";
import { MarkReadSchema, NotificationsSchema } from "@/lib/contracts";
import { messageFor } from "@/lib/api";
import { formatDateTime } from "@/lib/dates";
import { patientNotificationAction, unreadLabel } from "@/lib/notifications";
import { EmptyCard, ErrorCard, Loading, Screen } from "@/components/screen";

export default function NotificationsScreen() {
  const { request } = useAuth();
  const { colors } = useTheme();
  const { count, countError, reloadCount } = useNotifications();
  const load = useCallback(async () => NotificationsSchema.parse(await request("/notifications")), [request]);
  const { data, loading, error, reload } = useResource(load);
  const [filter, setFilter] = useState("all");
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const inFlight = useRef(false);
  const visible = data?.filter(item => filter === "all" || !item.isRead) ?? [];

  useFocusEffect(useCallback(() => {
    const listener = AppState.addEventListener("change", state => {
      if (state === "active" && !inFlight.current) void reload();
    });
    return () => listener.remove();
  }, [reload]));

  async function refresh() {
    if (inFlight.current) return;
    setActionError(null);
    await Promise.all([reload(), reloadCount()]);
  }

  async function markRead(id: string) {
    if (inFlight.current || actionError) return;
    inFlight.current = true;
    setPendingId(id);
    setActionError(null);
    try {
      MarkReadSchema.parse(await request(`/notifications/${encodeURIComponent(id)}/read`, { method: "PATCH" }));
      await Promise.all([reload(), reloadCount()]);
    } catch (cause) {
      setActionError(`${messageFor(cause)} Atualize os avisos para conferir a situação antes de tentar novamente.`);
    } finally { inFlight.current = false; setPendingId(null); }
  }

  return (
    <Screen title="Meus avisos" subtitle="Acompanhe as novidades dos seus atendimentos."
      refreshing={loading} onRefresh={() => void refresh()}>
      <Text variant="titleMedium" accessibilityLiveRegion="polite">{unreadLabel(count)}</Text>
      <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
        Até 50 avisos mais recentes. A contagem inclui todos os avisos não lidos da sua conta.
      </Text>
      <Button mode="outlined" icon="refresh" disabled={Boolean(pendingId)} onPress={() => void refresh()}>Atualizar avisos</Button>
      {countError ? <Text accessibilityRole="alert" style={{ color: colors.error }}>Não foi possível atualizar a contagem. Seus avisos podem continuar disponíveis abaixo.</Text> : null}
      {actionError ? <Text accessibilityRole="alert" style={{ color: colors.error }}>{actionError}</Text> : null}
      <SegmentedButtons value={filter} onValueChange={setFilter} buttons={[
        { value: "all", label: "Todos" }, { value: "unread", label: "Não lidos" },
      ]} />
      {loading && !data ? <Loading /> : error ? <ErrorCard message={error} retry={() => void refresh()} />
        : !visible.length ? <EmptyCard title={filter === "all" ? "Nenhum aviso recebido" : "Nenhum não lido nesta lista"}
          description={filter === "all" ? "As atualizações da clínica aparecerão aqui." : "O filtro considera os avisos mais recentes exibidos pelo aplicativo."} />
          : visible.map(item => {
            const action = patientNotificationAction(item);
            return (
              <Card key={item.id} testID={`notification-${item.id}`} mode="outlined" style={[
                styles.card, { borderColor: item.isRead ? colors.outlineVariant : colors.primary },
              ]}>
                <Card.Content style={styles.content}>
                  <View style={styles.status}>
                    <Icon source={item.isRead ? "email-open-outline" : "email-outline"} size={20} color={colors.primary} />
                    <Text variant="labelLarge" style={{ color: colors.primary }}>{item.isRead ? "Lido" : "Não lido"}</Text>
                  </View>
                  <Text variant="titleMedium">{item.title}</Text>
                  <Text variant="bodyMedium">{item.message}</Text>
                  <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>{formatDateTime(item.createdAt)}</Text>
                  {action ? <Button mode="outlined" onPress={() => router.navigate({
                    pathname: action.pathname,
                    params: action.pathname === "/appointments" && action.appointment ? { appointment: action.appointment } : {},
                  })}>{action.label}</Button> : null}
                  {!item.isRead ? <Button mode="contained-tonal" loading={pendingId === item.id}
                    disabled={Boolean(pendingId) || Boolean(actionError)} onPress={() => void markRead(item.id)}>
                    Marcar como lido
                  </Button> : null}
                </Card.Content>
              </Card>
            );
          })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16 }, content: { gap: 12 }, status: { flexDirection: "row", alignItems: "center", gap: 8 },
});
