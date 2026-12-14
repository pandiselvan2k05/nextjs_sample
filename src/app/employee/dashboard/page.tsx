import { connection } from "next/server";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth";
import { findTasksByEmployeeId } from "@/repositories";

import { EmployeeTaskActions } from "@/components/tasks/manager";
import { LogoutButton } from "@/components/dashboard/layout";

export const instant = false;

export default async function EmployeeDashboard() {
  await connection();

  const user = await getCurrentUser();

  if (!user) redirect("/login");
  if (user.role !== "employee" || !user.employeeId) {
    redirect("/admin/dashboard");
  }

  const tasks = await findTasksByEmployeeId(user.employeeId);

  const pending = tasks.filter((t) => t.status === "pending").length;
  const active = tasks.filter((t) => t.status === "active").length;
  const completed = tasks.filter((t) => t.status === "completed").length;

  return (
    <main className={"emp-container"}>
      <header className={"emp-header"}>
        <div>
          <h1>Welcome, {user.name} 👋</h1>
          <p className={"emp-email"}>{user.email}</p>
        </div>

        <LogoutButton />
      </header>

      <section className={"emp-stats"}>
        <div>
          Pending <strong>{pending}</strong>
        </div>
        <div>
          Active <strong>{active}</strong>
        </div>
        <div>
          Completed <strong>{completed}</strong>
        </div>
      </section>

      <h2>My Tasks</h2>

      {tasks.length === 0 ? (
        <p className={"emp-empty"}>No tasks assigned yet.</p>
      ) : (
        <section className={"emp-tasks"}>
          {tasks.map((task) => (
            <article key={task.id} className={"emp-card"}>
              <h3>{task.title}</h3>
              <p className={"emp-desc"}>{task.description}</p>
              <span className={`emp-status emp-${task.status}`}>
                {task.status}
              </span>
              <span className={`emp-priority emp-${task.priority}`}>
                {task.priority} priority
              </span>
              <p>
                Due:{" "}
                {task.dueDate
                  ? new Date(task.dueDate).toLocaleDateString("en-IN")
                  : "Not set"}
              </p>

              <EmployeeTaskActions id={task.id} status={task.status} />
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
