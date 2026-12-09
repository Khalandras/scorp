"use client";

import type { ReactNode } from "react";

export function PortalListToolbar({
  title,
  searchSlot,
  filtersSlot,
  actionsSlot,
  viewToggle,
}: {
  title?: string;
  searchSlot?: ReactNode;
  filtersSlot?: ReactNode;
  actionsSlot?: ReactNode;
  viewToggle?: ReactNode;
}) {
  return (
    <div className="portal-card portal-card--holo flex flex-col gap-3 p-3 md:flex-row md:flex-wrap md:items-center">
      {title ? <p className="text-sm font-medium text-white md:mr-auto">{title}</p> : null}
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">{searchSlot}</div>
      <div className="flex flex-wrap items-center gap-2">{filtersSlot}</div>
      {viewToggle ? <div className="flex items-center gap-2">{viewToggle}</div> : null}
      {actionsSlot ? <div className="flex flex-wrap items-center gap-2 md:ml-auto">{actionsSlot}</div> : null}
    </div>
  );
}