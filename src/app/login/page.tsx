"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  function clearField(field: string) {
    setFieldErrors((prev) =>
      prev[field] ? { ...prev, [field]: "" } : prev
    );
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");

    const errors: Record<string, string> = {};

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = "Enter a valid email address";
    }

    if (password.length < 4) {
      errors.password = "Password must be at least 4 characters";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email, password }),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.message || "Request failed");
        return;
      }

      router.replace(
        result.data.role === "admin"
          ? "/admin/dashboard"
          : "/employee/dashboard"
      );
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-[#f4f6fb] p-5">
      <form className="flex w-full max-w-100 flex-col gap-3.75 rounded-[18px] bg-white p-8 shadow-[0_15px_45px_#00000012]" onSubmit={submit} noValidate>
        <h1 className="m-0 text-black">Welcome back</h1>
        <p className="text-black">Employee Management System</p>

        <input
          className="rounded-[9px] border border-[#dce1eb] p-3.25"
          type="email"
          placeholder="Email address"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            clearField("email");
          }}
          required
        />
        {fieldErrors.email && (
          <span className="mt-1 block text-xs font-bold text-red-600">{fieldErrors.email}</span>
        )}

        <input
          className="rounded-[9px] border border-[#dce1eb] p-3.25"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            clearField("password");
          }}
          autoComplete="current-password"
          required
        />
        {fieldErrors.password && (
          <span className="mt-1 block text-xs font-bold text-red-600">{fieldErrors.password}</span>
        )}

        {error && <span className="text-[13px] text-red-600">{error}</span>}

        <button disabled={loading} className="cursor-pointer rounded-[9px] border-0 bg-[#343f9d] p-3.25 text-white">
          {loading ? "Please wait..." : "Login"}
        </button>

        <a href="/signup" className="text-center text-[#343f9d]">Create account</a>
      </form>
    </main>
  );
}
