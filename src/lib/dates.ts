export const CLINIC_ZONE = "America/Sao_Paulo";
export function dateKey(date: Date | string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CLINIC_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(date));
  const part = (type: string) =>
    parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}
export function shiftDate(date: string, days: number): string {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}
export const formatDate = (date: string) =>
  new Intl.DateTimeFormat("pt-BR", {
    timeZone: CLINIC_ZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
export const formatTime = (date: string) =>
  new Intl.DateTimeFormat("pt-BR", {
    timeZone: CLINIC_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(date));
export const formatDateTime = (date: string) =>
  `${formatDate(date)} · ${formatTime(date)}`;
export function weekDays(anchor: string): string[] {
  const weekday = new Date(`${anchor}T12:00:00Z`).getUTCDay();
  const monday = shiftDate(anchor, -(weekday === 0 ? 6 : weekday - 1));
  return Array.from({ length: 7 }, (_, i) => shiftDate(monday, i));
}
