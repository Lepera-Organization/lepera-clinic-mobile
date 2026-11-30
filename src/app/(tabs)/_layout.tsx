import { Tabs } from "expo-router";
import { PatientMenu } from "@/components/patient-menu";
import { StyleSheet, View } from "react-native";
import { Icon } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/providers/theme";
import { NotificationsProvider, useNotifications } from "@/providers/notifications";
import { useAuth } from "@/providers/auth";
import { unreadBadge, unreadLabel } from "@/lib/notifications";

const tabs = [
  { name: "index", title: "Início", icon: "home-outline", activeIcon: "home" },
  {
    name: "appointments",
    title: "Consultas",
    icon: "clipboard-text-outline",
    activeIcon: "clipboard-text",
  },
  {
    name: "calendar",
    title: "Calendário",
    icon: "calendar-month-outline",
    activeIcon: "calendar-month",
  },
  {
    name: "visit",
    title: "Visita",
    icon: "qrcode-scan",
    activeIcon: "qrcode-scan",
  },
  {
    name: "notifications",
    title: "Avisos",
    icon: "bell-outline",
    activeIcon: "bell",
  },
  {
    name: "profile",
    title: "Perfil",
    icon: "account-outline",
    activeIcon: "account",
  },
] as const;

export default function TabsLayout() {
  const { session } = useAuth();
  return <NotificationsProvider key={session?.user.id}><PatientMenu><PatientTabs /></PatientMenu></NotificationsProvider>;
}

function PatientTabs() {
  const { colors } = useTheme();
  const { count } = useNotifications();
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.onSurfaceVariant,
        tabBarHideOnKeyboard: true,
        tabBarLabelStyle: styles.label,
        tabBarStyle: {
          height: 58 + bottom,
          backgroundColor: colors.surface,
          borderTopColor: colors.outlineVariant,
        },
      }}
    >
      {tabs.map(({ name, title, icon, activeIcon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarBadge: name === "notifications" ? unreadBadge(count) : undefined,
            tabBarAccessibilityLabel: name === "notifications" ? `Avisos. ${unreadLabel(count)}` : title,
            tabBarIcon: ({ color, focused }) => (
              <View
                style={[
                  styles.indicator,
                  focused && { backgroundColor: colors.primaryContainer },
                ]}
              >
                <Icon
                  source={focused ? activeIcon : icon}
                  color={typeof color === "string" ? color : colors.primary}
                  size={22}
                />
              </View>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  label: { fontWeight: "600", fontSize: 11 },
  indicator: {
    width: 48,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
});
