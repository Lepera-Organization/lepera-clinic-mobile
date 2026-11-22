import { useCallback, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Button, Card, HelperText, Text, TextInput } from "react-native-paper";
import { Screen } from "@/components/screen";
import { fetchJson } from "@/lib/api";
import { focusableInput } from "@/lib/input-ref";
import { RECOVERY_MESSAGE, RecoveryResponseSchema, recoveryEmail, recoveryFailure } from "@/lib/password-recovery";

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const emailInput = useRef<ReturnType<typeof focusableInput>>(null);
  const inFlight = useRef(false);
  const generation = useRef(0);
  useFocusEffect(useCallback(() => () => { generation.current++; inFlight.current = false; setBusy(false); }, []));

  async function submit() {
    if (inFlight.current || done) return;
    const normalized = recoveryEmail(email);
    if (!normalized) { setFieldError("Informe um e-mail válido, com até 254 caracteres."); emailInput.current?.focus(); return; }
    setFieldError(null); setError(null); setBusy(true); inFlight.current = true;
    const current = ++generation.current;
    try {
      RecoveryResponseSchema.parse(await fetchJson("/auth/forgot-password", undefined, { method: "POST", body: JSON.stringify({ email: normalized }) }));
      if (current === generation.current) setDone(true);
    } catch (cause) { if (current === generation.current) setError(recoveryFailure(cause, "forgot").message); }
    finally { if (current === generation.current) { setBusy(false); inFlight.current = false; } }
  }
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen title="Recuperar minha senha" subtitle="Vamos ajudar você a voltar ao seu cuidado.">
        <Card mode="outlined"><Card.Content style={{ gap: 16 }}>
          {done ? <>
            <Text accessibilityRole="alert">{RECOVERY_MESSAGE}</Text>
            <Text>Confira também a pasta de spam. O link vale por 30 minutos e pode ser usado uma vez.</Text>
          </> : <>
            <Text>Informe o e-mail do seu cadastro. Você receberá um link para escolher uma nova senha.</Text>
            <TextInput ref={(ref: unknown) => { emailInput.current = focusableInput(ref); }} label="E-mail" accessibilityLabel="E-mail" mode="outlined" value={email}
              onChangeText={value => { setEmail(value); setFieldError(null); setError(null); }} error={Boolean(fieldError)}
              autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" maxLength={254}
              disabled={busy} returnKeyType="send" onSubmitEditing={() => void submit()} />
            {fieldError ? <HelperText type="error" accessibilityRole="alert">{fieldError}</HelperText> : null}
            {error ? <HelperText type="error" accessibilityRole="alert">{error}</HelperText> : null}
            <Button mode="contained" loading={busy} disabled={busy} onPress={() => void submit()} contentStyle={{ minHeight: 48 }}>Enviar link de recuperação</Button>
          </>}
        </Card.Content></Card>
        <Text>Já recebeu o e-mail? Copie o link da mensagem e cole na próxima tela para definir a senha aqui no aplicativo.</Text>
        <Button mode="outlined" disabled={busy} onPress={() => router.navigate("/reset-password")} contentStyle={{ minHeight: 44 }}>Já tenho o link</Button>
        <Button disabled={busy} onPress={() => router.replace("/login")} contentStyle={{ minHeight: 44 }}>Voltar ao login</Button>
      </Screen>
    </KeyboardAvoidingView>
  );
}
