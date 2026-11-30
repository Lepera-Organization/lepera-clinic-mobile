import type { Appointment } from "./contracts";

const empty: ReadonlySet<string> = new Set();
export const remindersAvailable = false;
export const getReminderSnapshot = () => empty;
export const subscribeToReminders = (_listener: () => void) => () => {};
export const hasAppointmentReminders = async () => false;
export const reconcileReminders = async (_visits: Appointment[]) => {};
export const disableReminder = async (_visit: Appointment) => {};
export const enableReminder = async (_visit: Appointment) => {};
export const clearAppointmentReminders = async () => {};
