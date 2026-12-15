"use client";

import { useState } from "react";
import { cssFontFamily } from "@/lib/contracts/css-font-family";

export function SignatureOfficiellePanel({
  defaultText,
  defaultFont,
  defaultTitle,
  fonts,
  compact = false,
}: {
  defaultText: string;
  defaultFont: string;
  defaultTitle: string;
  fonts: { family: string }[];
  compact?: boolean;
}) {
  const [text, setText] = useState(defaultText);
  const [font, setFont] = useState(defaultFont || "Caveat");
  const [title, setTitle] = useState(defaultTitle);
  const [saved, setSaved] = useState(false);

  async function save() {
    const res = await fetch("/api/portal/profile/signature", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ signatureText: text, signatureFont: font, signatureTitle: title }),
    });
    setSaved(res.ok);
  }

  const scriptFont = cssFontFamily(font);

  return (
    <section className="portal-card p-4">
      <h2 className="font-display text-xl text-white">Signature officielle</h2>
      <p className="mt-1 text-xs text-[var(--scorp-muted)]">Griffe apposée sur les actes JPEG du cabinet.</p>
      <div className={`mt-4 grid gap-4 ${compact ? "grid-cols-1" : "md:grid-cols-2"}`}>
        <div className="flex flex-col gap-3 text-sm">
          <label className="block">
            <span className="text-xs text-[var(--scorp-muted)]">Texte de signature</span>
            <input value={text} onChange={(e) => setText(e.target.value)} className="scorp-field mt-1 w-full" />
          </label>
          <label className="block">
            <span className="text-xs text-[var(--scorp-muted)]">Police</span>
            <select value={font} onChange={(e) => setFont(e.target.value)} className="scorp-field mt-1 w-full">
              {fonts.map((c) => (
                <option key={c.family} value={c.family}>
                  {c.family}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs text-[var(--scorp-muted)]">Titre sous signature</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className="scorp-field mt-1 w-full" />
          </label>
          <button type="button" className="scorp-btn-primary w-fit px-4 py-2 text-sm" onClick={() => void save()}>
            Enregistrer
          </button>
          {saved ? <p className="text-xs text-[var(--scorp-gold)]">Enregistré.</p> : null}
        </div>
        <div className="portal-jpeg-sheet-frame flex max-h-32 min-h-0 flex-col justify-center rounded border border-[var(--scorp-border)] bg-[#101015] p-4">
          <p className="text-[10px] uppercase tracking-wide text-[var(--scorp-gold)]">S·CORP.</p>
          <p className="truncate text-xl text-white" style={{ fontFamily: scriptFont }}>
            {text || "…"}
          </p>
          {title ? <p className="mt-1 truncate text-xs text-[var(--scorp-muted)]">{title}</p> : null}
        </div>
      </div>
    </section>
  );
}