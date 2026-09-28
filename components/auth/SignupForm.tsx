"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import { createClient } from "@/lib/supabase/client";

export default function SignupForm() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSignup(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setError("");
    setMessage("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);

    const { data, error: signupError } =
      await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

    if (signupError) {
      setError(signupError.message);
      setLoading(false);
      return;
    }

    if (data.session) {
      router.push("/dashboard");
      router.refresh();
      return;
    }

    setMessage(
      "Account created. Check your email to confirm your account.",
    );

    setLoading(false);
  }

  return (
    <form
      onSubmit={handleSignup}
      className="w-full max-w-md border border-zinc-800 bg-black/90 p-8"
    >
      <div>
        <p className="font-orbitron text-xs uppercase tracking-[0.25em] text-red-500">
          New Account
        </p>

        <h1 className="mt-3 font-orbitron text-3xl font-bold text-white">
          JOIN ASCEND
        </h1>

        <p className="mt-3 text-sm leading-6 text-zinc-500">
          Create your financial command center.
        </p>
      </div>

      <div className="mt-8 space-y-5">
        <div>
          <label
            htmlFor="signup-email"
            className="mb-2 block text-sm text-zinc-400"
          >
            Email
          </label>

          <input
            id="signup-email"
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
            htmlFor="signup-password"
            className="mb-2 block text-sm text-zinc-400"
          >
            Password
          </label>

          <input
            id="signup-password"
            type="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(event) =>
              setPassword(event.target.value)
            }
            placeholder="Create a password"
            className="w-full border border-zinc-700 bg-black px-4 py-3 text-white outline-none transition placeholder:text-zinc-700 focus:border-red-500"
          />
        </div>

        <div>
          <label
            htmlFor="confirm-password"
            className="mb-2 block text-sm text-zinc-400"
          >
            Confirm Password
          </label>

          <input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(event) =>
              setConfirmPassword(event.target.value)
            }
            placeholder="Confirm your password"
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

      {message && (
        <div className="mt-5 border border-zinc-700 bg-zinc-900/60 px-4 py-3">
          <p className="text-sm text-zinc-300">
            {message}
          </p>
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="mt-7 w-full border border-red-500 bg-red-600 px-5 py-3 font-orbitron text-xs font-bold uppercase tracking-[0.15em] text-white transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {loading ? "Creating Account..." : "Create Account"}
      </button>

      <p className="mt-6 text-center text-sm text-zinc-500">
        Already have an account?{" "}
        <Link
          href="/auth/login"
          className="font-semibold text-red-500 transition hover:text-red-400"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}