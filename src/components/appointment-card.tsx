import { Card, Chip, Text } from "react-native-paper";
import { View } from "react-native";
import { type Appointment, STATUS_LABELS } from "@/lib/contracts";
import { formatDateTime } from "@/lib/dates";
import { useTheme } from "@/providers/theme";

export function AppointmentCard({
  appointment,
  featured = false,
}: {
  appointment: Appointment;
  featured?: boolean;
}) {
  const theme = useTheme();
  const featuredText = featured
    ? { color: theme.colors.onPrimaryContainer }
    : undefined;
  return (
    <Card
      mode={featured ? "contained" : "outlined"}
      style={
        featured ? { backgroundColor: theme.colors.primaryContainer } : undefined
      }
    >
      <Card.Content style={{ gap: 10 }}>
        <View style={{ alignItems: "flex-start", gap: 8 }}>
          <Chip compact>
            {STATUS_LABELS[appointment.status] ?? appointment.status}
          </Chip>
          <Text variant="titleMedium" style={featuredText}>
            {formatDateTime(appointment.startDatetime)}
          </Text>
        </View>
        <Text variant="bodyLarge" style={featuredText}>
          {appointment.doctor.user.name}
        </Text>
        <Text style={featuredText}>
          {appointment.durationMinutes} minutos ·{" "}
          {appointment.modality === "ONLINE" ? "Online" : "Presencial"}
        </Text>
      </Card.Content>
    </Card>
  );
}
