"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Lock, Mail, User, ShieldAlert } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import dynamic from "next/dynamic";

const TrendGlobe = dynamic(() => import("@/components/3d/TrendGlobe"), {
  ssr: false,
});

export default function SignupPage() {
  const router = useRouter();
  const { register, isLoading, error, clearError } = useAuth();
  const [form, setForm] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    username: "",
    full_name: "",
    terms: false,
  });

  const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

  const update = (field: string, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    clearError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      return;
    }
    if (!form.terms) return;
    
    try {
      await register(form.email, form.password, form.username, form.full_name);
      router.push("/dashboard");
    } catch {
      /* error is in store */
    }
  };

  const handleGoogleLogin = () => {
    window.location.href = `${apiBase}/auth/google/login`;
  };

  const handleGitHubLogin = () => {
    window.location.href = `${apiBase}/auth/github/login`;
  };

  const passMismatch = form.password && form.confirmPassword && form.password !== form.confirmPassword;

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-6 bg-[#050508] relative overflow-hidden font-sans selection:bg-indigo-500/30 selection:text-white">
      {/* Globe Background */}
      <div className="absolute inset-0 z-0 pointer-events-none select-none opacity-[0.25]">
        <TrendGlobe interactive={false} opacity={0.6} />
      </div>

      {/* Dynamic Background Gradients */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-600/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-purple-600/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none"></div>
      
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="w-full max-w-[480px] glass-panel rounded-2xl p-8 md:p-10 shadow-2xl relative z-10 border border-indigo-500/15 my-8"
      >
        {/* Brand Logo and Header */}
        <div className="text-center mb-8 flex flex-col items-center">
          <Link href="/" className="flex items-center gap-2 group hover:scale-105 transition-transform duration-300 mb-4">
            <span className="font-mono tracking-widest text-2xl font-bold text-indigo-400 transition-colors duration-200 group-hover:text-indigo-300">
              FORESIGHT
            </span>
            <div className="w-2.5 h-2.5 rounded-full bg-indigo-400 pulse-dot" />
          </Link>
          <h2 className="text-2xl font-bold text-slate-100 tracking-tight">Create your account</h2>
          <p className="text-slate-400 text-sm mt-2 leading-relaxed">
            Join the predictive intelligence platform.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            {/* Full Name */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2" htmlFor="fullName">
                Full Name
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <User className="w-4 h-4" />
                </div>
                <input 
                  className="w-full bg-[#0c0c14]/80 border border-indigo-500/15 rounded-xl pl-10 pr-4 py-3 text-slate-200 placeholder:text-slate-600 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none transition-all duration-300" 
                  id="fullName" 
                  type="text"
                  value={form.full_name}
                  onChange={(e) => update("full_name", e.target.value)}
                  placeholder="Jane Doe"
                />
              </div>
            </div>

            {/* Username */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2" htmlFor="username">
                Username
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <User className="w-4 h-4" />
                </div>
                <input 
                  className="w-full bg-[#0c0c14]/80 border border-indigo-500/15 rounded-xl pl-10 pr-4 py-3 text-slate-200 placeholder:text-slate-600 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none transition-all duration-300" 
                  id="username" 
                  type="text"
                  value={form.username}
                  onChange={(e) => update("username", e.target.value)}
                  placeholder="janedoe"
                  required
                />
              </div>
            </div>

            {/* Email Address */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2" htmlFor="email">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <Mail className="w-4 h-4" />
                </div>
                <input 
                  className="w-full bg-[#0c0c14]/80 border border-indigo-500/15 rounded-xl pl-10 pr-4 py-3 text-slate-200 placeholder:text-slate-600 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none transition-all duration-300" 
                  id="email" 
                  type="email"
                  value={form.email}
                  onChange={(e) => update("email", e.target.value)}
                  placeholder="jane@example.com"
                  required
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2" htmlFor="password">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <Lock className="w-4 h-4" />
                </div>
                <input 
                  className="w-full bg-[#0c0c14]/80 border border-indigo-500/15 rounded-xl pl-10 pr-4 py-3 text-slate-200 placeholder:text-slate-600 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none transition-all duration-300" 
                  id="password" 
                  type="password"
                  value={form.password}
                  onChange={(e) => update("password", e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2" htmlFor="confirmPassword">
                Confirm Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <Lock className="w-4 h-4" />
                </div>
                <input 
                  className="w-full bg-[#0c0c14]/80 border border-indigo-500/15 rounded-xl pl-10 pr-4 py-3 text-slate-200 placeholder:text-slate-600 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none transition-all duration-300" 
                  id="confirmPassword" 
                  type="password"
                  value={form.confirmPassword}
                  onChange={(e) => update("confirmPassword", e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>
              {passMismatch && (
                <p className="text-[11px] text-rose-400 mt-1.5 font-medium">Passwords do not match.</p>
              )}
            </div>
          </div>

          {/* Terms Agreement Checkbox */}
          <div className="flex items-start gap-3">
            <div className="flex items-center h-5 mt-0.5">
              <input 
                className="w-4 h-4 bg-[#0c0c14] border-indigo-500/20 rounded text-indigo-600 focus:ring-indigo-500 focus:ring-offset-0" 
                id="terms" 
                type="checkbox"
                checked={form.terms}
                onChange={(e) => update("terms", e.target.checked)}
                required
              />
            </div>
            <label className="text-xs text-slate-400 leading-normal" htmlFor="terms">
              I agree to the{" "}
              <a className="text-indigo-400 hover:underline" href="#">
                Terms of Service
              </a>{" "}
              and{" "}
              <a className="text-indigo-400 hover:underline" href="#">
                Privacy Policy
              </a>
            </label>
          </div>

          {/* Error Message */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl border border-rose-500/20 bg-rose-500/5 px-4 py-3 text-sm text-rose-400 flex items-center gap-2.5"
            >
              <ShieldAlert className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </motion.div>
          )}

          {/* Submit Button */}
          <button 
            type="submit"
            disabled={isLoading || !form.terms || form.password !== form.confirmPassword}
            className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-sm py-3 px-4 rounded-xl shadow-[0_0_20px_rgba(99,102,241,0.2)] hover:scale-[1.01] active:scale-[0.99] transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? "Creating Account..." : "Create Account"}
            {!isLoading && <ArrowRight className="w-4 h-4" />}
          </button>

          {/* Divider */}
          <div className="relative flex items-center py-2">
            <div className="flex-grow border-t border-indigo-500/10"></div>
            <span className="flex-shrink-0 mx-4 text-slate-500 text-[10px] font-bold tracking-widest uppercase">
              OR CONTINUE WITH
            </span>
            <div className="flex-grow border-t border-indigo-500/10"></div>
          </div>

          {/* Social Sign-In Grid */}
          <div className="grid grid-cols-2 gap-4">
            <button 
              type="button" 
              onClick={handleGoogleLogin}
              className="flex items-center justify-center gap-2 bg-[#0c0c14]/40 hover:bg-[#0c0c14]/80 border border-indigo-500/15 rounded-xl py-2.5 px-4 text-slate-300 text-sm hover:scale-[1.01] transition-all duration-300 cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
              </svg>
              Google
            </button>
            <button 
              type="button" 
              onClick={handleGitHubLogin}
              className="flex items-center justify-center gap-2 bg-[#0c0c14]/40 hover:bg-[#0c0c14]/80 border border-indigo-500/15 rounded-xl py-2.5 px-4 text-slate-300 text-sm hover:scale-[1.01] transition-all duration-300 cursor-pointer"
            >
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/>
              </svg>
              GitHub
            </button>
          </div>

          {/* Navigation to Sign In */}
          <p className="text-center text-sm text-slate-400 pt-2">
            Already have an account?{" "}
            <Link href="/login" className="text-indigo-400 hover:text-indigo-300 font-semibold transition-colors duration-200">
              Sign in
            </Link>
          </p>
        </form>
      </motion.div>
    </div>
  );
}
