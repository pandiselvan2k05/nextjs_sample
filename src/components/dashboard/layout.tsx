"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  CalendarCheck,
  Settings,
  Building2,
  Menu,
  X,
} from "lucide-react";

import {
  ProfileMenu,
  TopbarNotifications,
  TopbarSearch,
  type TopbarMenu,
} from "./topbar";

const links = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/admin/dashboard" },
  { icon: Users, label: "Employees", href: "/admin/employees" },
  { icon: ClipboardList, label: "Tasks", href: "/admin/tasks" },
  { icon: CalendarCheck, label: "Attendance", href: "/admin/attendance" },
  { icon: Settings, label: "Settings", href: "/admin/settings" },
];
export function DashboardSidebar() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  // Screen desktop size-ku maarumbodhu mobile menu close aagum
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");

    const handleResize = () => setIsOpen(false);

    media.addEventListener("change", handleResize);

    return () => media.removeEventListener("change", handleResize);
  }, []);

  return (
    <>
      {/* Mobile menu button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed left-4 top-4 z-60 rounded-lg bg-slate-950 p-2 text-white shadow-lg lg:hidden"
          aria-label="Open sidebar"
        >
          <Menu size={22} />
        </button>
      )}

      {/* Mobile overlay */}
      {isOpen && (
        <button
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          aria-label="Close sidebar"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed left-0 top-0 z-50 h-screen w-64 overflow-y-auto bg-slate-950 p-5 text-white transition-transform duration-300 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
      >
        <div className="mb-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Building2 className="text-blue-400" size={28} />
            <h2 className="text-xl font-bold">WorkFlow</h2>
          </div>

          <button
            onClick={() => setIsOpen(false)}
            className="lg:hidden"
            aria-label="Close sidebar"
          >
            <X size={22} />
          </button>
        </div>

        <p className="mb-3 text-xs text-white">MAIN MENU</p>

        <nav className="space-y-2">
          {links.map(({ icon: Icon, label, href }) => {
            if (!href) {
              return (
                <div
                  key={label}
                  className="flex items-center gap-3 rounded-xl p-3 text-white"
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
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-3 rounded-xl p-3 transition-colors ${
                  isActive
                    ? "bg-blue-600 text-white"
                    : "text-white hover:bg-slate-900"
                }`}
              >
                <Icon size={19} />
                {label}
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}

const pageTitles: Record<string, { title: string; subtitle: string }> = {
  "/admin/dashboard": {
    title: "Admin Dashboard",
    subtitle: "Manage your workforce",
  },
  "/admin/employees": {
    title: "Employees",
    subtitle: "Manage and monitor your organization's workforce",
  },
  "/admin/tasks": {
    title: "Task Management",
    subtitle: "Assign tasks and monitor your team's progress",
  },
  "/admin/attendance": {
    title: "Attendance Report",
    subtitle: "Employee daily attendance details",
  },
  "/admin/settings": {
    title: "Settings",
    subtitle: "Manage your profile and security",
  },
};

export function DashboardTopbar() {
  const pathname = usePathname();
  const page = pageTitles[pathname] ?? pageTitles["/admin/dashboard"];
  const [openMenu, setOpenMenu] = useState<TopbarMenu | null>(null);

  function toggleMenu(menu: TopbarMenu) {
    setOpenMenu((previous) => (previous === menu ? null : menu));
  }

  function closeMenu() {
    setOpenMenu(null);
  }

  return (
    <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white p-4 pl-16 sm:p-5 sm:pl-16 lg:pl-5">
      <div>
        <h1 className="text-2xl font-bold text-black">{page.title}</h1>
        <p className="text-sm text-black">{page.subtitle}</p>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <TopbarSearch
          open={openMenu === "search"}
          onToggle={() => toggleMenu("search")}
          onClose={closeMenu}
        />
        <TopbarNotifications
          open={openMenu === "notifications"}
          onToggle={() => toggleMenu("notifications")}
          onClose={closeMenu}
        />
        <ProfileMenu
          open={openMenu === "profile"}
          onToggle={() => toggleMenu("profile")}
          onClose={closeMenu}
        />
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

  return <button onClick={logout} className="rounded-[10px] border border-[#e2e6f0] bg-white px-4 py-2.5 text-xs font-bold text-black transition hover:-translate-y-px hover:border-[#c9c3f5] hover:text-[#6258d5]">Logout</button>;
}
