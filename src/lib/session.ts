import * as SecureStore from "expo-secure-store";
const KEY = "leperapia.patient.token";
export const readToken = () => SecureStore.getItemAsync(KEY);
export const saveToken = (token: string) =>
  SecureStore.setItemAsync(KEY, token, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
export const clearToken = () => SecureStore.deleteItemAsync(KEY);
