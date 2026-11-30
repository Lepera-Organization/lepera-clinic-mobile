import { createContext } from "react";
export const OpenPatientMenu = createContext<(() => void) | undefined>(undefined);
