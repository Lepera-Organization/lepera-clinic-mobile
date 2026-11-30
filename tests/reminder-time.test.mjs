import test from "node:test";
import assert from "node:assert/strict";
import { reminderTime, reminderId } from "../src/lib/reminder-time.ts";

const visit = { id: "sample", startDatetime: "2026-12-15T12:00:00-03:00", status: "CONFIRMED" };
const start = Date.parse(visit.startDatetime);

test("chooses a future absolute time on either side of the 30-minute threshold", () => {
  assert.equal(reminderTime(visit, start - 31 * 60000), start - 30 * 60000);
  assert.equal(reminderTime(visit, start - 30 * 60000), start);
  assert.equal(reminderTime(visit, start - 1000), start);
  assert.equal(reminderTime(visit, start), null);
});

test("invalid or inactive visits cannot schedule reminders; a new time needs its own opt-in", () => {
  for (const status of ["CANCELLED", "RESCHEDULED", "COMPLETED", "WAITING"]) {
    assert.equal(reminderTime({ ...visit, status }, 0), null);
  }
  assert.equal(reminderTime({ ...visit, startDatetime: "" }, 0), null);
  assert.equal(reminderId(visit), reminderId({ ...visit, startDatetime: "2026-12-15T15:00:00Z" }));
  assert.notEqual(reminderId(visit), reminderId({ ...visit, startDatetime: "2026-12-15T16:00:00Z" }));
});
