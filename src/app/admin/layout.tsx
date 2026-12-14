import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { getCurrentUser } from "@/lib/auth";

import {
  DashboardSidebar,
  DashboardTopbar,
} from "@/components/dashboard/layout";

export default function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  // Auth check uses cookies() (request-time data). Cache Components-la
  // idhu Suspense boundary-kulla dhaan irukkanum, illana prerender block aagum.
  return (
    <Suspense fallback={<AdminShellFallback />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}

async function AdminShell({ children }: { children: ReactNode }) {
  await connection();

  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "admin") {
    redirect("/employee/dashboard");
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      <DashboardSidebar />

      <main className="flex-1 min-w-0">
        <DashboardTopbar />

        <section className="p-6 md:p-8">{children}</section>
      </main>
    </div>
  );
}

function AdminShellFallback() {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <div className="w-64 shrink-0 animate-pulse bg-slate-950" />
      <div className="flex-1 space-y-6 p-8">
        <div className="h-10 w-64 rounded-xl bg-slate-200" />
        <div className="h-64 rounded-2xl bg-slate-200" />
      </div>
    </div>
  );
}
