import { Card, Chip, Text } from "react-native-paper";
import { View } from "react-native";
import { type Appointment, STATUS_LABELS } from "@/lib/contracts";
import { formatDateTime } from "@/lib/dates";
export function AppointmentCard({ appointment }: { appointment: Appointment }) {
  return (
    <Card mode="outlined">
      <Card.Content style={{ gap: 10 }}>
        <View style={{ alignItems: "flex-start", gap: 8 }}>
          <Chip compact>
            {STATUS_LABELS[appointment.status] ?? appointment.status}
          </Chip>
          <Text variant="titleMedium">
            {formatDateTime(appointment.startDatetime)}
          </Text>
        </View>
        <Text variant="bodyLarge">{appointment.doctor.user.name}</Text>
        <Text>
          {appointment.durationMinutes} minutos ·{" "}
          {appointment.modality === "ONLINE" ? "Online" : "Presencial"}
        </Text>
      </Card.Content>
    </Card>
  );
}
