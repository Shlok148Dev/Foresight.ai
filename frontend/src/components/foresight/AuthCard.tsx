"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RadarInstrument, type RadarBlip } from "@/components/foresight/RadarInstrument";
import { PrimaryButton } from "@/components/foresight/PrimaryButton";
import { Wordmark } from "@/components/foresight/Wordmark";
import { Eye, EyeOff } from "lucide-react";
import { trends } from "@/lib/mock-data";
import { useAuth } from "@/hooks/useAuth";
import toast from "react-hot-toast";

export function AuthCard({ mode }: { mode: "login" | "signup" }) {
  const [show, setShow] = useState(false);
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { login, register, isLoading } = useAuth();
  const router = useRouter();

  const blips: RadarBlip[] = trends.slice(0, 6).map((t) => ({
    id: t.id,
    angle: t.angle,
    distance: t.distance,
    status: t.status,
  }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (mode === "login") {
        await login(email, password);
        toast.success("Successfully logged in.");
      } else {
        const finalUsername = username || email.split("@")[0] || "user";
        await register(email, password, finalUsername, fullName);
        toast.success("Account created successfully.");
      }
      router.push("/dashboard");
    } catch (err: any) {
      toast.error(err.message || "Authentication failed");
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4 py-8">
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <RadarInstrument
          size="min(1000px, 100vh, 100vw)"
          blips={blips}
          ringCount={5}
          sweepDuration={9}
          intensity="subtle"
        />
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(5,5,8,0.35) 0%, rgba(5,5,8,0.85) 60%, #050508 100%)",
        }}
      />

      <form
        onSubmit={handleSubmit}
        className="relative z-10 w-full max-w-[420px] rounded-xl border border-border bg-surface/80 p-8 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.8)] backdrop-blur-xl animate-fade-rise"
      >
        <div className="flex flex-col items-center gap-2">
          <Wordmark className="text-lg" />
          <div className="mono-label mt-2">
            {mode === "login" ? "AUTHENTICATE" : "NEW ACCOUNT"}
          </div>
        </div>

        <h1 className="mt-6 text-center text-2xl font-semibold">
          {mode === "login" ? "Welcome back" : "Create your account"}
        </h1>
        <p className="mt-1 text-center text-sm text-text-secondary">
          {mode === "login"
            ? "Sign in to your signal console."
            : "Start detecting trends in under a minute."}
        </p>

        <div className="mt-6 flex flex-col gap-4">
          {mode === "signup" && (
            <>
              <Field label="Name">
                <input
                  type="text"
                  required
                  className="input-base"
                  placeholder="Maya Kapoor"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </Field>
              <Field label="Username">
                <input
                  type="text"
                  required
                  className="input-base"
                  placeholder="mayakapoor"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </Field>
            </>
          )}
          <Field label="Email">
            <input
              type="email"
              required
              className="input-base"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field label="Password">
            <div className="relative">
              <input
                type={show ? "text" : "password"}
                required
                className="input-base pr-10"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-text-secondary transition-colors hover:text-text-primary"
                aria-label={show ? "Hide password" : "Show password"}
              >
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </Field>

          <PrimaryButton type="submit" loading={isLoading} className="mt-2 w-full justify-center">
            {mode === "login" ? "Sign in" : "Create account"}
          </PrimaryButton>
        </div>

        <div className="my-6 flex items-center gap-3">
          <span className="h-px flex-1 bg-border" />
          <span className="mono-label">OR CONTINUE WITH</span>
          <span className="h-px flex-1 bg-border" />
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => window.location.href = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api"}/auth/google/login`}
            className="flex items-center justify-center gap-2 rounded-md border border-border bg-surface px-4 py-2.5 text-sm font-medium transition-colors hover:bg-elevated cursor-pointer"
          >
            <GoogleIcon />
            Continue with Google
          </button>
          <button
            type="button"
            onClick={() => window.location.href = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api"}/auth/github/login`}
            className="flex items-center justify-center gap-2 rounded-md border border-border bg-surface px-4 py-2.5 text-sm font-medium transition-colors hover:bg-elevated cursor-pointer"
          >
            <GitHubIcon />
            Continue with GitHub
          </button>
        </div>

        <div className="mt-6 text-center text-sm text-text-secondary">
          {mode === "login" ? (
            <>
              New here?{" "}
              <Link href="/signup" className="text-text-primary underline underline-offset-4">
                Create an account
              </Link>
            </>
          ) : (
            <>
              Already have an account?{" "}
              <Link href="/login" className="text-text-primary underline underline-offset-4">
                Sign in
              </Link>
            </>
          )}
        </div>
      </form>

      <style>{`
        .input-base {
          width: 100%;
          background: rgba(12,12,20,0.9);
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 10px 12px;
          font-size: 14px;
          color: var(--text-primary);
          transition: border-color 0.15s, background 0.15s;
        }
        .input-base:focus {
          outline: none;
          border-color: var(--border-active);
          background: rgba(18,18,30,0.95);
          box-shadow: 0 0 0 3px rgba(99,102,241,0.15);
        }
        .input-base::placeholder { color: var(--text-muted); }
      `}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="mono-label">{label}</span>
      {children}
    </label>
  );
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A10.99 10.99 0 0 0 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.1a6.62 6.62 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
      />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.09 3.29 9.4 7.87 10.92.58.11.79-.25.79-.55 0-.27-.01-1.17-.02-2.12-3.2.7-3.88-1.36-3.88-1.36-.52-1.34-1.28-1.7-1.28-1.7-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.51-1.47.11-3.06 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.79 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.24 2.77.12 3.06.74.81 1.19 1.84 1.19 3.1 0 4.43-2.69 5.4-5.26 5.69.41.36.78 1.06.78 2.14 0 1.55-.01 2.79-.01 3.17 0 .3.21.67.8.55A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
    </svg>
  );
}
