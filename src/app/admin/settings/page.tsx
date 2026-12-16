import { connection } from "next/server";

import { getCurrentUser } from "@/lib/auth";

import SettingsPanel from "@/components/settings/profile-panel";

export const instant = false;

export default async function SettingsPage() {
  await connection();

  const user = await getCurrentUser();

  return (
    <SettingsPanel
      initialName={user?.name ?? ""}
      email={user?.email ?? ""}
      role={user?.role ?? ""}
    />
  );
}
