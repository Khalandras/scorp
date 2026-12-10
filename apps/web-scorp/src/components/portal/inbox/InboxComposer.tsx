"use client";

import {
  applyLetterTemplate,
  SCORP_LETTER_TEMPLATES,
  type LetterTemplateId,
} from "@/lib/inbox/scorp-letter-templates";

export function InboxComposer(props: {
  body: string;
  setBody: (v: string) => void;
  files: FileList | null;
  setFiles: (v: FileList | null) => void;
  internalNote: boolean;
  setInternalNote: (v: boolean) => void;
  canManage: boolean;
  error: string | null;
  onSend: () => void;
  organizationDisplayName?: string | null;
}) {
  function insertTemplate(templateId: string) {
    if (!templateId) return;
    const text = applyLetterTemplate(templateId as LetterTemplateId, {
      structure: props.organizationDisplayName ?? undefined,
      displayName: props.organizationDisplayName ?? undefined,
    });
    props.setBody(text);
  }

  return (
    <div className="portal-card space-y-3 p-6">
      {props.canManage ? (
        <label className="block text-xs text-[var(--scorp-muted)]">
          Insérer un courrier type…
          <select
            className="scorp-field mt-1 w-full text-sm"
            defaultValue=""
            onChange={(e) => {
              insertTemplate(e.target.value);
              e.target.value = "";
            }}
          >
            <option value="">Choisir un modèle S·CORP.</option>
            {SCORP_LETTER_TEMPLATES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      <textarea
        className="scorp-field w-full"
        rows={4}
        value={props.body}
        onChange={(e) => props.setBody(e.target.value)}
        placeholder="Réponse…"
      />
      <input
        type="file"
        multiple
        accept=".pdf,.jpg,.jpeg,.png,.webp,.docx,application/pdf,image/*"
        onChange={(e) => props.setFiles(e.target.files)}
      />
      {props.canManage && (
        <label className="flex items-center gap-2 text-xs text-[var(--scorp-muted)]">
          <input
            type="checkbox"
            checked={props.internalNote}
            onChange={(e) => props.setInternalNote(e.target.checked)}
          />
          Note interne (non visible client)
        </label>
      )}
      {props.error && <p className="text-sm text-red-300">{props.error}</p>}
      <button type="button" className="scorp-btn-primary text-sm" onClick={props.onSend}>
        Envoyer
      </button>
    </div>
  );
}