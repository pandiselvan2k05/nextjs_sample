import { connection } from "next/server";
import {
  Users,
  Clock3,
  Activity,
  CheckCircle2,
} from "lucide-react";

import { getAdminDashboardData } from "@/lib/services";

const thClass =
  "bg-[#f8f9fc] px-3.25 py-3.5 text-[10px] font-extrabold tracking-[0.7px] text-black";
const tdClass =
  "border-b border-[#f0f1f5] px-3.25 py-4 text-xs text-black";

export const instant = false;

export default async function DashboardPage() {
  // Cache Components: fetch live MongoDB data at request time.
  // `loading.tsx` provides the Suspense boundary.
  await connection();

  const data = await getAdminDashboardData();

  const stats = [
    {
      title: "Total Employees",
      value: data.totalEmployees,
      note: `${data.activeEmployees} active employees`,
      icon: Users,
      color: "bg-[#efedff] text-[#6b5add]",
    },
    {
      title: "Pending Tasks",
      value: data.pendingTasks,
      note: "Awaiting completion",
      icon: Clock3,
      color: "bg-[#fff1e5] text-[#e39445]",
    },
    {
      title: "Active Tasks",
      value: data.activeTasks,
      note: "Currently in progress",
      icon: Activity,
      color: "bg-[#e8f1ff] text-[#3b82f6]",
    },
    {
      title: "Completed Tasks",
      value: data.completedTasks,
      note: "Successfully completed",
      icon: CheckCircle2,
      color: "bg-[#e6f8ed] text-[#20a267]",
    },
  ];

  return (
    <>
      <section className="flex items-center justify-between gap-4.5">
        <div>
          <div className="text-[10px] font-extrabold tracking-[1.5px] text-[#6958dd]">
            WORKSPACE OVERVIEW
          </div>

          <p className="m-0 text-[13px] text-black">
            Monitor your workforce and business activities.
          </p>
        </div>
      </section>

      <section className="mt-6.5 grid grid-cols-1 gap-4.25 min-[601px]:grid-cols-2 min-[1101px]:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon;

          return (
            <article key={item.title} className="rounded-[18px] border border-[#e9ebf2] bg-white p-5.5 shadow-[0_5px_24px_#25304b08] transition duration-200 hover:-translate-y-0.75 hover:shadow-[0_12px_30px_#25304b10]">
              <div className="flex items-start justify-between gap-3">
                <span className="text-[11px] font-semibold text-black">
                  {item.title}
                </span>

                <div className={`grid h-11 w-11 shrink-0 place-items-center rounded-[13px] ${item.color}`}>
                  <Icon size={22} />
                </div>
              </div>

              <div className="mt-4.25 text-[32px] font-extrabold tracking-[-1px] text-black">
                {item.value}
              </div>

              <div className="mt-1.5 text-[11px] text-black">
                {item.note}
              </div>
            </article>
          );
        })}
      </section>

      <section className="overflow-hidden rounded-[19px] border border-[#e9ebf2] bg-white p-6.25 shadow-[0_5px_24px_#25304b07] max-[600px]:p-4 mt-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="m-0 text-base font-extrabold text-black">
              Recent Employees
            </h2>

            <p className="mt-1.5 text-xs text-black">
              Latest records from MongoDB Atlas
            </p>
          </div>
        </div>

        <div className="mt-4.75 w-full overflow-x-auto">
          <table className="w-full border-collapse text-left whitespace-nowrap">
            <thead>
              <tr>
                <th className={thClass}>EMPLOYEE</th>
                <th className={thClass}>EMAIL</th>
                <th className={thClass}>DEPARTMENT</th>
                <th className={thClass}>DESIGNATION</th>
                <th className={thClass}>STATUS</th>
              </tr>
            </thead>

            <tbody>
              {data.recentEmployees.map((employee) => (
                <tr key={employee.id} className="last:[&>td]:border-b-0">
                  <td className={tdClass}>
                    <strong className="font-bold text-black">{employee.name}</strong>
                  </td>

                  <td className={tdClass}>{employee.email}</td>
                  <td className={tdClass}>{employee.department}</td>
                  <td className={tdClass}>{employee.designation}</td>

                  <td className={tdClass}>
                    <span
                      className={`inline-flex items-center gap-1.75 rounded-[30px] px-2.75 py-1.75 text-[10px] font-bold capitalize ${
                        employee.status === "active"
                          ? "bg-[#e8f8ef] text-[#218e5b]"
                          : "bg-[#fff0e9] text-[#d77943]"
                      }`}
                    >
                      {employee.status}
                    </span>
                  </td>
                </tr>
              ))}

              {data.recentEmployees.length === 0 && (
                <tr>
                  <td colSpan={5} className={tdClass}>
                    No employees available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
