"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global system error caught:", error);
  }, [error]);

  return (
    <html lang="en">
      <head>
        <title>System Error — Foresight</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body className="min-h-screen bg-[#0f1419] text-[#dee3ea] antialiased flex flex-col items-center justify-center p-6 font-sans">
        {/* Sleek inline styles since global-error.tsx might load before Tailwind/globals.css is fully parsed */}
        <div 
          style={{
            background: "rgba(26, 31, 58, 0.8)",
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
            border: "1px solid #2D3748",
            boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)",
          }}
          className="w-full max-w-lg rounded-xl p-8 text-center"
        >
          <div className="flex justify-center mb-6">
            <div 
              style={{
                boxShadow: "0 0 15px rgba(255, 180, 171, 0.2)",
              }}
              className="flex items-center justify-center w-16 h-16 rounded-full bg-[#93000a]/20 border border-[#ffb4ab]/30"
            >
              <AlertTriangle className="w-8 h-8 text-[#ffb4ab]" />
            </div>
          </div>

          <h1 className="text-2xl font-bold text-[#dee3ea] mb-3">
            Critical System Error
          </h1>
          
          <p className="text-[#bacac7] text-sm mb-6 max-w-sm mx-auto leading-relaxed">
            Foresight encountered a critical error while starting up. Please try refreshing or restarting the application.
          </p>

          {error.digest && (
            <div className="bg-[#30353b]/40 rounded-lg p-3 font-mono text-xs text-[#bacac7]/80 mb-6 max-w-xs mx-auto overflow-hidden text-ellipsis whitespace-nowrap border border-[#3b4948]/50">
              Diagnostic ID: {error.digest}
            </div>
          )}

          <div className="flex justify-center">
            <button
              onClick={() => reset()}
              style={{
                backgroundColor: "#0ecdc4",
                color: "#0f1419",
                transition: "all 0.2s ease-in-out",
              }}
              className="w-full sm:w-auto px-6 py-3 rounded-lg font-bold hover:scale-[1.02] active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2 text-sm"
            >
              <RefreshCw className="w-4 h-4 animate-spin-slow" />
              Reset System
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
