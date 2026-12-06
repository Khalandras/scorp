"use client";

import { createContext, useContext } from "react";

export const CharterHubActiveContext = createContext<number | null>(null);

export function useCharterHubActiveIndex(): number | null {
  return useContext(CharterHubActiveContext);
}