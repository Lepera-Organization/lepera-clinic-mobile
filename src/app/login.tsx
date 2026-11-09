import { useState } from "react";
import {
  KeyboardAvoidingView,
  Linking,
  Platform,
  StyleSheet,
  View,
} from "react-native";
import { Button, Card, HelperText, Text, TextInput } from "react-native-paper";
import { Screen } from "@/components/screen";
import { useAuth } from "@/providers/auth";
import { messageFor } from "@/lib/api";

const clinicSite = "https://lepera-clinic.vercel.app";

export default function LoginScreen() {
  const { login } = useAuth();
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
  function openClinicPage(path: "/auth/forgot-password" | "/auth/register") {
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
        <Card mode="outlined" style={styles.form}>
          <Card.Content style={{ gap: 16 }}>
            <Text variant="titleLarge" accessibilityRole="header">
              Entrar na conta
            </Text>
            <TextInput
              label="E-mail"
              mode="outlined"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              autoComplete="email"
              textContentType="emailAddress"
              accessibilityLabel="E-mail"
              disabled={saving}
            />
            <TextInput
              label="Senha"
              mode="outlined"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="current-password"
              textContentType="password"
              accessibilityLabel="Senha"
              disabled={saving}
              onSubmitEditing={() => void submit()}
              returnKeyType="go"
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
            <Button
              mode="text"
              style={styles.recovery}
              contentStyle={styles.touchTarget}
              disabled={saving}
              onPress={() => openClinicPage("/auth/forgot-password")}
            >
              Esqueci minha senha
            </Button>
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
              contentStyle={styles.submit}
            >
              Entrar
            </Button>
          </Card.Content>
        </Card>
        <View style={styles.signup}>
          <Text variant="bodyMedium">Ainda não tem cadastro?</Text>
          <Button
            mode="text"
            contentStyle={styles.touchTarget}
            disabled={saving}
            onPress={() => openClinicPage("/auth/register")}
          >
            Criar conta no site
          </Button>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  form: { alignSelf: "center", width: "100%", maxWidth: 440 },
  recovery: { alignSelf: "flex-end", marginTop: -8 },
  touchTarget: { minHeight: 44 },
  submit: { minHeight: 48, flexDirection: "row-reverse" },
  signup: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
  },
});
