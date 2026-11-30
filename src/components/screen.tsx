import { useContext, type ReactNode } from "react";
import { OpenPatientMenu } from "@/providers/patient-menu";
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
  const openMenu = useContext(OpenPatientMenu);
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
          paddingBottom: 32,
          gap: 20,
          width: "100%",
          maxWidth: 720,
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
            branded
              ? [styles.branded, { backgroundColor: brandFill }]
              : {
                  borderBottomWidth: 1,
                  borderBottomColor: theme.colors.outlineVariant,
                },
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
              {openMenu ? <IconButton accessibilityLabel="Abrir menu do paciente" icon="menu" iconColor={branded ? brandInk : undefined} onPress={openMenu} /> : null}
              <View
                style={[
                  styles.brandMark,
                  {
                    backgroundColor: branded
                      ? `${brandInk}24`
                      : theme.colors.primaryContainer,
                  },
                ]}
              >
                <Icon
                  source="heart-pulse"
                  size={20}
                  color={branded ? brandInk : theme.colors.onPrimaryContainer}
                />
              </View>
              <Text
                variant="labelLarge"
                style={{
                  color: branded ? brandInk : theme.colors.primary,
                  fontWeight: "700",
                }}
              >
                Leperapia Clinic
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
              style={{
                color: branded ? brandInk : theme.colors.onSurface,
                fontWeight: "700",
              }}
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
  header: { gap: 12, paddingBottom: 16 },
  branded: {
    marginHorizontal: -20,
    marginTop: -20,
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 27,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    overflow: "hidden",
  },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  brand: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
  brandMark: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
  },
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

export function SectionHeading({
  title,
  subtitle,
  count,
}: {
  title: string;
  subtitle?: string;
  count?: number;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: 5 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Text
          variant="titleLarge"
          accessibilityRole="header"
          style={{ flexShrink: 1, fontWeight: "700" }}
        >
          {title}
        </Text>
        {count !== undefined && (
          <Text
            variant="labelMedium"
            style={{
              color: colors.onSecondaryContainer,
              backgroundColor: colors.secondaryContainer,
              borderRadius: 99,
              paddingHorizontal: 8,
              paddingVertical: 3,
            }}
          >
            {count}
          </Text>
        )}
      </View>
      {subtitle && (
        <Text variant="bodyMedium" style={{ color: colors.onSurfaceVariant }}>
          {subtitle}
        </Text>
      )}
    </View>
  );
}

export function Loading() {
  const { colors } = useTheme();
  return (
    <View style={{ padding: 32, gap: 12, alignItems: "center" }}>
      <ActivityIndicator />
      <Text style={{ color: colors.onSurfaceVariant }}>
        Carregando dados da clínica…
      </Text>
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
    <Card
      mode="contained"
      style={{ backgroundColor: theme.colors.errorContainer, borderRadius: 20 }}
    >
      <Card.Content style={{ gap: 12 }}>
        <Icon
          source="alert-circle-outline"
          size={22}
          color={theme.colors.onErrorContainer}
        />
        <Text
          accessibilityRole="alert"
          style={{ color: theme.colors.onErrorContainer }}
        >
          {message}
        </Text>
        <Button
          mode="outlined"
          textColor={theme.colors.onErrorContainer}
          onPress={retry}
        >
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
  const { colors } = useTheme();
  return (
    <Card
      mode="outlined"
      style={{ borderColor: colors.outlineVariant, borderRadius: 20 }}
    >
      <Card.Content style={{ gap: 8 }}>
        <Icon source="inbox-outline" size={24} color={colors.primary} />
        <Text variant="titleMedium" style={{ fontWeight: "700" }}>
          {title}
        </Text>
        <Text style={{ color: colors.onSurfaceVariant }}>{description}</Text>
      </Card.Content>
    </Card>
  );
}
