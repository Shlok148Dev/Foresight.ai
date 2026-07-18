"use client";

import { useEffect, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/store/auth";
import { authApi } from "@/lib/api";
import { Eye } from "lucide-react";

function AuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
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
    <div className="relative z-10 flex flex-col items-center">
      <div className="flex items-center gap-2 mb-4">
        <div className="p-2.5 rounded-xl bg-[#8b5cf6]/15 border border-[#8b5cf6]/30 text-[#8b5cf6]">
          <Eye className="w-6 h-6 animate-pulse" />
        </div>
        <span className="text-2xl font-bold tracking-tight bg-gradient-to-r from-slate-200 to-slate-400 bg-clip-text text-transparent">
          Foresight
        </span>
        <span className="w-2 h-2 rounded-full bg-[#8b5cf6] pulse-dot self-end mb-2" />
      </div>
      <div className="text-[10px] font-mono text-[#8b5cf6]/50 tracking-widest uppercase animate-pulse">
        Completing authentication...
      </div>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#050508] relative overflow-hidden">
      <Suspense fallback={<div>Loading...</div>}>
        <AuthCallbackContent />
      </Suspense>
    </div>
  );
}
