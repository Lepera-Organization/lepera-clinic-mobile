import { z } from "zod";
const nameRef = z.object({ user: z.object({ name: z.string() }) });
const consultationModalitySchema = z.enum(["IN_PERSON", "ONLINE"]);
export type ConsultationModality = z.infer<typeof consultationModalitySchema>;
export const MODALITY_LABELS: Record<ConsultationModality, string> = {
  IN_PERSON: "Presencial",
  ONLINE: "Online",
};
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
  modality: consultationModalitySchema,
  status: z.string(),
  cancelReason: z.string().nullish(),
  doctor: nameRef,
});
export const CancellationResultSchema = z.object({
  id: z.string(),
  status: z.literal("CANCELLED"),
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
    requestedStartDatetime: z.iso.datetime({ offset: true }).nullish(),
    modality: consultationModalitySchema.nullish(),
    reason: z.string().nullable(),
  }),
);
export const ProfileSchema = UserSchema.extend({
  cpf: z.string().nullable(),
  birthDate: z.string().nullish(),
  patient: z
    .object({
      insuranceProvider: z.string().nullable(),
      insuranceNumber: z.string().nullish(),
      emergencyContactName: z.string().nullish(),
      emergencyContactPhone: z.string().nullish(),
      phones: z.array(z.object({ phone: z.string() })),
      addresses: z.array(z.object({
        street: z.string(),
        number: z.string(),
        complement: z.string().nullish(),
        neighborhood: z.string(),
        city: z.string(),
        state: z.string(),
        zipCode: z.string(),
      })).default([]),
      responsibleDoctor: nameRef.nullable(),
    })
    .nullable(),
});
export type Profile = z.infer<typeof ProfileSchema>;
export const NotificationSchema = z.object({
  id: z.string().min(1),
  appointmentId: z.string().nullish(),
  type: z.string(),
  title: z.string(),
  message: z.string(),
  isRead: z.boolean(),
  createdAt: z.iso.datetime({ offset: true }),
});
export const NotificationsSchema = z.array(NotificationSchema);
export type PatientNotification = z.infer<typeof NotificationSchema>;
export const UnreadCountSchema = z.object({ count: z.number().int().nonnegative() });
export const MarkReadSchema = z.object({ ok: z.literal(true) });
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
