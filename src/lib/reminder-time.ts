import type { Appointment } from "./contracts";

type Visit = Pick<Appointment, "id" | "status" | "startDatetime">;
export const REMINDER_PREFIX = "leperapia.visit.v1.";
const HALF_HOUR = 30 * 60_000;

export function reminderTime(visit: Visit, now = Date.now()) {
  const start = Date.parse(visit.startDatetime);
  if (!["SCHEDULED", "CONFIRMED"].includes(visit.status) || !Number.isFinite(start) || start <= now) return null;
  return start - HALF_HOUR > now ? start - HALF_HOUR : start;
}

// A rescheduled visit needs a new opt-in, even if the server reuses its id.
export function reminderId(visit: Visit) {
  return REMINDER_PREFIX + encodeURIComponent(visit.id) + "." + Date.parse(visit.startDatetime);
}
