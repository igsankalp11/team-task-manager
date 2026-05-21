import { PrismaClient, Role, TaskStatus, TaskPriority } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding…");

  const passwordHash = await bcrypt.hash("password123", 10);

  // Wipe in dependency order so re-running seed is safe
  await prisma.task.deleteMany();
  await prisma.projectMember.deleteMany();
  await prisma.project.deleteMany();
  await prisma.user.deleteMany();

  const alice = await prisma.user.create({
    data: { email: "alice@demo.com", name: "Alice Admin", passwordHash },
  });
  const bob = await prisma.user.create({
    data: { email: "bob@demo.com", name: "Bob Member", passwordHash },
  });
  const carol = await prisma.user.create({
    data: { email: "carol@demo.com", name: "Carol Member", passwordHash },
  });

  const project = await prisma.project.create({
    data: {
      name: "Website Redesign",
      description: "Q3 marketing site refresh — new brand, new copy, new code.",
      ownerId: alice.id,
      members: {
        create: [
          { userId: alice.id, role: Role.ADMIN },
          { userId: bob.id, role: Role.MEMBER },
          { userId: carol.id, role: Role.MEMBER },
        ],
      },
    },
  });

  await prisma.task.createMany({
    data: [
      {
        title: "Finalise brand colours",
        description: "Lock the palette and update the design tokens file.",
        status: TaskStatus.DONE,
        priority: TaskPriority.HIGH,
        projectId: project.id,
        assigneeId: alice.id,
        createdById: alice.id,
      },
      {
        title: "Write homepage hero copy",
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.HIGH,
        projectId: project.id,
        assigneeId: bob.id,
        createdById: alice.id,
        dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 3),
      },
      {
        title: "Migrate blog posts",
        status: TaskStatus.TODO,
        priority: TaskPriority.MEDIUM,
        projectId: project.id,
        assigneeId: carol.id,
        createdById: alice.id,
        dueDate: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2), // overdue
      },
      {
        title: "Set up analytics",
        status: TaskStatus.TODO,
        priority: TaskPriority.LOW,
        projectId: project.id,
        createdById: alice.id,
      },
    ],
  });

  console.log("✅ Seed done.");
  console.log("   Login as:  alice@demo.com / password123   (admin)");
  console.log("              bob@demo.com   / password123   (member)");
  console.log("              carol@demo.com / password123   (member)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
