import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { TaskStatus } from "@prisma/client";
import { StatusBadge, PriorityBadge } from "@/components/StatusBadge";

function formatDate(d: Date | string | null) {
  if (!d) return null;
  const date = new Date(d);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined,
  });
}

function isOverdue(d: Date | string | null, status: TaskStatus) {
  if (!d || status === "DONE") return false;
  return new Date(d).getTime() < Date.now();
}

export default async function DashboardPage() {
  const user = await requireUser();

  const memberships = await prisma.projectMember.findMany({
    where: { userId: user.id },
    select: { projectId: true },
  });
  const projectIds = memberships.map((m) => m.projectId);
  const now = new Date();

  const [statusCounts, overdueCount, myTasks, upcoming] = await Promise.all([
    prisma.task.groupBy({
      by: ["status"],
      where: { projectId: { in: projectIds } },
      _count: { _all: true },
    }),
    prisma.task.count({
      where: {
        projectId: { in: projectIds },
        status: { not: TaskStatus.DONE },
        dueDate: { lt: now },
      },
    }),
    prisma.task.findMany({
      where: { assigneeId: user.id, status: { not: TaskStatus.DONE } },
      orderBy: [{ dueDate: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }],
      take: 8,
      include: { project: { select: { id: true, name: true } } },
    }),
    prisma.task.findMany({
      where: {
        projectId: { in: projectIds },
        status: { not: TaskStatus.DONE },
        dueDate: { gte: now, lte: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000) },
      },
      orderBy: { dueDate: "asc" },
      take: 6,
      include: {
        project: { select: { id: true, name: true } },
        assignee: { select: { id: true, name: true } },
      },
    }),
  ]);

  const counts = {
    todo: statusCounts.find((s) => s.status === "TODO")?._count._all ?? 0,
    inProgress: statusCounts.find((s) => s.status === "IN_PROGRESS")?._count._all ?? 0,
    done: statusCounts.find((s) => s.status === "DONE")?._count._all ?? 0,
    overdue: overdueCount,
    projects: projectIds.length,
  };

  return (
    <div>
      <div className="mb-10">
        <div className="text-xs uppercase tracking-[0.2em] text-muted mb-2">
          {new Date().toLocaleDateString(undefined, {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </div>
        <h1 className="serif text-5xl">
          Hello, <span className="italic">{user.name.split(" ")[0]}</span>.
        </h1>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-12">
        <StatCard label="Projects" value={counts.projects} />
        <StatCard label="To do" value={counts.todo} />
        <StatCard label="In progress" value={counts.inProgress} />
        <StatCard label="Done" value={counts.done} />
        <StatCard label="Overdue" value={counts.overdue} accent={counts.overdue > 0} />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* My tasks */}
        <section className="card p-6">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="serif text-2xl">My tasks</h2>
            <span className="text-xs text-muted">{myTasks.length} open</span>
          </div>
          {myTasks.length === 0 ? (
            <p className="text-sm text-muted py-6 text-center">
              Nothing assigned to you. Quiet day.
            </p>
          ) : (
            <ul className="divide-y divide-line -mx-6">
              {myTasks.map((t) => (
                <li key={t.id} className="px-6 py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/projects/${t.projectId}`}
                      className="font-medium text-ink hover:text-accent block truncate"
                    >
                      {t.title}
                    </Link>
                    <div className="text-xs text-muted mt-0.5 flex items-center gap-2">
                      <span>{t.project.name}</span>
                      {t.dueDate && (
                        <>
                          <span>·</span>
                          <span className={isOverdue(t.dueDate, t.status) ? "text-accent" : ""}>
                            {isOverdue(t.dueDate, t.status) ? "Overdue · " : "Due "}
                            {formatDate(t.dueDate)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <PriorityBadge priority={t.priority} />
                    <StatusBadge status={t.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Upcoming */}
        <section className="card p-6">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="serif text-2xl">Due this week</h2>
            <span className="text-xs text-muted">across all projects</span>
          </div>
          {upcoming.length === 0 ? (
            <p className="text-sm text-muted py-6 text-center">Nothing due in the next 7 days.</p>
          ) : (
            <ul className="divide-y divide-line -mx-6">
              {upcoming.map((t) => (
                <li key={t.id} className="px-6 py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/projects/${t.projectId}`}
                      className="font-medium text-ink hover:text-accent block truncate"
                    >
                      {t.title}
                    </Link>
                    <div className="text-xs text-muted mt-0.5">
                      {t.project.name}
                      {t.assignee && <> · {t.assignee.name}</>}
                    </div>
                  </div>
                  <div className="text-xs text-muted whitespace-nowrap">{formatDate(t.dueDate)}</div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {counts.projects === 0 && (
        <div className="mt-10 card p-8 text-center">
          <p className="serif text-2xl mb-2">You're not on any projects yet.</p>
          <p className="text-muted mb-4">Create one to get started.</p>
          <Link href="/projects/new" className="btn-primary">
            New project
          </Link>
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: number;
  accent?: boolean;
}) {
  return (
    <div className={`card p-4 ${accent ? "border-accent/40 bg-accent/5" : ""}`}>
      <div className="text-xs uppercase tracking-wider text-muted">{label}</div>
      <div
        className={`serif text-4xl mt-1 ${accent && value > 0 ? "text-accent" : "text-ink"}`}
      >
        {value}
      </div>
    </div>
  );
}
