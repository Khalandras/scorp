"use client";

import type { ReactNode } from "react";
import { InlineStatus } from "@/components/portal/shell/InlineStatus";

export function SplitWorkbench({
  sidebar,
  main,
  isDirty,
}: {
  sidebar: ReactNode;
  main: ReactNode;
  isDirty?: boolean;
}) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row">
      <aside className="lg:w-72 lg:shrink-0">{sidebar}</aside>
      <div className="min-w-0 flex-1">
        {isDirty ? (
          <div className="mb-3">
            <InlineStatus tone="warn">Modifications non enregistrées. La synchro live est en pause.</InlineStatus>
          </div>
        ) : null}
        {main}
      </div>
    </div>
  );
}