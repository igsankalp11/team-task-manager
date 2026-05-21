"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function NewProjectPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create project");
      router.push(`/projects/${data.project.id}`);
      router.refresh();
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  }

  return (
    <div className="max-w-xl">
      <Link href="/projects" className="text-sm text-muted hover:text-ink">
        ← Back to projects
      </Link>
      <h1 className="serif text-4xl mt-4 mb-8">New project</h1>
      <form onSubmit={onSubmit} className="card p-6 space-y-5">
        <div>
          <label className="label">Name</label>
          <input
            required
            maxLength={80}
            className="field"
            placeholder="Q3 marketing site"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div>
          <label className="label">Description (optional)</label>
          <textarea
            className="field min-h-[120px] resize-y"
            maxLength={2000}
            placeholder="What's this project about?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        {error && (
          <div className="text-sm text-accent border border-accent/30 bg-accent/5 rounded-md px-3 py-2">
            {error}
          </div>
        )}
        <div className="flex items-center gap-3 pt-2">
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? "Creating…" : "Create project"}
          </button>
          <Link href="/projects" className="btn-secondary">
            Cancel
          </Link>
        </div>
      </form>
      <p className="text-xs text-muted mt-4">
        You'll be added as an admin automatically. You can invite teammates next.
      </p>
    </div>
  );
}
