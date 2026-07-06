"use client";

import React, { useState, useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { AnimatePresence } from "framer-motion";
import { Toaster } from "react-hot-toast";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { Eye } from "lucide-react";

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { token, loadUser } = useAuth();
  const router = useRouter();
  const pathname = usePathname() || "";
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let active = true;
    const runCheck = async () => {
      await loadUser();
      if (!active) return;
      setChecked(true);
    };
    runCheck();
    return () => {
      active = false;
    };
  }, [loadUser]);

  useEffect(() => {
    if (!checked) return;

    const isProtected = pathname.startsWith("/dashboard") || pathname.startsWith("/feed") || pathname.startsWith("/search");
    const isAuth = pathname.startsWith("/login") || pathname.startsWith("/signup");

    if (isProtected && !token) {
      router.replace("/login");
    } else if (isAuth && token) {
      router.replace("/dashboard");
    }
  }, [checked, token, pathname, router]);

  // Loading state showing centered spinner with FORESIGHT wordmark
  if (!checked) {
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
            Establishing Secure Session...
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} forcedTheme="dark">
        <AnimatePresence mode="wait">
          <AuthGuard>
            {children}
          </AuthGuard>
        </AnimatePresence>
        <Toaster position="bottom-right" />
      </ThemeProvider>
    </QueryClientProvider>
  );
}
