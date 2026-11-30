import { Stack } from "expo-router";
import { useState } from "react";
import { Platform, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Button } from "react-native-paper";
import { AuthProvider, useAuth } from "@/providers/auth";
import { AppThemeProvider, useTheme } from "@/providers/theme";
import { ErrorCard, Loading, Screen } from "@/components/screen";
import { DeviceLockGate } from "@/providers/device-lock";
import { OfflinePreparation } from "@/components/offline-preparation";

function ReconnectScreen({ message, restore, logout }: {
  message: string;
  restore: () => Promise<void>;
  logout: () => Promise<void>;
}) {
  const [showPreparation, setShowPreparation] = useState(false);
  if (showPreparation) return (
    <View style={{ flex: 1 }}>
      <OfflinePreparation />
      <Button onPress={() => setShowPreparation(false)}>Voltar à conexão</Button>
    </View>
  );
  return (
    <Screen title="Vamos reconectar">
      <ErrorCard message={message} retry={() => void restore()} />
      {Platform.OS !== "web" && <Button onPress={() => setShowPreparation(true)}>Abrir guia offline</Button>}
      <Button onPress={() => void logout()}>Voltar ao login</Button>
    </Screen>
  );
}
function Navigation() {
  const { session, loading, signedInWithPassword, restoreError, restore, logout } = useAuth();
  const theme = useTheme();
  if (loading)
    return (
      <Screen title="Bem-vindo">
        <Loading />
      </Screen>
    );
  if (restoreError)
    return <ReconnectScreen message={restoreError} restore={restore} logout={logout} />;
  const screens = (
    <>
      <StatusBar style={theme.dark ? "light" : "dark"} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={Boolean(session)}>
          <Stack.Screen name="(tabs)" />
          <Stack.Protected guard={Platform.OS !== "web"}>
            <Stack.Screen name="security" />
          </Stack.Protected>
        </Stack.Protected>
        <Stack.Protected guard={!session}>
          <Stack.Screen name="login" />
          <Stack.Screen name="forgot-password" />
          <Stack.Screen name="reset-password" />
        </Stack.Protected>
        <Stack.Screen name="prepare" />
      </Stack>
    </>
  );
  return session ? (
    <DeviceLockGate key={session.token} accountId={session.user.id} signedInWithPassword={signedInWithPassword} logout={logout}>
      {screens}
    </DeviceLockGate>
  ) : screens;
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
