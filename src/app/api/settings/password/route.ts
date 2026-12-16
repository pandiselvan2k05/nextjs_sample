import { connection, NextResponse } from "next/server";
import bcrypt from "bcryptjs";

import { getCurrentUser } from "@/lib/auth";
import { findUserById, updateUserPassword } from "@/lib/repositories";

export async function POST(request: Request) {
  await connection();

  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json(
      { success: false, message: "Unauthenticated" },
      { status: 401 }
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, message: "Invalid JSON" },
      { status: 400 }
    );
  }

  const data = body as {
    currentPassword?: unknown;
    newPassword?: unknown;
    confirmPassword?: unknown;
  };
  const currentPassword =
    typeof data?.currentPassword === "string" ? data.currentPassword : "";
  const newPassword =
    typeof data?.newPassword === "string" ? data.newPassword : "";
  const confirmPassword =
    typeof data?.confirmPassword === "string" ? data.confirmPassword : "";

  const errors: Record<string, string[]> = {};

  if (!currentPassword) {
    errors.currentPassword = ["Enter your current password"];
  }

  if (newPassword.length < 8) {
    errors.newPassword = ["Password must be at least 8 characters"];
  } else if (newPassword.length > 72) {
    errors.newPassword = ["Password must be at most 72 characters"];
  }

  if (confirmPassword !== newPassword) {
    errors.confirmPassword = ["Passwords do not match"];
  }

  if (Object.keys(errors).length > 0) {
    return NextResponse.json(
      { success: false, errors },
      { status: 422 }
    );
  }

  const dbUser = await findUserById(user.id);

  if (!dbUser) {
    return NextResponse.json(
      { success: false, message: "User not found" },
      { status: 404 }
    );
  }

  const passwordOk = await bcrypt.compare(
    currentPassword,
    dbUser.passwordHash
  );

  if (!passwordOk) {
    return NextResponse.json(
      {
        success: false,
        errors: { currentPassword: ["Current password is incorrect"] },
      },
      { status: 422 }
    );
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  const updated = await updateUserPassword(user.id, passwordHash);

  if (!updated) {
    return NextResponse.json(
      { success: false, message: "Unable to change password" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    message: "Password updated successfully",
  });
}
