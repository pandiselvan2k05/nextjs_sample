import { connection } from "next/server";
import {
  Users,
  Clock3,
  Activity,
  CheckCircle2,
} from "lucide-react";

import { getAdminDashboardData } from "@/services";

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
      color: "dash-iconViolet",
    },
    {
      title: "Pending Tasks",
      value: data.pendingTasks,
      note: "Awaiting completion",
      icon: Clock3,
      color: "dash-iconOrange",
    },
    {
      title: "Active Tasks",
      value: data.activeTasks,
      note: "Currently in progress",
      icon: Activity,
      color: "dash-iconBlue",
    },
    {
      title: "Completed Tasks",
      value: data.completedTasks,
      note: "Successfully completed",
      icon: CheckCircle2,
      color: "dash-iconGreen",
    },
  ];

  return (
    <>
      <section className={"dash-pageHeading"}>
        <div>
          <div className={"dash-eyebrow"}>
            WORKSPACE OVERVIEW
          </div>

          <h1 className={"dash-pageTitle"}>
            Admin Dashboard
          </h1>

          <p className={"dash-pageDescription"}>
            Monitor your workforce and business activities.
          </p>
        </div>
      </section>

      <section className={"dash-statsGrid"}>
        {stats.map((item) => {
          const Icon = item.icon;

          return (
            <article key={item.title} className={"dash-statCard"}>
              <div className={"dash-statHead"}>
                <span className={"dash-statLabel"}>
                  {item.title}
                </span>

                <div className={`${"dash-statIcon"} ${item.color}`}>
                  <Icon size={22} />
                </div>
              </div>

              <div className={"dash-statValue"}>
                {item.value}
              </div>

              <div className={"dash-statMeta"}>
                {item.note}
              </div>
            </article>
          );
        })}
      </section>

      <section className={"dash-panel"} style={{ marginTop: 24 }}>
        <div className={"dash-panelHeader"}>
          <div>
            <h2 className={"dash-panelTitle"}>
              Recent Employees
            </h2>

            <p className={"dash-panelHint"}>
              Latest records from MongoDB Atlas
            </p>
          </div>
        </div>

        <div className={"dash-tableWrap"}>
          <table className={"dash-dataTable"}>
            <thead>
              <tr>
                <th>EMPLOYEE</th>
                <th>EMAIL</th>
                <th>DEPARTMENT</th>
                <th>DESIGNATION</th>
                <th>STATUS</th>
              </tr>
            </thead>

            <tbody>
              {data.recentEmployees.map((employee) => (
                <tr key={employee.id}>
                  <td>
                    <strong>{employee.name}</strong>
                  </td>

                  <td>{employee.email}</td>
                  <td>{employee.department}</td>
                  <td>{employee.designation}</td>

                  <td>
                    <span
                      className={`${"dash-status"} ${
                        employee.status === "active"
                          ? "dash-statusActive"
                          : "dash-statusPending"
                      }`}
                    >
                      {employee.status}
                    </span>
                  </td>
                </tr>
              ))}

              {data.recentEmployees.length === 0 && (
                <tr>
                  <td colSpan={5}>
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
