import { connection, NextResponse } from "next/server";
import bcrypt from "bcryptjs";

import { signupSchema } from "@/schemas";
import { findEmployeeByEmail } from "@/repositories";
import {
  findUserByEmail,
  findUserByEmployeeId,
  insertUser,
} from "@/repositories";
import { createAuthSession } from "@/lib/auth";
import { createEmployee } from "@/services";
import type { UserDocument, SafeUser } from "@/types";

export async function POST(request: Request) {
  await connection();

  try {
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON" },
        { status: 400 }
      );
    }

    const parsed = signupSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, errors: parsed.error.flatten() },
        { status: 422 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    let employee = await findEmployeeByEmail(email);

    // Demo flow: employee record illa-na signup-la automatic create.
    if (!employee) {
      await createEmployee({
        name: parsed.data.name,
        email,
        department: "General",
        designation: "Employee",
      });

      employee = await findEmployeeByEmail(email);
    }

    if (!employee) {
      return NextResponse.json(
        { success: false, message: "Unable to register employee" },
        { status: 500 }
      );
    }

    if (
      (await findUserByEmail(email)) ||
      (await findUserByEmployeeId(employee.id))
    ) {
      return NextResponse.json(
        { success: false, message: "Account already exists" },
        { status: 409 }
      );
    }

    const now = new Date();

    const user: UserDocument = {
      name: employee.name,
      email,
      passwordHash: await bcrypt.hash(parsed.data.password, 12),
      role: "employee",
      employeeId: employee.id,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    const id = await insertUser(user);

    const safeUser: SafeUser = {
      id,
      name: user.name,
      email,
      role: "employee",
      employeeId: employee.id.toString(),
    };

    await createAuthSession(safeUser);

    return NextResponse.json(
      { success: true, data: safeUser },
      { status: 201 }
    );
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return NextResponse.json(
        { success: false, message: "Account already exists" },
        { status: 409 }
      );
    }

    console.error("Signup error:", error);

    return NextResponse.json(
      { success: false, message: "Signup failed" },
      { status: 500 }
    );
  }
}
