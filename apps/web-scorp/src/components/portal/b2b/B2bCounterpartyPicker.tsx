"use client";

import { ClientPartyPicker } from "@/components/portal/mandats/ClientPartyPicker";
import { facadePortalB2b } from "@/content/facade";

export function B2bCounterpartyPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (orgId: string) => void;
}) {
  return (
    <ClientPartyPicker
      value={value}
      onChange={(id) => onChange(id)}
      allowCreate={false}
      label={facadePortalB2b.partyBLabel}
      pickedLabel={facadePortalB2b.partyBLabel}
      searchPlaceholder={facadePortalB2b.partyBSearchPlaceholder}
    />
  );
}