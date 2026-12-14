"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  CalendarCheck,
  Settings,
  Building2,
  Bell,
  Search,
  CircleUserRound,
} from "lucide-react";

const links = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/admin/dashboard" },
  { icon: Users, label: "Employees", href: "/admin/employees" },
  { icon: ClipboardList, label: "Tasks", href: "/admin/tasks" },
  { icon: CalendarCheck, label: "Attendance", href: null },
  { icon: Settings, label: "Settings", href: null },
];

export function DashboardSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 min-h-screen bg-slate-950 text-white p-5">
      <div className="flex items-center gap-3 mb-10">
        <Building2 className="text-blue-400" size={28} />
        <h2 className="text-xl font-bold">WorkFlow</h2>
      </div>

      <p className="text-xs text-slate-500 mb-3">MAIN MENU</p>

      <nav className="space-y-2">
        {links.map(({ icon: Icon, label, href }) => {
          if (!href) {
            return (
              <div
                key={label}
                className="flex items-center gap-3 p-3 rounded-xl text-slate-400"
              >
                <Icon size={19} />
                {label}
              </div>
            );
          }

          const isActive =
            pathname === href || pathname.startsWith(`${href}/`);

          return (
            <Link
              key={label}
              href={href}
              className={`flex items-center gap-3 p-3 rounded-xl transition-colors ${
                isActive
                  ? "bg-blue-600 text-white"
                  : "text-slate-400 hover:bg-slate-900 hover:text-white"
              }`}
            >
              <Icon size={19} />
              {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

export function DashboardTopbar() {
  return (
    <header className="flex items-center justify-between bg-white border-b border-slate-200 p-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Admin Dashboard
        </h1>
        <p className="text-sm text-slate-500">Manage your workforce</p>
      </div>

      <div className="flex items-center gap-5">
        <Search className="text-slate-500" size={20} />
        <Bell className="text-slate-500" size={20} />
        <CircleUserRound size={30} />
        <LogoutButton />
      </div>
    </header>
  );
}

export function LogoutButton() {
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "same-origin",
    });

    router.replace("/login");
    router.refresh();
  }

  return <button onClick={logout}>Logout</button>;
}
