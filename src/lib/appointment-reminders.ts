import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { AndroidImportance, AndroidNotificationVisibility, IosAuthorizationStatus } from "expo-notifications";
import type { Appointment } from "./contracts";
import { reminderTime, reminderId, REMINDER_PREFIX } from "./reminder-time";

const CHANNEL = "compromissos";
const listeners = new Set<() => void>();
let identifiers: ReadonlySet<string> = new Set();
let revision = 0;
let tail: Promise<unknown> = Promise.resolve();

export const remindersAvailable = true;
export const getReminderSnapshot = () => identifiers;
export function subscribeToReminders(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function serial<T>(work: () => Promise<T>) {
  const next = tail.then(work);
  tail = next.catch(() => undefined);
  return next;
}
function publish(ids: string[]) {
  if (identifiers.size === ids.length && ids.every(id => identifiers.has(id))) return;
  identifiers = new Set(ids);
  listeners.forEach(notify => notify());
}
async function scheduled() {
  return (await Notifications.getAllScheduledNotificationsAsync()).map(r => r.identifier).filter(id => id.startsWith(REMINDER_PREFIX));
}
export async function hasAppointmentReminders() {
  return (await scheduled()).length > 0;
}
async function askPermission() {
  if (Platform.OS === "android") {
    const channel = await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: "Lembretes de compromissos", importance: AndroidImportance.DEFAULT,
      lockscreenVisibility: AndroidNotificationVisibility.PRIVATE,
    });
    if (channel?.importance === AndroidImportance.NONE) throw new Error("Ative o canal de lembretes nas configurações de notificações do aparelho.");
  }
  let p = await Notifications.getPermissionsAsync();
  const allowed = () => p.granted || p.ios?.status === IosAuthorizationStatus.PROVISIONAL || p.ios?.status === IosAuthorizationStatus.EPHEMERAL;
  if (!allowed() && p.canAskAgain) {
    p = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowBadge: false, allowSound: false } });
  }
  if (!allowed()) throw new Error("Para usar lembretes, permita as notificações nas configurações do aparelho.");
}

export async function enableReminder(visit: Appointment) {
  const epoch = revision;
  await askPermission();
  return serial(async () => {
    if (epoch !== revision) throw new Error("Sua sessão mudou. Entre novamente.");
    const fire = reminderTime(visit);
    if (fire === null) throw new Error("Escolha uma consulta futura agendada ou confirmada.");
    const id = reminderId(visit);
    const ids = await scheduled();
    if (!ids.includes(id)) {
      await Notifications.scheduleNotificationAsync({
        identifier: id,
        content: { title: "Lembrete", body: "Você tem um compromisso. Abra o aplicativo para conferir." },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(fire), channelId: CHANNEL },
      });
      ids.push(id);
    }
    publish(ids);
  });
}

export function disableReminder(visit: Appointment) {
  return serial(async () => {
    const id = reminderId(visit);
    await Notifications.cancelScheduledNotificationAsync(id);
    publish([...identifiers].filter(value => value !== id));
  });
}

// Only a successful, complete /appointments/mine result may remove stale reminders.
export function reconcileReminders(visits: Appointment[]) {
  const epoch = revision;
  return serial(async () => {
    if (epoch !== revision) return;
    const current = new Set(visits.filter(v => reminderTime(v) !== null).map(reminderId));
    const ids = await scheduled();
    await Promise.all(ids.filter(id => !current.has(id)).map(id => Notifications.cancelScheduledNotificationAsync(id)));
    publish(ids.filter(id => current.has(id)));
  });
}

export function clearAppointmentReminders() {
  revision++;
  publish([]);
  return serial(async () => {
    const ids = await scheduled();
    await Promise.all(ids.map(id => Notifications.cancelScheduledNotificationAsync(id)));
    const delivered = await Notifications.getPresentedNotificationsAsync();
    await Promise.all(delivered.filter(n => n.request.identifier.startsWith(REMINDER_PREFIX))
      .map(n => Notifications.dismissNotificationAsync(n.request.identifier)));
    publish([]);
  });
}
