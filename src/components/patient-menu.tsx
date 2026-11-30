import { useCallback, useEffect, useState, type ReactNode } from "react";
import { router, type Href } from "expo-router";
import { BackHandler, Platform, ScrollView } from "react-native";
import { Drawer } from "react-native-drawer-layout";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Button, List } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import { OpenPatientMenu } from "@/providers/patient-menu";
import { useTheme } from "@/providers/theme";

const options: readonly { title: string; icon: string; href: Href }[] = [
  { title: "Início", icon: "home-outline", href: "/" },
  { title: "Minhas consultas", icon: "calendar-clock", href: "/appointments" },
  { title: "Calendário", icon: "calendar-month-outline", href: "/calendar" },
  { title: "Minha visita (QR e GPS)", icon: "qrcode-scan", href: "/visit" },
  { title: "Preparar visita offline", icon: "checkbox-marked-outline", href: "/prepare" },
  { title: "Bloqueio biométrico", icon: "fingerprint", href: "/security" },
];

export function PatientMenu({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  const show = useCallback(() => setOpen(true), []);
  const close = useCallback(() => setOpen(false), []);
  useEffect(() => {
    if (!open || Platform.OS !== "android") return;
    const handler = BackHandler.addEventListener("hardwareBackPress", () => { close(); return true; });
    return () => handler.remove();
  }, [open, close]);
  if (Platform.OS === "web") return children;
  return <GestureHandlerRootView style={{ flex: 1 }}>
    <Drawer open={open} onOpen={show} onClose={close}
      drawerStyle={{ backgroundColor: colors.surface, width: 300, maxWidth: "86%" }}
      overlayAccessibilityLabel="Fechar menu" renderDrawerContent={() =>
        <SafeAreaView style={{ flex: 1 }}><ScrollView>
          <List.Subheader>Menu do paciente</List.Subheader>
          {options.map(option => <List.Item key={option.title} title={option.title}
            left={props => <List.Icon {...props} icon={option.icon} />}
            onPress={() => { close(); router.navigate(option.href); }} />)}
          <Button onPress={close}>Fechar menu</Button>
        </ScrollView></SafeAreaView>}>
      <OpenPatientMenu.Provider value={show}>{children}</OpenPatientMenu.Provider>
    </Drawer>
  </GestureHandlerRootView>;
}
