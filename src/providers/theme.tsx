import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useColorScheme } from "react-native";
import {
  MD3DarkTheme,
  MD3LightTheme,
  PaperProvider,
  useTheme,
} from "react-native-paper";
const ToggleContext = createContext<() => void>(() => undefined);
export function AppThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [choice, setChoice] = useState<"light" | "dark" | null>(null);
  const dark = (choice ?? system) === "dark";
  const theme = useMemo(
    () => ({
      ...(dark ? MD3DarkTheme : MD3LightTheme),
      colors: {
        ...(dark ? MD3DarkTheme.colors : MD3LightTheme.colors),
        primary: dark ? "#80D5C8" : "#006B5F",
        onPrimary: dark ? "#00382F" : "#FFFFFF",
        primaryContainer: dark ? "#005047" : "#9DF2E3",
        onPrimaryContainer: dark ? "#9DF2E3" : "#00201B",
        secondary: dark ? "#B1CCC5" : "#4A635D",
        background: dark ? "#101D1B" : "#F5FAF8",
        surface: dark ? "#15221F" : "#FFFFFF",
        surfaceVariant: dark ? "#3F4945" : "#DCE5DF",
        onSurface: dark ? "#DDE5E0" : "#18201D",
        onSurfaceVariant: dark ? "#BFC9C2" : "#404943",
      },
    }),
    [dark],
  );
  return (
    <ToggleContext.Provider value={() => setChoice(dark ? "light" : "dark")}>
      <PaperProvider theme={theme}>{children}</PaperProvider>
    </ToggleContext.Provider>
  );
}
export const useToggleTheme = () => useContext(ToggleContext);
export { useTheme };
