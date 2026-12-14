import { NextResponse, connection } from "next/server";

import { getCurrentUser } from "@/lib/auth";

export async function GET() {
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
