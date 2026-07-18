"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Navbar } from "@/components/foresight/Navbar";
import { SignalLogEntry } from "@/components/foresight/SignalLogEntry";
import { ConsolePanel } from "@/components/foresight/ConsolePanel";
import { Search as SearchIcon, X, Loader2 } from "lucide-react";
import { searchApi } from "@/lib/api";
import toast from "react-hot-toast";

export default function SearchPage() {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const paletteRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
      if (e.key === "Escape") setPaletteOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (paletteOpen) setTimeout(() => paletteRef.current?.focus(), 30);
  }, [paletteOpen]);

  // Handle Search Input Change with real search query
  const performSearch = (query: string) => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    startTransition(async () => {
      try {
        const res = await searchApi.search(query);
        const trendsList = res.data?.trends || res.data || [];
        const searchResults = (Array.isArray(trendsList) ? trendsList : []).map((t: any) => {
          const mappedStatus = (
            t.stage === "peaking" || t.stage === "accelerating"
              ? "trending"
              : t.stage === "declining"
              ? "declining"
              : "emerging"
          ) as "emerging" | "trending" | "declining";
          return {
            id: t.id || t.trend_id,
            name: t.topic || t.name || "",
            description: t.description || "",
            status: mappedStatus,
            statusLabel: t.stage || "detected",
            momentum: t.virality_score || Math.floor((t.velocity || 0) * 10) || 50,
            timestamp: t.first_seen
              ? new Date(t.first_seen).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
              : "12:00:00",
          };
        });
        setResults(searchResults);
      } catch (err) {
        // Silent recovery
      }
    });
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      performSearch(q);
    }, 300);
    return () => clearTimeout(timer);
  }, [q]);

  return (
    <div className="min-h-screen bg-background text-text-primary">
      <Navbar />
      <main className="mx-auto max-w-[720px] px-6 pb-16 pt-24 sm:px-12">
        <div className="mono-label text-center">SEARCH</div>
        <h1 className="mt-2 text-center text-3xl font-semibold tracking-tight sm:text-4xl">
          Find a signal.
        </h1>

        <div className="relative mt-8">
          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-text-muted" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Try 'audio' or 'ferment'…"
            className="w-full rounded-xl border border-border bg-surface/80 py-4 pl-12 pr-24 text-lg outline-none backdrop-blur transition-colors focus:border-border-active"
          />
          <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
            {isPending && <Loader2 className="h-4 w-4 animate-spin text-text-muted" />}
            <kbd className="rounded border border-border bg-elevated px-2 py-1 font-mono text-[10px] tracking-wide text-text-secondary">
              ⌘ K
            </kbd>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2">
          {q.trim() && results.length === 0 && !isPending && (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-text-secondary font-mono">
              NO MATCHING SIGNALS LOCATED
            </div>
          )}
          {results.map((t, i) => (
            <Link key={t.id} href={`/trends/${t.id}`} className="contents">
              <SignalLogEntry
                timestamp={t.timestamp}
                name={t.name}
                description={t.description}
                status={t.status}
                statusLabel={t.statusLabel}
                momentum={t.momentum}
                compact
                index={i}
              />
            </Link>
          ))}
        </div>
      </main>

      {/* Command palette */}
      {paletteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-background/70 px-4 pt-24 backdrop-blur-md"
          onClick={() => setPaletteOpen(false)}
        >
          <ConsolePanel
            className="w-full max-w-xl overflow-hidden p-0"
            label="COMMAND PALETTE"
            noNoise
          >
            <div onClick={(e) => e.stopPropagation()}>
              <div className="relative border-b border-border">
                <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                <input
                  ref={paletteRef}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Jump to a signal…"
                  className="w-full bg-transparent py-4 pl-11 pr-12 text-sm outline-none"
                />
                <button
                  onClick={() => setPaletteOpen(false)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded border border-border bg-elevated p-1 text-text-secondary transition-colors hover:text-text-primary"
                  aria-label="Close"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <ul className="max-h-[360px] overflow-y-auto p-2">
                {results.slice(0, 6).map((t) => (
                  <li key={t.id}>
                    <Link
                      href={`/trends/${t.id}`}
                      onClick={() => setPaletteOpen(false)}
                      className="flex items-center justify-between rounded-md px-3 py-2 text-sm transition-colors hover:bg-surface"
                    >
                      <span className="truncate">{t.name}</span>
                      <span className="mono-label">{t.statusLabel}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="flex items-center justify-between border-t border-border px-4 py-2">
                <div className="mono-label flex items-center gap-2">
                  <kbd className="rounded border border-border bg-elevated px-1.5 py-0.5 font-mono text-[10px]">
                    ↑↓
                  </kbd>
                  NAVIGATE
                </div>
                <div className="mono-label flex items-center gap-2">
                  <kbd className="rounded border border-border bg-elevated px-1.5 py-0.5 font-mono text-[10px]">
                    ESC
                  </kbd>
                  CLOSE
                </div>
              </div>
            </div>
          </ConsolePanel>
        </div>
      )}
    </div>
  );
}
