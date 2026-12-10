"use client";

import { useCallback, useEffect, useState } from "react";

type Task = {
  id: string;
  title: string;
  dueAt: string | null;
  completedAt: string | null;
};

export function MatterTaskPanel({ matterId }: { matterId: string }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");

  const load = useCallback(async () => {
    const res = await fetch(`/api/portal/matters/${matterId}/tasks`);
    if (!res.ok) return;
    const data = (await res.json()) as { tasks: Task[] };
    setTasks(data.tasks ?? []);
  }, [matterId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function addTask(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    await fetch(`/api/portal/matters/${matterId}/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: title.trim() }),
    });
    setTitle("");
    void load();
  }

  async function toggleComplete(task: Task) {
    await fetch(`/api/portal/matters/${matterId}/tasks`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: task.id,
        completedAt: task.completedAt ? null : new Date().toISOString(),
      }),
    });
    void load();
  }

  return (
    <div className="portal-card p-4 text-sm">
      <p className="text-xs uppercase tracking-wide text-[var(--scorp-gold)]">Tâches</p>
      <form className="mt-2 flex gap-2" onSubmit={addTask}>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="scorp-field flex-1 text-xs"
          placeholder="Nouvelle tâche…"
        />
        <button type="submit" className="scorp-btn-secondary px-2 py-1 text-xs">
          Ajouter
        </button>
      </form>
      <ul className="mt-3 space-y-2">
        {tasks.map((t) => (
          <li key={t.id} className="flex items-center gap-2">
            <input type="checkbox" checked={Boolean(t.completedAt)} onChange={() => void toggleComplete(t)} />
            <span className={t.completedAt ? "text-[var(--scorp-muted)] line-through" : "text-white"}>{t.title}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}