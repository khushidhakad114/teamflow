"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2, Layers, Lock, Mail } from "lucide-react";
import { ErrorAlert } from "@/components/Badges";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect") || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid credentials.");
        return;
      }
      router.push(redirectTo);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      {/* Editorial Left Panel */}
      <div className="hidden flex-col justify-between border-r border-zinc-200 bg-[#F6F5F1] p-10 lg:col-span-5 lg:flex xl:p-14">
        <div>
          <Link href="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 text-white">
              <Layers className="h-4 w-4" />
            </div>
            <span className="text-base font-semibold tracking-tight text-zinc-900">
              TeamFlow
            </span>
          </Link>

          <h2 className="mt-12 text-3xl font-semibold tracking-tight text-zinc-950">
            Calm clarity for every sprint and project.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-zinc-600">
            Organize team deliverables, move tasks across board stages, and
            turn rough briefs into actionable work.
          </p>
        </div>

        <div className="space-y-3 rounded-xl border border-zinc-200/90 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Workspace Highlights
          </p>
          <div className="space-y-2 text-xs text-zinc-600">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              Project progress &amp; deadline visibility
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              Smart AI task planner &amp; executive summaries
            </div>
          </div>
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="flex items-center justify-center bg-[#FBFBFA] px-4 py-12 sm:px-8 lg:col-span-7">
        <div className="w-full max-w-sm">
          <div className="mb-7">
            <Link
              href="/"
              className="mb-6 inline-flex items-center gap-2 lg:hidden"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 text-white">
                <Layers className="h-4 w-4" />
              </div>
              <span className="text-base font-semibold text-zinc-900">
                TeamFlow
              </span>
            </Link>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">
              Welcome back
            </h1>
            <p className="mt-1 text-sm text-zinc-500">
              Sign in to access your workspace
            </p>
          </div>

          <div className="rounded-xl border border-zinc-200/90 bg-white p-6 shadow-xs">
            <form onSubmit={handleSubmit} className="space-y-4">
              <ErrorAlert message={error} onDismiss={() => setError("")} />

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full rounded-lg border border-zinc-200 py-2 pl-9 pr-3 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-700">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-lg border border-zinc-200 py-2 pl-9 pr-3 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-900 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Sign In"}
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <p className="mt-5 text-center text-xs text-zinc-500">
              Don&apos;t have an account?{" "}
              <Link
                href="/signup"
                className="font-semibold text-zinc-900 underline underline-offset-4"
              >
                Create one
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FBFBFA]" />}>
      <LoginForm />
    </Suspense>
  );
}
