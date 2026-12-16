import { ZodError } from "zod";
import { connection } from "next/server";
import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/lib/auth";
import { updateEmployeeTaskStatus } from "@/lib/repositories";
import { updateTaskStatusSchema } from "@/lib/types";
import {
  listTasks,
  createTask,
  removeTask,
  updateTask,
  updateTaskStatus,
} from "@/lib/services";

function getId(request: Request): string {
  return new URL(request.url).searchParams.get("id") ?? "";
}

export async function GET() {
  await connection();

  try {
    return Response.json({
      success: true,
      data: await listTasks(),
    });
  } catch (error) {
    console.error(error);

    return Response.json(
      { success: false, message: "Unable to load tasks" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json(
      { success: false, message: "Invalid JSON" },
      { status: 400 }
    );
  }

  try {
    const task = await createTask(body);

    revalidatePath("/admin/tasks");
    revalidatePath("/admin/dashboard");

    return Response.json(
      { success: true, message: "Task assigned successfully", data: task },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return Response.json(
        { success: false, errors: error.flatten().fieldErrors },
        { status: 422 }
      );
    }

    if (error instanceof Error && error.message === "EMPLOYEE_NOT_FOUND") {
      return Response.json(
        { success: false, message: "Active employee not found" },
        { status: 404 }
      );
    }

    console.error(error);

    return Response.json(
      { success: false, message: "Task creation failed" },
      { status: 500 }
    );
  }
}

// PATCH: Status update (?id=) — employee branch ownership-checked

export async function PATCH(request: Request) {
  try {
    const id = getId(request);
    const body: unknown = await request.json();

    const user = await getCurrentUser();

    if (user?.role === "employee") {
      if (!user.employeeId) {
        return Response.json(
          { success: false, message: "Employee access only" },
          { status: 403 }
        );
      }

      const parsed = updateTaskStatusSchema.safeParse(body);

      if (
        !parsed.success ||
        (parsed.data.status !== "active" &&
          parsed.data.status !== "completed")
      ) {
        return Response.json(
          { success: false, message: "Invalid status" },
          { status: 422 }
        );
      }

      const updated = await updateEmployeeTaskStatus(
        id,
        user.employeeId,
        parsed.data.status
      );

      if (!updated) {
        return Response.json(
          {
            success: false,
            message: "Task not found or invalid status transition",
          },
          { status: 409 }
        );
      }

      revalidatePath("/admin/tasks");
      revalidatePath("/admin/dashboard");
      revalidatePath("/employee/dashboard");

      return Response.json({ success: true });
    }

    const task = await updateTaskStatus(id, body);

    if (!task) {
      return Response.json(
        { success: false, message: "Task not found" },
        { status: 404 }
      );
    }

    revalidatePath("/admin/tasks");
    revalidatePath("/admin/dashboard");

    return Response.json({
      success: true,
      data: task,
      message: "Task updated successfully",
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return Response.json(
        { success: false, message: "Invalid task status" },
        { status: 422 }
      );
    }

    if (error instanceof SyntaxError) {
      return Response.json(
        { success: false, message: "Invalid JSON" },
        { status: 400 }
      );
    }

    console.error(error);

    return Response.json(
      { success: false, message: "Task update failed" },
      { status: 500 }
    );
  }
}

// PUT: Edit task (?id=)

export async function PUT(request: Request) {
  try {
    const id = getId(request);
    const body: unknown = await request.json();

    const task = await updateTask(id, body);

    if (!task) {
      return Response.json(
        { success: false, message: "Task not found" },
        { status: 404 }
      );
    }

    revalidatePath("/admin/tasks");
    revalidatePath("/admin/dashboard");

    return Response.json({
      success: true,
      message: "Task updated successfully",
      data: task,
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return Response.json(
        { success: false, message: "Invalid task details" },
        { status: 422 }
      );
    }

    if (error instanceof Error && error.message === "EMPLOYEE_NOT_FOUND") {
      return Response.json(
        { success: false, message: "Active employee not found" },
        { status: 404 }
      );
    }

    if (error instanceof SyntaxError) {
      return Response.json(
        { success: false, message: "Invalid JSON" },
        { status: 400 }
      );
    }

    console.error(error);

    return Response.json(
      { success: false, message: "Task update failed" },
      { status: 500 }
    );
  }
}

// DELETE: Delete task (?id=)

export async function DELETE(request: Request) {
  try {
    const deleted = await removeTask(getId(request));

    if (!deleted) {
      return Response.json(
        { success: false, message: "Task not found" },
        { status: 404 }
      );
    }

    revalidatePath("/admin/tasks");
    revalidatePath("/admin/dashboard");

    return Response.json({
      success: true,
      message: "Task deleted successfully",
    });
  } catch (error) {
    console.error(error);

    return Response.json(
      { success: false, message: "Task deletion failed" },
      { status: 500 }
    );
  }
}
