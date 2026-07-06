"use client";

import { useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useAuthStore } from "@/store/auth";
import { authApi } from "@/lib/api";
import { Eye } from "lucide-react";

export default function AuthCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { loadUser } = useAuth();
  const checkRun = useRef(false);

  useEffect(() => {
    if (checkRun.current) return;
    checkRun.current = true;

    const token = searchParams.get("token");
    if (!token) {
      router.replace("/login");
      return;
    }

    const processOAuth = async () => {
      try {
        // 1. Temporarily store token in memory
        useAuthStore.getState().setAuth(
          { id: "", email: "", username: "", full_name: "", role: "", is_active: true, is_verified: true, created_at: "" },
          token
        );

        // 2. Fetch active user info using the temporary token
        const meRes = await authApi.me();
        useAuthStore.getState().setAuth(meRes.data, token);

        // 3. Clear URL search params immediately and navigate to dashboard
        router.replace("/dashboard");
      } catch (err) {
        useAuthStore.getState().clearAuth();
        router.replace("/login");
      }
    };

    processOAuth();
  }, [searchParams, router]);

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#050508] relative overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-600/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-purple-600/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none"></div>
      
      <div className="relative z-10 flex flex-col items-center">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-2.5 rounded-xl bg-indigo-600/15 border border-indigo-500/30 text-indigo-400">
            <Eye className="w-6 h-6 animate-pulse" />
          </div>
          <span className="text-2xl font-bold tracking-tight bg-gradient-to-r from-indigo-200 to-indigo-400 bg-clip-text text-transparent">
            Foresight
          </span>
          <span className="w-2 h-2 rounded-full bg-indigo-400 pulse-dot self-end mb-2" />
        </div>
        <div className="text-[10px] font-mono text-indigo-400/40 tracking-widest uppercase animate-pulse">
          Completing authentication...
        </div>
      </div>
    </div>
  );
}
