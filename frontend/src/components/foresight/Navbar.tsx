"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { Wordmark } from "./Wordmark";
import { useAuth } from "@/hooks/useAuth";

const links = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/explore", label: "Explore" },
  { to: "/search", label: "Search" },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname() || "";
  const { user, logout } = useAuth();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const getInitials = () => {
    if (user?.full_name) {
      return user.full_name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
    }
    if (user?.username) {
      return user.username.slice(0, 2).toUpperCase();
    }
    return "US";
  };

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled
          ? "border-b border-border bg-background/70 backdrop-blur-xl"
          : "border-b border-transparent bg-background/30 backdrop-blur-md",
      )}
    >
      <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between px-6 sm:px-12">
        <Link href="/" className="flex items-center">
          <Wordmark />
        </Link>
        <nav className="hidden items-center gap-1 md:flex">
          {links.map((l) => {
            const active = pathname === l.to || pathname.startsWith(l.to + "/");
            return (
              <Link
                key={l.to}
                href={l.to}
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm transition-colors",
                  active
                    ? "text-text-primary bg-surface"
                    : "text-text-secondary hover:text-text-primary hover:bg-surface/60",
                )}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-3">
          {user && (
            <span className="hidden rounded-full border border-border px-2.5 py-0.5 font-mono text-[10px] tracking-wider text-text-secondary sm:inline-flex">
              {user.role === "admin" ? "ADMIN ACCESS" : "FREE PLAN"}
            </span>
          )}
          {user ? (
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#6366f1] to-[#8b5cf6] text-xs font-semibold text-white">
                {getInitials()}
              </div>
              <button
                onClick={logout}
                className="text-xs font-mono text-text-secondary hover:text-signal-declining transition-colors cursor-pointer"
              >
                LOGOUT
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="text-xs font-mono text-text-secondary hover:text-text-primary transition-colors"
            >
              LOGIN
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
