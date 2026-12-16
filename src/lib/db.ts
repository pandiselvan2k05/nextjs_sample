import "server-only";

import { MongoClient, type Collection, type Db } from "mongodb";

import type {
  EmployeeDocument,
  TaskDocument,
  UserDocument,
} from "@/lib/types";

// ----- Connection -----
const options = {
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 5000,
};

const globalForMongo = globalThis as typeof globalThis & {
  mongoClientPromise?: Promise<MongoClient>;
};

let productionClientPromise: Promise<MongoClient> | undefined;

function getClientPromise(): Promise<MongoClient> {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI is missing in .env.local");
  }

  if (process.env.NODE_ENV !== "production") {
    globalForMongo.mongoClientPromise ??=
      new MongoClient(uri, options).connect();

    return globalForMongo.mongoClientPromise;
  }

  productionClientPromise ??=
    new MongoClient(uri, options).connect();

  return productionClientPromise;
}

export async function getDb(): Promise<Db> {
  const dbName = process.env.MONGODB_DB;

  if (!dbName) {
    throw new Error("MONGODB_DB is missing in .env.local");
  }

  const client = await getClientPromise();

  return client.db(dbName);
}

export function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

// ----- Collections -----
let employeeIndexPromise: Promise<string> | undefined;

export async function getEmployeeCollection(
  db: Db
): Promise<Collection<EmployeeDocument>> {
  const collection = db.collection<EmployeeDocument>("employees");

  employeeIndexPromise ??= collection.createIndex(
    { email: 1 },
    {
      unique: true,
      sparse: true,
      name: "employee_email_unique",
    }
  );

  try {
    await employeeIndexPromise;
  } catch (error) {
    employeeIndexPromise = undefined;
    throw error;
  }

  return collection;
}

export async function getTaskCollection(
  db: Db
): Promise<Collection<TaskDocument>> {
  const collection = db.collection<TaskDocument>("tasks");

  await Promise.all([
    collection.createIndex({ employeeId: 1, createdAt: -1 }),
    collection.createIndex({ status: 1 }),
  ]);

  return collection;
}

export function getUserCollection(
  db: Db
): Collection<UserDocument> {
  return db.collection<UserDocument>("users");
}
