import { useState } from "react";
import { router } from "expo-router";
import {
  KeyboardAvoidingView,
  Linking,
  Platform,
  StyleSheet,
  View,
} from "react-native";
import {
  Button,
  Card,
  HelperText,
  Icon,
  Text,
  TextInput,
} from "react-native-paper";
import { Screen } from "@/components/screen";
import { useAuth } from "@/providers/auth";
import { messageFor } from "@/lib/api";
import { useTheme } from "@/providers/theme";

const clinicSite = "https://lepera-clinic.vercel.app";
const lanPreview = process.env.EXPO_PUBLIC_LEPERAPIA_LAN_PREVIEW === "1";

export default function LoginScreen() {
  const { login } = useAuth();
  const { colors } = useTheme();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit() {
    if (saving) return;
    if (!email.trim() || !password) {
      setError("Informe seu e-mail e sua senha.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await login(email, password);
      setPassword("");
    } catch (reason) {
      setError(messageFor(reason));
    } finally {
      setSaving(false);
    }
  }
  function openClinicPage(path: "/auth/register") {
    void Linking.openURL(`${clinicSite}${path}`).catch(() => {
      setError("Não foi possível abrir o site da clínica. Tente novamente.");
    });
  }
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Screen
        branded
        title="Bem-vindo de volta!"
        subtitle="Entre para acompanhar suas consultas e continuar sua jornada de cuidado."
      >
        <Card
          mode="outlined"
          style={[styles.form, { borderColor: colors.outlineVariant }]}
        >
          <Card.Content style={styles.fields}>
            <View style={styles.formHeading}>
              <View
                style={[
                  styles.formIcon,
                  { backgroundColor: colors.primaryContainer },
                ]}
              >
                <Icon
                  source="lock-outline"
                  size={22}
                  color={colors.onPrimaryContainer}
                />
              </View>
              <View style={styles.formTitle}>
                <Text
                  variant="titleLarge"
                  accessibilityRole="header"
                  style={{ fontWeight: "700" }}
                >
                  Entrar na conta
                </Text>
                <Text
                  variant="bodySmall"
                  style={{ color: colors.onSurfaceVariant }}
                >
                  {lanPreview
                    ? "Prévia. Use apenas contas de teste."
                    : "Portal do paciente"}
                </Text>
              </View>
            </View>
            <TextInput
              label="E-mail"
              mode="outlined"
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                setError(null);
              }}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              autoComplete="email"
              textContentType="emailAddress"
              accessibilityLabel="E-mail"
              disabled={saving}
              outlineStyle={styles.fieldOutline}
            />
            <TextInput
              label="Senha"
              mode="outlined"
              value={password}
              onChangeText={(value) => {
                setPassword(value);
                setError(null);
              }}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="current-password"
              textContentType="password"
              accessibilityLabel="Senha"
              disabled={saving}
              onSubmitEditing={() => void submit()}
              returnKeyType="go"
              outlineStyle={styles.fieldOutline}
              right={
                <TextInput.Icon
                  icon={showPassword ? "eye-off" : "eye"}
                  accessibilityLabel={
                    showPassword ? "Ocultar senha" : "Mostrar senha"
                  }
                  onPress={() => setShowPassword((value) => !value)}
                />
              }
            />
            {!lanPreview ? (
              <Button
                mode="text"
                style={styles.recovery}
                contentStyle={styles.touchTarget}
                disabled={saving}
                onPress={() => router.navigate("/forgot-password")}
              >
                Esqueci minha senha
              </Button>
            ) : null}
            {error ? (
              <HelperText type="error" visible accessibilityRole="alert">
                {error}
              </HelperText>
            ) : null}
            <Button
              mode="contained"
              loading={saving}
              disabled={saving}
              onPress={() => void submit()}
              icon="arrow-right"
              style={styles.submitButton}
              contentStyle={styles.submit}
            >
              Entrar
            </Button>
          </Card.Content>
        </Card>
        {Platform.OS !== "web" ? <Button icon="clipboard-check-outline" onPress={() => router.navigate("/prepare")}>Preparar minha visita offline</Button> : null}
        {!lanPreview ? (
          <View style={styles.signup}>
            <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
              Ainda não tem cadastro?
            </Text>
            <Button
              mode="text"
              contentStyle={styles.touchTarget}
              disabled={saving}
              onPress={() => openClinicPage("/auth/register")}
            >
              Criar conta no site
            </Button>
          </View>
        ) : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  form: { alignSelf: "center", width: "100%", maxWidth: 440, borderRadius: 22 },
  fields: { gap: 14, paddingVertical: 18 },
  formHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 2,
  },
  formIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  formTitle: { flex: 1, gap: 2 },
  fieldOutline: { borderRadius: 13 },
  recovery: { alignSelf: "flex-end", marginTop: -8 },
  touchTarget: { minHeight: 44 },
  submit: { minHeight: 48, flexDirection: "row-reverse" },
  submitButton: { borderRadius: 14 },
  signup: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
  },
});
