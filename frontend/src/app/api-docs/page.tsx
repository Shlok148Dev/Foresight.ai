"use client";

import { useEffect } from "react";

export default function ApiDocsRedirect() {
  useEffect(() => {
    window.location.href = "http://127.0.0.1:8000/docs";
  }, []);

  return (
    <div className="min-h-screen bg-[#050508] flex flex-col items-center justify-center font-mono text-xs text-indigo-400 gap-4">
      <div className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent"></div>
      <div className="tracking-widest uppercase animate-pulse">
        Redirecting to API Console...
      </div>
    </div>
  );
}
