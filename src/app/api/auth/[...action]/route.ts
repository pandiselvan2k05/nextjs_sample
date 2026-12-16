import { connection, NextResponse } from "next/server";
import bcrypt from "bcryptjs";

import {
  findEmployeeByEmail,
  findUserByEmail,
  findUserByEmployeeId,
  insertUser,
} from "@/lib/repositories";
import { createEmployee } from "@/lib/services";
import {
  clearAuthCookies,
  createAuthSession,
  getCurrentUser,
  refreshAuthSession,
} from "@/lib/auth";
import { loginSchema, signupSchema } from "@/lib/types";
import type { SafeUser, UserDocument } from "@/lib/types";

async function loginPost(request: Request) {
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

    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "Invalid input" },
        { status: 422 }
      );
    }

    const user = await findUserByEmail(parsed.data.email);

    if (
      !user ||
      !user.isActive ||
      !(await bcrypt.compare(parsed.data.password, user.passwordHash))
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid email or password" },
        { status: 401 }
      );
    }

    const safeUser: SafeUser = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      employeeId: user.employeeId?.toString() ?? null,
    };

    await createAuthSession(safeUser);

    return NextResponse.json({
      success: true,
      data: safeUser,
    });
  } catch (error) {
    console.error("Login error:", error);

    return NextResponse.json(
      { success: false, message: "Login failed" },
      { status: 500 }
    );
  }
}

async function signupPost(request: Request) {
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

async function refreshPost() {
  const user = await refreshAuthSession();

  if (!user) {
    return NextResponse.json(
      { success: false, message: "Session expired" },
      { status: 401 }
    );
  }

  return NextResponse.json({ success: true, data: user });
}

async function logoutPost() {
  await clearAuthCookies();

  return NextResponse.json({
    success: true,
    message: "Logged out",
  });
}

async function meGet() {
  await connection();

  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json(
      { success: false, message: "Session expired" },
      { status: 401 }
    );
  }

  return NextResponse.json({ success: true, data: user });
}

type ActionParams = { params: Promise<{ action: string[] }> };

export async function POST(request: Request, { params }: ActionParams) {
  const { action } = await params;

  switch (action[0]) {
    case "login":
      return loginPost(request);
    case "signup":
      return signupPost(request);
    case "refresh":
      return refreshPost();
    case "logout":
      return logoutPost();
    default:
      return NextResponse.json(
        { success: false, message: "Not found" },
        { status: 404 }
      );
  }
}

export async function GET(_request: Request, { params }: ActionParams) {
  const { action } = await params;

  if (action[0] === "me") {
    return meGet();
  }

  return NextResponse.json(
    { success: false, message: "Not found" },
    { status: 404 }
  );
}
