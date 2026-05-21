import { Role } from "@prisma/client";
import { prisma } from "./db";
import { ApiError } from "./api";

/**
 * Returns the user's membership on a project, or throws 403/404.
 * Use this in every project/task route — it's the single chokepoint for RBAC.
 */
export async function requireProjectMembership(projectId: string, userId: string) {
  const membership = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId } },
    include: { project: { select: { id: true, name: true, ownerId: true } } },
  });
  if (!membership) {
    // 404 (not 403) so we don't leak existence of projects to non-members
    throw new ApiError(404, "Project not found");
  }
  return membership;
}

export async function requireProjectAdmin(projectId: string, userId: string) {
  const membership = await requireProjectMembership(projectId, userId);
  if (membership.role !== Role.ADMIN) {
    throw new ApiError(403, "Admin role required");
  }
  return membership;
}

/**
 * Task-level permission. Returns the task or throws.
 *  - Any project member can read.
 *  - For mutation: project ADMIN, task creator, or task assignee may modify.
 *    (Members not connected to the task cannot mutate someone else's task.)
 */
export async function getTaskWithPermission(
  taskId: string,
  userId: string,
  action: "read" | "write"
) {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: {
      project: {
        include: {
          members: { where: { userId } },
        },
      },
    },
  });
  if (!task) throw new ApiError(404, "Task not found");

  const membership = task.project.members[0];
  if (!membership) throw new ApiError(404, "Task not found");

  if (action === "read") return { task, membership };

  const canWrite =
    membership.role === Role.ADMIN ||
    task.createdById === userId ||
    task.assigneeId === userId;

  if (!canWrite) throw new ApiError(403, "You don't have permission to modify this task");

  return { task, membership };
}
