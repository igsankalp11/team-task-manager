import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { createProjectSchema } from "@/lib/validations";
import { handle, json } from "@/lib/api";
import { Role } from "@prisma/client";

export const GET = handle(async () => {
  const user = await requireUser();

  const memberships = await prisma.projectMember.findMany({
    where: { userId: user.id },
    orderBy: { joinedAt: "desc" },
    include: {
      project: {
        include: {
          _count: { select: { tasks: true, members: true } },
        },
      },
    },
  });

  const projects = memberships.map((m) => ({
    id: m.project.id,
    name: m.project.name,
    description: m.project.description,
    createdAt: m.project.createdAt,
    role: m.role,
    taskCount: m.project._count.tasks,
    memberCount: m.project._count.members,
  }));

  return json({ projects });
});

export const POST = handle(async (req: NextRequest) => {
  const user = await requireUser();
  const body = await req.json();
  const { name, description } = createProjectSchema.parse(body);

  const project = await prisma.project.create({
    data: {
      name,
      description: description || null,
      ownerId: user.id,
      members: { create: { userId: user.id, role: Role.ADMIN } },
    },
  });

  return json({ project }, 201);
});
