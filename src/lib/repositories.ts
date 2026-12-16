import "server-only";

import { createHash } from "node:crypto";
import { ObjectId, type WithId } from "mongodb";

import {
  getDb,
  getEmployeeCollection,
  getTaskCollection,
  getUserCollection,
} from "@/lib/db";

import type {
  EmployeeDocument,
  EmployeeResponse,
  TaskDocument,
  TaskResponse,
  TaskStatus,
  UserDocument,
  RefreshTokenDocument,
} from "@/lib/types";

// ----- Employee -----
function toText(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim()
    ? value
    : fallback;
}

function toDate(value: unknown): string | null {
  if (value instanceof Date) {
    return value.toISOString();
  }

  if (typeof value === "string" && !Number.isNaN(Date.parse(value))) {
    return new Date(value).toISOString();
  }

  return null;
}

function serializeEmployee(
  document: WithId<EmployeeDocument>
): EmployeeResponse {
  return {
    id: document._id.toString(),
    name: toText(document.name, "Unnamed employee"),
    email: toText(document.email, "Not provided"),
    department: toText(document.department, "Not assigned"),
    designation: toText(document.designation, "Not specified"),
    status: document.status === "inactive" ? "inactive" : "active",
    createdAt: toDate(document.createdAt),
  };
}

async function empCollection() {
  const db = await getDb();
  return getEmployeeCollection(db);
}

export async function findAllEmployees(): Promise<EmployeeResponse[]> {
  const collection = await empCollection();

  const documents = await collection
    .find({})
    .sort({ createdAt: -1 })
    .toArray();

  return documents.map(serializeEmployee);
}

export async function insertEmployee(
  employee: EmployeeDocument
): Promise<EmployeeResponse> {
  const collection = await empCollection();

  const result = await collection.insertOne(employee);

  return serializeEmployee({
    ...employee,
    _id: result.insertedId,
  });
}

export async function updateEmployeeById(
  id: string,
  data: Partial<EmployeeDocument>
): Promise<EmployeeResponse | null> {
  if (!/^[a-f\d]{24}$/i.test(id)) return null;

  const collection = await empCollection();
  const objectId = ObjectId.createFromHexString(id);

  const result = await collection.updateOne(
    { _id: objectId },
    { $set: data }
  );

  if (!result.matchedCount) return null;

  const updated = await collection.findOne({ _id: objectId });

  return updated ? serializeEmployee(updated) : null;
}

export async function deleteEmployeeById(
  id: string
): Promise<boolean> {
  if (!/^[a-f\d]{24}$/i.test(id)) return false;

  const collection = await empCollection();

  const result = await collection.deleteOne({
    _id: ObjectId.createFromHexString(id),
  });

  return result.deletedCount === 1;
}

export async function findActiveEmployeeForTask(id: string) {
  if (!/^[a-f\d]{24}$/i.test(id)) return null;

  const collection = await empCollection();

  const employee = await collection.findOne({
    _id: ObjectId.createFromHexString(id),
    status: "active",
  });

  if (!employee) return null;

  return {
    id: employee._id.toString(),
    name: employee.name ?? "Unnamed Employee",
  };
}

