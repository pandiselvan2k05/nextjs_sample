"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, X } from "lucide-react";

import { authFetch, getServerFieldErrors } from "@/lib/authfetch";
import type { EmployeeResponse } from "@/lib/types";

type FieldErrors = Record<string, string>;

function validateEmployeeFields(
  data: {
    name?: unknown;
    email?: unknown;
    department?: unknown;
    designation?: unknown;
  },
  includeEmail = true
): FieldErrors {
  const errors: FieldErrors = {};

  if (String(data.name ?? "").trim().length < 2) {
    errors.name = "Name must be at least 2 characters";
  }

  if (
    includeEmail &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(data.email ?? "").trim())
  ) {
    errors.email = "Enter a valid email address";
  }

  if (String(data.department ?? "").trim().length < 2) {
    errors.department = "Department must be at least 2 characters";
  }

  if (String(data.designation ?? "").trim().length < 2) {
    errors.designation = "Designation must be at least 2 characters";
  }

  return errors;
}

// ----- Create -----
export function EmployeeCreateModal() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  function clearField(field: string) {
    setFieldErrors((prev) =>
      prev[field] ? { ...prev, [field]: "" } : prev
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const values = Object.fromEntries(new FormData(event.currentTarget));
    const validationErrors = validateEmployeeFields(values);

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    setLoading(true);
    setFieldErrors({});

    try {
      const response = await authFetch("/api/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const result = await response.json();

      if (!response.ok) {
        const serverErrors = getServerFieldErrors(result);

        if (Object.keys(serverErrors).length > 0) {
          setFieldErrors(serverErrors);
          return;
        }

        throw new Error(result.message || "Employee creation failed");
      }

      setOpen(false);
      router.refresh();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        className="flex items-center gap-2.25 rounded-xl border-0 bg-[linear-gradient(110deg,#7567ec,#5145c8)] px-4.5 py-3 text-xs font-bold text-white shadow-[0_7px_18px_#6258e83d] transition hover:-translate-y-0.5 hover:shadow-[0_10px_24px_#6258e850]"
        onClick={() => {
          setFieldErrors({});
          setOpen(true);
        }}
      >
        <Plus size={18} /> Add Employee
      </button>

      {open && (
        <div className="fixed inset-0 z-100 grid place-items-center bg-[#111827a8] p-4.5 backdrop-blur-[7px]">
          <form className="relative flex w-[min(100%,500px)] flex-col gap-3.5 rounded-[20px] border border-[#ffffff80] bg-white p-6.5 shadow-[0_25px_80px_#0003] animate-[appear_0.2s_ease]" onSubmit={handleSubmit} noValidate>
            <div className="mb-2.5 flex items-start justify-between">
              <div>
                <h2>Add New Employee</h2>
                <p>Enter employee information below.</p>
              </div>

              <button
                type="button"
                className="absolute right-4 top-3.5 border-0 bg-transparent text-[25px] text-black"
                onClick={() => setOpen(false)}
                aria-label="Close"
              >
                <X />
              </button>
            </div>

            <div className="grid gap-4.25">
              <label className="grid gap-2 text-xs font-bold text-black">
                Employee Name
                <input
                  className="h-11.25 w-full rounded-[11px] border border-[#e5e8f0] bg-[#fafbfe] px-3.25 text-[13px] text-black outline-none transition focus:border-[#8072eb] focus:bg-white focus:shadow-[0_0_0_4px_#7868e719]"
                  name="name"
                  placeholder="Enter full name"
                  required
                  onInput={() => clearField("name")}
                />
                {fieldErrors.name && (
                  <span className="mt-1 block text-xs font-bold text-red-600">{fieldErrors.name}</span>
                )}
              </label>

              <label className="grid gap-2 text-xs font-bold text-black">
                Email Address
                <input
                  className="h-11.25 w-full rounded-[11px] border border-[#e5e8f0] bg-[#fafbfe] px-3.25 text-[13px] text-black outline-none transition focus:border-[#8072eb] focus:bg-white focus:shadow-[0_0_0_4px_#7868e719]"
                  name="email"
                  type="email"
                  placeholder="employee@example.com"
                  required
                  onInput={() => clearField("email")}
                />
                {fieldErrors.email && (
                  <span className="mt-1 block text-xs font-bold text-red-600">{fieldErrors.email}</span>
                )}
              </label>

              <label className="grid gap-2 text-xs font-bold text-black">
                Department
                <input
                  className="h-11.25 w-full rounded-[11px] border border-[#e5e8f0] bg-[#fafbfe] px-3.25 text-[13px] text-black outline-none transition focus:border-[#8072eb] focus:bg-white focus:shadow-[0_0_0_4px_#7868e719]"
                  name="department"
                  placeholder="Development"
                  required
                  onInput={() => clearField("department")}
                />
                {fieldErrors.department && (
                  <span className="mt-1 block text-xs font-bold text-red-600">
                    {fieldErrors.department}
                  </span>
                )}
              </label>

              <label className="grid gap-2 text-xs font-bold text-black">
                Designation
                <input
                  className="h-11.25 w-full rounded-[11px] border border-[#e5e8f0] bg-[#fafbfe] px-3.25 text-[13px] text-black outline-none transition focus:border-[#8072eb] focus:bg-white focus:shadow-[0_0_0_4px_#7868e719]"
                  name="designation"
                  placeholder="Frontend Developer"
                  required
                  onInput={() => clearField("designation")}
                />
                {fieldErrors.designation && (
                  <span className="mt-1 block text-xs font-bold text-red-600">
                    {fieldErrors.designation}
                  </span>
                )}
              </label>
            </div>

            {error && <p className="mt-1.5 text-xs text-[#dc4444]">{error}</p>}

            <div className="mt-3.5 flex justify-end gap-2.5">
              <button
                type="button"
                className="rounded-[10px] border-0 bg-[#f1f2f7] px-4 py-2.75 text-xs font-bold text-black disabled:opacity-60 disabled:cursor-not-allowed"
                onClick={() => setOpen(false)}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="rounded-[10px] border-0 bg-[#6258e8] px-4 py-2.75 text-xs font-bold text-white disabled:opacity-60 disabled:cursor-not-allowed"
                disabled={loading}
              >
                {loading ? "Saving..." : "Create Employee"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

// ----- Edit / Delete -----
export function EmployeeActions({ employee }: { employee: EmployeeResponse }) {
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

    const values = Object.fromEntries(new FormData(event.currentTarget));
    const validationErrors = validateEmployeeFields(values, false);

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    setLoading(true);
    setFieldErrors({});

    try {
      const response = await authFetch(`/api/employees?id=${employee.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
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
      const response = await authFetch(`/api/employees?id=${employee.id}`, {
        method: "DELETE",
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Delete failed");
      }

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
      <div className="flex gap-2">
        <button
          className="grid h-8.75 w-8.75 place-items-center rounded-[10px] border-0 bg-[#eeedff] text-[#6656d7] transition hover:-translate-y-0.5"
          onClick={() => {
            setFieldErrors({});
            setEditOpen(true);
          }}
          aria-label="Edit employee"
        >
          <Pencil size={16} />
        </button>

        <button
          className="grid h-8.75 w-8.75 place-items-center rounded-[10px] border-0 bg-[#fff0ed] text-[#dc5757] transition hover:-translate-y-0.5"
          onClick={() => setDeleteOpen(true)}
          aria-label="Delete employee"
        >
          <Trash2 size={16} />
        </button>
      </div>

      {editOpen && (
        <div className="fixed inset-0 z-100 grid place-items-center bg-[#111827a8] p-4.5 backdrop-blur-[7px]">
          <form className="relative flex w-[min(100%,500px)] flex-col gap-3.5 rounded-[20px] border border-[#ffffff80] bg-white p-6.5 shadow-[0_25px_80px_#0003] animate-[appear_0.2s_ease]" onSubmit={handleUpdate} noValidate>
            <div className="mb-2.5 flex items-start justify-between">
              <h2>Edit Employee</h2>
              <button
                type="button"
                className="border-0 bg-transparent text-black"
                onClick={() => setEditOpen(false)}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <label className="grid gap-2 text-xs font-bold text-black">
              Employee Name
              <input
                  className="h-11.25 w-full rounded-[11px] border border-[#e5e8f0] bg-[#fafbfe] px-3.25 text-[13px] text-black outline-none transition focus:border-[#8072eb] focus:bg-white focus:shadow-[0_0_0_4px_#7868e719]"
                name="name"
                defaultValue={employee.name}
                required
                onInput={() => clearField("name")}
              />
              {fieldErrors.name && (
                <span className="mt-1 block text-xs font-bold text-red-600">{fieldErrors.name}</span>
              )}
            </label>

            <label className="grid gap-2 text-xs font-bold text-black">
              Department
              <input
                  className="h-11.25 w-full rounded-[11px] border border-[#e5e8f0] bg-[#fafbfe] px-3.25 text-[13px] text-black outline-none transition focus:border-[#8072eb] focus:bg-white focus:shadow-[0_0_0_4px_#7868e719]"
                name="department"
                defaultValue={employee.department}
                required
                onInput={() => clearField("department")}
              />
              {fieldErrors.department && (
                <span className="mt-1 block text-xs font-bold text-red-600">
                  {fieldErrors.department}
                </span>
              )}
            </label>

            <label className="grid gap-2 text-xs font-bold text-black">
              Designation
              <input
                  className="h-11.25 w-full rounded-[11px] border border-[#e5e8f0] bg-[#fafbfe] px-3.25 text-[13px] text-black outline-none transition focus:border-[#8072eb] focus:bg-white focus:shadow-[0_0_0_4px_#7868e719]"
                name="designation"
                defaultValue={employee.designation}
                required
                onInput={() => clearField("designation")}
              />
              {fieldErrors.designation && (
                <span className="mt-1 block text-xs font-bold text-red-600">
                  {fieldErrors.designation}
                </span>
              )}
            </label>

            <label className="grid gap-2 text-xs font-bold text-black">
              Status
              <select className="h-11.25 w-full rounded-[11px] border border-[#e5e8f0] bg-[#fafbfe] px-3.25 text-[13px] text-black outline-none transition focus:border-[#8072eb] focus:bg-white focus:shadow-[0_0_0_4px_#7868e719]" name="status" defaultValue={employee.status}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>

            {error && <p className="mt-1.5 text-xs text-[#dc4444]">{error}</p>}

            <div className="mt-3.5 flex justify-end gap-2.5">
              <button
                type="button"
                className="rounded-[10px] border-0 bg-[#f1f2f7] px-4 py-2.75 text-xs font-bold text-black disabled:opacity-60 disabled:cursor-not-allowed"
                onClick={() => setEditOpen(false)}
              >
                Cancel
              </button>

              <button className="rounded-[10px] border-0 bg-[#6258e8] px-4 py-2.75 text-xs font-bold text-white disabled:opacity-60 disabled:cursor-not-allowed" disabled={loading}>
                {loading ? "Updating..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteOpen && (
        <div className="fixed inset-0 z-100 grid place-items-center bg-[#111827a8] p-4.5 backdrop-blur-[7px]">
          <div className="relative flex w-[min(100%,440px)] flex-col items-stretch gap-3.5 rounded-[20px] border border-[#ffffff80] bg-white p-6.5 text-center shadow-[0_25px_80px_#0003] animate-[appear_0.2s_ease]">
            <div className="mx-auto mb-4 grid h-13.75 w-13.75 place-items-center rounded-[17px] bg-[#fff0ed] text-[#dc5757]">
              <Trash2 size={25} />
            </div>

            <h2 className="m-0 text-xl font-extrabold text-black">Delete Employee?</h2>
            <p className="text-[13px] leading-[1.7] text-black">
              Are you sure you want to delete{" "}
              <strong>{employee.name}</strong>? This action cannot be
              undone.
            </p>

            {error && <p className="mt-1.5 text-xs text-[#dc4444]">{error}</p>}

            <div className="mt-3.5 flex justify-end gap-2.5">
              <button
                type="button"
                className="rounded-[10px] border-0 bg-[#f1f2f7] px-4 py-2.75 text-xs font-bold text-black disabled:opacity-60 disabled:cursor-not-allowed"
                onClick={() => setDeleteOpen(false)}
                disabled={loading}
              >
                Cancel
              </button>

              <button
                className="rounded-[10px] border-0 bg-[#dc4848] px-4 py-2.75 text-xs font-bold text-white disabled:opacity-60 disabled:cursor-not-allowed"
                onClick={handleDelete}
                disabled={loading}
              >
                {loading ? "Deleting..." : "Yes, Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
