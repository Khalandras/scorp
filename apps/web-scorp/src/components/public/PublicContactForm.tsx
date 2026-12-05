"use client";

import { useState } from "react";
import { facadeContact } from "@/content/facade";

const SUBJECT_OPTIONS = Object.entries(facadeContact.subjectKinds).map(([value, label]) => ({
  value,
  label,
}));

export function PublicContactForm() {
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "error">("idle");
  const [errorDetail, setErrorDetail] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("loading");
    setErrorDetail(null);
    const form = e.currentTarget;
    const fd = new FormData(form);
    try {
      const res = await fetch("/api/public/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectKind: fd.get("subjectKind"),
          senderName: fd.get("senderName"),
          senderContact: fd.get("senderContact"),
          message: fd.get("message"),
          consent: fd.get("consent") === "on",
          company: fd.get("company"),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setStatus("error");
        setErrorDetail(data.error ?? facadeContact.formError);
        return;
      }
      setStatus("ok");
      form.reset();
    } catch {
      setStatus("error");
      setErrorDetail(facadeContact.formError);
    }
  }

  if (status === "ok") {
    return (
      <p className="text-sm leading-relaxed text-[var(--scorp-muted)]" role="status">
        {facadeContact.formSuccess}
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-4">
      <input
        type="text"
        name="company"
        tabIndex={-1}
        autoComplete="off"
        className="absolute left-0 top-0 h-0 w-0 opacity-0"
        aria-hidden
      />
      <label className="block text-sm">
        <span className="text-[var(--scorp-text)]">{facadeContact.formSubjectLabel}</span>
        <select name="subjectKind" required className="scorp-field mt-2 w-full" defaultValue="GENERAL">
          {SUBJECT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      <label className="block text-sm">
        <span className="text-[var(--scorp-text)]">{facadeContact.formNameLabel}</span>
        <input name="senderName" required maxLength={120} className="scorp-field mt-2 w-full" />
      </label>
      <label className="block text-sm">
        <span className="text-[var(--scorp-text)]">{facadeContact.formContactLabel}</span>
        <input name="senderContact" maxLength={200} className="scorp-field mt-2 w-full" />
      </label>
      <label className="block text-sm">
        <span className="text-[var(--scorp-text)]">{facadeContact.formMessageLabel}</span>
        <textarea name="message" required rows={5} maxLength={8000} className="scorp-field mt-2 w-full" />
      </label>
      <label className="flex items-start gap-2 text-sm text-[var(--scorp-muted)]">
        <input type="checkbox" name="consent" required className="mt-1" />
        <span>{facadeContact.formConsentLabel}</span>
      </label>
      {status === "error" && errorDetail && (
        <p className="text-sm text-red-300" role="alert">
          {errorDetail}
        </p>
      )}
      <button type="submit" disabled={status === "loading"} className="scorp-btn-primary w-fit">
        {status === "loading" ? "Envoi…" : facadeContact.formSubmit}
      </button>
    </form>
  );
}