const defaultApiUrl =
  process.env.EXPO_PUBLIC_REQUIRE_API_URL === "1"
    ? ""
    : "https://lepera-clinic-backend.vercel.app/api";
export const API_URL = (
  process.env.EXPO_PUBLIC_API_URL?.trim() || defaultApiUrl
).replace(/\/$/, "");
export class ApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}
function errorMessage(body: unknown): string | null {
  if (typeof body !== "object" || body === null || !("message" in body))
    return null;
  const message = body.message;
  if (typeof message === "string") return message;
  if (
    Array.isArray(message) &&
    message.every((item) => typeof item === "string")
  )
    return message.join("; ");
  return null;
}
export async function fetchJson(
  path: string,
  token?: string,
  init: RequestInit = {},
): Promise<unknown> {
  if (!API_URL) {
    throw new ApiError(0, "Configure a API do ambiente de teste para entrar.");
  }
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const headers = new Headers(init.headers);
    headers.set("Accept", "application/json");
    if (init.body) headers.set("Content-Type", "application/json");
    if (token) headers.set("Authorization", `Bearer ${token}`);
    const response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers,
      signal: controller.signal,
    });
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok)
      throw new ApiError(
        response.status,
        errorMessage(body) ??
          `Não foi possível concluir a solicitação (${response.status}).`,
      );
    return body;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new Error(
      "Não foi possível conectar à clínica. Confira sua conexão e tente novamente.",
    );
  } finally {
    clearTimeout(timeout);
  }
}
export function messageFor(error: unknown): string {
  if (error instanceof Error && error.name === "ZodError")
    return "A clínica retornou dados em formato inesperado. Atualize ou tente novamente mais tarde.";
  return error instanceof Error
    ? error.message
    : "Não foi possível carregar os dados.";
}
