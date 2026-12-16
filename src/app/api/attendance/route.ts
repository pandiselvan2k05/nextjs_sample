import { NextResponse, connection } from "next/server";

import { requireAdminApi, requireEmployeeApi } from "@/lib/auth";

import {
  AttendanceError,
  checkInEmployee,
  checkOutEmployee,
  getAttendanceDateKey,
  getAttendanceReport,
  getEmployeeAttendance,
  isValidAttendanceDate,
} from "@/lib/attendance";

function handleError(error: unknown) {
  if (error instanceof AttendanceError) {
    return NextResponse.json(
      {
        success: false,
        message: error.message,
      },
      {
        status: error.statusCode,
      }
    );
  }

  console.error("Attendance API error:", error);

  return NextResponse.json(
    {
      success: false,
      message: "Internal server error",
    },
    {
      status: 500,
    }
  );
}

// GET: Employee today status OR Admin date-wise report.
export async function GET(request: Request) {
  await connection();

  try {
    const admin = await requireAdminApi();

    if (admin.user) {
      const url = new URL(request.url);

      const date =
        url.searchParams.get("date") ||
        getAttendanceDateKey();

      if (!isValidAttendanceDate(date)) {
        return NextResponse.json(
          {
            success: false,
            message: "Invalid attendance date",
          },
          { status: 400 }
        );
      }

      const data = await getAttendanceReport(date);

      return NextResponse.json({
        success: true,
        data,
      });
    }

    if (admin.response?.status === 401) {
      return admin.response;
    }

    const employee = await requireEmployeeApi();

    if (employee.response || !employee.user) {
      return (
        employee.response ||
        NextResponse.json(
          { success: false, message: "Forbidden" },
          { status: 403 }
        )
      );
    }

    if (!employee.user.employeeId) {
      return NextResponse.json(
        { success: false, message: "Employee account not linked" },
        { status: 403 }
      );
    }

    const attendance = await getEmployeeAttendance(
      employee.user.employeeId
    );

    return NextResponse.json({
      success: true,
      data: attendance || {
        date: getAttendanceDateKey(),
        status: "not_checked_in",
        checkInAt: null,
        checkOutAt: null,
      },
    });
  } catch (error) {
    return handleError(error);
  }
}

// POST: Employee Check In / Check Out.
export async function POST(request: Request) {
  await connection();

  try {
    const employee = await requireEmployeeApi();

    if (employee.response || !employee.user) {
      return (
        employee.response ||
        NextResponse.json(
          { success: false, message: "Forbidden" },
          { status: 403 }
        )
      );
    }

    if (!employee.user.employeeId) {
      return NextResponse.json(
        { success: false, message: "Employee account not linked" },
        { status: 403 }
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, message: "Invalid JSON body" },
        { status: 400 }
      );
    }

    if (
      typeof body !== "object" ||
      body === null ||
      Array.isArray(body)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid request body" },
        { status: 400 }
      );
    }

    const action = (body as { action?: unknown }).action;

    if (action !== "check-in" && action !== "check-out") {
      return NextResponse.json(
        { success: false, message: "Invalid attendance action" },
        { status: 400 }
      );
    }

    if (action === "check-in") {
      const data = await checkInEmployee(
        employee.user.employeeId
      );

      return NextResponse.json(
        {
          success: true,
          message: "Check in successful",
          data,
        },
        { status: 201 }
      );
    }

    const data = await checkOutEmployee(
      employee.user.employeeId
    );

    return NextResponse.json(
      {
        success: true,
        message: "Check out successful",
        data,
      }
    );
  } catch (error) {
    return handleError(error);
  }
}