// ----- Task -----
function serializeTask(task: WithId<TaskDocument>): TaskResponse {
  return {
    id: task._id.toString(),
    title: task.title,
    description: task.description,
    employeeId: task.employeeId.toString(),
    employeeName: task.employeeName,
    priority: task.priority,
    status: task.status,
    dueDate: task.dueDate?.toISOString().slice(0, 10) ?? null,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}

async function taskCollection() {
  return getTaskCollection(await getDb());
}

export async function findAllTasks() {
  const collection = await taskCollection();

  const tasks = await collection
    .find({})
    .sort({ createdAt: -1 })
    .limit(100)
    .toArray();

  return tasks.map(serializeTask);
}

export async function insertTask(task: TaskDocument) {
  const collection = await taskCollection();
  const result = await collection.insertOne(task);

  return serializeTask({
    ...task,
    _id: result.insertedId,
  });
}

export async function changeTaskStatus(id: string, status: TaskStatus) {
  if (!/^[a-f\d]{24}$/i.test(id)) return null;

  const collection = await taskCollection();
  const _id = ObjectId.createFromHexString(id);

  await collection.updateOne(
    { _id },
    { $set: { status, updatedAt: new Date() } }
  );

  const task = await collection.findOne({ _id });

  return task ? serializeTask(task) : null;
}

export async function updateTaskById(
  id: string,
  data: Partial<TaskDocument>
) {
  if (!/^[a-f\d]{24}$/i.test(id)) return null;

  const collection = await taskCollection();
  const _id = ObjectId.createFromHexString(id);

  const result = await collection.updateOne({ _id }, { $set: data });

  if (!result.matchedCount) return null;

  const task = await collection.findOne({ _id });

  return task ? serializeTask(task) : null;
}

export async function deleteTaskById(id: string) {
  if (!/^[a-f\d]{24}$/i.test(id)) return false;

  const collection = await taskCollection();

  const result = await collection.deleteOne({
    _id: ObjectId.createFromHexString(id),
  });

  return result.deletedCount === 1;
}

export async function findTasksByEmployeeId(employeeId: string) {
  if (!/^[a-f\d]{24}$/i.test(employeeId)) {
    return [];
  }

  const collection = await taskCollection();

  const tasks = await collection
    .find({ employeeId: new ObjectId(employeeId) })
    .sort({ createdAt: -1 })
    .limit(100)
    .toArray();

  return tasks.map(serializeTask);
}

export async function updateEmployeeTaskStatus(
  id: string,
  employeeId: string,
  status: "active" | "completed"
) {
  if (
    !/^[a-f\d]{24}$/i.test(id) ||
    !/^[a-f\d]{24}$/i.test(employeeId)
  )
    return false;

  const collection = await taskCollection();

  const result = await collection.updateOne(
    {
      _id: new ObjectId(id),
      employeeId: new ObjectId(employeeId),
      status: status === "active" ? "pending" : "active",
    },
    {
      $set: { status, updatedAt: new Date() },
    }
  );

  return result.modifiedCount === 1;
}

// ----- User -----
async function userCollection() {
  const collection = getUserCollection(await getDb());

  await collection.createIndex(
    { email: 1 },
    { unique: true, name: "user_email_unique" }
  );

  return collection;
}

export async function findUserByEmail(
  email: string
): Promise<WithId<UserDocument> | null> {
  const collection = await userCollection();

  return collection.findOne({
    email: email.trim().toLowerCase(),
  });
}

export async function findUserById(
  id: string
): Promise<WithId<UserDocument> | null> {
  if (!ObjectId.isValid(id)) return null;

  const collection = await userCollection();

  return collection.findOne({
    _id: new ObjectId(id),
  });
}

export async function insertUser(data: UserDocument): Promise<string> {
  const collection = await userCollection();

  const result = await collection.insertOne(data);

  return result.insertedId.toString();
}

export async function updateUserName(
  id: string,
  name: string
): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;

  const collection = await userCollection();

  const result = await collection.updateOne(
    { _id: new ObjectId(id) },
    { $set: { name, updatedAt: new Date() } }
  );

  return result.matchedCount === 1;
}

export async function updateUserPassword(
  id: string,
  passwordHash: string
): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;

  const collection = await userCollection();

  const result = await collection.updateOne(
    { _id: new ObjectId(id) },
    { $set: { passwordHash, updatedAt: new Date() } }
  );

  return result.matchedCount === 1;
}

export async function findUserByEmployeeId(employeeId: ObjectId) {
  const collection = await userCollection();

  return collection.findOne({ employeeId });
}

// ----- Refresh token -----
const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

async function collection() {
  const col = (await getDb()).collection<RefreshTokenDocument>(
    "refresh_tokens"
  );

  await col.createIndex({ tokenHash: 1 }, { unique: true });
  await col.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });

  return col;
}

export async function saveRefreshToken(
  userId: ObjectId,
  token: string,
  expiresAt: Date
) {
  const col = await collection();

  await col.insertOne({
    userId,
    tokenHash: hashToken(token),
    expiresAt,
    revokedAt: null,
    createdAt: new Date(),
  });
}

export async function consumeRefreshToken(token: string) {
  const col = await collection();
  const tokenHash = hashToken(token);
  const now = new Date();

  const existing = await col.findOne({ tokenHash });

  if (!existing) return null;

  const result = await col.updateOne(
    {
      _id: existing._id,
      revokedAt: null,
      expiresAt: { $gt: now },
    },
    { $set: { revokedAt: now } }
  );

  return result.modifiedCount === 1 ? existing.userId : null;
}

export async function revokeRefreshToken(token: string) {
  const col = await collection();

  await col.updateOne(
    { tokenHash: hashToken(token), revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
}

// ----- Employee account lookup -----
export async function findEmployeeForAccount(id: string) {
  if (!/^[a-f\d]{24}$/i.test(id)) return null;

  const collection = await getEmployeeCollection(await getDb());

  const employee = await collection.findOne(
    { _id: new ObjectId(id) },
    { projection: { name: 1, email: 1 } }
  );

  if (!employee) return null;

  return {
    id: employee._id.toString(),
    name: employee.name ?? "Unnamed Employee",
    email: employee.email,
  };
}

export async function findEmployeeByEmail(email: string) {
  const collection = await getEmployeeCollection(await getDb());

  const employee = await collection.findOne(
    { email: email.trim().toLowerCase() },
    { projection: { name: 1, email: 1 } }
  );

  if (!employee) return null;

  return {
    id: employee._id,
    name: employee.name ?? "Unnamed Employee",
    email: employee.email,
  };
}
