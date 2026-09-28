"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { createClient } from "@/lib/supabase/client";

export default function LoginForm() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setError("");
    setLoading(true);

    const { error: loginError } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      });

    if (loginError) {
      setError(loginError.message);
      setLoading(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form
      onSubmit={handleLogin}
      className="w-full max-w-md border border-zinc-800 bg-black/90 p-8"
    >
      <div>
        <p className="font-orbitron text-xs uppercase tracking-[0.25em] text-red-500">
          Welcome Back
        </p>

        <h1 className="mt-3 font-orbitron text-3xl font-bold text-white">
          ASCEND
        </h1>

        <p className="mt-3 text-sm leading-6 text-zinc-500">
          Sign in to your financial command center.
        </p>
      </div>

      <div className="mt-8 space-y-5">
        <div>
          <label
            htmlFor="email"
            className="mb-2 block text-sm text-zinc-400"
          >
            Email
          </label>

          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) =>
              setEmail(event.target.value)
            }
            placeholder="you@example.com"
            className="w-full border border-zinc-700 bg-black px-4 py-3 text-white outline-none transition placeholder:text-zinc-700 focus:border-red-500"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="mb-2 block text-sm text-zinc-400"
          >
            Password
          </label>

          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) =>
              setPassword(event.target.value)
            }
            placeholder="Enter your password"
            className="w-full border border-zinc-700 bg-black px-4 py-3 text-white outline-none transition placeholder:text-zinc-700 focus:border-red-500"
          />
        </div>
      </div>

      {error && (
        <div className="mt-5 border border-red-900 bg-red-950/30 px-4 py-3">
          <p className="text-sm text-red-400">
            {error}
          </p>
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="mt-7 w-full border border-red-500 bg-red-600 px-5 py-3 font-orbitron text-xs font-bold uppercase tracking-[0.15em] text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "Signing In..." : "Sign In"}
      </button>

      <p className="mt-6 text-center text-sm text-zinc-500">
        Don&apos;t have an account?{" "}
        <Link
          href="/auth/signup"
          className="font-semibold text-red-500 transition hover:text-red-400"
        >
          Create one
        </Link>
      </p>
    </form>
  );
}