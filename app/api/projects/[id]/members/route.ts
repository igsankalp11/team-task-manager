import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { requireProjectMembership, requireProjectAdmin } from "@/lib/rbac";
import { addMemberSchema } from "@/lib/validations";
import { ApiError, handle, json } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (_req: NextRequest, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  await requireProjectMembership(id, user.id);

  const members = await prisma.projectMember.findMany({
    where: { projectId: id },
    orderBy: { joinedAt: "asc" },
    include: { user: { select: { id: true, name: true, email: true } } },
  });
  return json({ members });
});

export const POST = handle(async (req: NextRequest, { params }: Ctx) => {
  const user = await requireUser();
  const { id } = await params;
  await requireProjectAdmin(id, user.id);

  const body = await req.json();
  const { email, role } = addMemberSchema.parse(body);

  const target = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    select: { id: true, name: true, email: true },
  });
  if (!target) throw new ApiError(404, "No user found with that email");

  const existing = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId: id, userId: target.id } },
  });
  if (existing) throw new ApiError(409, "That user is already a member of this project");

  const member = await prisma.projectMember.create({
    data: { projectId: id, userId: target.id, role },
    include: { user: { select: { id: true, name: true, email: true } } },
  });

  return json({ member }, 201);
});
