import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getTaskWithPermission } from "@/lib/rbac";
import { updateTaskSchema } from "@/lib/validations";
import { ApiError, handle, json } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  const { task } = await getTaskWithPermission(id, user.id, "read");

  const full = await prisma.task.findUniqueOrThrow({
    where: { id: task.id },
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      createdBy: { select: { id: true, name: true, email: true } },
      project: { select: { id: true, name: true } },
    },
  });
  return json({ task: full });
});

export const PATCH = handle(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  const { task } = await getTaskWithPermission(id, user.id, "write");

  const body = await req.json();
  const data = updateTaskSchema.parse(body);

  if (data.assigneeId) {
    const m = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: { projectId: task.projectId, userId: data.assigneeId },
      },
    });
    if (!m) throw new ApiError(400, "Assignee must be a member of this project");
  }

  const updated = await prisma.task.update({
    where: { id },
    data: {
      ...(data.title !== undefined && { title: data.title }),
      ...(data.description !== undefined && { description: data.description || null }),
      ...(data.status !== undefined && { status: data.status }),
      ...(data.priority !== undefined && { priority: data.priority }),
      ...(data.dueDate !== undefined && {
        dueDate: data.dueDate ? new Date(data.dueDate) : null,
      }),
      ...(data.assigneeId !== undefined && {
        assigneeId: data.assigneeId || null,
      }),
    },
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      createdBy: { select: { id: true, name: true, email: true } },
    },
  });
  return json({ task: updated });
});

export const DELETE = handle(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  await getTaskWithPermission(id, user.id, "write");
  await prisma.task.delete({ where: { id } });
  return json({ ok: true });
});
