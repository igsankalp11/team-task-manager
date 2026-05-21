"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function update<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.details
          ? Object.values(data.details).flat().join(", ")
          : data.error || "Signup failed";
        throw new Error(msg);
      }
      router.push("/dashboard");
      router.refresh();
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  }

  return (
    <div className="card p-8">
      <h1 className="serif text-3xl mb-6">Make an account.</h1>
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="label">Name</label>
          <input
            type="text"
            required
            className="field"
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
          />
        </div>
        <div>
          <label className="label">Email</label>
          <input
            type="email"
            required
            autoComplete="email"
            className="field"
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
          />
        </div>
        <div>
          <label className="label">Password (min 8 chars)</label>
          <input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            className="field"
            value={form.password}
            onChange={(e) => update("password", e.target.value)}
          />
        </div>
        {error && (
          <div className="text-sm text-accent border border-accent/30 bg-accent/5 rounded-md px-3 py-2">
            {error}
          </div>
        )}
        <button className="btn-primary w-full" disabled={loading}>
          {loading ? "Creating…" : "Create account"}
        </button>
      </form>
      <p className="text-sm text-muted text-center mt-6">
        Already have one?{" "}
        <Link href="/login" className="text-ink hover:text-accent underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </div>
  );
}
