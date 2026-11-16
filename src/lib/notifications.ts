import type { PatientNotification } from "./contracts";

export function appointmentFocus(value: unknown): string | null {
  return typeof value === "string" && /^[A-Za-z0-9-]{1,128}$/.test(value) ? value : null;
}

export function patientNotificationAction(item: Pick<PatientNotification, "type" | "title" | "appointmentId">):
  | { pathname: "/appointments"; label: string; appointment?: string }
  | { pathname: "/calendar"; label: string }
  | null {
  if (["confirmacao", "consulta_cancelada", "consulta_remarcada"].includes(item.type)) {
    const appointment = appointmentFocus(item.appointmentId);
    return appointment
      ? { pathname: "/appointments", label: "Ver consulta", appointment }
      : { pathname: "/appointments", label: "Ver minhas consultas" };
  }
  if (item.type === "vaga_liberada" || (item.type === "alerta" && item.title === "Solicitação não aprovada")) {
    return { pathname: "/calendar", label: "Ver horários livres" };
  }
  return null;
}

export function unreadLabel(count: number | null): string {
  if (count === null) return "Contagem de avisos indisponível";
  if (count === 0) return "Nenhum aviso não lido";
  return `${count} aviso${count === 1 ? "" : "s"} não lido${count === 1 ? "" : "s"}`;
}

export function unreadBadge(count: number | null): string | undefined {
  if (count === null || count === 0) return undefined;
  return count > 99 ? "99+" : String(count);
}
