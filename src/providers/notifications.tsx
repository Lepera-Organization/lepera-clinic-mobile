import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppState } from "react-native";
import { usePathname } from "expo-router";
import { useAuth } from "@/providers/auth";
import { UnreadCountSchema } from "@/lib/contracts";
import { messageFor } from "@/lib/api";

type NotificationCount = {
  count: number | null;
  countError: string | null;
  reloadCount: () => Promise<void>;
};
const Context = createContext<NotificationCount | null>(null);

/** Lives only inside the authenticated patient tabs; never persists notices on disk. */
export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { request } = useAuth();
  const pathname = usePathname();
  const [count, setCount] = useState<number | null>(null);
  const [countError, setCountError] = useState<string | null>(null);
  const sequence = useRef(0);
  const invalidate = useCallback(() => { sequence.current++; }, []);
  const reloadCount = useCallback(() => {
    const generation = ++sequence.current;
    return request("/notifications/unread-count")
      .then(raw => {
        const result = UnreadCountSchema.parse(raw);
        if (generation === sequence.current) { setCount(result.count); setCountError(null); }
      })
      .catch((error: unknown) => {
        if (generation === sequence.current) { setCount(null); setCountError(messageFor(error)); }
      });
  }, [request]);
  useEffect(() => {
    void reloadCount();
    return invalidate;
  }, [pathname, reloadCount, invalidate]);
  useEffect(() => {
    const listener = AppState.addEventListener("change", state => {
      if (state === "active") void reloadCount();
    });
    return () => listener.remove();
  }, [reloadCount]);
  const value = useMemo(() => ({ count, countError, reloadCount }), [count, countError, reloadCount]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useNotifications() {
  const value = useContext(Context);
  if (!value) throw new Error("NotificationsProvider não encontrado.");
  return value;
}
