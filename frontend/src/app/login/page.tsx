"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Eye, ArrowRight, Lock, Mail, ShieldAlert } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export default function LoginPage() {
  const router = useRouter();
  const { login, isLoading, error, clearError } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await login(email, password);
      router.push("/dashboard");
    } catch {
      /* error is already in store */
    }
  };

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
        className="w-full max-w-[460px] glass-panel rounded-2xl p-8 md:p-10 shadow-2xl relative z-10 border border-indigo-500/15"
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
          <h2 className="text-2xl font-bold text-slate-100 tracking-tight">Welcome back</h2>
          <p className="text-slate-400 text-sm mt-2 leading-relaxed">
            Enter your credentials to access your predictive analytics dashboard.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            {/* Email Field */}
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
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400" htmlFor="password">
                  Password
                </label>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <Lock className="w-4 h-4" />
                </div>
                <input 
                  className="w-full bg-[#0c0c14]/80 border border-indigo-500/15 rounded-xl pl-10 pr-4 py-3 text-slate-200 placeholder:text-slate-600 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none transition-all duration-300" 
                  id="password" 
                  type="password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); clearError(); }}
                  placeholder="••••••••"
                  required 
                />
              </div>
            </div>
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
            disabled={isLoading}
            className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-sm py-3 px-4 rounded-xl shadow-[0_0_20px_rgba(99,102,241,0.2)] hover:scale-[1.01] active:scale-[0.99] transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? "Signing In..." : "Sign In"}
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

          {/* Navigation to Sign Up */}
          <p className="text-center text-sm text-slate-400 pt-2">
            Don&apos;t have an account?{" "}
            <Link href="/signup" className="text-indigo-400 hover:text-indigo-300 font-semibold transition-colors duration-200">
              Create one
            </Link>
          </p>
        </form>
      </motion.div>
    </div>
  );
}
