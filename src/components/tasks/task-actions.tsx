"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2, X } from "lucide-react";

import { authFetch, getServerFieldErrors } from "@/lib/authfetch";
import type { TaskResponse, EmployeeResponse } from "@/lib/types";

type FieldErrors = Record<string, string>;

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

// ----- Admin task edit/delete (merged) -----
export function TaskActions({
  task,
  employees,
}: {
  task: TaskResponse;
  employees: EmployeeResponse[];
}) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  function clearField(field: string) {
    setFieldErrors((prev) =>
      prev[field] ? { ...prev, [field]: "" } : prev
    );
  }

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const form = new FormData(event.currentTarget);
    const payload = {
      title: form.get("title"),
      description: form.get("description"),
      employeeId: form.get("employeeId"),
      priority: form.get("priority"),
      dueDate: form.get("dueDate") || null,
    };

    const validationErrors = validateTaskFields(payload);

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    setLoading(true);
    setFieldErrors({});

    try {
      const response = await fetch(`/api/tasks?id=${task.id}`, {
        method: "PUT",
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

        throw new Error(result.message || "Update failed");
      }
      setEditOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`/api/tasks?id=${task.id}`, {
        method: "DELETE",
      });
      const result = await response.json();

      if (!response.ok) throw new Error(result.message);
      setDeleteOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="flex gap-1.75">
        <button
          className="grid h-8.5 w-8.5 place-items-center rounded-[10px] border-0 bg-[#efedff] text-[#6258d5] transition hover:-translate-y-0.5"
          onClick={() => {
            setFieldErrors({});
            setEditOpen(true);
          }}
          aria-label="Edit task"
        >
          <Pencil size={16} />
        </button>

        <button
          className="grid h-8.5 w-8.5 place-items-center rounded-[10px] border-0 bg-[#fff0ed] text-[#d74c4c] transition hover:-translate-y-0.5"
          onClick={() => setDeleteOpen(true)}
          aria-label="Delete task"
        >
          <Trash2 size={16} />
        </button>
      </div>

      {editOpen && (
        <div className="fixed inset-0 z-200 grid place-items-center bg-[#111827a8] p-4.5 backdrop-blur-[7px]">
          <form className="max-h-[90vh] w-[min(100%,460px)] overflow-y-auto rounded-[20px] bg-white p-6.25 shadow-[0_25px_80px_#0003]" onSubmit={handleUpdate} noValidate>
            <div className="mb-5.5 flex items-center justify-between">
              <h2>Edit Task</h2>
              <button
                type="button"
                className="border-0 bg-transparent"
                onClick={() => setEditOpen(false)}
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
                defaultValue={task.title}
                required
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
                defaultValue={task.employeeId}
                onChange={() => clearField("employeeId")}
              >
                {employees
                  .filter((e) => e.status === "active")
                  .map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.name}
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
              Description
              <textarea
                className="w-full rounded-[10px] border border-[#e6e9f0] bg-[#fafbfe] p-3 text-xs text-black outline-none focus:border-[#8072eb] focus:shadow-[0_0_0_3px_#7869e817]"
                name="description"
                defaultValue={task.description}
                onInput={() => clearField("description")}
              />
              {fieldErrors.description && (
                <span className="mt-1 block text-xs font-bold text-red-600">
                  {fieldErrors.description}
                </span>
              )}
            </label>

            <label className="mb-3.75 grid gap-2 text-xs font-bold text-black">
              Priority
              <select name="priority" defaultValue={task.priority}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </label>

            <label className="mb-3.75 grid gap-2 text-xs font-bold text-black">
              Due Date
              <input
                className="w-full rounded-[10px] border border-[#e6e9f0] bg-[#fafbfe] p-3 text-xs text-black outline-none focus:border-[#8072eb] focus:shadow-[0_0_0_3px_#7869e817]"
                type="date"
                name="dueDate"
                defaultValue={task.dueDate ?? ""}
              />
            </label>

            {error && <p className="mt-3.75 text-xs font-semibold text-[#d94747]">{error}</p>}

            <div className="mt-5.5 flex justify-end gap-2.5">
              <button
                type="button"
                className="rounded-[10px] border-0 bg-[#f0f1f6] px-4 py-2.75 text-xs font-bold text-black disabled:opacity-60 disabled:cursor-not-allowed"
                onClick={() => setEditOpen(false)}
              >
                Cancel
              </button>

              <button className="rounded-[10px] border-0 bg-[#6258e8] px-4 py-2.75 text-xs font-bold text-white disabled:opacity-60 disabled:cursor-not-allowed" disabled={loading}>
                {loading ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteOpen && (
        <div className="fixed inset-0 z-200 grid place-items-center bg-[#111827a8] p-4.5 backdrop-blur-[7px]">
          <div className="max-h-[90vh] w-[min(100%,460px)] overflow-y-auto rounded-[20px] bg-white p-6.25 text-center shadow-[0_25px_80px_#0003]">
            <div className="mx-auto mb-4.25 grid h-13 w-13 place-items-center rounded-[15px] bg-[#fff0ed] text-[#d74c4c]">
              <Trash2 size={24} />
            </div>

            <h2 className="m-0 flex items-center gap-2 text-[19px] font-bold text-black">Delete Task?</h2>
            <p className="text-[13px] leading-[1.6] text-black">Are you sure you want to delete {task.title}?</p>

            {error && <p className="mt-3.75 text-xs font-semibold text-[#d94747]">{error}</p>}

            <div className="mt-5.5 flex justify-end gap-2.5">
              <button
                type="button"
                className="rounded-[10px] border-0 bg-[#f0f1f6] px-4 py-2.75 text-xs font-bold text-black disabled:opacity-60 disabled:cursor-not-allowed"
                onClick={() => setDeleteOpen(false)}
                disabled={loading}
              >
                Cancel
              </button>

              <button
                className="rounded-[10px] border-0 bg-[#d94b4b] px-4 py-2.75 text-xs font-bold text-white disabled:opacity-60 disabled:cursor-not-allowed"
                onClick={handleDelete}
                disabled={loading}
              >
                {loading ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// ----- Employee start/complete (merged) -----

export function EmployeeTaskActions({
  id,
  status,
}: {
  id: string;
  status: "pending" | "active" | "completed";
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function update(status: "active" | "completed") {
    setLoading(true);

    try {
      const response = await authFetch(`/api/tasks?id=${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      if (!response.ok) {
        alert("Task update failed");
        return;
      }

      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  if (status === "completed") return <span className="mt-1.5 text-xs font-bold text-[#218b58]">Completed ✓</span>;

  return (
    <button
      className="mt-1.5 rounded-[10px] border-0 bg-[#6258e8] px-3.5 py-2.5 text-xs font-bold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
      disabled={loading}
      onClick={() => update(status === "pending" ? "active" : "completed")}
    >
      {loading
        ? "Updating..."
        : status === "pending"
          ? "Start Task"
          : "Complete Task"}
    </button>
  );
}
