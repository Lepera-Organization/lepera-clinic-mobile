import { useCallback, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Button, Card, HelperText, Text, TextInput } from "react-native-paper";
import { Screen } from "@/components/screen";
import { fetchJson } from "@/lib/api";
import { focusableInput } from "@/lib/input-ref";
import { RecoveryResponseSchema, recoveryFailure, recoveryTokenFromLink, validateReset, type RecoveryField } from "@/lib/password-recovery";

export default function ResetPasswordScreen() {
  const [link, setLink] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<RecoveryField, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<"editing" | "saving" | "done" | "blocked">("editing");
  const inputs = useRef<Partial<Record<RecoveryField, ReturnType<typeof focusableInput>>>>({});
  const generation = useRef(0);
  const inFlight = useRef(false);
  const clearSecrets = useCallback(() => { setLink(""); setPassword(""); setConfirmation(""); setShowPassword(false); }, []);
  useFocusEffect(useCallback(() => () => {
    generation.current++; inFlight.current = false; clearSecrets(); setErrors({}); setError(null); setStatus("editing");
  }, [clearSecrets]));

  async function submit() {
    if (inFlight.current || status !== "editing") return;
    const invalid = validateReset(link, password, confirmation);
    setErrors(invalid); setError(null);
    const first = (["link", "password", "confirmation"] as const).find(field => invalid[field]);
    if (first) { inputs.current[first]?.focus(); return; }
    const token = recoveryTokenFromLink(link);
    if (!token) return;
    inFlight.current = true; setStatus("saving");
    const current = ++generation.current;
    try {
      RecoveryResponseSchema.parse(await fetchJson("/auth/reset-password", undefined, { method: "POST", body: JSON.stringify({ token, password }) }));
      if (current === generation.current) { clearSecrets(); setStatus("done"); }
    } catch (cause) {
      if (current !== generation.current) return;
      const issue = recoveryFailure(cause, "reset");
      setError(issue.message);
      if (issue.uncertain || issue.invalid) { clearSecrets(); setStatus("blocked"); }
      else setStatus("editing");
    } finally { if (current === generation.current) inFlight.current = false; }
  }
  const busy = status === "saving";
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen title="Definir nova senha" subtitle="Recupere o acesso à sua conta com segurança.">
        <Card mode="outlined"><Card.Content style={{ gap: 12 }}>
          {status === "done" ? <Text accessibilityRole="alert">Sua senha foi redefinida. As sessões anteriores foram encerradas. Entre com a nova senha.</Text>
            : status !== "blocked" ? <>
              <Text>Cole o link completo recebido por e-mail. Ele fica oculto nesta tela e vale por 30 minutos.</Text>
              <TextInput ref={(ref: unknown) => { inputs.current.link = focusableInput(ref); }} label="Link recebido por e-mail" accessibilityLabel="Link recebido por e-mail"
                mode="outlined" value={link} onChangeText={value => { setLink(value); setErrors(current => ({ ...current, link: undefined })); }}
                secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="off" textContentType="none" maxLength={512}
                error={Boolean(errors.link)} disabled={busy} />
              {errors.link ? <HelperText type="error" accessibilityRole="alert">{errors.link}</HelperText> : null}
              <TextInput ref={(ref: unknown) => { inputs.current.password = focusableInput(ref); }} label="Nova senha" accessibilityLabel="Nova senha" mode="outlined"
                value={password} onChangeText={value => { setPassword(value); setErrors(current => ({ ...current, password: undefined })); }}
                secureTextEntry={!showPassword} autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword" maxLength={72}
                error={Boolean(errors.password)} disabled={busy}
                right={<TextInput.Icon icon={showPassword ? "eye-off" : "eye"} accessibilityLabel={showPassword ? "Ocultar senha" : "Mostrar senha"} onPress={() => setShowPassword(value => !value)} />} />
              <HelperText type={errors.password ? "error" : "info"} accessibilityRole={errors.password ? "alert" : undefined}>{errors.password ?? "De 8 a 72 caracteres, com letras e números."}</HelperText>
              <TextInput ref={(ref: unknown) => { inputs.current.confirmation = focusableInput(ref); }} label="Confirmar nova senha" accessibilityLabel="Confirmar nova senha" mode="outlined"
                value={confirmation} onChangeText={value => { setConfirmation(value); setErrors(current => ({ ...current, confirmation: undefined })); }}
                secureTextEntry={!showPassword} autoCapitalize="none" autoCorrect={false} autoComplete="new-password" textContentType="newPassword" maxLength={72}
                error={Boolean(errors.confirmation)} disabled={busy} returnKeyType="done" onSubmitEditing={() => void submit()} />
              {errors.confirmation ? <HelperText type="error" accessibilityRole="alert">{errors.confirmation}</HelperText> : null}
              <Button mode="contained" disabled={busy} loading={busy} onPress={() => void submit()} contentStyle={{ minHeight: 48 }}>Salvar nova senha</Button>
            </> : null}
          {error ? <HelperText type="error" accessibilityRole="alert">{error}</HelperText> : null}
        </Card.Content></Card>
        <Button mode={status === "done" ? "contained" : "outlined"} disabled={busy} onPress={() => router.replace("/login")} contentStyle={{ minHeight: 44 }}>
          {status === "done" ? "Entrar com a nova senha" : "Voltar ao login"}
        </Button>
        {status !== "done" ? <Button disabled={busy} onPress={() => router.replace("/forgot-password")} contentStyle={{ minHeight: 44 }}>Solicitar novo link</Button> : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}
