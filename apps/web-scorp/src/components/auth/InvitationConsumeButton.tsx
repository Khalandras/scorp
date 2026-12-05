"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { messageForInviteFulfillError } from "@/lib/portal/invite-fulfill-errors";

type Props = { inviteToken: string; label: string };

export function InvitationConsumeButton({ inviteToken, label }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  return (
    <div>
      <button
        type="button"
        disabled={pending}
        className="scorp-btn-primary w-full disabled:opacity-60"
        onClick={() => {
          setPending(true);
          setError(null);
          void fetch("/api/portal/invites/consume", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ inviteToken }),
          })
            .then(async (res) => {
              const data = (await res.json().catch(() => ({}))) as { redirectPath?: string; error?: string };
              setPending(false);
              if (!res.ok) {
                setError(messageForInviteFulfillError(data.error));
                return;
              }
              router.push(data.redirectPath ?? "/portal");
              router.refresh();
            })
            .catch(() => {
              setPending(false);
              setError("Erreur réseau.");
            });
        }}
      >
        {pending ? "Activation…" : label}
      </button>
      {error ? <p className="mt-3 text-sm text-red-300">{error}</p> : null}
    </div>
  );
}