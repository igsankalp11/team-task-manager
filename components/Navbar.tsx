"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

export function Navbar({ user }: { user: { name: string; email: string } }) {
  const pathname = usePathname();
  const router = useRouter();

  const links = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/projects", label: "Projects" },
  ];

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="border-b border-line bg-paper/80 backdrop-blur sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link href="/dashboard" className="serif text-2xl italic">
            Tasklight
          </Link>
          <nav className="flex items-center gap-6 text-sm">
            {links.map((l) => {
              const active = pathname === l.href || pathname.startsWith(l.href + "/");
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={
                    active
                      ? "text-ink font-medium relative after:content-[''] after:absolute after:-bottom-[18px] after:left-0 after:right-0 after:h-px after:bg-ink"
                      : "text-muted hover:text-ink transition"
                  }
                >
                  {l.label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <div className="text-sm text-ink leading-tight">{user.name}</div>
            <div className="text-xs text-muted leading-tight">{user.email}</div>
          </div>
          <button onClick={logout} className="btn-secondary !py-1.5 !px-3 text-xs">
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
