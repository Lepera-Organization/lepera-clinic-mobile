import assert from "node:assert/strict";
import test from "node:test";
import { appointmentFocus, patientNotificationAction, unreadBadge, unreadLabel } from "../src/lib/notifications.ts";
import { NotificationsSchema, UnreadCountSchema, MarkReadSchema } from "../src/lib/contracts.ts";

test("known appointment notices point to the specific appointment or the legacy own list", () => {
  for (const type of ['confirmacao', 'consulta_cancelada', 'consulta_remarcada']) {
    assert.deepEqual(patientNotificationAction({ type, title: 'Aviso', appointmentId: 'own-123' }), { pathname: '/appointments', label: 'Ver consulta', appointment: 'own-123' });
    assert.deepEqual(patientNotificationAction({ type, title: 'Aviso', appointmentId: null }), { pathname: '/appointments', label: 'Ver minhas consultas' });
  }
});
test("available slots and declined requests use the calendar; unknown types never invent links", () => {
  assert.equal(patientNotificationAction({ type: 'vaga_liberada', title: 'Vaga', appointmentId: null }).pathname, '/calendar');
  assert.equal(patientNotificationAction({ type: 'alerta', title: 'Solicitação não aprovada' }).pathname, '/calendar');
  assert.equal(patientNotificationAction({ type: 'alerta', title: 'Aviso genérico', appointmentId: 'own-123' }), null);
  assert.equal(patientNotificationAction({ type: 'unknown', title: 'Ver', appointmentId: 'own-123' }), null);
});
test("appointment references reject URLs, paths, ambiguous arrays and oversized values", () => {
  for (const value of [undefined, null, '', ['own-123'], '../../admin', 'https://evil.invalid', 'x?role=admin', 'a'.repeat(129)]) assert.equal(appointmentFocus(value), null);
  assert.equal(appointmentFocus('9a0f783c-1234-1234-9876-112233445566'), '9a0f783c-1234-1234-9876-112233445566');
});
test("unread display distinguishes unavailable, none, singular and counts over 99", () => {
  assert.equal(unreadLabel(null), 'Contagem de avisos indisponível');
  assert.equal(unreadLabel(0), 'Nenhum aviso não lido');
  assert.equal(unreadLabel(1), '1 aviso não lido');
  assert.equal(unreadLabel(120), '120 avisos não lidos');
  assert.equal(unreadBadge(null), undefined); assert.equal(unreadBadge(0), undefined);
  assert.equal(unreadBadge(99), '99'); assert.equal(unreadBadge(100), '99+');
});
test("notification contract supports old notices but rejects invalid dates and read states", () => {
  const item = { id: 'notice-1', type: 'confirmacao', title: 'Consulta', message: 'Mensagem', isRead: false, createdAt: '2026-11-15T12:00:00Z' };
  assert.equal(NotificationsSchema.parse([item])[0].appointmentId, undefined);
  assert.equal(NotificationsSchema.safeParse([{ ...item, createdAt: 'bad-date' }]).success, false);
  assert.equal(NotificationsSchema.safeParse([{ ...item, isRead: 'true' }]).success, false);
});
test("write acknowledgements and unread counts cannot claim success from malformed responses", () => {
  assert.equal(MarkReadSchema.safeParse({ ok: false }).success, false);
  assert.equal(MarkReadSchema.safeParse({}).success, false);
  assert.equal(MarkReadSchema.safeParse({ ok: true }).success, true);
  for (const count of [-1, 1.5, '2', null]) assert.equal(UnreadCountSchema.safeParse({ count }).success, false);
});
