"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Eye, ArrowRight, Lock, Mail, User, ShieldAlert } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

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

  const passMismatch = form.password && form.confirmPassword && form.password !== form.confirmPassword;

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-6 bg-[#050508] relative overflow-hidden font-sans selection:bg-indigo-500/30 selection:text-white">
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
        {/* Logo and Header */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center justify-center gap-2 mb-4 hover:scale-105 transition-transform duration-300">
            <div className="p-2.5 rounded-xl bg-indigo-600/15 border border-indigo-500/30 text-indigo-400">
              <Eye className="w-6 h-6 animate-pulse" />
            </div>
            <span className="text-2xl font-bold tracking-tight bg-gradient-to-r from-indigo-200 to-indigo-400 bg-clip-text text-transparent">
              Foresight
            </span>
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
            <button type="button" className="flex items-center justify-center gap-2 bg-[#0c0c14]/40 hover:bg-[#0c0c14]/80 border border-indigo-500/15 rounded-xl py-2.5 px-4 text-slate-300 text-sm hover:scale-[1.01] transition-all duration-300">
              <img alt="Google" className="w-4 h-4" src="https://lh3.googleusercontent.com/aida-public/AB6AXuBpnavtCuM37pwVAabBa5wYJc-DFyCii9ODQZKv_GvSCAOCg9u5YTRpBmM16Zix_Srs2c95y_1qAI0m0rfqe7qvVyN1ovPSdHH-ZWw5CmUwBqi3pFJ4pKCC5enSRW5oDt0AFLnlG64EojaA0pSAz166EUQZZbjvWkMqpj10dQmZxviIu820-O_svKNu-QG9oTZ8jGKjyjqaymkEzttzLQ8C_0y2uF33x06LeZvk6YXPSD4Jh6Hq5FAyF2DHBSEeU0use0awlXvwVo4"/>
              Google
            </button>
            <button type="button" className="flex items-center justify-center gap-2 bg-[#0c0c14]/40 hover:bg-[#0c0c14]/80 border border-indigo-500/15 rounded-xl py-2.5 px-4 text-slate-300 text-sm hover:scale-[1.01] transition-all duration-300">
              <img alt="GitHub" className="w-4 h-4 filter invert" src="https://lh3.googleusercontent.com/aida-public/AB6AXuASlQbUsBixh47gLwd6maw-TxSXxIRwffxQe_m1smyQLlTXImzoZp3LSWcgsen3UAUHuti0HQotzHoPNnZkAGvgsaKigGmQmdrDH1k7PVP_J3MoiUmqevHJimaPiyEm7yt6DO8VA2uM76ktjxqBu-8moUPYqq-_nw21QkM8mA78k5n1YXWzX5YgxtHIA0PTSVFGZ5dBYKspucm9u2cunbjYXzUFnyDFjZ6tr8rK9m4u0FrTzrWCA3E1B_bxG9zZPYGPU6KOpdKVFg0"/>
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
