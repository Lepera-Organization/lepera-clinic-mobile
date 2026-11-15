import type { Profile } from "./contracts";

export const PROFILE_FIELDS = [
  "name", "cpf", "birthDate", "phone", "zipCode", "street", "number",
  "complement", "neighborhood", "city", "state", "insuranceProvider",
  "insuranceNumber", "emergencyContactName", "emergencyContactPhone",
] as const;
export type ProfileField = (typeof PROFILE_FIELDS)[number];
export type ProfileForm = Record<ProfileField, string>;
export type ProfileErrors = Partial<Record<ProfileField, string>>;
const ADDRESS_FIELDS = ["street", "number", "complement", "neighborhood", "city", "state", "zipCode"] as const;
const digits = (value: string) => value.replace(/\D/g, "");
const text = (value: string) => value.trim() || null;

export function profileToForm(profile: Profile): ProfileForm {
  const patient = profile.patient;
  const address = patient?.addresses[0];
  const date = profile.birthDate?.slice(0, 10).split("-");
  return {
    name: profile.name, cpf: profile.cpf ?? "",
    birthDate: date?.length === 3 ? date.reverse().join("/") : "",
    phone: patient?.phones[0]?.phone ?? "",
    street: address?.street ?? "", number: address?.number ?? "",
    complement: address?.complement ?? "", neighborhood: address?.neighborhood ?? "",
    city: address?.city ?? "", state: address?.state ?? "", zipCode: address?.zipCode ?? "",
    insuranceProvider: patient?.insuranceProvider ?? "", insuranceNumber: patient?.insuranceNumber ?? "",
    emergencyContactName: patient?.emergencyContactName ?? "",
    emergencyContactPhone: patient?.emergencyContactPhone ?? "",
  };
}

export function validCpf(value: string): boolean {
  const cpf = digits(value);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  for (const size of [9, 10]) {
    const sum = [...cpf.slice(0, size)].reduce((total, digit, i) => total + Number(digit) * (size + 1 - i), 0);
    if (((sum * 10) % 11) % 10 !== Number(cpf[size])) return false;
  }
  return true;
}

function isoBirthDate(value: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  return match ? `${match[3]}-${match[2]}-${match[1]}` : "";
}

export function validateProfileForm(form: ProfileForm, baseline: Profile, now = new Date()): ProfileErrors {
  const errors: ProfileErrors = {};
  const lengths: Partial<Record<ProfileField, number>> = {
    name: 120, street: 150, number: 20, complement: 100, neighborhood: 100,
    city: 100, insuranceProvider: 100, insuranceNumber: 50, emergencyContactName: 120,
  };
  for (const key of PROFILE_FIELDS) {
    const max = lengths[key];
    if (max && form[key].trim().length > max) errors[key] = `Use até ${max} caracteres.`;
  }
  if (form.name.trim().length < 2) errors.name = "Informe o nome completo (pelo menos 2 caracteres).";
  if (!baseline.cpf && !validCpf(form.cpf)) errors.cpf = "Informe um CPF válido. O CPF é obrigatório.";
  const birth = isoBirthDate(form.birthDate);
  const parsed = new Date(`${birth}T12:00:00Z`);
  if (form.birthDate.trim() || baseline.birthDate) {
    if (!birth || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== birth ||
        birth < "1900-01-01" || birth > now.toISOString().slice(0, 10)) {
      errors.birthDate = "Informe uma data existente no formato DD/MM/AAAA, entre 1900 e hoje.";
    }
  }
  if ((form.phone.trim() || baseline.patient?.phones[0]?.phone) && !/^\d{10,11}$/.test(digits(form.phone))) {
    errors.phone = "Informe o telefone com DDD (10 ou 11 dígitos).";
  }
  if (form.emergencyContactPhone.trim() && !/^\d{10,11}$/.test(digits(form.emergencyContactPhone))) {
    errors.emergencyContactPhone = "Informe o telefone do contato com DDD (10 ou 11 dígitos).";
  }
  if (birth && !errors.birthDate) {
    let age = now.getUTCFullYear() - parsed.getUTCFullYear();
    if (now.getUTCMonth() < parsed.getUTCMonth() ||
        (now.getUTCMonth() === parsed.getUTCMonth() && now.getUTCDate() < parsed.getUTCDate())) age--;
    if (age < 18) {
      if (!form.emergencyContactName.trim()) errors.emergencyContactName = "Para menores de 18 anos, informe o responsável legal.";
      if (!digits(form.emergencyContactPhone)) errors.emergencyContactPhone = "Informe o telefone do responsável legal.";
    }
  }
  if (ADDRESS_FIELDS.some(key => form[key].trim()) || baseline.patient?.addresses.length) {
    for (const key of ADDRESS_FIELDS) {
      if (key !== "complement" && !form[key].trim()) errors[key] = "Preencha este campo para salvar o endereço.";
    }
    if (form.street.trim().length < 2) errors.street = "Informe a rua (pelo menos 2 caracteres).";
    if (!/^\d{8}$/.test(digits(form.zipCode))) errors.zipCode = "Informe um CEP com 8 dígitos.";
    if (!/^[A-Za-z]{2}$/.test(form.state.trim())) errors.state = "Informe a UF com 2 letras (ex.: SP).";
  }
  return errors;
}

function values(form: ProfileForm) {
  const zip = digits(form.zipCode);
  return {
    name: form.name.trim(), cpf: digits(form.cpf), birthDate: isoBirthDate(form.birthDate),
    phone: digits(form.phone), insuranceProvider: text(form.insuranceProvider),
    insuranceNumber: text(form.insuranceNumber), emergencyContactName: text(form.emergencyContactName),
    emergencyContactPhone: digits(form.emergencyContactPhone) || null,
    address: ADDRESS_FIELDS.some(key => form[key].trim()) ? {
      street: form.street.trim(), number: form.number.trim(), complement: text(form.complement),
      neighborhood: form.neighborhood.trim(), city: form.city.trim(), state: form.state.trim().toUpperCase(),
      zipCode: zip ? `${zip.slice(0, 5)}-${zip.slice(5)}` : "",
    } : undefined,
  };
}

type ProfileValues = ReturnType<typeof values>;
export type ProfilePatch = Partial<ProfileValues>;
const equal = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);

/** Only send changed, allowed fields; never copy identities or clinical data into a PATCH. */
export function buildProfilePatch(form: ProfileForm, baseline: Profile): ProfilePatch {
  const before = values(profileToForm(baseline));
  const after = values(form);
  return Object.fromEntries(Object.entries(after).filter(([key, value]) => {
    if (key === "cpf" && baseline.cpf) return false;
    return value !== undefined && !equal(value, before[key as keyof ProfileValues]);
  })) as ProfilePatch;
}

/** Read-back/preflight for the fields this edit touches. This is not an atomic server lock. */
export function assessProfilePatch(baseline: Profile, latest: Profile, patch: ProfilePatch): "saved" | "ready" | "conflict" {
  if (latest.id !== baseline.id || latest.role !== "PATIENT" || !latest.patient) return "conflict";
  const before = values(profileToForm(baseline));
  const current = values(profileToForm(latest));
  const keys = Object.keys(patch) as (keyof ProfileValues)[];
  if (keys.every(key => equal(patch[key], current[key]))) return "saved";
  if (keys.some(key => !equal(current[key], before[key]) && !equal(current[key], patch[key]))) return "conflict";
  return "ready";
}
