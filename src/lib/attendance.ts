import "server-only";

import {
  ObjectId,
  type Collection,
  type Document,
  type WithId,
} from "mongodb";

import { getDb, isDuplicateKeyError } from "@/lib/db";

const TIME_ZONE = "Asia/Kolkata";

type AttendanceStatus =
  | "not_checked_in"
  | "checked_in"
  | "checked_out";

interface AttendanceDocument extends Document {
  employeeId: ObjectId;
  date: string;
  checkInAt: Date;
  checkOutAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

interface EmployeeAttendanceDocument extends Document {
  name?: string;
  department?: string;
}

export interface EmployeeAttendanceView {
  date: string;
  status: AttendanceStatus;
  checkInAt: string | null;
  checkOutAt: string | null;
}

export interface AttendanceReportRow {
  employeeName: string;
  department: string;
  status: AttendanceStatus;
  checkInAt: string | null;
  checkOutAt: string | null;
}

export class AttendanceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = "AttendanceError";
    this.statusCode = statusCode;
  }
}

// Today's date based on India timezone.
export function getAttendanceDateKey(
  value: Date = new Date()
): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(value);

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  if (!year || !month || !day) {
    throw new Error("Unable to calculate attendance date");
  }

  return `${year}-${month}-${day}`;
}

export function isValidAttendanceDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const parsed = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

// MongoDB attendance collection and indexes.
let attendanceIndexesPromise: Promise<void> | undefined;

async function getAttendanceCollection(): Promise<
  Collection<AttendanceDocument>
> {
  const db = await getDb();

  const collection =
    db.collection<AttendanceDocument>("attendance");

  attendanceIndexesPromise ??= Promise.all([
    collection.createIndex(
      { employeeId: 1, date: 1 },
      {
        unique: true,
        name: "attendance_employee_date_unique",
      }
    ),

    collection.createIndex(
      { date: 1 },
      {
        name: "attendance_date_index",
      }
    ),
  ]).then(() => undefined);

  try {
    await attendanceIndexesPromise;
  } catch (error) {
    attendanceIndexesPromise = undefined;
    throw error;
  }

  return collection;
}

function getEmployeeObjectId(employeeId: string): ObjectId {
  if (!/^[a-f\d]{24}$/i.test(employeeId)) {
    throw new AttendanceError("Invalid employee ID", 400);
  }

  return new ObjectId(employeeId);
}

function serializeAttendance(
  document: WithId<AttendanceDocument>
): EmployeeAttendanceView {
  return {
    date: document.date,

    status: document.checkOutAt
      ? "checked_out"
      : "checked_in",

    checkInAt: document.checkInAt.toISOString(),

    checkOutAt: document.checkOutAt
      ? document.checkOutAt.toISOString()
      : null,
  };
}

// Get employee's attendance for today.
export async function getEmployeeAttendance(
  employeeId: string
): Promise<EmployeeAttendanceView | null> {
  const objectId = getEmployeeObjectId(employeeId);
  const date = getAttendanceDateKey();

  const collection = await getAttendanceCollection();

  const attendance = await collection.findOne({
    employeeId: objectId,
    date,
  });

  return attendance
    ? serializeAttendance(attendance)
    : null;
}

// Employee Check In.
export async function checkInEmployee(
  employeeId: string
): Promise<EmployeeAttendanceView> {
  const objectId = getEmployeeObjectId(employeeId);
  const date = getAttendanceDateKey();
  const now = new Date();

  const collection = await getAttendanceCollection();

  const document: AttendanceDocument = {
    employeeId: objectId,
    date,
    checkInAt: now,
    checkOutAt: null,
    createdAt: now,
    updatedAt: now,
  };

  try {
    const result = await collection.insertOne(document);

    return serializeAttendance({
      ...document,
      _id: result.insertedId,
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new AttendanceError(
        "You have already checked in today",
        409
      );
    }

    throw error;
  }
}

// Employee Check Out.
export async function checkOutEmployee(
  employeeId: string
): Promise<EmployeeAttendanceView> {
  const objectId = getEmployeeObjectId(employeeId);
  const date = getAttendanceDateKey();

  const collection = await getAttendanceCollection();

  const existing = await collection.findOne({
    employeeId: objectId,
    date,
  });

  if (!existing) {
    throw new AttendanceError(
      "Please check in before checking out",
      409
    );
  }

  if (existing.checkOutAt) {
    throw new AttendanceError(
      "You have already checked out today",
      409
    );
  }

  const now = new Date();

  const result = await collection.updateOne(
    {
      employeeId: objectId,
      date,
      checkOutAt: null,
    },
    {
      $set: {
        checkOutAt: now,
        updatedAt: now,
      },
    }
  );

  if (result.modifiedCount !== 1) {
    throw new AttendanceError(
      "You have already checked out today",
      409
    );
  }

  const updated = await collection.findOne({
    employeeId: objectId,
    date,
  });

  if (!updated) {
    throw new Error("Attendance record not found after checkout");
  }

  return serializeAttendance(updated);
}

// Admin date-wise attendance report.
export async function getAttendanceReport(
  date: string
): Promise<AttendanceReportRow[]> {
  if (!isValidAttendanceDate(date)) {
    throw new AttendanceError("Invalid attendance date", 400);
  }

  const db = await getDb();
  const collection = await getAttendanceCollection();

  const employeeCollection =
    db.collection<EmployeeAttendanceDocument>("employees");

  const [employees, attendanceRecords] = await Promise.all([
    employeeCollection
      .find({})
      .sort({ name: 1 })
      .toArray(),

    collection.find({ date }).toArray(),
  ]);

  const attendanceMap = new Map(
    attendanceRecords.map((record) => [
      record.employeeId.toString(),
      record,
    ])
  );

  return employees.map((employee) => {
    const record = attendanceMap.get(employee._id.toString());

    return {
      employeeName: employee.name?.trim() || "Unnamed employee",

      department: employee.department?.trim() || "Not assigned",

      status: !record
        ? "not_checked_in"
        : record.checkOutAt
          ? "checked_out"
          : "checked_in",

      checkInAt: record
        ? record.checkInAt.toISOString()
        : null,

      checkOutAt: record?.checkOutAt
        ? record.checkOutAt.toISOString()
        : null,
    };
  });
}
