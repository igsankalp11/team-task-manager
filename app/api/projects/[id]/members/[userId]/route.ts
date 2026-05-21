import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requireProjectAdmin } from "@/lib/rbac";
import { updateMemberSchema } from "@/lib/validations";
import { ApiError, handle, json } from "@/lib/api";
import { Role } from "@prisma/client";

type Ctx = { params: Promise<{ id: string; userId: string }> };

/** Refuses to remove the last ADMIN of a project (would orphan it). */
async function assertNotLastAdmin(projectId: string, userId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { ownerId: true },
  });
  if (project?.ownerId === userId) {
    throw new ApiError(400, "The project owner cannot be removed or demoted");
  }
  const admins = await prisma.projectMember.count({
    where: { projectId, role: Role.ADMIN },
  });
  const target = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId } },
  });
  if (target?.role === Role.ADMIN && admins <= 1) {
    throw new ApiError(400, "Can't remove the last admin — promote someone else first");
  }
}

export const PATCH = handle(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireUser();
  const { id, userId } = await params;
  await requireProjectAdmin(id, user.id);

  const body = await req.json();
  const { role } = updateMemberSchema.parse(body);

  if (role === Role.MEMBER) await assertNotLastAdmin(id, userId);

  const member = await prisma.projectMember.update({
    where: { projectId_userId: { projectId: id, userId } },
    data: { role },
    include: { user: { select: { id: true, name: true, email: true } } },
  });
  return json({ member });
});

export const DELETE = handle(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireUser();
  const { id, userId } = await params;
  await requireProjectAdmin(id, user.id);

  await assertNotLastAdmin(id, userId);

  await prisma.projectMember.delete({
    where: { projectId_userId: { projectId: id, userId } },
  });
  return json({ ok: true });
});
