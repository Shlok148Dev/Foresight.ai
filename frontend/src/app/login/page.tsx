"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Lock, Mail, ShieldAlert } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { RadarInstrument, type RadarBlip } from "@/components/radar/RadarInstrument";

const loginBlips: RadarBlip[] = [
  { id: "l-1", angle: 45, distance: 0.6, status: "emerging" as const, label: "Target Alpha" },
  { id: "l-2", angle: 135, distance: 0.45, status: "trending" as const, label: "Target Beta" },
  { id: "l-3", angle: 280, distance: 0.7, status: "emerging" as const, label: "Target Gamma" },
];

export default function LoginPage() {
  const router = useRouter();
  const { login, isLoading, error, clearError } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await login(email, password);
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

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-6 bg-[#050508] relative overflow-hidden font-sans selection:bg-indigo-500/30 selection:text-white grain">
      
      {/* Subtle background radar */}
      <div className="absolute inset-0 z-0 pointer-events-none select-none opacity-[0.15] flex items-center justify-center scale-150">
        <RadarInstrument blips={loginBlips} interactive={false} size="xl" />
      </div>

      {/* Gradients */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-purple-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />

      {isLoading && (
        <div className="absolute inset-0 bg-[#050508]/80 z-50 flex flex-col items-center justify-center gap-4">
          {/* Custom radar sweep load arc */}
          <div className="relative w-12 h-12 rounded-full border border-indigo-500/15 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
          </div>
          <div className="text-[10px] font-mono text-indigo-400 tracking-widest uppercase animate-pulse">
            Establishing Secure Session...
          </div>
        </div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="w-full max-w-[420px] glass-panel rounded-2xl p-8 md:p-10 shadow-2xl relative z-10 border border-indigo-500/15"
      >
        {/* Brand Logo and Header */}
        <div className="text-center mb-8 flex flex-col items-center">
          <Link href="/" className="flex items-center gap-2 group hover:scale-105 transition-transform duration-300 mb-4">
            <span className="font-mono tracking-widest text-2xl font-bold text-indigo-400 transition-colors duration-200 group-hover:text-indigo-300">
              FORESIGHT
            </span>
            <div className="w-2.5 h-2.5 rounded-full bg-indigo-400 pulse-dot" />
          </Link>
          <h2 className="text-xl font-bold text-slate-100 tracking-tight">Welcome back</h2>
          <p className="text-slate-400 text-xs mt-2 leading-relaxed">
            Enter your credentials to access your predictive analytics dashboard.
          </p>
        </div>

        {/* Error Callout */}
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/5 border border-red-500/25 flex items-start gap-3 text-red-400 text-xs">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block uppercase tracking-wider mb-1">Access Denied</span>
              {error}
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            {/* Email Field */}
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2 font-mono" htmlFor="email">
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
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); clearError(); }}
                  placeholder="jane@example.com"
                  required 
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono" htmlFor="password">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[10px] font-mono text-indigo-400 hover:text-indigo-300 transition-colors"
                >
                  {showPassword ? "HIDE" : "SHOW"}
                </button>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <Lock className="w-4 h-4" />
                </div>
                <input 
                  className="w-full bg-[#0c0c14]/80 border border-indigo-500/15 rounded-xl pl-10 pr-4 py-3 text-slate-200 placeholder:text-slate-600 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none transition-all duration-300" 
                  id="password" 
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); clearError(); }}
                  placeholder="••••••••"
                  required 
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-xs uppercase tracking-wider font-bold transition-all duration-300 shadow-lg shadow-indigo-600/10 cursor-pointer flex items-center justify-center gap-2"
          >
            Authorize Access
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="relative my-6 text-center">
          <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-indigo-500/10"></div></div>
          <span className="relative bg-[#0c0c14] px-3 text-[9px] font-mono text-slate-500 uppercase tracking-widest">or continue with</span>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <button 
            onClick={handleGoogleLogin}
            type="button" 
            className="flex items-center justify-center gap-2 py-3 rounded-xl border border-indigo-500/15 bg-[#0c0c14]/60 hover:bg-[#12121e] transition-all duration-300 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-6.887 4.114-4.694 0-8.503-3.809-8.503-8.5s3.809-8.5 8.503-8.5c2.297 0 4.387.826 5.987 2.424l3.076-3.076C18.423 1.152 15.51.085 12.24.085 5.67.085.328 5.428.328 12s5.342 11.915 11.912 11.915c6.887 0 11.455-4.828 11.455-11.685 0-.747-.067-1.425-.204-1.945H12.24z"/>
            </svg>
            Google
          </button>
          <button 
            onClick={handleGitHubLogin}
            type="button" 
            className="flex items-center justify-center gap-2 py-3 rounded-xl border border-indigo-500/15 bg-[#0c0c14]/60 hover:bg-[#12121e] transition-all duration-300 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/>
            </svg>
            GitHub
          </button>
        </div>

        <div className="mt-8 text-center text-xs text-slate-500">
          No radar credentials?{" "}
          <Link href="/signup" className="text-indigo-400 font-bold hover:text-indigo-300 transition-colors">
            Register Sandbox Account
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
