"use client";

import type { ReactNode } from "react";
import { CodeQualificationDrawer } from "@/components/portal/code/CodeQualificationDrawer";

export function CodeModuleShell({ children }: { children: ReactNode }) {
  return (
    <div className="portal-code-module min-w-0 overflow-x-hidden">
      {children}
      <CodeQualificationDrawer />
    </div>
  );
}