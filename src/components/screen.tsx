import type { ReactNode } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ActivityIndicator,
  Button,
  Card,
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
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
}) {
  const theme = useTheme();
  const toggleTheme = useToggleTheme();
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
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text variant="labelLarge" style={{ color: theme.colors.primary }}>
              LEPERAPIA · PACIENTE
            </Text>
            <Text variant="headlineMedium" accessibilityRole="header">
              {title}
            </Text>
            {subtitle ? (
              <Text
                variant="bodyMedium"
                style={{ color: theme.colors.onSurfaceVariant }}
              >
                {subtitle}
              </Text>
            ) : null}
          </View>
          <IconButton
            icon={theme.dark ? "weather-sunny" : "weather-night"}
            onPress={toggleTheme}
            accessibilityLabel={
              theme.dark ? "Ativar tema claro" : "Ativar tema escuro"
            }
          />
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}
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
