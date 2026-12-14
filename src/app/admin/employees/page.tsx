import { connection } from "next/server";

import EmployeeList from "@/components/employees/list";
import { listEmployees } from "@/services";
import type { EmployeeResponse } from "@/types";

export const instant = false;

export default async function EmployeesPage() {
  // Cache Components: data must be fetched at request time, not baked
  // into the build (instant = false allows blocking dynamic rendering).
  await connection();

  let employees: EmployeeResponse[] = [];
  let loadError = false;

  try {
    employees = await listEmployees();
  } catch (error) {
    console.error("Employee page error:", error);
    loadError = true;
  }

  return (
    <EmployeeList
      initialEmployees={employees}
      loadError={loadError}
    />
  );
}
