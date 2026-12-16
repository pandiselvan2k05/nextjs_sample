import "server-only";

import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SignJWT, jwtVerify } from "jose";
import { randomBytes } from "node:crypto";
import { ObjectId } from "mongodb";

import { findUserById } from "@/lib/repositories";
import {
  saveRefreshToken,
  consumeRefreshToken,
  revokeRefreshToken,
} from "@/lib/repositories";

import type { SafeUser } from "@/lib/types";

const ACCESS_AGE = 1 * 60;
const REFRESH_AGE = 2 * 60;

const secret = () => {
  const value = process.env.SESSION_SECRET;

  if (!value || value.length < 32) {
    throw new Error("Invalid SESSION_SECRET");
  }

  return new TextEncoder().encode(value);
};

// Preserved from previous JWT-only version (login/setup routes use it).
export function toSafeUser(
  user: Awaited<ReturnType<typeof findUserById>>
): SafeUser | null {
  if (!user) return null;

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    employeeId: user.employeeId?.toString() ?? null,
  };
}

export async function createAuthSession(user: SafeUser) {
  const accessToken = await new SignJWT({ role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_AGE}s`)
    .sign(secret());

  const refreshToken = randomBytes(48).toString("base64url");

  await saveRefreshToken(
    new ObjectId(user.id),
    refreshToken,
    new Date(Date.now() + REFRESH_AGE * 1000)
  );

  const jar = await cookies();
  const options = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
  };

  jar.set("access_token", accessToken, {
    ...options,
    maxAge: ACCESS_AGE,
  });

  jar.set("refresh_token", refreshToken, {
    ...options,
    maxAge: REFRESH_AGE,
  });
}

export async function getCurrentUser(): Promise<SafeUser | null> {
  const jar = await cookies();
  const token = jar.get("access_token")?.value;

  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, secret());

    if (!payload.sub) return null;

    const user = await findUserById(payload.sub);

    if (!user || !user.isActive) return null;

    return toSafeUser(user);
  } catch {
    return null;
  }
}

export async function refreshAuthSession() {
  const jar = await cookies();
  const token = jar.get("refresh_token")?.value;

  if (!token) return null;

  const userId = await consumeRefreshToken(token);

  if (!userId) {
    await clearAuthCookies();
    return null;
  }

  const user = await findUserById(userId.toString());

  if (!user || !user.isActive) {
    await clearAuthCookies();
    return null;
  }

  const safeUser = toSafeUser(user);

  if (!safeUser) {
    await clearAuthCookies();
    return null;
  }

  await createAuthSession(safeUser);

  return safeUser;
}

export async function clearAuthCookies() {
  const jar = await cookies();
  const refresh = jar.get("refresh_token")?.value;

  if (refresh) await revokeRefreshToken(refresh);

  jar.delete("access_token");
  jar.delete("refresh_token");
}

// ----- Route guards -----
export async function requireAdminApi() {
  const user = await getCurrentUser();

  if (!user) {
    return {
      user: null,
      response: NextResponse.json(
        { success: false, message: "Unauthenticated" },
        { status: 401 }
      ),
    };
  }

  if (user.role !== "admin") {
    return {
      user: null,
      response: NextResponse.json(
        { success: false, message: "Forbidden" },
        { status: 403 }
      ),
    };
  }

  return { user, response: null };
}

export async function requireEmployeeApi() {
  const user = await getCurrentUser();

  if (!user) {
    return {
      user: null,
      response: NextResponse.json(
        { success: false, message: "Unauthenticated" },
        { status: 401 }
      ),
    };
  }

  if (user.role !== "employee" || !user.employeeId) {
    return {
      user: null,
      response: NextResponse.json(
        { success: false, message: "Employee access only" },
        { status: 403 }
      ),
    };
  }

  return { user, response: null };
}
