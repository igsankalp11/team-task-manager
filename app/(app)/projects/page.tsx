import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";

export default async function ProjectsPage() {
  const user = await requireUser();

  const memberships = await prisma.projectMember.findMany({
    where: { userId: user.id },
    orderBy: { joinedAt: "desc" },
    include: {
      project: {
        include: { _count: { select: { tasks: true, members: true } } },
      },
    },
  });

  return (
    <div>
      <div className="flex items-end justify-between mb-8">
        <div>
          <h1 className="serif text-4xl">Projects</h1>
          <p className="text-muted text-sm mt-1">
            {memberships.length === 0
              ? "Make your first one."
              : `${memberships.length} project${memberships.length === 1 ? "" : "s"}.`}
          </p>
        </div>
        <Link href="/projects/new" className="btn-primary">
          + New project
        </Link>
      </div>

      {memberships.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="serif text-2xl mb-2">No projects yet</p>
          <p className="text-muted mb-6">Create a project to start adding teammates and tasks.</p>
          <Link href="/projects/new" className="btn-primary">
            Create project
          </Link>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {memberships.map((m) => (
            <Link
              key={m.id}
              href={`/projects/${m.project.id}`}
              className="card p-5 hover:border-ink transition group"
            >
              <div className="flex items-start justify-between mb-2">
                <h3 className="serif text-xl text-ink group-hover:text-accent transition">
                  {m.project.name}
                </h3>
                <span
                  className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                    m.role === "ADMIN"
                      ? "border-accent/40 text-accent bg-accent/5"
                      : "border-line text-muted"
                  }`}
                >
                  {m.role}
                </span>
              </div>
              {m.project.description && (
                <p className="text-sm text-muted line-clamp-2 mb-4">{m.project.description}</p>
              )}
              <div className="flex items-center gap-4 text-xs text-muted pt-3 border-t border-line">
                <span>
                  {m.project._count.tasks} task{m.project._count.tasks === 1 ? "" : "s"}
                </span>
                <span>
                  {m.project._count.members} member{m.project._count.members === 1 ? "" : "s"}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
