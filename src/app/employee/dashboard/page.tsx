import { connection } from "next/server";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/lib/auth";
import { findTasksByEmployeeId } from "@/lib/repositories";

import { EmployeeTaskActions } from "@/components/tasks/task-actions";
import { LogoutButton } from "@/components/dashboard/layout";
import { EmployeeAttendancePanel } from "@/components/attendance/panel";

const statusStyles: Record<string, string> = {
  pending: "bg-[#fff4e5] text-[#ae7621]",
  active: "bg-[#eaf1ff] text-[#466fc2]",
  completed: "bg-[#e6f8ed] text-[#218b58]",
};

const priorityStyles: Record<string, string> = {
  high: "bg-[#fff0ed] text-[#d74c4c]",
  medium: "bg-[#fff5e5] text-[#bc8129]",
  low: "bg-[#e9f3ff] text-[#3d7bc1]",
};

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
    <main className="mx-auto max-w-295 p-8 text-black max-[700px]:p-5">
      <header className="flex items-start justify-between gap-4 max-[700px]:flex-col">
        <div>
          <h1 className="m-0 mb-1.75 text-[clamp(24px,3vw,32px)] font-extrabold tracking-[-0.8px]">Welcome, {user.name} 👋</h1>
          <p className="m-0 text-[13px] text-black">{user.email}</p>
        </div>

        <LogoutButton />
      </header>

      <section className="my-6.5 grid grid-cols-1 gap-4 min-[701px]:grid-cols-3">
        <div className="rounded-2xl border border-[#e8ebf2] border-t-[3px] border-t-[#f2b45a] bg-white p-5 text-xs font-bold text-black shadow-[0_5px_20px_#25304b07]">
          Pending <strong className="mt-2 block text-[28px] font-extrabold text-black">{pending}</strong>
        </div>
        <div className="rounded-2xl border border-[#e8ebf2] border-t-[3px] border-t-[#5b8def] bg-white p-5 text-xs font-bold text-black shadow-[0_5px_20px_#25304b07]">
          Active <strong className="mt-2 block text-[28px] font-extrabold text-black">{active}</strong>
        </div>
        <div className="rounded-2xl border border-[#e8ebf2] border-t-[3px] border-t-[#35b77d] bg-white p-5 text-xs font-bold text-black shadow-[0_5px_20px_#25304b07]">
          Completed <strong className="mt-2 block text-[28px] font-extrabold text-black">{completed}</strong>
        </div>
      </section>

      <EmployeeAttendancePanel />

      <h2 className="m-0 mb-3.5 text-lg font-extrabold text-black">My Tasks</h2>

      {tasks.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#dfe3ee] bg-white p-10 text-center text-[13px] text-black">No tasks assigned yet.</p>
      ) : (
        <section className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-4">
          {tasks.map((task) => (
            <article key={task.id} className="flex flex-col gap-2.25 rounded-2xl border border-[#e8ebf2] bg-white p-5 shadow-[0_5px_20px_#25304b07] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_#25304b10]">
              <h3 className="m-0 text-[15px] font-extrabold text-black">{task.title}</h3>
              <p className="m-0 text-xs leading-[1.6] text-black">{task.description}</p>
              <span className={`self-start rounded-full px-2.5 py-1.5 text-[10px] font-bold capitalize ${statusStyles[task.status]}`}>
                {task.status}
              </span>
              <span className={`self-start rounded-full px-2.5 py-1.5 text-[10px] font-bold capitalize ${priorityStyles[task.priority]}`}>
                {task.priority} priority
              </span>
              <p className="m-0 text-xs text-black">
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
