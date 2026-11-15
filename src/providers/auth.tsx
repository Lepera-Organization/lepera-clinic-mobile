import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ApiError, fetchJson, messageFor } from "@/lib/api";
import { LoginSchema, ProfileSchema, type Profile } from "@/lib/contracts";
import { clearToken, readToken, saveToken } from "@/lib/session";
type Session = { token: string; user: Profile };
type Auth = {
  session: Session | null;
  loading: boolean;
  restoreError: string | null;
  restore: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  request: (path: string, init?: RequestInit) => Promise<unknown>;
  refreshProfile: () => Promise<Profile>;
};
const Context = createContext<Auth | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const retrieveSession = useCallback(async (): Promise<Session | null> => {
    const token = await readToken();
    if (!token) return null;
    const user = ProfileSchema.parse(await fetchJson("/profile/me", token));
    if (user.role !== "PATIENT" || !user.patient) {
      await clearToken();
      return null;
    }
    return { token, user };
  }, []);
  const handleRestoreError = useCallback((error: unknown) => {
    if (error instanceof ApiError && error.status === 401) {
      void clearToken().catch(() => undefined);
      setSession(null);
    } else setRestoreError(messageFor(error));
  }, []);
  const restore = useCallback(async () => {
    setLoading(true);
    setRestoreError(null);
    try {
      setSession(await retrieveSession());
    } catch (error) {
      handleRestoreError(error);
    } finally {
      setLoading(false);
    }
  }, [retrieveSession, handleRestoreError]);
  useEffect(() => {
    let active = true;
    void retrieveSession()
      .then((value) => {
        if (active) setSession(value);
      })
      .catch((error: unknown) => {
        if (active) handleRestoreError(error);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retrieveSession, handleRestoreError]);
  const logout = useCallback(async () => {
    await clearToken();
    setSession(null);
    setRestoreError(null);
  }, []);
  const login = useCallback(async (email: string, password: string) => {
    const result = LoginSchema.parse(
      await fetchJson("/auth/login", undefined, {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), password }),
      }),
    );
    if (result.user.role !== "PATIENT")
      throw new Error(
        "Este aplicativo é exclusivo para pacientes. A equipe deve acessar o portal da clínica.",
      );
    const user = ProfileSchema.parse(
      await fetchJson("/profile/me", result.accessToken),
    );
    if (user.role !== "PATIENT" || !user.patient)
      throw new Error("Sua conta não possui um perfil de paciente ativo.");
    await saveToken(result.accessToken);
    setSession({ token: result.accessToken, user });
    setRestoreError(null);
  }, []);
  const token = session?.token;
  const userId = session?.user.id;
  const request = useCallback(
    async (path: string, init?: RequestInit) => {
      if (!token) throw new ApiError(401, "Entre novamente para continuar.");
      try {
        return await fetchJson(path, token, init);
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          setSession(null);
          await clearToken().catch(() => undefined);
        }
        throw error;
      }
    },
    [token],
  );
  const refreshProfile = useCallback(async () => {
    const user = ProfileSchema.parse(await request("/profile/me"));
    if (user.id !== userId || user.role !== "PATIENT" || !user.patient) {
      throw new Error("Não foi possível confirmar seu perfil de paciente. Entre novamente.");
    }
    setSession(current => current && current.token === token && current.user.id === user.id
      ? { ...current, user } : current);
    return user;
  }, [request, token, userId]);
  const value = useMemo(
    () => ({ session, loading, restoreError, restore, login, logout, request, refreshProfile }),
    [session, loading, restoreError, restore, login, logout, request, refreshProfile],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useAuth() {
  const value = useContext(Context);
  if (!value) throw new Error("AuthProvider não encontrado.");
  return value;
}
