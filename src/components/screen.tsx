import type { ReactNode } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ActivityIndicator,
  Button,
  Card,
  Icon,
  IconButton,
  Text,
} from "react-native-paper";
import { useTheme, useToggleTheme } from "@/providers/theme";
export function Screen({
  title,
  subtitle,
  children,
  refreshing,
  onRefresh,
  branded = false,
  onProfilePress,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  branded?: boolean;
  onProfilePress?: () => void;
}) {
  const theme = useTheme();
  const toggleTheme = useToggleTheme();
  const brandFill = theme.dark
    ? theme.colors.primaryContainer
    : theme.colors.primary;
  const brandInk = theme.dark
    ? theme.colors.onPrimaryContainer
    : theme.colors.onPrimary;
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.colors.background }}
      edges={["top", "left", "right"]}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: 20,
          paddingBottom: 36,
          gap: 18,
          width: "100%",
          maxWidth: 760,
          alignSelf: "center",
        }}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={Boolean(refreshing)}
              onRefresh={onRefresh}
              tintColor={theme.colors.primary}
              colors={[theme.colors.primary]}
            />
          ) : undefined
        }
      >
        <View
          style={[
            styles.header,
            branded && [styles.branded, { backgroundColor: brandFill }],
          ]}
        >
          {branded && (
            <View
              pointerEvents="none"
              style={[styles.orbit, { borderColor: brandInk }]}
            />
          )}
          <View style={styles.headerRow}>
            <View style={styles.brand}>
              {branded && <Icon source="heart-pulse" size={21} color={brandInk} />}
              <Text
                variant="labelLarge"
                style={{ color: branded ? brandInk : theme.colors.primary }}
              >
                {branded ? "Leperapia Clinic" : "LEPERAPIA · PACIENTE"}
              </Text>
            </View>
            {onProfilePress && (
              <IconButton
                icon="account-circle-outline"
                iconColor={branded ? brandInk : undefined}
                onPress={onProfilePress}
                accessibilityLabel="Abrir meu perfil"
                style={styles.action}
              />
            )}
            <IconButton
              icon={theme.dark ? "weather-sunny" : "weather-night"}
              iconColor={branded ? brandInk : undefined}
              onPress={toggleTheme}
              accessibilityLabel={
                theme.dark ? "Ativar tema claro" : "Ativar tema escuro"
              }
              style={styles.action}
            />
          </View>
          <View style={styles.heading}>
            <Text
              variant="headlineMedium"
              accessibilityRole="header"
              style={branded && { color: brandInk, fontWeight: "700" }}
            >
              {title}
            </Text>
            {subtitle ? (
              <Text
                variant="bodyMedium"
                style={{
                  color: branded ? brandInk : theme.colors.onSurfaceVariant,
                }}
              >
                {subtitle}
              </Text>
            ) : null}
          </View>
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: { gap: 8 },
  branded: {
    marginHorizontal: -20,
    marginTop: -20,
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: 26,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: "hidden",
  },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  brand: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
  heading: { gap: 6, maxWidth: 480 },
  action: { width: 44, height: 44, margin: 0 },
  orbit: {
    position: "absolute",
    top: -72,
    right: -66,
    width: 210,
    height: 210,
    borderRadius: 105,
    borderWidth: 26,
    opacity: 0.13,
  },
});
export function Loading() {
  return (
    <View style={{ padding: 32, gap: 12, alignItems: "center" }}>
      <ActivityIndicator />
      <Text>Carregando dados da clínica…</Text>
    </View>
  );
}
export function ErrorCard({
  message,
  retry,
}: {
  message: string;
  retry: () => void;
}) {
  const theme = useTheme();
  return (
    <Card style={{ backgroundColor: theme.colors.errorContainer }}>
      <Card.Content style={{ gap: 12 }}>
        <Text
          accessibilityRole="alert"
          style={{ color: theme.colors.onErrorContainer }}
        >
          {message}
        </Text>
        <Button mode="outlined" onPress={retry}>
          Tentar novamente
        </Button>
      </Card.Content>
    </Card>
  );
}
export function EmptyCard({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Card mode="outlined">
      <Card.Content style={{ gap: 8 }}>
        <Text variant="titleMedium">{title}</Text>
        <Text>{description}</Text>
      </Card.Content>
    </Card>
  );
}
