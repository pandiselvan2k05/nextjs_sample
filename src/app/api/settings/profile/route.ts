import { connection, NextResponse } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { updateUserName } from "@/lib/repositories";

export async function PATCH(request: Request) {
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

  const name =
    typeof (body as { name?: unknown })?.name === "string"
      ? ((body as { name: string }).name.trim())
      : "";

  if (name.length < 2) {
    return NextResponse.json(
      {
        success: false,
        errors: { name: ["Name must be at least 2 characters"] },
      },
      { status: 422 }
    );
  }

  if (name.length > 80) {
    return NextResponse.json(
      {
        success: false,
        errors: { name: ["Name must be at most 80 characters"] },
      },
      { status: 422 }
    );
  }

  const updated = await updateUserName(user.id, name);

  if (!updated) {
    return NextResponse.json(
      { success: false, message: "Unable to update profile" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    message: "Profile updated successfully",
    data: { name },
  });
}
