import { z } from "zod";
import { ApiError } from "./api.ts";

export const RECOVERY_MESSAGE = "Se existir uma conta ativa com este e-mail, você receberá as instruções para redefinir a senha.";
export const RecoveryResponseSchema = z.object({ message: z.string().min(1) });

export function recoveryEmail(value: string): string | null {
  const email = value.trim().toLowerCase();
  return email.length <= 254 && z.email().safeParse(email).success ? email : null;
}

/** Extract locally; never navigate to, fetch, log or persist the pasted URL. */
export function recoveryTokenFromLink(value: string): string | null {
  if (value.length > 512) return null;
  try {
    const link = new URL(value.trim());
    if (link.origin !== "https://lepera-clinic.vercel.app" || link.username || link.password || link.hash
      || link.pathname !== "/auth/reset-password" || [...link.searchParams.keys()].some(key => key !== "token")) return null;
    const tokens = link.searchParams.getAll("token");
    return tokens.length === 1 && /^[A-Za-z0-9_-]{43}$/.test(tokens[0]) ? tokens[0] : null;
  } catch { return null; }
}

export type RecoveryField = "link" | "password" | "confirmation";
export function validateReset(link: string, password: string, confirmation: string): Partial<Record<RecoveryField, string>> {
  const errors: Partial<Record<RecoveryField, string>> = {};
  if (!recoveryTokenFromLink(link)) errors.link = "Cole o link completo de recuperação enviado pela Leperapia Clinic.";
  const length = Array.from(password).length;
  if (length < 8 || length > 72 || !/[A-Za-z]/.test(password) || !/\d/.test(password) || /[\r\n]/.test(password)) {
    errors.password = "Use de 8 a 72 caracteres, incluindo letras e números.";
  }
  if (!confirmation || password !== confirmation) errors.confirmation = "As senhas precisam ser iguais.";
  return errors;
}

export function recoveryFailure(error: unknown, phase: "forgot" | "reset"): { message: string; uncertain: boolean; invalid: boolean } {
  // Do not reflect raw server errors: they may contain a URL, token or password.
  const status = error instanceof ApiError ? error.status : 0;
  if (status === 429) return { message: "Muitas tentativas. Aguarde alguns minutos antes de tentar novamente.", uncertain: false, invalid: false };
  if (phase === "reset" && status === 400) return { message: "Este link é inválido, já foi utilizado ou expirou. Solicite um novo link.", uncertain: false, invalid: true };
  if (phase === "forgot") return { message: status === 400 ? "Confira o e-mail informado e tente novamente." : "Não foi possível solicitar a recuperação. Tente mais tarde ou fale com a recepção.", uncertain: false, invalid: false };
  return { message: "Não foi possível confirmar a troca. Ela pode ter sido concluída. Tente entrar com a nova senha ou solicite outro link antes de repetir.", uncertain: true, invalid: false };
}
