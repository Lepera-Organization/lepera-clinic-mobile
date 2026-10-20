import { useCallback, useState } from "react";
import { Button, Card, Divider, List, Text } from "react-native-paper";
import { useAuth } from "@/providers/auth";
import { ProfileSchema } from "@/lib/contracts";
import { messageFor } from "@/lib/api";
import { useResource } from "@/hooks/use-resource";
import { ErrorCard, Loading, Screen } from "@/components/screen";
export default function ProfileScreen() {
  const { request, logout } = useAuth();
  const load = useCallback(
    async () => ProfileSchema.parse(await request("/profile/me")),
    [request],
  );
  const { data, loading, error, reload } = useResource(load);
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  async function signOut() {
    setSigningOut(true);
    setLogoutError(null);
    try {
      await logout();
    } catch (reason) {
      setLogoutError(messageFor(reason));
    } finally {
      setSigningOut(false);
    }
  }
  return (
    <Screen
      title="Meu perfil"
      subtitle="Seus dados cadastrados na Leperapia."
      refreshing={loading}
      onRefresh={reload}
    >
      {loading && !data ? (
        <Loading />
      ) : error ? (
        <ErrorCard message={error} retry={reload} />
      ) : data ? (
        <Card>
          <Card.Content>
            <Text variant="titleLarge">{data.name}</Text>
            <List.Item
              title="E-mail"
              description={data.email}
              left={(props) => <List.Icon {...props} icon="email-outline" />}
            />
            <Divider />
            <List.Item
              title="CPF"
              description={
                data.cpf ? `•••.•••.•••-${data.cpf.slice(-2)}` : "Não informado"
              }
              left={(props) => (
                <List.Icon {...props} icon="card-account-details-outline" />
              )}
            />
            <Divider />
            <List.Item
              title="Telefone"
              description={data.patient?.phones[0]?.phone ?? "Não informado"}
              left={(props) => <List.Icon {...props} icon="phone-outline" />}
            />
            <Divider />
            <List.Item
              title="Profissional de referência"
              description={
                data.patient?.responsibleDoctor?.user.name ??
                "A definir pela clínica"
              }
              left={(props) => <List.Icon {...props} icon="doctor" />}
            />
            <Divider />
            <List.Item
              title="Convênio"
              description={data.patient?.insuranceProvider ?? "Particular"}
              left={(props) => (
                <List.Icon {...props} icon="shield-account-outline" />
              )}
            />
          </Card.Content>
        </Card>
      ) : null}
      {logoutError ? (
        <Text accessibilityRole="alert">{logoutError}</Text>
      ) : null}
      <Button
        mode="outlined"
        icon="logout"
        disabled={signingOut}
        loading={signingOut}
        onPress={() => void signOut()}
      >
        Sair da conta
      </Button>
    </Screen>
  );
}
