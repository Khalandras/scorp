"use client";

import { SessionProvider } from "next-auth/react";
import type { ReactNode } from "react";

export function ScorpAuthProvider({ children }: { children: ReactNode }) {
  return (
    <SessionProvider basePath="/api/auth" refetchOnWindowFocus refetchWhenOffline={false}>
      {children}
    </SessionProvider>
  );
}
