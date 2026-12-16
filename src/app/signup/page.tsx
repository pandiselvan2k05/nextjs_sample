"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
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

    if (name.trim().length < 2) {
      errors.name = "Name must be at least 2 characters";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = "Enter a valid email address";
    }

    if (password.length < 8) {
      errors.password = "Password must be at least 8 characters";
    }

    if (confirmPassword !== password) {
      errors.confirmPassword = "Passwords do not match";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ name, email, password, confirmPassword }),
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
        <h1 className="m-0 text-black">Create account</h1>
        <p className="text-black">Employee Management System</p>

        <input
          className="rounded-[9px] border border-[#dce1eb] p-3.25"
          placeholder="Full name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            clearField("name");
          }}
          required
        />
        {fieldErrors.name && (
          <span className="mt-1 block text-xs font-bold text-red-600">{fieldErrors.name}</span>
        )}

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
          autoComplete="new-password"
          required
        />
        {fieldErrors.password && (
          <span className="mt-1 block text-xs font-bold text-red-600">{fieldErrors.password}</span>
        )}

        <input
          className="rounded-[9px] border border-[#dce1eb] p-3.25"
          type="password"
          placeholder="Confirm password"
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value);
            clearField("confirmPassword");
          }}
          autoComplete="new-password"
          required
        />
        {fieldErrors.confirmPassword && (
          <span className="mt-1 block text-xs font-bold text-red-600">{fieldErrors.confirmPassword}</span>
        )}

        {error && <span className="text-[13px] text-red-600">{error}</span>}

        <button disabled={loading} className="cursor-pointer rounded-[9px] border-0 bg-[#343f9d] p-3.25 text-white">
          {loading ? "Please wait..." : "Sign up"}
        </button>

        <a href="/login" className="text-center text-[#343f9d]">Already have an account? Login</a>
      </form>
    </main>
  );
}
