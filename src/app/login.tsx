import { useState } from "react";
import { KeyboardAvoidingView, Platform } from "react-native";
import { Button, Card, HelperText, Text, TextInput } from "react-native-paper";
import { Screen } from "@/components/screen";
import { useAuth } from "@/providers/auth";
import { messageFor } from "@/lib/api";
export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit() {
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
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Screen
        title="Seu cuidado, por perto"
        subtitle="Acesse suas consultas e acompanhe a clínica pelo aplicativo."
      >
        <Card>
          <Card.Content style={{ gap: 16 }}>
            <Text variant="titleLarge">Entrar na conta</Text>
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
              contentStyle={{ minHeight: 48 }}
            >
              Entrar
            </Button>
          </Card.Content>
        </Card>
        <Text variant="bodyMedium">
          Use a conta de paciente já cadastrada na clínica. A equipe continua
          acessando o portal web.
        </Text>
      </Screen>
    </KeyboardAvoidingView>
  );
}
