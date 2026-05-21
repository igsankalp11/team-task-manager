import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requireProjectMembership } from "@/lib/rbac";
import { createTaskSchema } from "@/lib/validations";
import { ApiError, handle, json } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  await requireProjectMembership(id, user.id);

  const tasks = await prisma.task.findMany({
    where: { projectId: id },
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      createdBy: { select: { id: true, name: true, email: true } },
    },
  });
  return json({ tasks });
});

export const POST = handle(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  await requireProjectMembership(id, user.id);

  const body = await req.json();
  const data = createTaskSchema.parse(body);

  if (data.assigneeId) {
    const m = await prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId: id, userId: data.assigneeId } },
    });
    if (!m) throw new ApiError(400, "Assignee must be a member of this project");
  }

  const task = await prisma.task.create({
    data: {
      title: data.title,
      description: data.description || null,
      status: data.status,
      priority: data.priority,
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
      projectId: id,
      assigneeId: data.assigneeId || null,
      createdById: user.id,
    },
    include: {
      assignee: { select: { id: true, name: true, email: true } },
      createdBy: { select: { id: true, name: true, email: true } },
    },
  });

  return json({ task }, 201);
});
