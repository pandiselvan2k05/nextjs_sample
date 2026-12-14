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
  Pencil,
  Trash2,
  X,
} from "lucide-react";

import { authFetch } from "@/lib/authfetch";
import type { TaskResponse, TaskStatus, EmployeeResponse } from "@/types";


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

  const activeEmployees = employees.filter(
    (employee) => employee.status === "active"
  );

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);

    setLoading(true);
    setError("");
    setSuccess("");

    const payload = {
      title: String(formData.get("title") ?? ""),
      description: String(formData.get("description") ?? ""),
      employeeId: String(formData.get("employeeId") ?? ""),
      priority: String(formData.get("priority") ?? "medium"),
      dueDate: String(formData.get("dueDate") ?? "") || null,
    };

    try {
      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Unable to assign task");
      }

      form.reset();
      setSuccess("Task assigned successfully!");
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
    <div className={"mgr-page"}>
      <header className={"mgr-heading"}>
        <div>
          <span className={"mgr-eyebrow"}>WORK MANAGEMENT</span>
          <h1>Task Management</h1>
          <p>Assign tasks and monitor your team&apos;s progress.</p>
        </div>

        <button
          type="button"
          className={"mgr-refresh"}
          onClick={() => router.refresh()}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </header>

      <section className={"mgr-stats"}>
        <Stat icon={ClipboardList} label="Total Tasks" value={counts.total} />
        <Stat icon={Clock} label="Pending" value={counts.pending} />
        <Stat icon={Activity} label="Active" value={counts.active} />
        <Stat
          icon={CheckCircle2}
          label="Completed"
          value={counts.completed}
        />
      </section>

      <section className={"mgr-panel"}>
        <div className={"mgr-panelHeading"}>
          <div>
            <h2>
              <Plus size={19} /> Assign New Task
            </h2>
            <p>Create a task and assign it to an employee.</p>
          </div>
        </div>

        <form onSubmit={handleCreate} className={"mgr-form"}>
          <label>
            Task Title
            <input
              name="title"
              required
              minLength={3}
              maxLength={100}
              placeholder="Enter task title"
            />
          </label>

          <label>
            Assign Employee
            <select name="employeeId" required defaultValue="">
              <option value="" disabled>
                Select employee
              </option>
              {activeEmployees.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employee.name} – {employee.department}
                </option>
              ))}
            </select>
          </label>

          <label>
            Priority
            <select name="priority" defaultValue="medium">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>

          <label>
            Due Date
            <input name="dueDate" type="date" />
          </label>

          <label className={"mgr-fullWidth"}>
            Description
            <textarea
              name="description"
              rows={3}
              maxLength={1000}
              placeholder="Describe task requirements..."
            />
          </label>

          <button
            className={"mgr-submit"}
            disabled={loading || activeEmployees.length === 0}
          >
            {loading ? "Assigning..." : "Assign Task"}
            <Plus size={17} />
          </button>
        </form>

        {activeEmployees.length === 0 && (
          <p className={"mgr-error"}>
            No active employees available. Add an active employee first.
          </p>
        )}

        {success && <p className={"mgr-success"}>{success}</p>}
        {error && <p className={"mgr-error"}>{error}</p>}
      </section>

      <section className={"mgr-panel"}>
        <div className={"mgr-panelHeading"}>
          <div>
            <h2>All Tasks</h2>
            <p>View employee assignments and update progress.</p>
          </div>
          <span className={"mgr-resultCount"}>{tasks.length} Tasks</span>
        </div>

        <div className={"mgr-tableWrap"}>
          <table>
            <thead>
              <tr>
                <th>TASK</th>
                <th>EMPLOYEE</th>
                <th>PRIORITY</th>
                <th>DUE DATE</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {tasks.map((task) => (
                <tr key={task.id}>
                  <td>
                    <strong>{task.title}</strong>
                    <small>{task.description || "No description"}</small>
                  </td>

                  <td>{task.employeeName}</td>

                  <td>
                    <span
                      className={`${"mgr-priority"} ${`mgr-${task.priority}`}`}
                    >
                      {task.priority}
                    </span>
                  </td>

                  <td>{task.dueDate || "Not set"}</td>

                  <td>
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
                      className={`${"mgr-status"} ${`mgr-${task.status}`}`}
                    >
                      <option value="pending">Pending</option>
                      <option value="active">Active</option>
                      <option value="completed">Completed</option>
                    </select>
                  </td>

                  <td>
                    <TaskActions task={task} employees={employees} />
                  </td>
                </tr>
              ))}

              {tasks.length === 0 && (
                <tr>
                  <td colSpan={6} className={"mgr-empty"}>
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
    <article className={"mgr-stat"}>
      <div className={"mgr-statIcon"}>
        <Icon size={21} />
      </div>
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
      </div>
    </article>
  );
}

// ----- Admin task edit/delete (merged) -----
function TaskActions({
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

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    const form = new FormData(event.currentTarget);
    const payload = {
      title: form.get("title"),
      description: form.get("description"),
      employeeId: form.get("employeeId"),
      priority: form.get("priority"),
      dueDate: form.get("dueDate") || null,
    };

    try {
      const response = await fetch(`/api/tasks?id=${task.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();

      if (!response.ok) throw new Error(result.message);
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
      <div className={"mgr-actions"}>
        <button
          className={"mgr-edit"}
          onClick={() => setEditOpen(true)}
          aria-label="Edit task"
        >
          <Pencil size={16} />
        </button>

        <button
          className={"mgr-delete"}
          onClick={() => setDeleteOpen(true)}
          aria-label="Delete task"
        >
          <Trash2 size={16} />
        </button>
      </div>

      {editOpen && (
        <div className={"mgr-overlay"}>
          <form className={"mgr-modal"} onSubmit={handleUpdate}>
            <div className={"mgr-header"}>
              <h2>Edit Task</h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label="Close"
              >
                <X />
              </button>
            </div>

            <label>
              Task Title
              <input name="title" defaultValue={task.title} required />
            </label>

            <label>
              Assign Employee
              <select name="employeeId" defaultValue={task.employeeId}>
                {employees
                  .filter((e) => e.status === "active")
                  .map((employee) => (
                    <option key={employee.id} value={employee.id}>
                      {employee.name}
                    </option>
                  ))}
              </select>
            </label>

            <label>
              Description
              <textarea name="description" defaultValue={task.description} />
            </label>

            <label>
              Priority
              <select name="priority" defaultValue={task.priority}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </label>

            <label>
              Due Date
              <input
                type="date"
                name="dueDate"
                defaultValue={task.dueDate ?? ""}
              />
            </label>

            {error && <p className={"mgr-error"}>{error}</p>}

            <div className={"mgr-footer"}>
              <button
                type="button"
                className={"mgr-cancel"}
                onClick={() => setEditOpen(false)}
              >
                Cancel
              </button>

              <button className={"mgr-save"} disabled={loading}>
                {loading ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {deleteOpen && (
        <div className={"mgr-overlay"}>
          <div className={"mgr-confirm"}>
            <div className={"mgr-warning"}>
              <Trash2 size={24} />
            </div>

            <h2>Delete Task?</h2>
            <p>Are you sure you want to delete {task.title}?</p>

            {error && <p className={"mgr-error"}>{error}</p>}

            <div className={"mgr-footer"}>
              <button
                type="button"
                className={"mgr-cancel"}
                onClick={() => setDeleteOpen(false)}
                disabled={loading}
              >
                Cancel
              </button>

              <button
                className={"mgr-danger"}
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

  if (status === "completed") return <span className="emp-done">Completed ✓</span>;

  return (
    <button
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
