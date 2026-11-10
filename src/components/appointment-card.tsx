import { Card, Icon, Text } from "react-native-paper";
import { StyleSheet, View } from "react-native";
import { type Appointment, MODALITY_LABELS } from "@/lib/contracts";
import { formatDateTime } from "@/lib/dates";
import { useTheme } from "@/providers/theme";
import { StatusPill } from "@/components/status-pill";

export function AppointmentCard({
  appointment,
  featured = false,
}: {
  appointment: Appointment;
  featured?: boolean;
}) {
  const { colors } = useTheme();
  const textColor = featured ? colors.onPrimaryContainer : colors.onSurface;
  const detailColor = featured
    ? colors.onPrimaryContainer
    : colors.onSurfaceVariant;
  return (
    <Card
      mode="outlined"
      style={{
        borderColor: colors.outlineVariant,
        borderRadius: 20,
        backgroundColor: featured ? colors.primaryContainer : colors.surface,
      }}
    >
      <Card.Content style={styles.content}>
        <View style={styles.topRow}>
          <View
            style={[
              styles.icon,
              {
                backgroundColor: featured
                  ? colors.surface
                  : colors.primaryContainer,
              },
            ]}
          >
            <Icon
              source="calendar-check-outline"
              size={21}
              color={colors.primary}
            />
          </View>
          <StatusPill status={appointment.status} />
        </View>
        <View style={styles.details}>
          <Text
            variant={featured ? "titleLarge" : "titleMedium"}
            style={{ color: textColor, fontWeight: "700" }}
          >
            {formatDateTime(appointment.startDatetime)}
          </Text>
          <Text variant="bodyLarge" style={{ color: textColor }}>
            {appointment.doctor.user.name}
          </Text>
        </View>
        <View style={styles.modality}>
          <Icon
            source={
              appointment.modality === "ONLINE"
                ? "video-outline"
                : "map-marker-outline"
            }
            size={18}
            color={detailColor}
          />
          <Text
            variant="bodyMedium"
            style={{ flexShrink: 1, color: detailColor }}
          >
            {appointment.durationMinutes} minutos ·{" "}
            {MODALITY_LABELS[appointment.modality]}
          </Text>
        </View>
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { gap: 12 },
  topRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  details: { gap: 4 },
  modality: { flexDirection: "row", alignItems: "center", gap: 7 },
});
