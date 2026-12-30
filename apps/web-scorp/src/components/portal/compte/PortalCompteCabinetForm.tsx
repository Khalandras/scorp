"use client";

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { updateCabinetProfile } from "@/app/profile-actions";
import { facadeAccount } from "@/content/facade";

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="scorp-btn-primary text-sm disabled:opacity-60">
      {pending ? "Enregistrement…" : facadeAccount.saveProfile}
    </button>
  );
}

function SaveFeedback() {
  const { pending } = useFormStatus();
  const wasPending = useRef(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (pending) {
      wasPending.current = true;
      setFeedback(null);
      return;
    }
    if (wasPending.current) {
      wasPending.current = false;
      setFeedback("Identité enregistrée.");
    }
  }, [pending]);

  if (!feedback) return null;
  return (
    <p className="portal-compte-inline-feedback portal-compte-inline-feedback--ok" role="status">
      {feedback}
    </p>
  );
}

export function PortalCompteCabinetForm({
  displayName,
  title,
  phoneRp,
  bio,
}: {
  displayName: string;
  title: string;
  phoneRp: string;
  bio: string;
}) {
  return (
    <section className="portal-card portal-compte-cabinet-form p-4">
      <h2 className="font-display text-base text-white">{facadeAccount.identityTitle}</h2>
      <form action={updateCabinetProfile} className="mt-3 grid grid-cols-2 gap-3">
        <label className="block text-xs">
          <span className="text-[var(--scorp-muted)]">{facadeAccount.displayNameLabel}</span>
          <input
            name="displayName"
            required
            defaultValue={displayName}
            className="portal-compte-field mt-1 w-full text-sm"
          />
        </label>
        <label className="block text-xs">
          <span className="text-[var(--scorp-muted)]">{facadeAccount.phoneLabel}</span>
          <input
            name="phoneRp"
            defaultValue={phoneRp}
            className="portal-compte-field mt-1 w-full text-sm"
          />
        </label>
        <label className="block text-xs">
          <span className="text-[var(--scorp-muted)]">{facadeAccount.titleLabel}</span>
          <input
            name="title"
            defaultValue={title}
            placeholder="Ex. Client · affaires"
            className="portal-compte-field mt-1 w-full text-sm"
          />
        </label>
        <label className="block text-xs">
          <span className="text-[var(--scorp-muted)]">{facadeAccount.bioLabel}</span>
          <textarea
            name="bio"
            rows={2}
            defaultValue={bio}
            className="portal-compte-field mt-1 w-full resize-none text-sm"
          />
        </label>
        <div className="col-span-2 flex flex-wrap items-center gap-3">
          <SaveButton />
          <SaveFeedback />
        </div>
      </form>
    </section>
  );
}