import { Tabs } from "expo-router";
import { Icon } from "react-native-paper";
import { useTheme } from "@/providers/theme";
export default function TabsLayout() {
  const theme = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.outlineVariant,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Início",
          tabBarIcon: ({ color, size }) => (
            <Icon
              source="home-outline"
              color={typeof color === "string" ? color : theme.colors.primary}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="appointments"
        options={{
          title: "Consultas",
          tabBarIcon: ({ color, size }) => (
            <Icon
              source="calendar-check-outline"
              color={typeof color === "string" ? color : theme.colors.primary}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: "Calendário",
          tabBarIcon: ({ color, size }) => (
            <Icon
              source="calendar-month-outline"
              color={typeof color === "string" ? color : theme.colors.primary}
              size={size}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Perfil",
          tabBarIcon: ({ color, size }) => (
            <Icon
              source="account-outline"
              color={typeof color === "string" ? color : theme.colors.primary}
              size={size}
            />
          ),
        }}
      />
    </Tabs>
  );
}
