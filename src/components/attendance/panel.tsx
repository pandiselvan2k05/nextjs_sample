"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Clock3, RefreshCw } from "lucide-react";

import { authFetch } from "@/lib/authfetch";

type AttendanceStatus =
  | "not_checked_in"
  | "checked_in"
  | "checked_out";

interface EmployeeAttendance {
  date: string;
  status: AttendanceStatus;
  checkInAt: string | null;
  checkOutAt: string | null;
}

interface AttendanceReportRow {
  employeeName: string;
  department: string;
  status: AttendanceStatus;
  checkInAt: string | null;
  checkOutAt: string | null;
}

export function getTodayDateKey() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;

  return `${year}-${month}-${day}`;
}

function formatTime(value: string | null) {
  if (!value) return "—";

  return new Date(value).toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00`);

  return date.toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function StatusBadge({ status }: { status: AttendanceStatus }) {
  const styles = {
    not_checked_in: "bg-slate-100 text-black",
    checked_in: "bg-blue-100 text-blue-700",
    checked_out: "bg-green-100 text-green-700",
  };

  const labels = {
    not_checked_in: "Not Checked In",
    checked_in: "Checked In",
    checked_out: "Completed",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}

// Employee Attendance Panel
export function EmployeeAttendancePanel() {
  const [attendance, setAttendance] =
    useState<EmployeeAttendance | null>(null);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadAttendance() {
      try {
        const response = await authFetch("/api/attendance", {
          cache: "no-store",
        });

        const result = await response.json();

        if (cancelled) return;

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to load attendance"
          );
        }

        setAttendance(result.data);
      } catch (error) {
        if (!cancelled) {
          setError(
            error instanceof Error
              ? error.message
              : "Unable to load attendance"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadAttendance();

    return () => {
      cancelled = true;
    };
  }, []);

  async function updateAttendance(
    action: "check-in" | "check-out"
  ) {
    setBusy(true);
    setError("");

    try {
      const response = await authFetch("/api/attendance", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Attendance update failed"
        );
      }

      setAttendance(result.data);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Attendance update failed"
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-black">
            {"Today's Attendance"}
          </h2>

          <p className="mt-1 flex items-center gap-2 text-sm text-black">
            <CalendarDays size={15} />
            {attendance ? formatDate(attendance.date) : "Today"}
          </p>
        </div>

        {attendance && (
          <StatusBadge status={attendance.status} />
        )}
      </div>

      {loading ? (
        <p className="py-6 text-center text-sm text-black">
          Loading attendance...
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-black">Check In</p>

              <p className="mt-2 flex items-center gap-2 text-xl font-bold text-black">
                <Clock3 size={18} className="text-blue-500" />
                {formatTime(attendance?.checkInAt ?? null)}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-sm text-black">Check Out</p>

              <p className="mt-2 flex items-center gap-2 text-xl font-bold text-black">
                <Clock3 size={18} className="text-green-500" />
                {formatTime(attendance?.checkOutAt ?? null)}
              </p>
            </div>
          </div>

          {attendance?.status === "not_checked_in" && (
            <button
              onClick={() => updateAttendance("check-in")}
              disabled={busy}
              className="mt-5 w-full rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {busy ? "Please wait..." : "Check In"}
            </button>
          )}

          {attendance?.status === "checked_in" && (
            <button
              onClick={() => updateAttendance("check-out")}
              disabled={busy}
              className="mt-5 w-full rounded-xl bg-green-600 px-5 py-3 font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
            >
              {busy ? "Please wait..." : "Check Out"}
            </button>
          )}

          {attendance?.status === "checked_out" && (
            <p className="mt-5 rounded-xl bg-green-50 p-3 text-sm font-medium text-green-700">
              {"Today's attendance completed successfully."}
            </p>
          )}
        </>
      )}

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}
    </section>
  );
}

// Admin Attendance Report
export function AdminAttendanceReport() {
  const [date, setDate] = useState(() => getTodayDateKey());
  const [rows, setRows] = useState<AttendanceReportRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dateError, setDateError] = useState("");

  async function fetchReport(targetDate: string) {
    if (!targetDate) return;

    try {
      const response = await authFetch(
        `/api/attendance?date=${encodeURIComponent(targetDate)}`,
        { cache: "no-store" }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Unable to load attendance report"
        );
      }

      setError("");
      setRows(result.data);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Unable to load report"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function loadReport() {
      try {
        const response = await authFetch(
          `/api/attendance?date=${encodeURIComponent(date)}`,
          { cache: "no-store" }
        );

        const result = await response.json();

        if (cancelled) return;

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to load attendance report"
          );
        }

        setError("");
        setRows(result.data);
      } catch (error) {
        if (!cancelled) {
          setError(
            error instanceof Error
              ? error.message
              : "Unable to load report"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadReport();

    return () => {
      cancelled = true;
    };
  }, [date]);

  const checkedIn = rows.filter(
    (row) => row.status !== "not_checked_in"
  ).length;

  const checkedOut = rows.filter(
    (row) => row.status === "checked_out"
  ).length;

  const notCheckedIn = rows.filter(
    (row) => row.status === "not_checked_in"
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-black">
            Employee daily attendance details
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-col">
            <input
              type="date"
              value={date}
              onChange={(event) => {
                setDate(event.target.value);
                setDateError(event.target.value ? "" : "Select a date");
              }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            {dateError && (
              <span className="mt-1 block text-xs font-bold text-red-600">{dateError}</span>
            )}
          </div>

          <button
            onClick={() => {
              setLoading(true);
              void fetchReport(date);
            }}
            disabled={loading || !date}
            className="flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-black">Total Employees</p>
          <p className="mt-2 text-3xl font-bold text-black">
            {rows.length}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-black">Checked In</p>
          <p className="mt-2 text-3xl font-bold text-blue-600">
            {checkedIn}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-black">Not Checked In</p>
          <p className="mt-2 text-3xl font-bold text-orange-500">
            {notCheckedIn}
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
        <div className="border-b p-5">
          <h2 className="font-bold text-black">
            Attendance Details
          </h2>

          <p className="mt-1 text-xs text-black">
            {date ? formatDate(date) : "Select a date"}
            {" · "}
            {checkedOut} employees checked out
          </p>
        </div>

        {error && (
          <p className="m-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        {loading ? (
          <p className="p-8 text-center text-sm text-black">
            Loading report...
          </p>
        ) : rows.length === 0 ? (
          <p className="p-8 text-center text-sm text-black">
            No employees found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-162.5 text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-black">
                <tr>
                  <th className="px-5 py-4">Employee</th>
                  <th className="px-5 py-4">Department</th>
                  <th className="px-5 py-4">Check In</th>
                  <th className="px-5 py-4">Check Out</th>
                  <th className="px-5 py-4">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {rows.map((row, index) => (
                  <tr key={`${row.employeeName}-${index}`}>
                    <td className="px-5 py-4 font-semibold text-black">
                      {row.employeeName}
                    </td>

                    <td className="px-5 py-4 text-black">
                      {row.department}
                    </td>

                    <td className="px-5 py-4 text-black">
                      {formatTime(row.checkInAt)}
                    </td>

                    <td className="px-5 py-4 text-black">
                      {formatTime(row.checkOutAt)}
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={row.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
