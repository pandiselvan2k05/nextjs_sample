"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  ClipboardList,
  Clock,
  Activity,
  CheckCircle2,
  RefreshCw,
  X,
} from "lucide-react";

import { getServerFieldErrors } from "@/lib/authfetch";
import type { TaskResponse, TaskStatus, EmployeeResponse } from "@/lib/types";
import { TaskActions } from "./task-actions";

type FieldErrors = Record<string, string>;

const priorityStyles: Record<string, string> = {
  high: "bg-[#fff0ed] text-[#d74c4c]",
  medium: "bg-[#fff5e5] text-[#bc8129]",
  low: "bg-[#e9f3ff] text-[#3d7bc1]",
};

const statusStyles: Record<string, string> = {
  pending: "bg-[#fff4e5] text-[#ae7621]",
  active: "bg-[#eaf1ff] text-[#466fc2]",
  completed: "bg-[#e6f8ed] text-[#218b58]",
};

const thClass =
  "bg-[#f8f9fc] px-3.5 py-3.5 text-[10px] font-bold tracking-[0.5px] text-black";
const tdClass =
  "border-b border-[#eff0f5] px-3.5 py-4 text-xs text-black";

function validateTaskFields(data: {
  title?: unknown;
  employeeId?: unknown;
  description?: unknown;
}): FieldErrors {
  const errors: FieldErrors = {};

  if (String(data.title ?? "").trim().length < 3) {
    errors.title = "Title must be at least 3 characters";
  }

  if (!String(data.employeeId ?? "")) {
    errors.employeeId = "Select an employee";
  }

  if (String(data.description ?? "").length > 1000) {
    errors.description = "Description must be at most 1000 characters";
  }

  return errors;
}

interface Props {
  tasks: TaskResponse[];
  employees: EmployeeResponse[];
}

