import { connection } from "next/server";

import EmployeeList from "@/components/employees/employee-list";
import { listEmployees } from "@/lib/services";
import type { EmployeeResponse } from "@/lib/types";

export const instant = false;

export default async function EmployeesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  // Cache Components: data must be fetched at request time, not baked
  // into the build (instant = false allows blocking dynamic rendering).
  await connection();

  const { q } = await searchParams;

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
      key={typeof q === "string" ? q : ""}
      initialEmployees={employees}
      loadError={loadError}
      initialQuery={typeof q === "string" ? q : ""}
    />
  );
}
