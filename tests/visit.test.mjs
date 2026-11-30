import test from "node:test";
import assert from "node:assert/strict";
import { CLINIC_SITE, isClinicQr, distanceInMetres } from "../src/lib/visit.ts";

test("recognises only the official landing QR, with or without the final slash", () => {
  assert.equal(isClinicQr(CLINIC_SITE), true);
  assert.equal(isClinicQr(CLINIC_SITE.slice(0, -1)), true);
  for (const payload of ["", CLINIC_SITE + "?next=other", CLINIC_SITE + "auth/login", "https://lepera-clinic.vercel.app.other.invalid/"]) {
    assert.equal(isClinicQr(payload), false);
  }
});

test("parking distance is in metres, including points across the date line", () => {
  const start = { latitude: 0, longitude: 179.999 };
  assert.equal(distanceInMetres(start, start), 0);
  assert.equal(distanceInMetres(start, { latitude: 0, longitude: -179.999 }), 222);
});
