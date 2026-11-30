import { createContext, useContext, type ReactNode } from "react";

export type DeviceLockGateProps = {
  accountId: string;
  signedInWithPassword: boolean;
  logout: () => Promise<void>;
  children: ReactNode;
};

type DeviceLock = {
  enabled: boolean;
  busy: boolean;
  message: string | null;
  setEnabled: (enabled: boolean) => Promise<void>;
  lock: () => void;
};
export const DeviceLockContext = createContext<DeviceLock | null>(null);
export const useDeviceLock = () => useContext(DeviceLockContext);

