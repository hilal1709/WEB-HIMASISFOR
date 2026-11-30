"use client";

import { createContext, useContext } from "react";
import { WARTA_DEFAULTS } from "@/lib/warta-config";

const WartaCopy = createContext(WARTA_DEFAULTS);

export function WartaCopyProvider({ value, children }) {
  return <WartaCopy.Provider value={value}>{children}</WartaCopy.Provider>;
}

export const useWartaCopy = () => useContext(WartaCopy);
