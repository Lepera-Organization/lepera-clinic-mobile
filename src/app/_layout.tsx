import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Button } from "react-native-paper";
import { AuthProvider, useAuth } from "@/providers/auth";
import { AppThemeProvider, useTheme } from "@/providers/theme";
import { ErrorCard, Loading, Screen } from "@/components/screen";
function Navigation() {
  const { session, loading, restoreError, restore, logout } = useAuth();
  const theme = useTheme();
  if (loading)
    return (
      <Screen title="Bem-vindo">
        <Loading />
      </Screen>
    );
  if (restoreError)
    return (
      <Screen title="Vamos reconectar">
        <ErrorCard message={restoreError} retry={() => void restore()} />
        <Button onPress={() => void logout().catch(() => undefined)}>
          Voltar ao login
        </Button>
      </Screen>
    );
  return (
    <>
      <StatusBar style={theme.dark ? "light" : "dark"} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={Boolean(session)}>
          <Stack.Screen name="(tabs)" />
        </Stack.Protected>
        <Stack.Protected guard={!session}>
          <Stack.Screen name="login" />
          <Stack.Screen name="forgot-password" />
          <Stack.Screen name="reset-password" />
        </Stack.Protected>
      </Stack>
    </>
  );
}
export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppThemeProvider>
        <AuthProvider>
          <Navigation />
        </AuthProvider>
      </AppThemeProvider>
    </SafeAreaProvider>
  );
}
