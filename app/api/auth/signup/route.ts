import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword, signSession, setSessionCookie } from "@/lib/auth";
import { signupSchema } from "@/lib/validations";
import { ApiError, handle, json } from "@/lib/api";

export const POST = handle(async (req: NextRequest) => {
  const body = await req.json();
  const { email, name, password } = signupSchema.parse(body);

  const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (existing) throw new ApiError(409, "An account with that email already exists");

  const user = await prisma.user.create({
    data: {
      email: email.toLowerCase(),
      name,
      passwordHash: await hashPassword(password),
    },
    select: { id: true, email: true, name: true },
  });

  const token = await signSession({ userId: user.id });
  await setSessionCookie(token);

  return json({ user }, 201);
});
