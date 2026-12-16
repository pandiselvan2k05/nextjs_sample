import "server-only";

import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";

import {
  createEmployeeSchema,
  updateEmployeeSchema,
  createTaskSchema,
  updateTaskSchema,
  updateTaskStatusSchema,
} from "@/lib/types";
import { getDb, getEmployeeCollection } from "@/lib/db";
import {
  findAllEmployees,
  insertEmployee,
  updateEmployeeById,
  deleteEmployeeById,
  findActiveEmployeeForTask,
  findAllTasks,
  insertTask,
  changeTaskStatus,
  updateTaskById,
  deleteTaskById,
  findUserByEmail,
  findUserByEmployeeId,
  insertUser,
  findEmployeeForAccount,
} from "@/lib/repositories";

import type { TaskDocument, UserDocument } from "@/lib/types";

// ----- Employee -----
export async function listEmployees() {
  return findAllEmployees();
}

export async function createEmployee(input: unknown) {
  const data = createEmployeeSchema.parse(input);

  const now = new Date();

  return insertEmployee({
    ...data,
    status: "active",
    createdAt: now,
    updatedAt: now,
  });
}

export async function updateEmployee(
  id: string,
  input: unknown
) {
  const data = updateEmployeeSchema.parse(input);

  return updateEmployeeById(id, {
    ...data,
    updatedAt: new Date(),
  });
}

export async function removeEmployee(id: string) {
  return deleteEmployeeById(id);
}

// ----- Task -----
export async function listTasks() {
  return findAllTasks();
}

export async function createTask(input: unknown) {
  const data = createTaskSchema.parse(input);

  const employee = await findActiveEmployeeForTask(data.employeeId);

  if (!employee) {
    throw new Error("EMPLOYEE_NOT_FOUND");
  }

  const now = new Date();

  return insertTask({
    title: data.title,
    description: data.description,
    employeeId: new ObjectId(employee.id),
    employeeName: employee.name,
    priority: data.priority,
    status: "pending",
    dueDate: data.dueDate
      ? new Date(`${data.dueDate}T00:00:00.000Z`)
      : null,
    createdAt: now,
    updatedAt: now,
  });
}

export async function updateTaskStatus(id: string, input: unknown) {
  const { status } = updateTaskStatusSchema.parse(input);

  return changeTaskStatus(id, status);
}

export async function updateTask(id: string, input: unknown) {
  const data = updateTaskSchema.parse(input);

  const changes: Partial<TaskDocument> = {
    updatedAt: new Date(),
  };

  if (data.title !== undefined) changes.title = data.title;
  if (data.description !== undefined) {
    changes.description = data.description;
  }
  if (data.priority !== undefined) changes.priority = data.priority;

  if (data.dueDate !== undefined) {
    changes.dueDate = data.dueDate
      ? new Date(`${data.dueDate}T00:00:00.000Z`)
      : null;
  }

  if (data.employeeId) {
    const employee = await findActiveEmployeeForTask(data.employeeId);

    if (!employee) {
      throw new Error("EMPLOYEE_NOT_FOUND");
    }

    changes.employeeId = new ObjectId(employee.id);
    changes.employeeName = employee.name;
  }

  return updateTaskById(id, changes);
}

export async function removeTask(id: string) {
  return deleteTaskById(id);
}

// ----- Dashboard -----
export async function getAdminDashboardData() {
  const db = await getDb();

  const employees = await getEmployeeCollection(db);
  const tasks = db.collection("tasks");

  const [
    totalEmployees,
    activeEmployees,
    pendingTasks,
    activeTasks,
    completedTasks,
    recentDocuments,
  ] = await Promise.all([
    employees.countDocuments(),
    employees.countDocuments({ status: "active" }),
    tasks.countDocuments({ status: "pending" }),
    tasks.countDocuments({ status: "active" }),
    tasks.countDocuments({ status: "completed" }),

    employees
      .find({})
      .sort({ createdAt: -1 })
      .limit(5)
      .toArray(),
  ]);

  const recentEmployees = recentDocuments.map((employee) => ({
    id: employee._id.toString(),
    name: employee.name ?? "Unnamed",
    email: employee.email ?? "Not provided",
    department: employee.department ?? "Not assigned",
    designation: employee.designation ?? "Not specified",
    status: employee.status ?? "active",
  }));

  return {
    totalEmployees,
    activeEmployees,
    pendingTasks,
    activeTasks,
    completedTasks,
    recentEmployees,
  };
}

// ----- Employee account -----
export class EmployeeAccountError extends Error {
  constructor(
    message: string,
    public statusCode: number
  ) {
    super(message);
    this.name = "EmployeeAccountError";
  }
}

export async function createEmployeeAccount(
  employeeId: string,
  password: string
) {
  const employee = await findEmployeeForAccount(employeeId);

  if (!employee) {
    throw new EmployeeAccountError("Employee not found", 404);
  }

  const email = employee.email?.trim().toLowerCase();

  if (!email) {
    throw new EmployeeAccountError(
      "Employee email is required before creating login",
      422
    );
  }

  const objectId = new ObjectId(employee.id);

  if (await findUserByEmployeeId(objectId)) {
    throw new EmployeeAccountError(
      "This employee already has a login account",
      409
    );
  }

  if (await findUserByEmail(email)) {
    throw new EmployeeAccountError(
      "This email already belongs to another account",
      409
    );
  }

  const now = new Date();

  const userData: UserDocument = {
    name: employee.name,
    email,
    passwordHash: await bcrypt.hash(password, 12),
    role: "employee",
    employeeId: objectId,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };

  const userId = await insertUser(userData);

  return {
    id: userId,
    name: employee.name,
    email,
    role: "employee" as const,
  };
}
