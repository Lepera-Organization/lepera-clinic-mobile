import { useRef, useState, type ComponentRef } from "react";
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, HelperText, IconButton, Text, TextInput } from "react-native-paper";
import { useAuth } from "@/providers/auth";
import { useTheme } from "@/providers/theme";
import { ApiError, messageFor } from "@/lib/api";
import type { Profile } from "@/lib/contracts";
import {
  assessProfilePatch, buildProfilePatch, profileToForm, validateProfileForm,
  PROFILE_FIELDS, type ProfileErrors, type ProfileField,
} from "@/lib/profile-form";

type FieldSpec = { key: ProfileField; label: string; max: number; numeric?: boolean; hint?: string };
const SECTIONS: { title: string; fields: FieldSpec[] }[] = [
  { title: "Dados pessoais", fields: [
    { key: "name", label: "Nome completo", max: 120 },
    { key: "cpf", label: "CPF", max: 14, numeric: true },
    { key: "birthDate", label: "Nascimento (DD/MM/AAAA)", max: 10, numeric: true },
  ] },
  { title: "Contato", fields: [{ key: "phone", label: "Telefone com DDD", max: 16, numeric: true }] },
  { title: "Endereço", fields: [
    { key: "zipCode", label: "CEP", max: 9, numeric: true, hint: "Opcional. Se informar o endereço, preencha todos os campos, exceto complemento." },
    { key: "street", label: "Rua", max: 150 },
    { key: "number", label: "Número", max: 20 },
    { key: "complement", label: "Complemento (opcional)", max: 100 },
    { key: "neighborhood", label: "Bairro", max: 100 },
    { key: "city", label: "Cidade", max: 100 },
    { key: "state", label: "UF", max: 2 },
  ] },
  { title: "Convênio", fields: [
    { key: "insuranceProvider", label: "Operadora (opcional)", max: 100 },
    { key: "insuranceNumber", label: "Número do plano (opcional)", max: 50 },
  ] },
  { title: "Contato de emergência", fields: [
    { key: "emergencyContactName", label: "Nome do contato ou responsável", max: 120, hint: "Para menores de 18 anos, informe o responsável legal e seu telefone." },
    { key: "emergencyContactPhone", label: "Telefone do contato com DDD", max: 16, numeric: true },
  ] },
];

