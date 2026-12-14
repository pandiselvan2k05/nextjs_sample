"use client";

import { useMemo, useState } from "react";
import { Search, Users, ChevronLeft, ChevronRight } from "lucide-react";

import type { EmployeeResponse } from "@/types";
import {
  EmployeeCreateModal,
  EmployeeActions,
  EmployeeAccountAction,
} from "./modals";


const PAGE_SIZE = 5;

export default function EmployeeList({
  initialEmployees,
  loadError = false,
}: {
  initialEmployees: EmployeeResponse[];
  loadError?: boolean;
}) {
  const [search, setSearch] = useState("");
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
    <div className={"page"}>
      <header className={"heading"}>
        <div>
          <span className={"eyebrow"}>WORKFORCE MANAGEMENT</span>
          <h1>Employees</h1>
          <p>Manage and monitor your organization&apos;s workforce.</p>
        </div>

        <div className={"headingActions"}>
          <div className={"totalBadge"}>
            <Users size={18} />
            {initialEmployees.length} Total
          </div>
          <EmployeeCreateModal />
        </div>
      </header>

      <section className={"stats"}>
        <Stat label="Total Employees" value={initialEmployees.length} color="purple" />
        <Stat label="Active Employees" value={activeCount} color="green" />
        <Stat label="Inactive Employees" value={inactiveCount} color="orange" />
      </section>

      <section className={"panel"}>
        <div className={"panelHeader"}>
          <div>
            <h2>Employee Directory</h2>
            <p>Search, filter and manage employees.</p>
          </div>
          <span className={"resultCount"}>
            {filteredEmployees.length} results
          </span>
        </div>

        <div className={"toolbar"}>
          <label className={"search"}>
            <Search size={18} />
            <input
              value={search}
              placeholder="Search employees..."
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </label>

          <select
            className={"filter"}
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
            className={"filter"}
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
            className={"filter"}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="newest">Newest First</option>
            <option value="name-asc">Name A–Z</option>
            <option value="name-desc">Name Z–A</option>
          </select>

          <button className={"reset"} onClick={resetFilters}>
            Reset
          </button>
        </div>

        {loadError ? (
          <div className={"empty"}>
            <h3>Unable to load employees</h3>
            <p>Check MongoDB connection.</p>
          </div>
        ) : visibleEmployees.length === 0 ? (
          <div className={"empty"}>
            <Users size={35} />
            <h3>No employees found</h3>
            <p>Try changing your search or filters.</p>
          </div>
        ) : (
          <div className={"tableWrap"}>
            <table className={"table"}>
              <thead>
                <tr>
                  <th>EMPLOYEE</th>
                  <th>DEPARTMENT</th>
                  <th>DESIGNATION</th>
                  <th>EMAIL</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {visibleEmployees.map((employee) => (
                  <tr key={employee.id}>
                    <td>
                      <div className={"employee"}>
                        <div className={"avatar"}>
                          {employee.name.charAt(0).toUpperCase()}
                        </div>
                        <strong>{employee.name}</strong>
                      </div>
                    </td>

                    <td>{employee.department}</td>
                    <td>{employee.designation}</td>
                    <td>{employee.email}</td>

                    <td>
                      <span
                        className={`${"status"} ${
                          employee.status === "active"
                            ? "active"
                            : "inactive"
                        }`}
                      >
                        {employee.status}
                      </span>
                    </td>

                    <td>
                      <EmployeeActions employee={employee} />
                      <EmployeeAccountAction employee={employee} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className={"pagination"}>
          <span>
            Page {currentPage} of {totalPages}
          </span>

          <div>
            <button
              disabled={currentPage === 1}
              onClick={() => setPage((p) => p - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft size={17} />
            </button>

            <button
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
    <article className={"statCard"}>
      <div className={`statIcon ${color}`}>
        <Users size={22} />
      </div>
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
      </div>
    </article>
  );
}
