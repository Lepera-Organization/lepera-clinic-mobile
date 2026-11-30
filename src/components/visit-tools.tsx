import { Link } from "expo-router";
import { Button, Text } from "react-native-paper";
import { Screen } from "./screen";

export function VisitTools() {
  return (
    <Screen title="Minha visita">
      <Text variant="bodyLarge">Abra esta área no aplicativo para ler o QR da clínica ou marcar onde estacionou.</Text>
      <Link href="/calendar" asChild><Button mode="outlined">Ver calendário</Button></Link>
    </Screen>
  );
}
