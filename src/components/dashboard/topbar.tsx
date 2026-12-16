"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, ChevronDown, CircleUserRound, Search } from "lucide-react";

import { authFetch } from "@/lib/authfetch";
import { getTodayDateKey } from "@/components/attendance/panel";
import type { EmployeeResponse } from "@/lib/types";

export type TopbarMenu = "search" | "notifications" | "profile";

interface TopbarMenuProps {
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
}

interface TopbarNotification {
  id: string;
  message: string;
  href: string;
}

interface ProfileUser {
  name: string;
  email: string;
  role: string;
  employeeId?: string | null;
}

const topbarIconButtonClass =
  "flex h-10 w-10 items-center justify-center rounded-full text-black transition hover:bg-slate-100 hover:text-black";

const topbarPanelClass =
  "absolute right-0 top-full z-50 mt-3 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-3 text-left shadow-xl";

export function TopbarSearch({ open, onToggle, onClose }: TopbarMenuProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [employees, setEmployees] = useState<EmployeeResponse[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!open || loaded) return;

    let cancelled = false;

    async function loadEmployees() {
      try {
        const response = await authFetch("/api/employees");
        const result = await response.json();

        if (!cancelled && Array.isArray(result.data)) {
          setEmployees(result.data);
        }
      } catch {
        if (!cancelled) setEmployees([]);
      } finally {
        if (!cancelled) setLoaded(true);
      }
    }

    void loadEmployees();

    return () => {
      cancelled = true;
    };
  }, [open, loaded]);

  const keyword = query.trim().toLowerCase();
  const results = keyword
    ? employees
        .filter((employee) =>
          [employee.name, employee.email, employee.department, employee.designation]
            .some((value) => value.toLowerCase().includes(keyword))
        )
        .slice(0, 6)
    : [];

  function goToEmployee(employee: EmployeeResponse) {
    onClose();
    setQuery("");
    router.push(`/admin/employees?q=${encodeURIComponent(employee.name)}`);
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        className={topbarIconButtonClass}
        aria-label="Search employees"
      >
        <Search size={20} />
      </button>

      {open && (
        <>
          <button
            type="button"
            onClick={onClose}
            className="fixed inset-0 z-40 cursor-default"
            aria-label="Close search"
          />
          <div className={topbarPanelClass}>
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && results[0]) {
                  goToEmployee(results[0]);
                }
              }}
              placeholder="Search employees..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-black"
            />

            <div className="mt-2 max-h-72 overflow-y-auto">
              {!keyword ? (
                <p className="px-3 py-2 text-xs text-black">
                  Search by name, email or department
                </p>
              ) : results.length === 0 ? (
                <p className="px-3 py-2 text-sm text-black">
                  {loaded ? "No employees found" : "Searching..."}
                </p>
              ) : (
                results.map((employee) => (
                  <button
                    key={employee.id}
                    type="button"
                    onClick={() => goToEmployee(employee)}
                    className="block w-full rounded-lg px-3 py-2 text-left hover:bg-slate-50"
                  >
                    <span className="block truncate text-sm font-semibold text-black">
                      {employee.name}
                    </span>
                    <span className="block truncate text-xs text-black">
                      {employee.email} · {employee.department}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function TopbarNotifications({ open, onToggle, onClose }: TopbarMenuProps) {
  const router = useRouter();
  const [items, setItems] = useState<TopbarNotification[] | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadNotifications() {
      async function parseJson(request: Promise<Response>) {
        const response = await request;
        return response.json();
      }

      const settled = await Promise.allSettled([
        parseJson(authFetch("/api/tasks")),
        parseJson(authFetch(`/api/attendance?date=${getTodayDateKey()}`)),
        parseJson(authFetch("/api/employees")),
      ]);

      if (cancelled) return;

      function dataAt(index: number): Array<Record<string, string>> {
        const result = settled[index];
        if (result.status !== "fulfilled") return [];
        const data = result.value?.data;
        return Array.isArray(data) ? data : [];
      }

      const pendingTasks = dataAt(0).filter((task) => task.status === "pending").length;
      const attendanceRows = dataAt(1);
      const notCheckedIn = attendanceRows.filter(
        (row) => row.status === "not_checked_in"
      ).length;
      const checkedOut = attendanceRows.filter(
        (row) => row.status === "checked_out"
      ).length;
      const inactiveEmployees = dataAt(2).filter(
        (employee) => employee.status === "inactive"
      ).length;

      const next: TopbarNotification[] = [];

      if (pendingTasks > 0) {
        next.push({
          id: "pending-tasks",
          message: `${pendingTasks} ${pendingTasks === 1 ? "task" : "tasks"} pending`,
          href: "/admin/tasks",
        });
      }

      if (notCheckedIn > 0) {
        next.push({
          id: "not-checked-in",
          message: `${notCheckedIn} ${notCheckedIn === 1 ? "employee" : "employees"} not checked in today`,
          href: "/admin/attendance",
        });
      }

      if (checkedOut > 0) {
        next.push({
          id: "checked-out",
          message: `${checkedOut} ${checkedOut === 1 ? "employee" : "employees"} completed check-out today`,
          href: "/admin/attendance",
        });
      }

      if (inactiveEmployees > 0) {
        next.push({
          id: "inactive-employees",
          message: `${inactiveEmployees} inactive ${inactiveEmployees === 1 ? "employee" : "employees"}`,
          href: "/admin/employees",
        });
      }

      setItems(next);
    }

    void loadNotifications();

    return () => {
      cancelled = true;
    };
  }, [open]);

  function goTo(href: string) {
    onClose();
    router.push(href);
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        className={`${topbarIconButtonClass} relative`}
        aria-label="Notifications"
      >
        <Bell size={20} />
        {items && items.length > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {items.length}
          </span>
        )}
      </button>

      {open && (
        <>
          <button
            type="button"
            onClick={onClose}
            className="fixed inset-0 z-40 cursor-default"
            aria-label="Close notifications"
          />
          <div className={topbarPanelClass}>
            <div className="flex items-center justify-between px-2 py-1">
              <h2 className="text-sm font-bold text-black">Notifications</h2>
              <span className="text-xs font-semibold text-black">
                {items ? items.length : "..."}
              </span>
            </div>

            <div className="mt-1 max-h-72 overflow-y-auto">
              {items === null ? (
                <p className="px-3 py-3 text-sm text-black">
                  Loading notifications...
                </p>
              ) : items.length === 0 ? (
                <p className="px-3 py-3 text-sm text-black">
                  You&apos;re all caught up.
                </p>
              ) : (
                items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goTo(item.href)}
                    className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-black hover:bg-slate-50 hover:text-black"
                  >
                    {item.message}
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export function ProfileMenu({ open, onToggle, onClose }: TopbarMenuProps) {
  const router = useRouter();
  const [user, setUser] = useState<ProfileUser | null>(null);
  const [showProfile, setShowProfile] = useState(false);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;

    async function loadUser() {
      try {
        const response = await authFetch("/api/auth/me");
        const result = await response.json();

        if (!cancelled && result?.data) {
          setUser(result.data);
        }
      } catch {
        if (!cancelled) setUser(null);
      }
    }

    void loadUser();

    return () => {
      cancelled = true;
    };
  }, [open]);

  async function logout() {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "same-origin",
    });

    onClose();
    router.replace("/login");
    router.refresh();
  }

  const initial = user?.name?.trim()?.charAt(0).toUpperCase() || "A";

  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        className={topbarIconButtonClass}
        aria-label="My Profile"
      >
        <CircleUserRound size={30} />
      </button>

      {open && (
        <>
          <button
            type="button"
            onClick={onClose}
            className="fixed inset-0 z-40 cursor-default"
            aria-label="Close profile menu"
          />
          <div className="absolute right-0 top-full z-50 mt-3 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-3 text-left shadow-xl">
            <div className="flex items-center gap-3 px-2 py-2">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white">
                {initial}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-black">
                  {user?.name ?? "My Profile"}
                </p>
                <p className="truncate text-xs text-black">
                  {user?.email ?? "Loading..."}
                </p>
                {user?.role && (
                  <p className="text-xs font-semibold capitalize text-black">
                    {user.role}
                  </p>
                )}
              </div>
            </div>

            <div className="my-2 border-t border-slate-200" />

            <button
              type="button"
              onClick={() => setShowProfile((value) => !value)}
              className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-black hover:bg-slate-50"
            >
              My Profile
              <ChevronDown
                size={16}
                className={`text-black transition-transform ${showProfile ? "rotate-180" : ""}`}
              />
            </button>

            {showProfile && (
              <div className="space-y-1.5 rounded-lg bg-slate-50 px-3 py-2.5 text-sm text-black">
                <p>
                  <span className="font-semibold text-black">Name:</span>{" "}
                  {user?.name ?? "-"}
                </p>
                <p>
                  <span className="font-semibold text-black">Email:</span>{" "}
                  {user?.email ?? "-"}
                </p>
                <p>
                  <span className="font-semibold text-black">Role:</span>{" "}
                  <span className="capitalize">{user?.role ?? "-"}</span>
                </p>
                {user?.employeeId && (
                  <p className="break-all text-xs">
                    <span className="font-semibold text-black">
                      Employee ID:
                    </span>{" "}
                    {user.employeeId}
                  </p>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={logout}
              className="mt-1 w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-red-600 hover:bg-red-50"
            >
              Logout
            </button>
          </div>
        </>
      )}
    </div>
  );
}
