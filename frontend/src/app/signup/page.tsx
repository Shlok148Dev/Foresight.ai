"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Lock, Mail, User, ShieldAlert } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { RadarInstrument, type RadarBlip } from "@/components/radar/RadarInstrument";

const signupBlips: RadarBlip[] = [
  { id: "s-1", angle: 60, distance: 0.5, status: "emerging" as const, label: "Cluster Target A" },
  { id: "s-2", angle: 150, distance: 0.35, status: "trending" as const, label: "Cluster Target B" },
  { id: "s-3", angle: 315, distance: 0.65, status: "emerging" as const, label: "Cluster Target C" },
];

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
    <div className="min-h-screen w-full flex items-center justify-center p-6 bg-[#050508] relative overflow-hidden font-sans selection:bg-indigo-500/30 selection:text-white grain">
      
      {/* Subtle background radar */}
      <div className="absolute inset-0 z-0 pointer-events-none select-none opacity-[0.15] flex items-center justify-center scale-150">
        <RadarInstrument blips={signupBlips} interactive={false} size="xl" />
      </div>

      {/* Gradients */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-purple-600/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />

      {isLoading && (
        <div className="absolute inset-0 bg-[#050508]/80 z-50 flex flex-col items-center justify-center gap-4">
          <div className="relative w-12 h-12 rounded-full border border-indigo-500/15 flex items-center justify-center">
            <div className="absolute inset-0 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
          </div>
          <div className="text-[10px] font-mono text-indigo-400 tracking-widest uppercase animate-pulse">
            Configuring Radar Account...
          </div>
        </div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="w-full max-w-[440px] glass-panel rounded-2xl p-8 shadow-2xl relative z-10 border border-indigo-500/15 my-8"
      >
        {/* Brand Logo and Header */}
        <div className="text-center mb-6 flex flex-col items-center">
          <Link href="/" className="flex items-center gap-2 group hover:scale-105 transition-transform duration-300 mb-3">
            <span className="font-mono tracking-widest text-2xl font-bold text-indigo-400 transition-colors duration-200 group-hover:text-indigo-300">
              FORESIGHT
            </span>
            <div className="w-2.5 h-2.5 rounded-full bg-indigo-400 pulse-dot" />
          </Link>
          <h2 className="text-xl font-bold text-slate-100 tracking-tight">Create your account</h2>
          <p className="text-slate-400 text-xs mt-2 leading-relaxed">
            Gain immediate access to early internet trend radar telemetry.
          </p>
        </div>

        {/* Error Callout */}
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/5 border border-red-500/25 flex items-start gap-3 text-red-400 text-xs">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold block uppercase tracking-wider mb-1">Registration failed</span>
              {error}
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Full Name */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 font-mono" htmlFor="fullName">
              Full Name
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                <User className="w-4 h-4" />
              </div>
              <input 
                className="w-full bg-[#0c0c14]/80 border border-indigo-500/15 rounded-xl pl-10 pr-4 py-2.5 text-slate-200 placeholder:text-slate-600 text-sm focus:border-indigo-500 focus:outline-none transition-all duration-300" 
                id="fullName" 
                type="text"
                value={form.full_name}
                onChange={(e) => update("full_name", e.target.value)}
                placeholder="Jane Doe"
                required 
              />
            </div>
          </div>

          {/* Username */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 font-mono" htmlFor="username">
              Username
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                <User className="w-4 h-4" />
              </div>
              <input 
                className="w-full bg-[#0c0c14]/80 border border-indigo-500/15 rounded-xl pl-10 pr-4 py-2.5 text-slate-200 placeholder:text-slate-600 text-sm focus:border-indigo-500 focus:outline-none transition-all duration-300" 
                id="username" 
                type="text"
                value={form.username}
                onChange={(e) => update("username", e.target.value)}
                placeholder="janedoe"
                required 
              />
            </div>
          </div>

          {/* Email */}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 font-mono" htmlFor="email">
              Email Address
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                <Mail className="w-4 h-4" />
              </div>
              <input 
                className="w-full bg-[#0c0c14]/80 border border-indigo-500/15 rounded-xl pl-10 pr-4 py-2.5 text-slate-200 placeholder:text-slate-600 text-sm focus:border-indigo-500 focus:outline-none transition-all duration-300" 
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
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 font-mono" htmlFor="password">
              Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                <Lock className="w-4 h-4" />
              </div>
              <input 
                className="w-full bg-[#0c0c14]/80 border border-indigo-500/15 rounded-xl pl-10 pr-4 py-2.5 text-slate-200 placeholder:text-slate-600 text-sm focus:border-indigo-500 focus:outline-none transition-all duration-300" 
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
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5 font-mono" htmlFor="confirmPassword">
              Confirm Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                <Lock className="w-4 h-4" />
              </div>
              <input 
                className={`w-full bg-[#0c0c14]/80 border rounded-xl pl-10 pr-4 py-2.5 text-slate-200 placeholder:text-slate-600 text-sm focus:outline-none transition-all duration-300 ${
                  passMismatch ? "border-red-500 focus:border-red-500" : "border-indigo-500/15 focus:border-indigo-500"
                }`} 
                id="confirmPassword" 
                type="password"
                value={form.confirmPassword}
                onChange={(e) => update("confirmPassword", e.target.value)}
                placeholder="••••••••"
                required 
              />
            </div>
            {passMismatch && <span className="text-[10px] text-red-400 mt-1 block">Passwords do not match.</span>}
          </div>

          {/* Terms and conditions */}
          <div className="flex items-center gap-3 pt-2">
            <input 
              id="terms" 
              type="checkbox"
              checked={form.terms}
              onChange={(e) => update("terms", e.target.checked)}
              className="accent-indigo-600"
              required 
            />
            <label htmlFor="terms" className="text-xs text-slate-400">
              I agree to the sandbox terms of predictive monitoring.
            </label>
          </div>

          <button
            type="submit"
            className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-xs uppercase tracking-wider font-bold transition-all duration-300 shadow-lg shadow-indigo-600/10 cursor-pointer flex items-center justify-center gap-2"
          >
            Create Radar Account
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="relative my-4 text-center">
          <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-indigo-500/10"></div></div>
          <span className="relative bg-[#0c0c14] px-3 text-[9px] font-mono text-slate-500 uppercase tracking-widest">or register via</span>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <button 
            onClick={handleGoogleLogin}
            type="button" 
            className="flex items-center justify-center gap-2 py-3 rounded-xl border border-indigo-500/15 bg-[#0c0c14]/60 hover:bg-[#12121e] transition-all duration-300 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            Google
          </button>
          <button 
            onClick={handleGitHubLogin}
            type="button" 
            className="flex items-center justify-center gap-2 py-3 rounded-xl border border-indigo-500/15 bg-[#0c0c14]/60 hover:bg-[#12121e] transition-all duration-300 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            GitHub
          </button>
        </div>

        <div className="mt-6 text-center text-xs text-slate-500">
          Already have an account?{" "}
          <Link href="/login" className="text-indigo-400 font-bold hover:text-indigo-300 transition-colors">
            Log In
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
