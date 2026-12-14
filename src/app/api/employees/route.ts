import { revalidatePath } from "next/cache";
import { connection } from "next/server";
import { ZodError } from "zod";

import { requireAdminApi } from "@/lib/auth";
import { isDuplicateKeyError } from "@/db";
import { createEmployeeAccountSchema } from "@/schemas";
import {
  createEmployee,
  createEmployeeAccount,
  EmployeeAccountError,
  listEmployees,
  removeEmployee,
  updateEmployee,
} from "@/services";

function getId(request: Request): string {
  return new URL(request.url).searchParams.get("id") ?? "";
}

// GET: Retrieve all employees

export async function GET() {
  // Cache Components: opt out of build-time prerendering first (cookies()
  // inside the guard must also run at request time, not build time).
  await connection();

  const auth = await requireAdminApi();

  if (auth.response) return auth.response;

  try {
    const employees = await listEmployees();

    return Response.json({
      success: true,
      data: employees,
    });
  } catch (error) {
    console.error("GET Employees Error:", error);

    return Response.json(
      {
        success: false,
        message: "Unable to retrieve employees",
      },
      { status: 500 }
    );
  }
}

// POST: Create a new employee

export async function POST(request: Request) {
  const auth = await requireAdminApi();

  if (auth.response) return auth.response;

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json(
      {
        success: false,
        message: "Invalid JSON request",
      },
      { status: 400 }
    );
  }

  // Account branch: POST /api/employees?id=<id>&action=account
  const url = new URL(request.url);

  if (url.searchParams.get("action") === "account") {
    const parsed = createEmployeeAccountSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json(
        { success: false, message: "Password must contain 8-72 characters" },
        { status: 422 }
      );
    }

    try {
      const account = await createEmployeeAccount(
        url.searchParams.get("id") ?? "",
        parsed.data.password
      );

      return Response.json({ success: true, data: account }, { status: 201 });
    } catch (error) {
      if (error instanceof EmployeeAccountError) {
        return Response.json(
          { success: false, message: error.message },
          { status: error.statusCode }
        );
      }

      if (isDuplicateKeyError(error)) {
        return Response.json(
          {
            success: false,
            message: "Email or employee account already exists",
          },
          { status: 409 }
        );
      }

      console.error("Employee account creation error:", error);

      return Response.json(
        { success: false, message: "Unable to create employee account" },
        { status: 500 }
      );
    }
  }

  try {
    const employee = await createEmployee(body);

    revalidatePath("/admin/dashboard");

    return Response.json(
      {
        success: true,
        message: "Employee created successfully",
        data: employee,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return Response.json(
        {
          success: false,
          message: "Validation failed",
          errors: error.flatten().fieldErrors,
        },
        { status: 422 }
      );
    }

    if (isDuplicateKeyError(error)) {
      return Response.json(
        {
          success: false,
          message: "Employee email already exists",
        },
        { status: 409 }
      );
    }

    console.error("POST Employee Error:", error);

    return Response.json(
      {
        success: false,
        message: "Unable to create employee",
      },
      { status: 500 }
    );
  }
}

// PATCH: Update employee (?id=)
export async function PATCH(request: Request) {
  const auth = await requireAdminApi();

  if (auth.response) return auth.response;

  try {
    const id = getId(request);
    const body: unknown = await request.json();

    const employee = await updateEmployee(id, body);

    if (!employee) {
      return Response.json(
        { success: false, message: "Employee not found" },
        { status: 404 }
      );
    }

    revalidatePath("/admin/dashboard");

    return Response.json({
      success: true,
      message: "Employee updated successfully",
      data: employee,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return Response.json(
        {
          success: false,
          message: error.issues[0]?.message ?? "Validation failed",
          errors: error.flatten().fieldErrors,
        },
        { status: 422 }
      );
    }

    if (error instanceof SyntaxError) {
      return Response.json(
        { success: false, message: "Invalid JSON" },
        { status: 400 }
      );
    }

    if (isDuplicateKeyError(error)) {
      return Response.json(
        { success: false, message: "Employee email already exists" },
        { status: 409 }
      );
    }

    console.error("PATCH Employee Error:", error);

    return Response.json(
      { success: false, message: "Update failed" },
      { status: 500 }
    );
  }
}

// DELETE: Remove employee (?id=)
export async function DELETE(request: Request) {
  const auth = await requireAdminApi();

  if (auth.response) return auth.response;

  try {
    const deleted = await removeEmployee(getId(request));

    if (!deleted) {
      return Response.json(
        { success: false, message: "Employee not found" },
        { status: 404 }
      );
    }

    revalidatePath("/admin/dashboard");

    return Response.json({
      success: true,
      message: "Employee deleted successfully",
    });
  } catch (error) {
    console.error("DELETE Employee Error:", error);

    return Response.json(
      { success: false, message: "Delete failed" },
      { status: 500 }
    );
  }
}
