import { useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import { Button, Card, Checkbox, Text, TextInput } from "react-native-paper";
import { Screen } from "@/components/screen";

const key = "leperapia.device.visit-checklist.v1";
const notesKey = "leperapia.device.visit-draft-note.v1";
const items = [
  "Separar documento de identificação",
  "Conferir como chegar à clínica",
  "Planejar o horário de saída",
  "Separar carteirinha do convênio (se aplicável)",
];

export function OfflinePreparation({ onBack }: { onBack?: () => void }) {
  const [bits, setBits] = useState(0);
  const [draftNote, setDraftNote] = useState("");
  const [noteSaved, setNoteSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const busy = useRef(false);
  useEffect(() => {
    let active = true;
    Promise.all([AsyncStorage.getItem(key), AsyncStorage.getItem(notesKey)])
      .then(([storedBits, storedNote]) => {
        if (!active) return;
        if (storedBits && /^(?:[0-9]|1[0-5])$/.test(storedBits)) {
          setBits(Number(storedBits));
        }
        if (storedNote) {
          setDraftNote(storedNote.slice(0, 600));
        }
      })
      .catch(() => {
        if (active) setError("Não foi possível ler os dados offline salvos neste aparelho.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function save(next: number) {
    if (loading || busy.current) return;
    busy.current = true;
    setSaving(true);
    try {
      await AsyncStorage.setItem(key, String(next));
      setBits(next);
      setError("");
      void Haptics.selectionAsync().catch(() => undefined);
    } catch {
      setError("A alteração não foi salva. Tente novamente.");
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  async function saveNote() {
    if (loading || busy.current) return;
    busy.current = true;
    setSaving(true);
    setNoteSaved(false);
    try {
      const clean = draftNote.trim();
      if (clean) {
        await AsyncStorage.setItem(notesKey, clean);
      } else {
        await AsyncStorage.removeItem(notesKey);
      }
      setDraftNote(clean);
      setNoteSaved(true);
      setError("");
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    } catch {
      setError("Não foi possível salvar o rascunho offline neste aparelho.");
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  return (
    <Screen title="Preparar minha visita" subtitle="Checklist e rascunhos salvos localmente com AsyncStorage — funcionam mesmo sem conexão à internet.">
      <Card mode="outlined">
        <Card.Content style={{ gap: 8 }}>
          <Text variant="titleMedium">Checklist antes de sair</Text>
          {items.map((label, index) => (
            <Checkbox.Item
              key={label}
              label={label}
              status={bits & (1 << index) ? "checked" : "unchecked"}
              disabled={loading || saving}
              onPress={() => void save(bits ^ (1 << index))}
            />
          ))}
          <Button disabled={loading || saving || !bits} onPress={() => void save(0)}>
            Limpar marcações
          </Button>
        </Card.Content>
      </Card>

      <Card mode="outlined">
        <Card.Content style={{ gap: 12 }}>
          <Text variant="titleMedium">Rascunho offline para a sessão</Text>
          <Text variant="bodySmall">
            Anote dúvidas ou lembretes pessoais para comentar durante a consulta. Este rascunho fica salvo apenas neste aparelho.
          </Text>
          <TextInput
            mode="outlined"
            label="Anotações pessoais (offline)"
            multiline
            numberOfLines={4}
            maxLength={600}
            value={draftNote}
            disabled={loading || saving}
            onChangeText={(text) => {
              setDraftNote(text);
              setNoteSaved(false);
            }}
          />
          {noteSaved ? (
            <Text accessibilityLiveRegion="polite">Rascunho salvo no aparelho.</Text>
          ) : null}
          <Button
            mode="contained"
            icon="content-save-outline"
            loading={saving}
            disabled={loading || saving}
            onPress={() => void saveNote()}
          >
            Salvar rascunho no aparelho
          </Button>
        </Card.Content>
      </Card>

      {error ? <Text accessibilityRole="alert">{error}</Text> : null}
      {onBack ? <Button onPress={onBack}>Voltar</Button> : null}
    </Screen>
  );
}
