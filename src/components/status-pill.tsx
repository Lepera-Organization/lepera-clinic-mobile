import { StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";
import { STATUS_LABELS } from "@/lib/contracts";
import { useTheme } from "@/providers/theme";

const tones: Record<string, "primary" | "error" | "tertiary"> = {
  SCHEDULED: "primary",
  CONFIRMED: "primary",
  APPROVED: "primary",
  CANCELLED: "error",
  REJECTED: "error",
  PENDING: "tertiary",
  WAITING: "tertiary",
};

export function StatusPill({ status }: { status: string }) {
  const { colors } = useTheme();
  const tone = tones[status] ?? "secondary";
  const palette = {
    primary: {
      background: colors.primaryContainer,
      text: colors.onPrimaryContainer,
    },
    secondary: {
      background: colors.secondaryContainer,
      text: colors.onSecondaryContainer,
    },
    tertiary: {
      background: colors.tertiaryContainer,
      text: colors.onTertiaryContainer,
    },
    error: { background: colors.errorContainer, text: colors.onErrorContainer },
  }[tone];

  return (
    <View
      style={[
        styles.pill,
        {
          backgroundColor: palette.background,
          borderColor: colors.outlineVariant,
        },
      ]}
    >
      <Text variant="labelMedium" style={{ color: palette.text }}>
        {STATUS_LABELS[status] ?? status}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: "flex-start",
    maxWidth: "100%",
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 99,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
});
