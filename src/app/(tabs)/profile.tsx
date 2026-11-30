import { Fragment, useCallback, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { Avatar, Button, Card, Divider, Icon, Text } from "react-native-paper";
import { useAuth } from "@/providers/auth";
import { useTheme } from "@/providers/theme";
import type { Profile } from "@/lib/contracts";
import { EditProfileDialog } from "@/components/edit-profile-dialog";
import { profileToForm } from "@/lib/profile-form";
import { messageFor } from "@/lib/api";
import { useResource } from "@/hooks/use-resource";
import { ErrorCard, Loading, Screen, SectionHeading } from "@/components/screen";

type ProfileField = { label: string; value: string; icon: string };

function ProfileDetails({
  title,
  fields,
}: {
  title: string;
  fields: ProfileField[];
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.section}>
      <SectionHeading title={title} />
      <Card mode="outlined">
        <Card.Content>
          {fields.map(({ label, value, icon }, index) => (
            <Fragment key={label}>
              {index > 0 && <Divider />}
              <View style={styles.field}>
                <View
                  accessible={false}
                  aria-hidden
                  style={[
                    styles.fieldIcon,
                    { backgroundColor: colors.secondaryContainer },
                  ]}
                >
                  <Icon
                    source={icon}
                    size={20}
                    color={colors.onSecondaryContainer}
                  />
                </View>
                <View style={styles.fieldText}>
                  <Text
                    variant="labelMedium"
                    style={{ color: colors.onSurfaceVariant }}
                  >
                    {label}
                  </Text>
                  <Text variant="bodyLarge">{value}</Text>
                </View>
              </View>
            </Fragment>
          ))}
        </Card.Content>
      </Card>
    </View>
  );
}

export default function ProfileScreen() {
  const { refreshProfile, logout } = useAuth();
  const { colors } = useTheme();
  const load = useCallback(
    () => refreshProfile(),
    [refreshProfile],
  );
  const { data, loading, error, reload } = useResource(load);
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Profile | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const initials = (data?.name ?? "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toLocaleUpperCase("pt-BR");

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
      {notice ? <Text accessibilityRole="alert" style={{ color: colors.primary }}>{notice}</Text> : null}
      {loading && !data ? (
        <Loading />
      ) : error ? (
        <ErrorCard message={error} retry={reload} />
      ) : data ? (
        <>
          <Card
            mode="contained"
            style={{ backgroundColor: colors.primaryContainer }}
          >
            <Card.Content style={styles.identity}>
              <Avatar.Text
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                aria-hidden
                label={initials || "P"}
                size={52}
                color={colors.onPrimary}
                style={{ backgroundColor: colors.primary }}
              />
              <View style={styles.fieldText}>
                <Text
                  variant="labelMedium"
                  style={{ color: colors.onPrimaryContainer }}
                >
                  Conta de paciente
                </Text>
                <Text
                  variant="titleLarge"
                  style={{ color: colors.onPrimaryContainer }}
                >
                  {data.name}
                </Text>
              </View>
            </Card.Content>
          </Card>
          <Button mode="contained" icon="account-edit-outline" onPress={() => { setNotice(null); setEditing(data); }}>
            Editar meus dados
          </Button>
          {Platform.OS !== "web" ? (
            <Button
              mode="outlined"
              icon="fingerprint"
              onPress={() => router.navigate("/security")}
            >
              Bloqueio biométrico do aplicativo
            </Button>
          ) : null}
          <ProfileDetails
            title="Dados da conta"
            fields={[
              { label: "E-mail", value: data.email, icon: "email-outline" },
              {
                label: "CPF",
                value: data.cpf
                  ? `•••.•••.•••-${data.cpf.slice(-2)}`
                  : "Não informado",
                icon: "card-account-details-outline",
              },
              {
                label: "Nascimento",
                value: profileToForm(data).birthDate || "Não informado",
                icon: "cake-variant-outline",
              },
              {
                label: "Telefone",
                value: data.patient?.phones[0]?.phone ?? "Não informado",
                icon: "phone-outline",
              },
            ]}
          />
          <ProfileDetails
            title="Meu atendimento"
            fields={[
              {
                label: "Profissional de referência",
                value:
                  data.patient?.responsibleDoctor?.user.name ??
                  "A definir pela clínica",
                icon: "doctor",
              },
              {
                label: "Convênio",
                value: data.patient?.insuranceProvider ?? "Particular",
                icon: "shield-account-outline",
              },
              {
                label: "Número do plano",
                value: data.patient?.insuranceNumber || "Não informado",
                icon: "card-text-outline",
              },
            ]}
          />
          <ProfileDetails title="Contato de emergência" fields={[
            { label: "Contato ou responsável", value: data.patient?.emergencyContactName || "Não informado", icon: "account-outline" },
            { label: "Telefone do contato", value: data.patient?.emergencyContactPhone || "Não informado", icon: "phone-outline" },
          ]} />
          {data.patient?.addresses[0] ? <ProfileDetails title="Endereço" fields={[
            { label: "Endereço cadastrado", value: [
              `${data.patient.addresses[0].street}, ${data.patient.addresses[0].number}`,
              data.patient.addresses[0].complement,
              `${data.patient.addresses[0].neighborhood} · ${data.patient.addresses[0].city}/${data.patient.addresses[0].state}`,
              `CEP ${data.patient.addresses[0].zipCode}`,
            ].filter(Boolean).join("\n"), icon: "map-marker-outline" },
          ]} /> : null}
        </>
      ) : null}
      {logoutError ? (
        <Text accessibilityRole="alert" style={{ color: colors.error }}>
          {logoutError}
        </Text>
      ) : null}
      <Button
        mode="outlined"
        icon="logout"
        textColor={colors.error}
        style={{ borderColor: colors.outlineVariant }}
        contentStyle={styles.signOut}
        disabled={signingOut}
        loading={signingOut}
        onPress={() => void signOut()}
      >
        Sair da conta
      </Button>
      {editing ? <EditProfileDialog
        profile={editing}
        onClose={() => { setEditing(null); void reload(); }}
        onSaved={message => { setEditing(null); setNotice(message); void reload(); }}
      /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  identity: { flexDirection: "row", alignItems: "center", gap: 14 },
  section: { gap: 12 },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },
  fieldIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  fieldText: { flex: 1, minWidth: 0, gap: 3 },
  signOut: { minHeight: 48 },
});
