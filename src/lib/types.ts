import { z } from "zod";
import type { ObjectId } from "mongodb";

// ----- Employee -----
export type EmployeeStatus = "active" | "inactive";

export interface EmployeeDocument {
  name?: string;
  email?: string;
  department?: string;
  designation?: string;
  status?: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface EmployeeResponse {
  id: string;
  name: string;
  email: string;
  department: string;
  designation: string;
  status: EmployeeStatus;
  createdAt: string | null;
}

// ----- Task -----
export type TaskStatus = "pending" | "active" | "completed";
export type TaskPriority = "low" | "medium" | "high";

export interface TaskDocument {
  title: string;
  description: string;
  employeeId: ObjectId;
  employeeName: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface TaskResponse {
  id: string;
  title: string;
  description: string;
  employeeId: string;
  employeeName: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

// ----- User -----
export type UserRole = "admin" | "employee";

export interface UserDocument {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  employeeId: ObjectId | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  employeeId: string | null;
}

// ----- Refresh token -----
export interface RefreshTokenDocument {
  userId: ObjectId;
  tokenHash: string;
  expiresAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
}

// ----- Zod schemas (merged from schemas.ts) -----
// ----- Employee -----
export const createEmployeeSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  department: z.string().trim().min(2).max(60),
  designation: z.string().trim().min(2).max(80),
});

export const updateEmployeeSchema = createEmployeeSchema
  .partial()
  .extend({
    status: z.enum(["active", "inactive"]).optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field is required"
  );

// ----- Task -----
export const createTaskSchema = z.object({
  title: z.string().trim().min(3).max(100),
  description: z.string().trim().max(1000).default(""),
  employeeId: z.string().regex(/^[a-f\d]{24}$/i),
  priority: z.enum(["low", "medium", "high"]),
  dueDate: z.iso.date().nullable().optional(),
});

export const updateTaskStatusSchema = z.object({
  status: z.enum(["pending", "active", "completed"]),
});

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(3).max(100).optional(),
    description: z.string().trim().max(1000).optional(),
    employeeId: z.string().regex(/^[a-f\d]{24}$/i).optional(),
    priority: z.enum(["low", "medium", "high"]).optional(),
    dueDate: z.iso.date().nullable().optional(),
  })
  .refine(
    (data) => Object.values(data).some((value) => value !== undefined),
    "At least one field is required"
  );

// ----- Auth -----
export const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  // Login accepts shorter demo passwords; creation still min 8.
  password: z.string().min(4).max(72),
});

export const createEmployeeAccountSchema = z.object({
  password: z.string().min(8).max(72),
});

export const signupSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email().max(254),
    password: z.string().min(8).max(72),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });
