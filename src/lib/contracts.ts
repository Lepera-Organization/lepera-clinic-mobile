import { z } from "zod";
const nameRef = z.object({ user: z.object({ name: z.string() }) });
export const UserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: z.string(),
});
export const LoginSchema = z.object({
  accessToken: z.string().min(1),
  user: UserSchema,
});
export const AppointmentSchema = z.object({
  id: z.string(),
  startDatetime: z.string(),
  durationMinutes: z.number(),
  modality: z.enum(["IN_PERSON", "ONLINE"]),
  status: z.string(),
  doctor: nameRef,
});
export const AppointmentsSchema = z.array(AppointmentSchema);
export type Appointment = z.infer<typeof AppointmentSchema>;
export const RequestsSchema = z.array(
  z.object({
    id: z.string(),
    status: z.enum(["PENDING", "APPROVED", "REJECTED"]),
    preferredDate: z.string().nullable(),
    preferredShift: z.string().nullable(),
    preferredDoctor: nameRef.nullable(),
    reason: z.string().nullable(),
  }),
);
export const ProfileSchema = UserSchema.extend({
  cpf: z.string().nullable(),
  patient: z
    .object({
      insuranceProvider: z.string().nullable(),
      phones: z.array(z.object({ phone: z.string() })),
      responsibleDoctor: nameRef.nullable(),
    })
    .nullable(),
});
export type Profile = z.infer<typeof ProfileSchema>;
export const SlotsSchema = z.object({
  items: z.array(
    z.object({
      doctorId: z.string(),
      doctorName: z.string(),
      start: z.string(),
      end: z.string(),
    }),
  ),
});
export type CalendarSlot = z.infer<typeof SlotsSchema>["items"][number];
export const STATUS_LABELS: Record<string, string> = {
  SCHEDULED: "Agendada",
  CONFIRMED: "Confirmada",
  COMPLETED: "Realizada",
  CANCELLED: "Cancelada",
  RESCHEDULED: "Remarcada",
  WAITING: "Aguardando atendimento",
  PENDING: "Em análise",
  APPROVED: "Aprovada",
  REJECTED: "Recusada",
};
