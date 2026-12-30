"use client";

import { useCallback, useMemo, useState } from "react";
import { facadeInvitation } from "@/content/facade";
import { copyTextForScorpClient } from "@/lib/portal/copy-text-client";

type InviteKind = "EMPLOYER_OWNER" | "CLIENT_RECORD" | "MATTER_CLIENT";

type Props =
  | { kind: "EMPLOYER_OWNER"; employerOrgId: string; orgDisplayName?: string }
  | { kind: "CLIENT_RECORD"; clientRecordId: string }
  | { kind: "MATTER_CLIENT"; matterId: string };

export function PortalInviteStaffPanel(props: Props) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);

  const body = useMemo(() => {
    if (props.kind === "EMPLOYER_OWNER") {
      return { kind: props.kind, employerOrgId: props.employerOrgId };
    }
    if (props.kind === "CLIENT_RECORD") {
      return { kind: props.kind, clientRecordId: props.clientRecordId };
    }
    return { kind: props.kind, matterId: props.matterId };
  }, [props]);

  const orgName =
    props.kind === "EMPLOYER_OWNER"
      ? props.orgDisplayName?.trim() || "cette structure"
      : null;

  const generate = useCallback(() => {
    setPending(true);
    setError(null);
    setCopied(false);
    setCopiedMessage(false);
    void fetch("/api/portal/invites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
        setPending(false);
        if (!res.ok || !data.url) {
          setError("Génération impossible.");
          return;
        }
        setUrl(data.url);
      })
      .catch(() => {
        setPending(false);
        setError("Erreur réseau.");
      });
  }, [body]);

  const panelTitle =
    props.kind === "EMPLOYER_OWNER"
      ? facadeInvitation.staffEmployerPanelTitle
      : facadeInvitation.staffPanelTitle;

  const panelLead =
    props.kind === "EMPLOYER_OWNER"
      ? facadeInvitation.staffEmployerPanelLead
      : "Transmettez le lien hors ligne (messagerie, rendez-vous). Le portail n'envoie pas de courriel.";

  const inviteMessage =
    url && props.kind === "EMPLOYER_OWNER" && orgName
      ? facadeInvitation.staffEmployerMessageTemplate(orgName, url)
      : url;

  return (
    <section className="portal-card mt-4 space-y-3 p-4 text-sm">
      <h3 className="font-display text-lg text-white">{panelTitle}</h3>
      <p className="text-[var(--scorp-muted)]">{panelLead}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={pending} className="scorp-btn-primary text-sm disabled:opacity-60" onClick={generate}>
          {pending ? "…" : facadeInvitation.staffPanelGenerate}
        </button>
        {url ? (
          <>
            <button
              type="button"
              className="scorp-btn-secondary text-sm"
              onClick={() => {
                void copyTextForScorpClient(url!).then((ok) => ok && setCopied(true));
              }}
            >
              {copied ? "Copié" : facadeInvitation.staffPanelCopy}
            </button>
            {props.kind === "EMPLOYER_OWNER" && inviteMessage ? (
              <button
                type="button"
                className="scorp-btn-secondary text-sm"
                onClick={() => {
                  void copyTextForScorpClient(inviteMessage).then((ok) => ok && setCopiedMessage(true));
                }}
              >
                {copiedMessage ? "Message copié" : facadeInvitation.staffPanelCopyMessage}
              </button>
            ) : null}
          </>
        ) : null}
      </div>
      {url && props.kind !== "EMPLOYER_OWNER" ? (
        <p className="break-all rounded border border-[var(--scorp-border)] bg-black/30 px-3 py-2 font-mono text-xs text-[var(--scorp-muted)]">
          {url}
        </p>
      ) : null}
      {url && props.kind === "EMPLOYER_OWNER" && inviteMessage ? (
        <p className="whitespace-pre-wrap rounded border border-[var(--scorp-border)] bg-black/30 px-3 py-2 text-xs text-[var(--scorp-muted)]">
          {inviteMessage}
        </p>
      ) : null}
      {error ? <p className="text-red-300">{error}</p> : null}
    </section>
  );
}