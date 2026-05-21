export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-10 text-center">
          <div className="serif text-5xl italic text-ink">Tasklight</div>
          <div className="text-xs uppercase tracking-[0.2em] text-muted mt-2">
            team task manager
          </div>
        </div>
        {children}
      </div>
    </main>
  );
}
