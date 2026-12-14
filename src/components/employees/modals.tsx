"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, X } from "lucide-react";

import { authFetch } from "@/lib/authfetch";
import type { EmployeeResponse } from "@/types";


// ----- Create -----
export function EmployeeCreateModal() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const formData = new FormData(event.currentTarget);
      const response = await authFetch("/api/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(formData)),
      });
      const result = await response.json();

      if (!response.ok) {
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
      <button className={"empm-addButton"} onClick={() => setOpen(true)}>
        <Plus size={18} /> Add Employee
      </button>

      {open && (
        <div className={"empm-overlay"}>
          <form className={"empm-modal"} onSubmit={handleSubmit}>
            <div className={"empm-header"}>
              <div>
                <h2>Add New Employee</h2>
                <p>Enter employee information below.</p>
              </div>

              <button
                type="button"
                className={"empm-close"}
                onClick={() => setOpen(false)}
                aria-label="Close"
              >
                <X />
              </button>
            </div>

            <div className={"empm-fields"}>
              <label>
                Employee Name
                <input name="name" placeholder="Enter full name" required />
              </label>

              <label>
                Email Address
                <input
                  name="email"
                  type="email"
                  placeholder="employee@example.com"
                  required
                />
              </label>

              <label>
                Department
                <input name="department" placeholder="Development" required />
              </label>

              <label>
                Designation
                <input
                  name="designation"
                  placeholder="Frontend Developer"
                  required
                />
              </label>
            </div>

            {error && <p className={"empm-error"}>{error}</p>}

            <div className={"empm-footer"}>
              <button
                type="button"
                className={"empm-cancel"}
                onClick={() => setOpen(false)}
              >
                Cancel
              </button>

              <button
                type="submit"
                className={"empm-submit"}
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

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    const form = new FormData(event.currentTarget);

    try {
      const response = await authFetch(`/api/employees?id=${employee.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(form)),
      });
      const result = await response.json();

      if (!response.ok) {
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
      <div className={"empm-actions"}>
        <button
          className={"empm-editButton"}
          onClick={() => setEditOpen(true)}
          aria-label="Edit employee"
        >
          <Pencil size={16} />
        </button>

        <button
          className={"empm-deleteButton"}
          onClick={() => setDeleteOpen(true)}
          aria-label="Delete employee"
        >
          <Trash2 size={16} />
        </button>
      </div>

      {editOpen && (
        <div className={"empm-overlay"}>
          <form className={"empm-modal"} onSubmit={handleUpdate}>
            <div className={"empm-header"}>
              <h2>Edit Employee</h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <label>
              Employee Name
              <input name="name" defaultValue={employee.name} required />
            </label>

            <label>
              Department
              <input
                name="department"
                defaultValue={employee.department}
                required
              />
            </label>

            <label>
              Designation
              <input
                name="designation"
                defaultValue={employee.designation}
                required
              />
            </label>

            <label>
              Status
              <select name="status" defaultValue={employee.status}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>

            {error && <p className={"empm-error"}>{error}</p>}

            <div className={"empm-footer"}>
              <button
                type="button"
                className={"empm-cancel"}
                onClick={() => setEditOpen(false)}
              >
                Cancel
              </button>

              <button className={"empm-save"} disabled={loading}>
                {loading ? "Updating..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteOpen && (
        <div className={"empm-overlay"}>
          <div className={"empm-confirmModal"}>
            <div className={"empm-warningIcon"}>
              <Trash2 size={25} />
            </div>

            <h2>Delete Employee?</h2>
            <p>
              Are you sure you want to delete{" "}
              <strong>{employee.name}</strong>? This action cannot be
              undone.
            </p>

            {error && <p className={"empm-error"}>{error}</p>}

            <div className={"empm-footer"}>
              <button
                type="button"
                className={"empm-cancel"}
                onClick={() => setDeleteOpen(false)}
                disabled={loading}
              >
                Cancel
              </button>

              <button
                className={"empm-danger"}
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

// ----- Create Login -----
export function EmployeeAccountAction({
  employee,
}: {
  employee: EmployeeResponse;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const response = await authFetch(
        `/api/employees?id=${employee.id}&action=account`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        setMessage(result.message || "Account creation failed");
        return;
      }

      setMessage(`Login created for ${result.data.email}`);
      setPassword("");
      router.refresh();
    } catch {
      setMessage("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className={"empm-openButton"}
        disabled={!employee.email}
        onClick={() => {
          setMessage("");
          setOpen(true);
        }}
      >
        Create Login
      </button>

      {open && (
        <div className={"empm-overlay"}>
          <form className={"empm-modal"} onSubmit={handleSubmit}>
            <button
              type="button"
              className={"empm-close"}
              onClick={() => setOpen(false)}
            >
              ×
            </button>

            <h2>Create employee login</h2>

            <p>
              {employee.name} · {employee.email}
            </p>

            <label htmlFor={`password-${employee.id}`}>
              Temporary password
            </label>

            <input
              id={`password-${employee.id}`}
              type="password"
              minLength={8}
              maxLength={72}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              placeholder="Enter temporary password"
            />

            {message && <div className={"empm-message"}>{message}</div>}

            <button
              type="submit"
              className={"empm-submit"}
              disabled={loading}
            >
              {loading ? "Creating..." : "Create account"}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
