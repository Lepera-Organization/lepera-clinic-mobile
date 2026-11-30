import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { fetchJson } from "@/lib/api";
import type { Profile } from "@/lib/contracts";
import { createAuthController, type Session } from "@/lib/auth-controller";
import { clearToken, readToken, saveToken } from "@/lib/session";

type Auth = {
  session: Session | null;
  loading: boolean;
  signedInWithPassword: boolean;
  restoreError: string | null;
  restore: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  request: (path: string, init?: RequestInit) => Promise<unknown>;
  refreshProfile: () => Promise<Profile>;
};
const Context = createContext<Auth | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [controller] = useState(() => createAuthController({ fetch: fetchJson, clearToken, readToken, saveToken }));
  const { session, loading, restoreError, revision, signedInWithPassword } = useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot);
  useEffect(() => {
    void controller.restore();
    return controller.invalidate;
  }, [controller]);
  const token = session?.token;
  const request = useCallback((path: string, init?: RequestInit) => controller.request(revision, token, path, init), [controller, revision, token]);
  const refreshProfile = useCallback(() => controller.refreshProfile(revision, token), [controller, revision, token]);
  const value = useMemo(() => ({ session, loading, signedInWithPassword, restoreError, restore: controller.restore, login: controller.login, logout: controller.logout, request, refreshProfile }), [session, loading, signedInWithPassword, restoreError, controller, request, refreshProfile]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useAuth() {
  const value = useContext(Context);
  if (!value) throw new Error("AuthProvider não encontrado.");
  return value;
}
