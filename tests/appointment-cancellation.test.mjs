import assert from "node:assert/strict";
import test from "node:test";
import { cancellationPayload, patientCancellationState } from "../src/lib/appointment-cancellation.ts";

const now = Date.parse("2026-11-14T12:00:00-03:00");
const appointment = (startDatetime, status = "SCHEDULED") => ({ status, startDatetime });

test("24h boundary accepts exactly 24h and rejects one millisecond less", () => {
  assert.equal(patientCancellationState(appointment(new Date(now + 86400000).toISOString()), now), "available");
  assert.equal(patientCancellationState(appointment(new Date(now + 86399999).toISOString()), now), "reception");
});
test("timezone offsets describe the same cancellation deadline", () => {
  assert.equal(patientCancellationState(appointment("2026-11-15T15:00:00Z", "CONFIRMED"), now), "available");
  assert.equal(patientCancellationState(appointment("2026-11-15T12:00:00-03:00", "CONFIRMED"), now), "available");
});
test("terminal and unknown states never expose cancellation", () => {
  for (const status of ["CANCELLED", "RESCHEDULED", "COMPLETED", "WAITING", "UNKNOWN"]) {
    assert.equal(patientCancellationState(appointment("2026-12-01T12:00:00Z", status), now), "unavailable");
  }
});
test("past, current and malformed timestamps fail closed", () => {
  for (const start of [new Date(now).toISOString(), new Date(now - 1).toISOString(), "bad-date"]) {
    assert.equal(patientCancellationState(appointment(start), now), "unavailable");
  }
  assert.equal(patientCancellationState(appointment("2026-12-01T12:00:00Z"), NaN), "unavailable");
});
test("reason is optional and trimmed without adding unrelated fields", () => {
  assert.deepEqual(cancellationPayload("  \n  "), {});
  assert.deepEqual(cancellationPayload("  Preciso mudar o dia.  "), { reason: "Preciso mudar o dia." });
});
test("reason respects the backend's 500 character boundary", () => {
  assert.equal(cancellationPayload("a".repeat(500)).reason.length, 500);
  assert.throws(() => cancellationPayload("a".repeat(501)), /500/);
});