export function EditProfileDialog({ profile, onClose, onSaved }: {
  profile: Profile; onClose: () => void; onSaved: (message: string) => void;
}) {
  const { request, refreshProfile } = useAuth();
  const { colors } = useTheme();
  const [baseline, setBaseline] = useState(profile);
  const [form, setForm] = useState(() => profileToForm(profile));
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [needsRefresh, setNeedsRefresh] = useState(false);
  const [conflict, setConflict] = useState<Profile | null>(null);
  const [discard, setDiscard] = useState(false);
  const inFlight = useRef(false);
  const inputs = useRef<Partial<Record<ProfileField, { focus: () => void } | null>>>({});
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const sectionY = useRef<number[]>([]);
  const fieldY = useRef<Partial<Record<ProfileField, number>>>({});
  const original = profileToForm(baseline);
  const dirty = PROFILE_FIELDS.some(key => form[key] !== original[key]);
  const changed = Object.keys(buildProfilePatch(form, baseline)).length > 0;
  const locked = busy || needsRefresh || Boolean(conflict);

  function close() {
    if (inFlight.current) return;
    if (dirty) setDiscard(true);
    else onClose();
  }

  function focusField(key: ProfileField) {
    const index = SECTIONS.findIndex(section => section.fields.some(field => field.key === key));
    scroll.current?.scrollTo({ y: (sectionY.current[index] ?? 0) + (fieldY.current[key] ?? 0), animated: false });
    inputs.current[key]?.focus();
  }

  function change(key: ProfileField, value: string) {
    if (key === "birthDate") {
      const dateDigits = value.replace(/\D/g, "").slice(0, 8);
      value = dateDigits.length <= 2 ? dateDigits : dateDigits.length <= 4
        ? `${dateDigits.slice(0, 2)}/${dateDigits.slice(2)}`
        : `${dateDigits.slice(0, 2)}/${dateDigits.slice(2, 4)}/${dateDigits.slice(4)}`;
    }
    setForm(current => ({ ...current, [key]: value }));
    setErrors(current => ({ ...current, [key]: undefined }));
    setError(null);
  }

  async function save(checkOnly = false) {
    if (inFlight.current || conflict || (needsRefresh && !checkOnly)) return;
    const problems = validateProfileForm(form, baseline);
    setErrors(problems);
    const first = PROFILE_FIELDS.find(key => problems[key]);
    if (first) { focusField(first); return; }
    const patch = buildProfilePatch(form, baseline);
    if (!Object.keys(patch).length) { onClose(); return; }
    inFlight.current = true;
    setBusy(true);
    setError(null);
    let sent = false;
    try {
      const latest = await refreshProfile();
      const state = assessProfilePatch(baseline, latest, patch);
      if (state === "saved") {
        onSaved("Seus dados já estão atualizados. O perfil foi conferido na clínica.");
      } else if (state === "conflict") {
        setConflict(latest);
        setError("Um dos dados que você editou foi alterado na clínica. Carregue o cadastro atual antes de editar novamente.");
      } else if (checkOnly) {
        setNeedsRefresh(false);
        setError("A alteração ainda não consta no cadastro. Seu preenchimento foi mantido; confira e salve novamente.");
      } else {
        sent = true;
        await request("/patients/me", { method: "PATCH", body: JSON.stringify(patch) });
        const saved = await refreshProfile();
        if (assessProfilePatch(baseline, saved, patch) !== "saved") {
          setConflict(saved);
          setError("O cadastro retornou dados diferentes dos enviados. Carregue a versão atual para conferir.");
        } else onSaved("Perfil atualizado. Seus dados foram salvos na clínica.");
      }
    } catch (cause) {
      setError(messageFor(cause));
      // A failed response is not proof that a write was rolled back.
      setNeedsRefresh(sent || checkOnly);
      if (cause instanceof ApiError && cause.status === 400) {
        setNeedsRefresh(false);
        if (/cpf/i.test(cause.message)) {
          setErrors(current => ({ ...current, cpf: cause.message }));
          if (!baseline.cpf) focusField("cpf");
        }
      }
    } finally { inFlight.current = false; setBusy(false); }
  }

  return (
    <Modal visible animationType="slide" onRequestClose={close}>
      <SafeAreaView style={[styles.flex, { backgroundColor: colors.background }]}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <View style={styles.header}>
            <Text variant="titleLarge" accessibilityRole="header" style={styles.title}>Editar perfil</Text>
            <IconButton icon="close" accessibilityLabel="Fechar edição" onPress={close} disabled={busy} />
          </View>
          {discard ? (
            <View style={styles.confirm}>
              <Text variant="titleLarge">Sair da edição?</Text>
              <Text variant="bodyLarge">Seu preenchimento será descartado. Se houve uma tentativa de salvar, a situação será atualizada no perfil.</Text>
              <Button mode="contained" onPress={() => setDiscard(false)}>Continuar editando</Button>
              <Button mode="outlined" onPress={onClose}>Descartar e voltar</Button>
            </View>
          ) : (
            <>
              <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
                <Text variant="bodyMedium">{baseline.email}</Text>
                <Text variant="bodySmall" style={{ color: colors.onSurfaceVariant }}>
                  Para corrigir o e-mail ou um CPF já cadastrado, procure a recepção.
                </Text>
                {SECTIONS.map((section, index) => (
                  <View key={section.title} style={styles.section} onLayout={event => { sectionY.current[index] = event.nativeEvent.layout.y; }}>
                    <Text variant="titleMedium" accessibilityRole="header" style={{ color: colors.primary }}>{section.title}</Text>
                    {section.fields.map(field => {
                      const cpfLocked = field.key === "cpf" && Boolean(baseline.cpf);
                      return (
                        <View key={field.key} onLayout={event => { fieldY.current[field.key] = event.nativeEvent.layout.y; }}>
                          <TextInput
                            ref={(ref: unknown) => {
                              if (ref && typeof ref === "object" && "focus" in ref && typeof ref.focus === "function") {
                                const focus = ref.focus;
                                inputs.current[field.key] = { focus: () => focus.call(ref) };
                              } else inputs.current[field.key] = null;
                            }}
                            mode="outlined" label={field.label} accessibilityLabel={field.label}
                            value={cpfLocked ? `•••.•••.•••-${baseline.cpf?.slice(-2)}` : form[field.key]}
                            onChangeText={value => change(field.key, value)}
                            disabled={locked || cpfLocked} error={Boolean(errors[field.key])}
                            maxLength={field.max} autoCorrect={false}
                            autoCapitalize={field.key === "state" ? "characters" : "words"}
                            keyboardType={field.numeric ? "phone-pad" : "default"}
                            placeholder={field.key === "birthDate" ? "DD/MM/AAAA" : undefined}
                          />
                          {errors[field.key] ? <HelperText type="error" accessibilityRole="alert">{errors[field.key]}</HelperText> : null}
                          {field.hint ? <HelperText type="info">{field.hint}</HelperText> : null}
                        </View>
                      );
                    })}
                  </View>
                ))}
              </ScrollView>
              <View style={[styles.footer, { borderTopColor: colors.outlineVariant }]}>
                {error ? <Text accessibilityRole="alert" style={{ color: colors.error }}>{error}</Text> : null}
                {conflict ? (
                  <Button mode="contained" onPress={() => {
                    setBaseline(conflict); setForm(profileToForm(conflict)); setConflict(null);
                    setNeedsRefresh(false); setErrors({}); setError(null);
                    scroll.current?.scrollTo({ y: 0, animated: false });
                  }}>Carregar cadastro atual e descartar edição</Button>
                ) : needsRefresh ? (
                  <Button mode="contained" disabled={busy} loading={busy} onPress={() => void save(true)}>Conferir dados salvos</Button>
                ) : (
                  <Button mode="contained" disabled={busy || !changed} loading={busy} onPress={() => void save()}>Salvar alterações</Button>
                )}
              </View>
            </>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 }, header: { flexDirection: "row", alignItems: "center", paddingLeft: 20, paddingRight: 8 },
  title: { flex: 1 }, content: { padding: 20, gap: 14, maxWidth: 720, width: "100%", alignSelf: "center" },
  section: { gap: 12, paddingVertical: 8 }, footer: { gap: 10, padding: 16, borderTopWidth: StyleSheet.hairlineWidth },
  confirm: { padding: 20, gap: 20 },
});
