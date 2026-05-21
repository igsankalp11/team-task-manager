import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center px-4">
      <div className="text-center">
        <div className="serif text-7xl italic text-ink">404</div>
        <p className="text-muted mt-2 mb-6">That page doesn't exist or isn't yours to see.</p>
        <Link href="/dashboard" className="btn-primary">
          Back to dashboard
        </Link>
      </div>
    </main>
  );
}
