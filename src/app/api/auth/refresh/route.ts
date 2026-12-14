import { NextResponse } from "next/server";

import { refreshAuthSession } from "@/lib/auth";

export async function POST() {
  const user = await refreshAuthSession();

  if (!user) {
    return NextResponse.json(
      { success: false, message: "Session expired" },
      { status: 401 }
    );
  }

  return NextResponse.json({ success: true, data: user });
}
