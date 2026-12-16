"use client";

import { useMemo, useState } from "react";
import { Search, Users, ChevronLeft, ChevronRight } from "lucide-react";

import type { EmployeeResponse } from "@/lib/types";
import { EmployeeActions, EmployeeCreateModal } from "./employee-modals";
import { EmployeeAccountAction } from "./employee-account";

const thClass =
  "bg-[#f8f9fc] px-3.25 py-3.5 text-[10px] font-extrabold tracking-[0.7px] text-black";
const tdClass =
  "border-b border-[#f0f1f5] px-3.25 py-4 text-xs text-black";
const colorStyles: Record<string, string> = {
  purple: "bg-[#efedff] text-[#6b5add]",
  green: "bg-[#e6f8ed] text-[#20a267]",
  orange: "bg-[#fff1e5] text-[#e39445]",
};

const PAGE_SIZE = 5;

export default function EmployeeList({
  initialEmployees,
  loadError = false,
  initialQuery = "",
}: {
  initialEmployees: EmployeeResponse[];
  loadError?: boolean;
  initialQuery?: string;
}) {
  const [search, setSearch] = useState(initialQuery);
  const [status, setStatus] = useState("all");
  const [department, setDepartment] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [page, setPage] = useState(1);

  const departments = useMemo(
    () => [...new Set(initialEmployees.map((e) => e.department))].sort(),
    [initialEmployees]
  );

  const filteredEmployees = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    const result = initialEmployees.filter((employee) => {
      const matchesSearch = [
        employee.name,
        employee.email,
        employee.department,
        employee.designation,
      ].some((value) => value.toLowerCase().includes(keyword));

      const matchesStatus =
        status === "all" || employee.status === status;

      const matchesDepartment =
        department === "all" || employee.department === department;

      return matchesSearch && matchesStatus && matchesDepartment;
    });

    return result.sort((a, b) => {
      if (sortBy === "name-asc") {
        return a.name.localeCompare(b.name);
      }

      if (sortBy === "name-desc") {
        return b.name.localeCompare(a.name);
      }

      return (
        new Date(b.createdAt ?? 0).getTime() -
        new Date(a.createdAt ?? 0).getTime()
      );
    });
  }, [initialEmployees, search, status, department, sortBy]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredEmployees.length / PAGE_SIZE)
  );

  const currentPage = Math.min(page, totalPages);

  const visibleEmployees = filteredEmployees.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const activeCount = initialEmployees.filter(
    (e) => e.status === "active"
  ).length;

  const inactiveCount = initialEmployees.length - activeCount;

  function resetFilters() {
    setSearch("");
    setStatus("all");
    setDepartment("all");
    setSortBy("newest");
    setPage(1);
  }

  return (
    <div className="grid gap-6.5 text-black">
      <header className="flex flex-col items-start justify-between gap-4.5 min-[561px]:flex-row min-[561px]:items-center">
        <div>
          <span className="text-[10px] font-extrabold tracking-[1.5px] text-[#6958dd]">WORKFORCE MANAGEMENT</span>
          <p className="m-0 text-[13px] text-black">Manage and monitor your organization&apos;s workforce.</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 max-[560px]:items-start">
          <div className="inline-flex items-center gap-2 rounded-xl bg-[#efedff] px-3.75 py-2.75 text-xs font-bold text-[#6556d2] max-[560px]:px-3 max-[560px]:py-2.25">
            <Users size={18} />
            {initialEmployees.length} Total
          </div>
          <EmployeeCreateModal />
        </div>
      </header>

      <section className="grid grid-cols-1 gap-4.25 min-[561px]:grid-cols-2 min-[851px]:grid-cols-3">
        <Stat label="Total Employees" value={initialEmployees.length} color="purple" />
        <Stat label="Active Employees" value={activeCount} color="green" />
        <Stat label="Inactive Employees" value={inactiveCount} color="orange" />
      </section>

      <section className="overflow-hidden rounded-[19px] border border-[#e9ebf2] bg-white p-6.25 shadow-[0_5px_24px_#25304b07] max-[850px]:p-4.5 max-[560px]:p-3.5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="m-0 text-base font-extrabold">Employee Directory</h2>
            <p className="mt-1.5 text-xs text-black">Search, filter and manage employees.</p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-xl bg-[#efedff] px-3.75 py-2.75 text-xs font-bold text-[#6556d2]">
            {filteredEmployees.length} results
          </span>
        </div>

        <div className="my-6 mb-5 grid grid-cols-1 gap-2.5 min-[561px]:grid-cols-2 min-[1001px]:grid-cols-[minmax(180px,1fr)_repeat(3,auto)_auto]">
          <label className="flex min-w-0 flex-1 items-center gap-2.75 rounded-xl border border-[#e7eaf1] bg-[#fafbfe] px-3.5 text-black transition focus-within:border-[#9386ed] focus-within:shadow-[0_0_0_4px_#7265e817] max-[1000px]:col-span-full">
            <Search size={18} />
            <input
              className="h-11.25 w-full border-0 bg-transparent text-xs text-black outline-none"
              value={search}
              placeholder="Search employees..."
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </label>

          <select
            className="min-h-10.75 min-w-36.25 cursor-pointer rounded-[11px] border border-[#e7eaf1] bg-[#fafbfe] px-3 text-xs text-black outline-none hover:border-[#9386ed] focus:border-[#9386ed] max-[560px]:min-h-11"
            value={department}
            onChange={(e) => {
              setDepartment(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Departments</option>
            {departments.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>

          <select
            className="min-h-10.75 min-w-36.25 cursor-pointer rounded-[11px] border border-[#e7eaf1] bg-[#fafbfe] px-3 text-xs text-black outline-none hover:border-[#9386ed] focus:border-[#9386ed] max-[560px]:min-h-11"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <select
            className="min-h-10.75 min-w-36.25 cursor-pointer rounded-[11px] border border-[#e7eaf1] bg-[#fafbfe] px-3 text-xs text-black outline-none hover:border-[#9386ed] focus:border-[#9386ed] max-[560px]:min-h-11"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="newest">Newest First</option>
            <option value="name-asc">Name A–Z</option>
            <option value="name-desc">Name Z–A</option>
          </select>

          <button className="min-h-10.75 cursor-pointer rounded-[11px] border border-transparent bg-[#efedff] px-3 text-xs font-bold text-[#6254d1] outline-none" onClick={resetFilters}>
            Reset
          </button>
        </div>

        {loadError ? (
          <div className="grid justify-items-center gap-2.5 px-3.75 py-13.75 text-center text-black">
            <h3 className="m-0 text-[15px] text-black">Unable to load employees</h3>
            <p className="m-0 text-xs text-black">Check MongoDB connection.</p>
          </div>
        ) : visibleEmployees.length === 0 ? (
          <div className="grid justify-items-center gap-2.5 px-3.75 py-13.75 text-center text-black">
            <Users size={35} />
            <h3 className="m-0 text-[15px] text-black">No employees found</h3>
            <p className="m-0 text-xs text-black">Try changing your search or filters.</p>
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-full border-collapse text-left whitespace-nowrap">
              <thead>
                <tr>
                  <th className={thClass}>EMPLOYEE</th>
                  <th className={thClass}>DEPARTMENT</th>
                  <th className={thClass}>DESIGNATION</th>
                  <th className={thClass}>EMAIL</th>
                  <th className={thClass}>STATUS</th>
                  <th className={thClass}>ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {visibleEmployees.map((employee) => (
                  <tr key={employee.id} className="transition hover:bg-[#fafaff]">
                    <td className={tdClass}>
                      <div className="flex items-center gap-2.75">
                        <div className="grid h-9.25 w-9.25 place-items-center rounded-xl bg-[linear-gradient(135deg,#ece9ff,#d9d5ff)] text-[13px] font-extrabold text-[#6254d1]">
                          {employee.name.charAt(0).toUpperCase()}
                        </div>
                        <strong className="block text-xs font-bold text-black">{employee.name}</strong>
                      </div>
                    </td>

                    <td className={tdClass}>{employee.department}</td>
                    <td className={tdClass}>{employee.designation}</td>
                    <td className={tdClass}>{employee.email}</td>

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

                    <td className={tdClass}>
                      <EmployeeActions employee={employee} />
                      <EmployeeAccountAction employee={employee} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between pt-5 text-xs text-black">
          <span>
            Page {currentPage} of {totalPages}
          </span>

          <div className="flex gap-2">
            <button
              className="grid h-9 w-9 place-items-center rounded-[10px] border border-[#e7eaf1] bg-white text-[#6258e8] not-disabled:hover:bg-[#efedff] disabled:cursor-not-allowed disabled:opacity-40"
              disabled={currentPage === 1}
              onClick={() => setPage((p) => p - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft size={17} />
            </button>

            <button
              className="grid h-9 w-9 place-items-center rounded-[10px] border border-[#e7eaf1] bg-white text-[#6258e8] not-disabled:hover:bg-[#efedff] disabled:cursor-not-allowed disabled:opacity-40"
              disabled={currentPage === totalPages}
              onClick={() => setPage((p) => p + 1)}
              aria-label="Next page"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function Stat({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: "purple" | "green" | "orange";
}) {
  return (
    <article className="flex items-center gap-4.25 rounded-[18px] border border-[#e9ebf2] bg-white p-5.5 shadow-[0_5px_24px_#25304b08] transition duration-200 hover:-translate-y-0.75 hover:shadow-[0_12px_30px_#25304b10]">
      <div className={`grid h-12.25 w-12.25 shrink-0 place-items-center rounded-[15px] ${colorStyles[color]}`}>
        <Users size={22} />
      </div>
      <div>
        <p className="m-0 mb-1.75 text-[11px] font-semibold text-black">{label}</p>
        <strong className="text-[27px] tracking-[-0.7px]">{value}</strong>
      </div>
    </article>
  );
}
