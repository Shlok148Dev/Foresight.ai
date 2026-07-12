"use client";

import React, { useState, useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { AnimatePresence } from "framer-motion";
import { Toaster } from "react-hot-toast";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { RadarLoader } from "@/components/foresight/RadarLoader";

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

    const isProtected = pathname.startsWith("/dashboard") || pathname.startsWith("/explore") || pathname.startsWith("/search") || pathname.startsWith("/trends");
    const isAuth = pathname.startsWith("/login") || pathname.startsWith("/signup");

    if (isProtected && !token) {
      router.replace("/login");
    } else if (isAuth && token) {
      router.replace("/dashboard");
    }
  }, [checked, token, pathname, router]);

  if (!checked) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#050508]">
        <div className="flex flex-col items-center gap-4">
          <RadarLoader label="Establishing Secure Session..." />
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
