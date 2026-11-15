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
        primary: dark ? "#86D5C4" : "#00685B",
        onPrimary: dark ? "#00372F" : "#FFFFFF",
        primaryContainer: dark ? "#193D35" : "#DCEFE7",
        onPrimaryContainer: dark ? "#BDECDD" : "#123F34",
        secondary: dark ? "#B7CFC5" : "#46665B",
        onSecondary: dark ? "#223A31" : "#FFFFFF",
        secondaryContainer: dark ? "#2A3F37" : "#E8F0E9",
        onSecondaryContainer: dark ? "#D7EBE1" : "#263E33",
        tertiary: dark ? "#F1C78D" : "#785129",
        onTertiary: dark ? "#422A13" : "#FFFFFF",
        tertiaryContainer: dark ? "#4A3522" : "#F7EBD6",
        onTertiaryContainer: dark ? "#F6D9AD" : "#573B1C",
        background: dark ? "#101B17" : "#F7F8F4",
        surface: dark ? "#182620" : "#FFFFFF",
        surfaceVariant: dark ? "#263A31" : "#EDF3ED",
        onSurface: dark ? "#E7F0EA" : "#182820",
        onSurfaceVariant: dark ? "#B9C9C0" : "#455A50",
        outline: dark ? "#8CA095" : "#657E72",
        outlineVariant: dark ? "#3D5147" : "#D0DFD6",
        elevation: {
          level0: "transparent",
          level1: dark ? "#1C2C25" : "#F1F6F1",
          level2: dark ? "#21332B" : "#EDF4EE",
          level3: dark ? "#263A31" : "#E8F2EA",
          level4: dark ? "#293F35" : "#E5F0E8",
          level5: dark ? "#2B4338" : "#E1EEE5",
        },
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
