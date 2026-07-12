"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/radar/Navbar";
import { SignalLogEntry } from "@/components/radar/SignalLogEntry";
import { ConsolePanel } from "@/components/radar/ConsolePanel";
import { trends as mockTrends } from "@/lib/mock-data";
import { Search as SearchIcon, X } from "lucide-react";
import { useSearch } from "@/hooks/useSignals";

function getDeterministicRadarCoords(id: string, stage: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = id.charCodeAt(i) + ((hash << 5) - hash);
  }
  const angle = Math.abs(hash) % 360;
  let baseDist = 0.5;
  if (stage === "emerging") baseDist = 0.65;
  else if (stage === "trending") baseDist = 0.35;
  else if (stage === "declining") baseDist = 0.8;
  const distance = Math.min(0.9, Math.max(0.1, baseDist + ((hash % 10) / 100)));
  return { angle, distance };
}

export default function SearchPage() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const paletteRef = useRef<HTMLInputElement>(null);

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedQuery(q), 300);
    return () => clearTimeout(handler);
  }, [q]);

  // Fetch results from real database
  const { data: searchResults, isLoading } = useSearch(debouncedQuery);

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

  const results = useMemo(() => {
    if (!debouncedQuery) {
      return mockTrends; // Show default mock trends when empty
    }
    const detections = searchResults?.detections || [];
    return detections.map((d: any) => {
      const stage = d.stage === "peaking" || d.stage === "accelerating" ? "trending" : (d.stage === "declining" ? "declining" : "emerging");
      const coords = getDeterministicRadarCoords(String(d.id), stage);
      return {
        id: String(d.id),
        name: d.topic,
        description: d.description || "",
        status: stage,
        statusLabel: d.stage || stage,
        momentum: d.metadata?.virality_score || Math.floor(d.velocity * 10) || 75,
        firstSpotted: d.first_seen || new Date().toISOString(),
        timestamp: d.first_seen ? new Date(d.first_seen).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "04:00",
        angle: coords.angle,
        distance: coords.distance,
        sources: d.platforms || [],
      };
    });
  }, [searchResults, debouncedQuery]);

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
          <div className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2">
            <kbd className="rounded border border-border bg-elevated px-2 py-1 font-mono text-[10px] tracking-wide text-text-secondary">
              ⌘ K
            </kbd>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2">
          {isLoading && (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, idx) => (
                <div key={idx} className="h-24 w-full skeleton opacity-50 animate-pulse" />
              ))}
            </div>
          )}
          {!isLoading && results.length === 0 && (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-text-secondary">
              No signals match that yet.
            </div>
          )}
          {!isLoading && results.map((t: any, i: number) => (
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
            label="COMMAND"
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
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded border border-border bg-elevated p-1 text-text-secondary transition-colors hover:text-text-primary cursor-pointer"
                  aria-label="Close"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <ul className="max-h-[360px] overflow-y-auto p-2">
                {results.slice(0, 6).map((t: any) => (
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
