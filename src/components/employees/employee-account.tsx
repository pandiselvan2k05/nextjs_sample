"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { authFetch, getServerFieldErrors } from "@/lib/authfetch";
import type { EmployeeResponse } from "@/lib/types";

// ----- Create Login -----
export function EmployeeAccountAction({
  employee,
}: {
  employee: EmployeeResponse;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (password.length < 8) {
      setPasswordError("Password must be at least 8 characters");
      return;
    }

    if (password.length > 72) {
      setPasswordError("Password must be at most 72 characters");
      return;
    }

    setLoading(true);

    try {
      const response = await authFetch(
        `/api/employees?id=${employee.id}&action=account`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        const serverErrors = getServerFieldErrors(result);

        if (serverErrors.password) {
          setPasswordError(serverErrors.password);
          return;
        }

        setMessage(result.message || "Account creation failed");
        return;
      }

      setMessage(`Login created for ${result.data.email}`);
      setPassword("");
      router.refresh();
    } catch {
      setMessage("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="rounded-lg border border-[#d9def0] bg-[#f5f6ff] px-3 py-2 text-xs font-semibold text-[#343f9d] disabled:cursor-not-allowed disabled:opacity-45"
        disabled={!employee.email}
        onClick={() => {
          setMessage("");
          setPasswordError("");
          setOpen(true);
        }}
      >
        Create Login
      </button>

      {open && (
        <div className="fixed inset-0 z-100 grid place-items-center bg-[#111827a8] p-4.5 backdrop-blur-[7px]">
          <form className="relative flex w-[min(100%,500px)] flex-col gap-3.5 rounded-[20px] border border-[#ffffff80] bg-white p-6.5 shadow-[0_25px_80px_#0003] animate-[appear_0.2s_ease]" onSubmit={handleSubmit} noValidate>
            <button
              type="button"
              className="absolute right-4 top-3.5 border-0 bg-transparent text-[25px] text-black"
              onClick={() => setOpen(false)}
            >
              ×
            </button>

            <h2 className="m-0 text-xl font-extrabold text-black">Create employee login</h2>

            <p className="text-xs text-black">
              {employee.name} · {employee.email}
            </p>

            <label className="grid gap-2 text-xs font-bold text-black" htmlFor={`password-${employee.id}`}>
              Temporary password
            </label>

            <input
              className="h-11.25 w-full rounded-[11px] border border-[#e5e8f0] bg-[#fafbfe] px-3.25 text-[13px] text-black outline-none transition focus:border-[#8072eb] focus:bg-white focus:shadow-[0_0_0_4px_#7868e719]"
              id={`password-${employee.id}`}
              type="password"
              minLength={8}
              maxLength={72}
              required
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setPasswordError("");
              }}
              autoComplete="new-password"
              placeholder="Enter temporary password"
            />
            {passwordError && (
              <span className="mt-1 block text-xs font-bold text-red-600">{passwordError}</span>
            )}

            {message && <div className="text-[13px] text-black">{message}</div>}

            <button
              type="submit"
              className="rounded-[10px] border-0 bg-[#6258e8] px-4 py-2.75 text-xs font-bold text-white disabled:opacity-60 disabled:cursor-not-allowed"
              disabled={loading}
            >
              {loading ? "Creating..." : "Create account"}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
