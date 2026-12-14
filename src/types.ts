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
