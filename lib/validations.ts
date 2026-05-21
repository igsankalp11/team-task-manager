import { z } from "zod";

export const signupSchema = z.object({
  email: z.string().email("Invalid email").max(120),
  name: z.string().trim().min(1, "Name is required").max(80),
  password: z.string().min(8, "Password must be at least 8 characters").max(100),
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(1, "Password is required"),
});

export const createProjectSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
});

export const updateProjectSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
});

export const addMemberSchema = z.object({
  email: z.string().email("Invalid email"),
  role: z.enum(["ADMIN", "MEMBER"]).default("MEMBER"),
});

export const updateMemberSchema = z.object({
  role: z.enum(["ADMIN", "MEMBER"]),
});

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(160),
  description: z.string().trim().max(4000).optional().or(z.literal("")),
  status: z.enum(["TODO", "IN_PROGRESS", "DONE"]).default("TODO"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).default("MEDIUM"),
  dueDate: z
    .string()
    .datetime()
    .optional()
    .or(z.literal(""))
    .nullable(),
  assigneeId: z.string().cuid().optional().or(z.literal("")).nullable(),
});

export const updateTaskSchema = createTaskSchema.partial();
