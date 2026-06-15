"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Route error boundary caught:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-md py-xl">
      <div className="glass-panel w-full max-w-lg rounded-xl p-lg text-center shadow-2xl transition-all duration-300 hover:shadow-primary/10">
        <div className="flex justify-center mb-md">
          <div className="relative flex items-center justify-center w-16 h-16 rounded-full bg-error-container/30 border border-error/20 glow-effect">
            <AlertTriangle className="w-8 h-8 text-error" />
            <div className="absolute inset-0 rounded-full border-2 border-error/40 animate-ping opacity-25"></div>
          </div>
        </div>

        <h1 className="font-headline-lg text-2xl font-bold text-on-background mb-sm">
          Something went wrong
        </h1>
        
        <p className="font-body-md text-on-surface-variant text-sm mb-lg max-w-sm mx-auto leading-relaxed">
          {error.message || "An unexpected error occurred while loading this page. Our team has been notified."}
        </p>

        {error.digest && (
          <div className="bg-surface-variant/30 rounded-lg p-sm font-mono text-xs text-on-surface-variant/80 mb-lg max-w-xs mx-auto overflow-hidden text-ellipsis whitespace-nowrap border border-outline-variant/50">
            Error ID: {error.digest}
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-center gap-sm">
          <button
            onClick={() => reset()}
            className="btn-primary w-full sm:w-auto px-lg py-sm rounded-lg font-semibold cursor-pointer flex items-center justify-center gap-sm text-sm"
          >
            <RefreshCw className="w-4 h-4" />
            Try again
          </button>
          
          <Link
            href="/"
            className="btn-secondary w-full sm:w-auto px-lg py-sm rounded-lg font-semibold flex items-center justify-center gap-sm text-sm"
          >
            <Home className="w-4 h-4" />
            Go Home
          </Link>
        </div>
      </div>
    </div>
  );
}
