export const CLINIC_SITE = "https://lepera-clinic.vercel.app/";

export type Point = { latitude: number; longitude: number };

export const CLINIC_COORDINATES: Point = {
  latitude: -23.6204,
  longitude: -45.4132,
};

export const CLINIC_ADDRESS_LABEL =
  "Leperapia Clinic · Atendimento Presencial (Caraguatatuba - SP)";

export function isClinicQr(data: string) {
  return data === CLINIC_SITE || data === CLINIC_SITE.slice(0, -1);
}

export function distanceInMetres(start: Point, end: Point) {
  const radians = Math.PI / 180;
  const deltaLat = (end.latitude - start.latitude) * radians;
  const deltaLon = (end.longitude - start.longitude) * radians;
  const a = Math.sin(deltaLat / 2) ** 2 +
    Math.cos(start.latitude * radians) * Math.cos(end.latitude * radians) * Math.sin(deltaLon / 2) ** 2;
  return Math.round(2 * 6_371_000 * Math.asin(Math.sqrt(Math.min(1, a))));
}

export function formatDistance(metres: number) {
  return metres < 1000 ? `${metres} m` : `${(metres / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} km`;
}
