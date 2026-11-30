import { Button, Text } from "react-native-paper";
import { Screen } from "@/components/screen";
export function OfflinePreparation({ onBack }: { onBack?: () => void }) {
  return <Screen title="Preparar minha visita"><Text>Abra o aplicativo no celular para usar a lista offline.</Text>{onBack && <Button onPress={onBack}>Voltar</Button>}</Screen>;
}
