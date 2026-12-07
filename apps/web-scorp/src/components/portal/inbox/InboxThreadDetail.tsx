"use client";

import { useCallback, useEffect, useState } from "react";

type Attachment = { id: string; fileName: string };
type Message = {
  id: string;
  body: string;
  visibility: string;
  createdAt: string;
  author: { profile: { displayName: string } | null; discordUsername: string } | null;
  attachments: Attachment[];
};

type Thread = {
  id: string;
  title: string;
  status: string;
  publicSenderName: string | null;
  publicSenderContact: string | null;
  messages: Message[];
};

const POLL_MS = 5000;

function mergeMessagesById(prev: Message[], next: Message[]): Message[] {
  const map = new Map(prev.map((m) => [m.id, m]));
  for (const m of next) map.set(m.id, m);
  return [...map.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function InboxThreadDetail({ threadId }: { threadId: string }) {
  const [thread, setThread] = useState<Thread | null>(null);
  const [canManage, setCanManage] = useState(false);
  const [body, setBody] = useState("");
  const [internalNote, setInternalNote] = useState(false);
  const [files, setFiles] = useState<FileList | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/portal/inbox/threads/${threadId}`);
    if (!res.ok) return;
    const data = (await res.json()) as { thread: Thread; canManage: boolean };
    setThread(data.thread);
    setCanManage(data.canManage);
  }, [threadId]);

  const loadSilent = useCallback(async () => {
    const res = await fetch(`/api/portal/inbox/threads/${threadId}`);
    if (!res.ok) return;
    const data = (await res.json()) as { thread: Thread; canManage: boolean };
    setCanManage(data.canManage);
    setThread((prev) => {
      if (!prev) return data.thread;
      const lastPrev = prev.messages.at(-1)?.id;
      const lastNext = data.thread.messages.at(-1)?.id;
      if (
        prev.messages.length === data.thread.messages.length &&
        lastPrev === lastNext &&
        prev.status === data.thread.status
      ) {
        return prev;
      }
      return {
        ...data.thread,
        messages: mergeMessagesById(prev.messages, data.thread.messages),
      };
    });
  }, [threadId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.hidden) return;
      void loadSilent();
    }, POLL_MS);
    return () => window.clearInterval(id);
  }, [loadSilent]);

  async function send() {
    setError(null);
    const fd = new FormData();
    fd.set("body", body);
    fd.set("visibility", internalNote ? "INTERNAL_NOTE" : "CLIENT");
    if (files) {
      for (let i = 0; i < files.length; i += 1) {
        fd.append("files", files[i]!);
      }
    }
    const res = await fetch(`/api/portal/inbox/threads/${threadId}/messages`, {
      method: "POST",
      body: fd,
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? "Envoi impossible");
      return;
    }
    setBody("");
    setFiles(null);
    setInternalNote(false);
    await load();
  }

  async function setStatus(status: string) {
    await fetch(`/api/portal/inbox/threads/${threadId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await load();
  }

  if (!thread) {
    return <p className="text-sm text-[var(--scorp-muted)]">Chargement…</p>;
  }

  return (
    <div className="space-y-6">
      <div className="portal-card p-6 space-y-2">
        <h1 className="font-display text-xl text-white">{thread.title}</h1>
        <p className="text-xs text-[var(--scorp-muted)]">Statut : {thread.status}</p>
        {thread.publicSenderName && (
          <p className="text-sm text-[var(--scorp-muted)]">
            Expéditeur vitrine : {thread.publicSenderName}
            {thread.publicSenderContact ? ` · ${thread.publicSenderContact}` : ""}
          </p>
        )}
        {canManage && (
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              className="text-xs rounded border border-white/20 px-2 py-1 text-white"
              onClick={() => void setStatus("WAITING_CLIENT")}
            >
              Attente client
            </button>
            <button
              type="button"
              className="text-xs rounded border border-white/20 px-2 py-1 text-white"
              onClick={() => void setStatus("WAITING_CABINET")}
            >
              Attente cabinet
            </button>
            <button
              type="button"
              className="text-xs rounded border border-white/20 px-2 py-1 text-white"
              onClick={() => void setStatus("CLOSED")}
            >
              Clôturer
            </button>
          </div>
        )}
      </div>

      <ul className="space-y-4">
        {thread.messages.map((m) => (
          <li
            key={m.id}
            className={`portal-card p-4 ${m.visibility === "INTERNAL_NOTE" ? "border border-amber-500/30" : ""}`}
          >
            <p className="text-xs text-[var(--scorp-muted)]">
              {m.author?.profile?.displayName ?? m.author?.discordUsername ?? "Anonyme"} ·{" "}
              {new Date(m.createdAt).toLocaleString("fr-FR")}
              {m.visibility === "INTERNAL_NOTE" ? " · note interne" : ""}
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm text-white">{m.body}</p>
            {m.attachments.length > 0 && (
              <ul className="mt-2 space-y-1">
                {m.attachments.map((a) => (
                  <li key={a.id}>
                    <a className="scorp-link text-xs" href={`/api/portal/inbox/attachments/${a.id}`}>
                      {a.fileName}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>

      <InboxComposer
        body={body}
        setBody={setBody}
        files={files}
        setFiles={setFiles}
        internalNote={internalNote}
        setInternalNote={setInternalNote}
        canManage={canManage}
        error={error}
        onSend={() => void send()}
      />
    </div>
  );
}

function InboxComposer(props: {
  body: string;
  setBody: (v: string) => void;
  files: FileList | null;
  setFiles: (v: FileList | null) => void;
  internalNote: boolean;
  setInternalNote: (v: boolean) => void;
  canManage: boolean;
  error: string | null;
  onSend: () => void;
}) {
  return (
    <div className="portal-card space-y-3 p-6">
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