import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { handle, json } from "@/lib/api";
import { TaskStatus } from "@prisma/client";

export const GET = handle(async () => {
  const user = await requireUser();

  // Projects I'm a member of (used to scope task aggregates)
  const memberships = await prisma.projectMember.findMany({
    where: { userId: user.id },
    select: { projectId: true },
  });
  const projectIds = memberships.map((m) => m.projectId);

  const now = new Date();

  const [
    myTasks,
    statusCounts,
    overdueCount,
    upcomingTasks,
    projectCount,
    recentlyUpdated,
  ] = await Promise.all([
    // Tasks assigned to me
    prisma.task.findMany({
      where: { assigneeId: user.id, status: { not: TaskStatus.DONE } },
      orderBy: [{ dueDate: { sort: "asc", nulls: "last" } }, { createdAt: "desc" }],
      take: 8,
      include: {
        project: { select: { id: true, name: true } },
      },
    }),
    // Status breakdown across all my projects
    prisma.task.groupBy({
      by: ["status"],
      where: { projectId: { in: projectIds } },
      _count: { _all: true },
    }),
    // Overdue across my projects (anything past due and not DONE)
    prisma.task.count({
      where: {
        projectId: { in: projectIds },
        status: { not: TaskStatus.DONE },
        dueDate: { lt: now },
      },
    }),
    // Upcoming (next 7 days) across my projects
    prisma.task.findMany({
      where: {
        projectId: { in: projectIds },
        status: { not: TaskStatus.DONE },
        dueDate: {
          gte: now,
          lte: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
        },
      },
      orderBy: { dueDate: "asc" },
      take: 6,
      include: {
        project: { select: { id: true, name: true } },
        assignee: { select: { id: true, name: true } },
      },
    }),
    prisma.projectMember.count({ where: { userId: user.id } }),
    prisma.task.findMany({
      where: { projectId: { in: projectIds } },
      orderBy: { updatedAt: "desc" },
      take: 5,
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
    projects: projectCount,
  };

  return json({ counts, myTasks, upcomingTasks, recentlyUpdated });
});
