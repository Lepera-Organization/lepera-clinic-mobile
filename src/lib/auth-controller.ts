import { ApiError, messageFor } from "./api.ts";
import { LoginSchema, ProfileSchema, type Profile } from "./contracts.ts";

export type Session = { token: string; user: Profile };
type State = { session: Session | null; loading: boolean; restoreError: string | null; revision: number; signedInWithPassword: boolean };
type Dependencies = {
  fetch: (path: string, token?: string, init?: RequestInit) => Promise<unknown>;
  readToken: () => Promise<string | null>;
  saveToken: (token: string) => Promise<void>;
  clearToken: () => Promise<void>;
};
const cleanupMessage = "Sua sessão foi bloqueada, mas não foi possível apagar o acesso salvo neste aparelho. Tente novamente para concluir a saída.";
const stale = () => new Error("A sessão mudou. Entre novamente para continuar.");

/** Owns session transitions and serializes storage, independently of React/native UI. */
export function createAuthController(deps: Dependencies) {
  let state: State = { session: null, loading: true, restoreError: null, revision: 0, signedInWithPassword: false };
  const listeners = new Set<() => void>();
  let storageTail: Promise<unknown> = Promise.resolve();
  let needsClear = false;
  const publish = (patch: Partial<State>) => {
    state = { ...state, ...patch };
    for (const listener of listeners) listener();
  };
  const current = (revision: number) => revision === state.revision;
  const check = (revision: number) => { if (!current(revision)) throw stale(); };
  const begin = (loading: boolean) => {
    const revision = state.revision + 1;
    publish({ revision, session: null, loading, restoreError: null, signedInWithPassword: false });
    return revision;
  };
  function stored<T>(operation: () => Promise<T>): Promise<T> {
    const result = storageTail.then(operation);
    storageTail = result.catch(() => undefined);
    return result;
  }
  async function eraseStored() {
    needsClear = true;
    await deps.clearToken();
    needsClear = false;
  }
  function validatePatient(raw: unknown, expectedId?: string) {
    const user = ProfileSchema.parse(raw);
    if (user.role !== "PATIENT" || !user.patient || (expectedId !== undefined && user.id !== expectedId)) {
      throw new ApiError(401, "Não foi possível confirmar seu perfil de paciente. Entre novamente.");
    }
    return user;
  }
  async function logout() {
    const revision = begin(true); // Hide data before waiting on native storage.
    needsClear = true;
    try { await stored(eraseStored); }
    catch { if (current(revision)) publish({ restoreError: cleanupMessage }); }
    finally { if (current(revision)) publish({ loading: false }); }
  }
  async function restore() {
    const revision = begin(true);
    try {
      const token = await stored(async () => {
        check(revision);
        // A failed logout must never restore the very credential being removed.
        if (needsClear) { await eraseStored(); return null; }
        return deps.readToken();
      });
      check(revision);
      if (!token) return;
      const raw = await deps.fetch("/profile/me", token);
      check(revision);
      const user = validatePatient(raw);
      publish({ session: { token, user } });
    } catch (error) {
      if (!current(revision)) return;
      if (error instanceof ApiError && error.status === 401) await logout();
      else publish({ restoreError: needsClear ? cleanupMessage : messageFor(error) });
    } finally { if (current(revision)) publish({ loading: false }); }
  }
  async function login(email: string, password: string) {
    const revision = begin(false);
    needsClear = true;
    try {
      // Clear earlier credentials, including a write from an interrupted login.
      await stored(async () => { check(revision); await eraseStored(); });
      check(revision);
      const result = LoginSchema.parse(await deps.fetch("/auth/login", undefined, {
        method: "POST", body: JSON.stringify({ email: email.trim(), password }),
      }));
      check(revision);
      if (result.user.role !== "PATIENT") throw new Error("Este aplicativo é exclusivo para pacientes. A equipe deve acessar o portal da clínica.");
      const raw = await deps.fetch("/profile/me", result.accessToken);
      check(revision);
      const user = validatePatient(raw, result.user.id);
      await stored(async () => {
        check(revision);
        try { await deps.saveToken(result.accessToken); }
        catch {
          // A native write can fail after a partial write. Do not accept this session.
          needsClear = true;
          try { await eraseStored(); } catch { /* Keep the cleanup lock. */ }
          throw new Error("Não foi possível salvar o acesso com segurança neste aparelho. Tente novamente.");
        }
      });
      check(revision);
      publish({ session: { token: result.accessToken, user }, signedInWithPassword: true });
    } catch (error) {
      if (!current(revision)) throw stale();
      if (needsClear) publish({ restoreError: cleanupMessage });
      throw error;
    }
  }
  async function request(revision: number, token: string | undefined, path: string, init?: RequestInit): Promise<unknown> {
    check(revision);
    if (!token || state.session?.token !== token) throw new ApiError(401, "Entre novamente para continuar.");
    try {
      const result = await deps.fetch(path, token, init);
      check(revision); // Discard old successful responses as well as old 401s.
      return result;
    } catch (error) {
      if (!current(revision)) throw stale();
      if (error instanceof ApiError && error.status === 401) await logout();
      throw error;
    }
  }
  async function refreshProfile(revision: number, token: string | undefined) {
    const raw = await request(revision, token, "/profile/me");
    check(revision);
    try {
      const user = validatePatient(raw, state.session?.user.id);
      if (state.session) publish({ session: { ...state.session, user } });
      return user;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) await logout();
      throw error;
    }
  }
  return {
    getSnapshot: () => state,
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    restore, login, logout, request, refreshProfile,
    // Used on provider unmount; pending work cannot revive an abandoned instance.
    invalidate: () => { state = { ...state, session: null, revision: state.revision + 1 }; },
  };
}
