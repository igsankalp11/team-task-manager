import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { verifyPassword, signSession, setSessionCookie } from "@/lib/auth";
import { loginSchema } from "@/lib/validations";
import { ApiError, handle, json } from "@/lib/api";

export const POST = handle(async (req: NextRequest) => {
  const body = await req.json();
  const { email, password } = loginSchema.parse(body);

  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  // Same error for "no user" and "wrong password" so we don't leak account existence
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    throw new ApiError(401, "Invalid email or password");
  }

  const token = await signSession({ userId: user.id });
  await setSessionCookie(token);

  return json({ user: { id: user.id, email: user.email, name: user.name } });
});
