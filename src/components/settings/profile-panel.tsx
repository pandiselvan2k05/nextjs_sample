"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { authFetch, getServerFieldErrors } from "@/lib/authfetch";

const cardClass =
  "rounded-[18px] border border-[#e8ebf2] bg-white p-6 shadow-[0_5px_22px_#25304b07]";
const labelClass = "grid gap-2 text-xs font-bold text-black";
const inputClass =
  "w-full rounded-[10px] border border-[#e6e9f0] bg-[#fafbfe] p-3 text-xs text-black outline-none focus:border-[#8072eb] focus:shadow-[0_0_0_3px_#7869e817]";
const submitClass =
  "flex w-fit items-center gap-2 rounded-[11px] border-0 bg-[#6258e8] px-4.25 py-3 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-60";
const errorTextClass = "mt-1 block text-xs font-bold text-red-600";
const successTextClass = "text-xs font-bold text-[#168654]";

export default function SettingsPanel({
  initialName,
  email,
  role,
}: {
  initialName: string;
  email: string;
  role: string;
}) {
  const router = useRouter();

  const [name, setName] = useState(initialName);
  const [nameError, setNameError] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  function clearField(field: string) {
    setFieldErrors((prev) =>
      prev[field] ? { ...prev, [field]: "" } : prev
    );
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileMessage("");
    setProfileError("");

    const trimmedName = name.trim();

    if (trimmedName.length < 2) {
      setNameError("Name must be at least 2 characters");
      return;
    }

    if (trimmedName.length > 80) {
      setNameError("Name must be at most 80 characters");
      return;
    }

    setSavingProfile(true);

    try {
      const response = await authFetch("/api/settings/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmedName }),
      });
      const result = await response.json();

      if (!response.ok) {
        const serverErrors = getServerFieldErrors(result);

        if (serverErrors.name) {
          setNameError(serverErrors.name);
          return;
        }

        setProfileError(result.message || "Unable to update profile");
        return;
      }

      setName(result.data.name);
      setProfileMessage(result.message || "Profile updated successfully");
      router.refresh();
    } catch {
      setProfileError("Network error. Try again.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordMessage("");
    setPasswordError("");

    const errors: Record<string, string> = {};

    if (!currentPassword) {
      errors.currentPassword = "Enter your current password";
    }

    if (newPassword.length < 8) {
      errors.newPassword = "Password must be at least 8 characters";
    } else if (newPassword.length > 72) {
      errors.newPassword = "Password must be at most 72 characters";
    }

    if (confirmPassword !== newPassword) {
      errors.confirmPassword = "Passwords do not match";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSavingPassword(true);
    setFieldErrors({});

    try {
      const response = await authFetch("/api/settings/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });
      const result = await response.json();

      if (!response.ok) {
        const serverErrors = getServerFieldErrors(result);

        if (Object.keys(serverErrors).length > 0) {
          setFieldErrors(serverErrors);
          return;
        }

        setPasswordError(result.message || "Unable to change password");
        return;
      }

      setPasswordMessage(result.message || "Password updated successfully");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      setPasswordError("Network error. Try again.");
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="grid w-full max-w-3xl gap-6">
      <section className={cardClass}>
        <h2 className="m-0 text-lg font-extrabold text-black">Profile</h2>
        <p className="mt-1 text-xs text-black">
          Manage your account information.
        </p>

        <form onSubmit={saveProfile} noValidate className="mt-5 grid gap-4">
          <label className={labelClass}>
            Display name
            <input
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setNameError("");
              }}
              placeholder="Enter your name"
              className={inputClass}
            />
            {nameError && <span className={errorTextClass}>{nameError}</span>}
          </label>

          <label className={labelClass}>
            Email
            <input
              value={email}
              disabled
              className={`${inputClass} cursor-not-allowed opacity-60`}
            />
          </label>

          <p className="text-sm text-black">
            <span className="font-bold">Role:</span>{" "}
            <span className="capitalize">{role}</span>
          </p>

          {profileMessage && (
            <p className={successTextClass}>{profileMessage}</p>
          )}
          {profileError && <p className={errorTextClass}>{profileError}</p>}

          <button type="submit" disabled={savingProfile} className={submitClass}>
            {savingProfile ? "Saving..." : "Save Profile"}
          </button>
        </form>
      </section>

      <section className={cardClass}>
        <h2 className="m-0 text-lg font-extrabold text-black">
          Change Password
        </h2>
        <p className="mt-1 text-xs text-black">
          Verify your current password and set a new one.
        </p>

        <form
          onSubmit={changePassword}
          noValidate
          className="mt-5 grid gap-4"
        >
          <label className={labelClass}>
            Current password
            <input
              type="password"
              value={currentPassword}
              onChange={(event) => {
                setCurrentPassword(event.target.value);
                clearField("currentPassword");
              }}
              autoComplete="current-password"
              placeholder="Enter current password"
              className={inputClass}
            />
            {fieldErrors.currentPassword && (
              <span className={errorTextClass}>
                {fieldErrors.currentPassword}
              </span>
            )}
          </label>

          <label className={labelClass}>
            New password
            <input
              type="password"
              value={newPassword}
              onChange={(event) => {
                setNewPassword(event.target.value);
                clearField("newPassword");
              }}
              autoComplete="new-password"
              placeholder="Enter new password (min 8 characters)"
              className={inputClass}
            />
            {fieldErrors.newPassword && (
              <span className={errorTextClass}>{fieldErrors.newPassword}</span>
            )}
          </label>

          <label className={labelClass}>
            Confirm new password
            <input
              type="password"
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                clearField("confirmPassword");
              }}
              autoComplete="new-password"
              placeholder="Re-enter new password"
              className={inputClass}
            />
            {fieldErrors.confirmPassword && (
              <span className={errorTextClass}>
                {fieldErrors.confirmPassword}
              </span>
            )}
          </label>

          {passwordMessage && (
            <p className={successTextClass}>{passwordMessage}</p>
          )}
          {passwordError && <p className={errorTextClass}>{passwordError}</p>}

          <button
            type="submit"
            disabled={savingPassword}
            className={submitClass}
          >
            {savingPassword ? "Updating..." : "Update Password"}
          </button>
        </form>
      </section>
    </div>
  );
}
