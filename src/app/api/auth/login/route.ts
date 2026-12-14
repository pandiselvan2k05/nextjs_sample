import { connection, NextResponse } from "next/server";
import bcrypt from "bcryptjs";

import { loginSchema } from "@/schemas";
import { findUserByEmail } from "@/repositories";
import { createAuthSession } from "@/lib/auth";
import type { SafeUser } from "@/types";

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
