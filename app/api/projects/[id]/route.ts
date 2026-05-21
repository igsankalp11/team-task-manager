import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requireProjectMembership, requireProjectAdmin } from "@/lib/rbac";
import { updateProjectSchema } from "@/lib/validations";
import { handle, json } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  const membership = await requireProjectMembership(id, user.id);

  const project = await prisma.project.findUniqueOrThrow({
    where: { id },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      members: {
        include: { user: { select: { id: true, name: true, email: true } } },
        orderBy: { joinedAt: "asc" },
      },
      tasks: {
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
        include: {
          assignee: { select: { id: true, name: true, email: true } },
          createdBy: { select: { id: true, name: true, email: true } },
        },
      },
    },
  });

  return json({ project, myRole: membership.role });
});

export const PATCH = handle(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  await requireProjectAdmin(id, user.id);

  const body = await req.json();
  const data = updateProjectSchema.parse(body);

  const project = await prisma.project.update({
    where: { id },
    data: {
      ...(data.name !== undefined && { name: data.name }),
      ...(data.description !== undefined && {
        description: data.description || null,
      }),
    },
  });
  return json({ project });
});

export const DELETE = handle(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  const membership = await requireProjectAdmin(id, user.id);
  if (membership.project.ownerId !== user.id) {
    return json({ error: "Only the project owner can delete the project" }, 403);
  }

  await prisma.project.delete({ where: { id } });
  return json({ ok: true });
});
