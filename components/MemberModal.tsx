"use client";

import { useState, useEffect } from "react";
import type { Role } from "@prisma/client";

export function MemberModal({
  projectId,
  existingMemberIds,
  onClose,
  onAdded,
}: {
  projectId: string;
  existingMemberIds: string[];
  onClose: () => void;
  onAdded: () => void;
}) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("MEMBER");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Type-ahead — search users while typing
  const [results, setResults] = useState<{ id: string; name: string; email: string }[]>([]);
  useEffect(() => {
    if (email.length < 2) {
      setResults([]);
      return;
    }
    const id = setTimeout(async () => {
      const res = await fetch(`/api/users/search?q=${encodeURIComponent(email)}`);
      if (res.ok) {
        const data = await res.json();
        setResults(data.users.filter((u: any) => !existingMemberIds.includes(u.id)));
      }
    }, 200);
    return () => clearTimeout(id);
  }, [email, existingMemberIds]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not add member");
      onAdded();
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/30 backdrop-blur-sm flex items-center justify-center px-4 py-8"
      onClick={onClose}
    >
      <div
        className="bg-paper border border-line rounded-lg shadow-xl w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-line flex items-center justify-between">
          <h2 className="serif text-2xl">Add team member</h2>
          <button onClick={onClose} className="text-muted hover:text-ink text-2xl leading-none">
            ×
          </button>
        </div>
        <form onSubmit={onSubmit} className="p-6 space-y-4">
          <div className="relative">
            <label className="label">User email</label>
            <input
              type="email"
              required
              autoFocus
              className="field"
              placeholder="teammate@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {results.length > 0 && (
              <div className="absolute z-10 left-0 right-0 mt-1 bg-white border border-line rounded-md shadow-sm max-h-48 overflow-y-auto">
                {results.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      setEmail(u.email);
                      setResults([]);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-paper border-b border-line last:border-0"
                  >
                    <div className="text-sm text-ink">{u.name}</div>
                    <div className="text-xs text-muted">{u.email}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
          <div>
            <label className="label">Role</label>
            <select
              className="field"
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
            >
              <option value="MEMBER">Member — can view, create tasks, manage their own</option>
              <option value="ADMIN">Admin — full project control</option>
            </select>
          </div>
          {error && (
            <div className="text-sm text-accent border border-accent/30 bg-accent/5 rounded-md px-3 py-2">
              {error}
            </div>
          )}
          <div className="flex items-center gap-3 pt-2">
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? "Adding…" : "Add member"}
            </button>
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
