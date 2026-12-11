"use client";

import { useState } from "react";
import { ClientPartyPicker, type ClientPartyOrg } from "@/components/portal/mandats/ClientPartyPicker";
import { B2bCounterpartyQuickCreate } from "@/components/portal/b2b/B2bCounterpartyQuickCreate";
import { facadePortalB2b } from "@/content/facade";

type SectorOption = { id: string; labelFr: string };

export function B2bCounterpartyPicker({
  value,
  onChange,
  authorOrgId,
  sectors,
  initialPicked,
  searchQuerySeed,
}: {
  value: string;
  onChange: (orgId: string, org?: ClientPartyOrg) => void;
  authorOrgId: string;
  sectors: SectorOption[];
  initialPicked?: ClientPartyOrg | null;
  searchQuerySeed?: string;
}) {
  const [showCreate, setShowCreate] = useState(false);
  const [createSeed, setCreateSeed] = useState("");

  function openCreate(seed?: string) {
    setCreateSeed(seed?.trim() ?? "");
    setShowCreate(true);
  }

  if (showCreate) {
    return (
      <B2bCounterpartyQuickCreate
        authorOrgId={authorOrgId}
        sectors={sectors}
        defaultDisplayName={createSeed || searchQuerySeed}
        onCreated={(org) => {
          setShowCreate(false);
          onChange(org.id, org);
        }}
        onCancel={() => setShowCreate(false)}
      />
    );
  }

  return (
    <ClientPartyPicker
      value={value}
      onChange={onChange}
      allowCreate
      scope="registry"
      initialPicked={initialPicked}
      onQuickCreateOrg={(seed) => openCreate(seed)}
      label={facadePortalB2b.partyBLabel}
      pickedLabel={facadePortalB2b.partyBLabel}
      searchPlaceholder={facadePortalB2b.partyBSearchPlaceholder}
    />
  );
}