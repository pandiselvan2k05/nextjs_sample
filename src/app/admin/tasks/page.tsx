import { connection } from "next/server";

import TaskManager from "@/components/tasks/manager";

import { listTasks, listEmployees } from "@/lib/services";

export const instant = false;

export default async function TasksPage() {
  await connection();

  const [tasks, employees] = await Promise.all([
    listTasks(),
    listEmployees(),
  ]);

  return <TaskManager tasks={tasks} employees={employees} />;
}
