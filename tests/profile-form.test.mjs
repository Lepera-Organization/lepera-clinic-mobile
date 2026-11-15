import assert from "node:assert/strict";
import test from "node:test";
import { assessProfilePatch, buildProfilePatch, profileToForm, validateProfileForm } from "../src/lib/profile-form.ts";

const now = new Date("2026-11-15T12:00:00Z");
const profile = {
  id: "own-user", role: "PATIENT", name: "Paciente Sintético", email: "qa@example.invalid",
  cpf: "52998224725", birthDate: "2000-02-29T12:00:00.000Z",
  patient: { phones: [{ phone: "11987654321" }], addresses: [], insuranceProvider: "Plano antigo",
    insuranceNumber: "123", emergencyContactName: null, emergencyContactPhone: null, responsibleDoctor: null },
};
const draft = patch => ({ ...profileToForm(profile), ...patch });

test("no change sends no fields and date conversion preserves the calendar day", () => {
  assert.equal(draft().birthDate, "29/02/2000");
  assert.deepEqual(buildProfilePatch(draft(), profile), {});
  assert.deepEqual(validateProfileForm(draft(), profile, now), {});
});
test("patch only includes edited fields; identity, email and locked CPF are never copied", () => {
  assert.deepEqual(buildProfilePatch({ ...draft({ name: "  Novo Nome  ", phone: "(11) 98765-4322", cpf: "11111111111" }), role: "ADMIN", email: "evil@example.invalid", id: "other" }, profile), { name: "Novo Nome", phone: "11987654322" });
});
test("missing CPF is mandatory and verified before its one-time definition", () => {
  const missing = { ...profile, cpf: null };
  for (const cpf of ["", "11111111111", "52998224726"]) assert.ok(validateProfileForm(draft({ cpf }), missing, now).cpf);
  assert.deepEqual(buildProfilePatch(draft({ cpf: "529.982.247-25" }), missing), { cpf: "52998224725" });
});
test("birth date rejects impossible, future, pre-1900 and removal of an existing date", () => {
  for (const birthDate of ["31/02/2000", "29/02/2001", "16/11/2026", "01/01/1899", ""]) {
    assert.ok(validateProfileForm(draft({ birthDate }), profile, now).birthDate, birthDate);
  }
  assert.equal(validateProfileForm(draft({ birthDate: "15/11/2008" }), profile, now).birthDate, undefined);
});
test("under-18 profile keeps legal guardian data required; exact birthday boundary is adult", () => {
  const minor = validateProfileForm(draft({ birthDate: "16/11/2008" }), profile, now);
  assert.ok(minor.emergencyContactName); assert.ok(minor.emergencyContactPhone);
  assert.deepEqual(validateProfileForm(draft({ birthDate: "15/11/2008" }), profile, now), {});
});
test("phone removal and invalid lengths are blocked; optional fields can be cleared explicitly", () => {
  for (const phone of ["", "123", "119876543210"]) assert.ok(validateProfileForm(draft({ phone }), profile, now).phone);
  assert.ok(validateProfileForm(draft({ emergencyContactPhone: "123" }), profile, now).emergencyContactPhone);
  assert.deepEqual(buildProfilePatch(draft({ insuranceProvider: "  ", insuranceNumber: "" }), profile), { insuranceProvider: null, insuranceNumber: null });
});
test("address requires all required fields, optional complement and DTO length limits", () => {
  const incomplete = validateProfileForm(draft({ zipCode: "01001000" }), profile, now);
  for (const key of ["street", "number", "neighborhood", "city", "state"]) assert.ok(incomplete[key]);
  const form = draft({ zipCode: "01001000", street: " Rua de Teste ", number: "10", neighborhood: "Centro", city: "São Paulo", state: "sp" });
  assert.deepEqual(validateProfileForm(form, profile, now), {});
  assert.equal(buildProfilePatch(form, profile).address.zipCode, "01001-000");
  assert.equal(buildProfilePatch(form, profile).address.state, "SP");
  assert.equal(buildProfilePatch(form, profile).address.complement, null);
  assert.ok(validateProfileForm({ ...form, name: "X".repeat(121), number: "1".repeat(21) }, profile, now).name);
});
test("preflight preserves unrelated edits and detects concurrent changes to edited fields", () => {
  const patch = { name: "Novo Nome" };
  const unrelated = { ...profile, patient: { ...profile.patient, insuranceProvider: "Recepção" } };
  assert.equal(assessProfilePatch(profile, unrelated, patch), "ready");
  assert.equal(assessProfilePatch(profile, { ...profile, name: "Recepção" }, patch), "conflict");
  assert.equal(assessProfilePatch(profile, { ...profile, name: "Novo Nome" }, patch), "saved");
  assert.equal(assessProfilePatch(profile, { ...profile, id: "other" }, patch), "conflict");
});
test("read-back requires every submitted field to match, including nulls and full address", () => {
  const patch = { name: "Novo Nome", insuranceProvider: null };
  assert.equal(assessProfilePatch(profile, { ...profile, name: "Novo Nome" }, patch), "ready");
  const saved = { ...profile, name: "Novo Nome", patient: { ...profile.patient, insuranceProvider: null } };
  assert.equal(assessProfilePatch(profile, saved, patch), "saved");
  const address = { street: "Rua", number: "1", complement: null, neighborhood: "Centro", city: "São Paulo", state: "SP", zipCode: "01001-000" };
  assert.equal(assessProfilePatch(profile, { ...profile, patient: { ...profile.patient, addresses: [address] } }, { address }), "saved");
});