export default function TaskManager({ tasks, employees }: Props) {
  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [assignOpen, setAssignOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  function clearField(field: string) {
    setFieldErrors((prev) =>
      prev[field] ? { ...prev, [field]: "" } : prev
    );
  }

  const activeEmployees = employees.filter(
    (employee) => employee.status === "active"
  );

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);

    setError("");
    setSuccess("");

    const payload = {
      title: String(formData.get("title") ?? ""),
      description: String(formData.get("description") ?? ""),
      employeeId: String(formData.get("employeeId") ?? ""),
      priority: String(formData.get("priority") ?? "medium"),
      dueDate: String(formData.get("dueDate") ?? "") || null,
    };

    const validationErrors = validateTaskFields(payload);

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    setLoading(true);
    setFieldErrors({});

    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        const serverErrors = getServerFieldErrors(result);

        if (Object.keys(serverErrors).length > 0) {
          setFieldErrors(serverErrors);
          return;
        }

        throw new Error(result.message || "Unable to assign task");
      }

      form.reset();
      setSuccess("Task assigned successfully!");
      setAssignOpen(false);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleStatusChange(id: string, status: TaskStatus) {
    setUpdatingId(id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/tasks?id=${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Status update failed");
      }

      setSuccess("Task status updated!");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setUpdatingId(null);
    }
  }

  const counts = {
    total: tasks.length,
    pending: tasks.filter((t) => t.status === "pending").length,
    active: tasks.filter((t) => t.status === "active").length,
    completed: tasks.filter((t) => t.status === "completed").length,
  };

  return (
    <div className="grid gap-6">
      <header className="flex flex-wrap items-center justify-between gap-3.75 max-[560px]:flex-col max-[560px]:items-start">
        <div>
          <span className="text-[10px] font-extrabold tracking-[1.4px] text-[#6958dd]">WORK MANAGEMENT</span>
          <p className="text-xs text-black">Assign tasks and monitor your team&apos;s progress.</p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            className="flex items-center justify-center gap-2.25 rounded-[11px] border-0 bg-[#efedff] px-4.25 py-3 text-xs font-bold text-[#6258d5] transition hover:-translate-y-px hover:brightness-95"
            onClick={() => router.refresh()}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            type="button"
            className="flex items-center justify-center gap-2.25 rounded-[11px] border-0 bg-[#6258e8] px-4.25 py-3 text-xs font-bold text-white transition hover:-translate-y-px hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => {
              setError("");
              setSuccess("");
              setFieldErrors({});
              setAssignOpen(true);
            }}
          >
            <Plus size={18} />
            Assign New Task
          </button>
        </div>
      </header>

      <section className="grid grid-cols-1 gap-4 min-[561px]:grid-cols-2 min-[901px]:grid-cols-4">
        <Stat icon={ClipboardList} label="Total Tasks" value={counts.total} />
        <Stat icon={Clock} label="Pending" value={counts.pending} />
        <Stat icon={Activity} label="Active" value={counts.active} />
        <Stat
          icon={CheckCircle2}
          label="Completed"
          value={counts.completed}
        />
      </section>

      {assignOpen && (
        <div className="fixed inset-0 z-200 grid place-items-center bg-[#111827a8] p-4.5 backdrop-blur-[7px]">
          <form className="max-h-[90vh] w-[min(100%,460px)] overflow-y-auto rounded-[20px] bg-white p-6.25 shadow-[0_25px_80px_#0003]" onSubmit={handleCreate} noValidate>
            <div className="mb-5.5 flex items-center justify-between">
              <h2>
                <Plus size={19} /> Assign New Task
              </h2>
              <button
                type="button"
                className="border-0 bg-transparent"
                onClick={() => setAssignOpen(false)}
                aria-label="Close"
              >
                <X />
              </button>
            </div>

            <label className="mb-3.75 grid gap-2 text-xs font-bold text-black">
              Task Title
              <input
                className="w-full rounded-[10px] border border-[#e6e9f0] bg-[#fafbfe] p-3 text-xs text-black outline-none focus:border-[#8072eb] focus:shadow-[0_0_0_3px_#7869e817]"
                name="title"
                required
                minLength={3}
                maxLength={100}
                placeholder="Enter task title"
                autoFocus
                onInput={() => clearField("title")}
              />
              {fieldErrors.title && (
                <span className="mt-1 block text-xs font-bold text-red-600">{fieldErrors.title}</span>
              )}
            </label>

            <label className="mb-3.75 grid gap-2 text-xs font-bold text-black">
              Assign Employee
              <select
                className="w-full rounded-[10px] border border-[#e6e9f0] bg-[#fafbfe] p-3 text-xs text-black outline-none focus:border-[#8072eb] focus:shadow-[0_0_0_3px_#7869e817]"
                name="employeeId"
                required
                defaultValue=""
                onChange={() => clearField("employeeId")}
              >
                <option value="" disabled>
                  Select employee
                </option>
                {activeEmployees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.name} – {employee.department}
                  </option>
                ))}
              </select>
              {fieldErrors.employeeId && (
                <span className="mt-1 block text-xs font-bold text-red-600">
                  {fieldErrors.employeeId}
                </span>
              )}
            </label>

            <label className="mb-3.75 grid gap-2 text-xs font-bold text-black">
              Priority
              <select name="priority" defaultValue="medium">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </label>

            <label className="mb-3.75 grid gap-2 text-xs font-bold text-black">
              Due Date
              <input className="w-full rounded-[10px] border border-[#e6e9f0] bg-[#fafbfe] p-3 text-xs text-black outline-none focus:border-[#8072eb] focus:shadow-[0_0_0_3px_#7869e817]" name="dueDate" type="date" />
            </label>

            <label className="mb-3.75 grid gap-2 text-xs font-bold text-black">
              Description
              <textarea
                className="w-full rounded-[10px] border border-[#e6e9f0] bg-[#fafbfe] p-3 text-xs text-black outline-none focus:border-[#8072eb] focus:shadow-[0_0_0_3px_#7869e817]"
                name="description"
                rows={3}
                maxLength={1000}
                placeholder="Describe task requirements..."
                onInput={() => clearField("description")}
              />
              {fieldErrors.description && (
                <span className="mt-1 block text-xs font-bold text-red-600">
                  {fieldErrors.description}
                </span>
              )}
            </label>

            {activeEmployees.length === 0 && (
              <p className="mt-3.75 text-xs font-semibold text-[#d94747]">
                No active employees available. Add an active employee first.
              </p>
            )}

            {error && <p className="mt-3.75 text-xs font-semibold text-[#d94747]">{error}</p>}

            <div className="mt-5.5 flex justify-end gap-2.5">
              <button
                type="button"
                className="rounded-[10px] border-0 bg-[#f0f1f6] px-4 py-2.75 text-xs font-bold text-black disabled:opacity-60 disabled:cursor-not-allowed"
                onClick={() => setAssignOpen(false)}
                disabled={loading}
              >
                Cancel
              </button>

              <button
                className="rounded-[10px] border-0 bg-[#6258e8] px-4 py-2.75 text-xs font-bold text-white disabled:opacity-60 disabled:cursor-not-allowed"
                disabled={loading || activeEmployees.length === 0}
              >
                {loading ? "Assigning..." : "Assign Task"}
              </button>
            </div>
          </form>
        </div>
      )}

      {success && <p className="mt-3.75 text-xs font-semibold text-[#168654]">{success}</p>}
      {error && !assignOpen && <p className="mt-3.75 text-xs font-semibold text-[#d94747]">{error}</p>}

      <section className="rounded-[18px] border border-[#e8ebf2] bg-white p-6 shadow-[0_5px_22px_#25304b07] max-[560px]:p-3.75">
        <div className="mb-5.5 flex items-center justify-between gap-3.75">
          <div>
            <h2>All Tasks</h2>
            <p className="text-xs text-black">View employee assignments and update progress.</p>
          </div>
          <span className="rounded-full bg-[#efedff] px-3 py-2.25 text-[11px] font-bold text-[#6258d5]">{tasks.length} Tasks</span>
        </div>

        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                <th className={thClass}>TASK</th>
                <th className={thClass}>EMPLOYEE</th>
                <th className={thClass}>PRIORITY</th>
                <th className={thClass}>DUE DATE</th>
                <th className={thClass}>STATUS</th>
                <th className={thClass}>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {tasks.map((task) => (
                <tr key={task.id} className="hover:bg-[#fafaff]">
                  <td className={tdClass}>
                    <strong className="block font-bold text-black">{task.title}</strong>
                    <small className="mt-1.25 block max-w-60 overflow-hidden text-ellipsis text-black">{task.description || "No description"}</small>
                  </td>

                  <td className={tdClass}>{task.employeeName}</td>

                  <td className={tdClass}>
                    <span
                      className={`rounded-full border-0 px-2.75 py-1.75 text-[10px] font-bold capitalize ${priorityStyles[task.priority]}`}
                    >
                      {task.priority}
                    </span>
                  </td>

                  <td className={tdClass}>{task.dueDate || "Not set"}</td>

                  <td className={tdClass}>
                    <select
                      aria-label={`Status of ${task.title}`}
                      value={task.status}
                      disabled={updatingId === task.id}
                      onChange={(event) =>
                        handleStatusChange(
                          task.id,
                          event.target.value as TaskStatus
                        )
                      }
                      className={`cursor-pointer rounded-full border-0 px-2.75 py-1.75 text-[10px] font-bold capitalize disabled:cursor-wait disabled:opacity-50 ${statusStyles[task.status]}`}
                    >
                      <option value="pending">Pending</option>
                      <option value="active">Active</option>
                      <option value="completed">Completed</option>
                    </select>
                  </td>

                  <td className={tdClass}>
                    <TaskActions task={task} employees={employees} />
                  </td>
                </tr>
              ))}

              {tasks.length === 0 && (
                <tr>
                  <td colSpan={6} className="flex flex-col items-center gap-2.25 p-11.25 text-center text-black">
                    <ClipboardList size={35} />
                    <strong>No tasks available</strong>
                    <span>Create your first task above.</span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof ClipboardList;
  label: string;
  value: number;
}) {
  return (
    <article className="flex items-center gap-3.75 rounded-[17px] border border-[#e8ebf2] bg-white p-5.25 shadow-[0_5px_22px_#25304b07] max-[560px]:p-3.5">
      <div className="grid h-11.25 w-11.25 place-items-center rounded-[13px] bg-[#efedff] text-[#6958dd]">
        <Icon size={21} />
      </div>
      <div>
        <p className="m-0 mb-1.5 text-[11px] text-black">{label}</p>
        <strong className="text-[26px] font-extrabold max-[560px]:text-[22px]">{value}</strong>
      </div>
    </article>
  );
}
