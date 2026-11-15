import type { Appointment } from "./contracts";

export const PATIENT_CANCEL_HOURS = 24;
export const CANCEL_REASON_MAX_LENGTH = 500;

export function patientCancellationState(
  appointment: Pick<Appointment, "status" | "startDatetime">,
  now = Date.now(),
): "available" | "reception" | "unavailable" {
  const start = Date.parse(appointment.startDatetime);
  if (
    !["SCHEDULED", "CONFIRMED"].includes(appointment.status) ||
    !Number.isFinite(start) ||
    !Number.isFinite(now) ||
    start <= now
  ) {
    return "unavailable";
  }
  return start - now >= PATIENT_CANCEL_HOURS * 3_600_000
    ? "available"
    : "reception";
}

export function cancellationPayload(reason: string): { reason?: string } {
  const trimmed = reason.trim();
  if (trimmed.length > CANCEL_REASON_MAX_LENGTH) {
    throw new Error("Informe um motivo com até 500 caracteres.");
  }
  return trimmed ? { reason: trimmed } : {};
}
