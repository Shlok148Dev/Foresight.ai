"use client";

import { useMemo, useState } from "react";
import { Navbar } from "@/components/foresight/Navbar";
import { RadarInstrument, type RadarBlip } from "@/components/foresight/RadarInstrument";
import { ConsolePanel } from "@/components/foresight/ConsolePanel";
import { communities, trends } from "@/lib/mock-data";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Explore() {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(communities[0]?.id || null);

  const filtered = useMemo(
    () => communities.filter((c) => c.name.toLowerCase().includes(query.toLowerCase())),
    [query]
  );

  const blips: RadarBlip[] = communities.slice(0, 12).map((c, i) => {
    const angle = (i / 12) * 360;
    const distance = 0.3 + (100 - c.influence) / 200;
    const status =
      c.influence > 80 ? "trending" : c.influence > 55 ? "emerging" : "steady";
    return { id: c.id, angle, distance, status, label: c.name };
  });

  return (
    <div className="min-h-screen bg-background text-text-primary">
      <Navbar />
      <main className="mx-auto max-w-[1280px] px-6 pb-16 pt-24 sm:px-12">
        <div>
          <div className="mono-label">EXPLORE</div>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            The network behind the signals.
          </h1>
          <p className="mt-2 max-w-2xl text-text-secondary">
            Every community we watch, and how much they shape what breaks out.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,7fr)] items-start">
          {/* SIDEBAR */}
          <ConsolePanel className="p-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search communities…"
                className="w-full rounded-md border border-border bg-surface py-2 pl-9 pr-3 text-sm outline-none focus:border-border-active"
              />
            </div>
            <div className="mono-label mt-4 mb-2 px-1">
              {filtered.length} COMMUNITIES · {trends.length} ACTIVE TRENDS
            </div>
            <ul className="flex max-h-[560px] flex-col gap-1 overflow-y-auto pr-1">
              {filtered.map((c) => {
                const isSel = c.id === selected;
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => setSelected(c.id)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-md border px-3 py-2 text-left transition-all",
                        isSel
                          ? "border-border-active bg-elevated"
                          : "border-transparent hover:border-border hover:bg-surface"
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">{c.name}</div>
                        <div className="mono-label mt-0.5">{c.kind.toUpperCase()}</div>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className="mono-label">{c.influence}</span>
                        <span className="h-1 w-14 overflow-hidden rounded-full bg-overlay">
                          <span
                            className="block h-full rounded-full"
                            style={{
                              width: `${c.influence}%`,
                              background:
                                "linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))",
                              boxShadow: "0 0 6px var(--accent-primary)",
                            }}
                          />
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </ConsolePanel>

          {/* RADAR */}
          <ConsolePanel label="NETWORK MAP" className="flex items-center justify-center p-8">
            <RadarInstrument
              size="clamp(340px, 50vw, 620px)"
              blips={blips}
              interactive
              selectedId={selected}
              onSelect={setSelected}
              showLabels
              ringCount={5}
              sweepDuration={6}
              intensity="panel"
            />
          </ConsolePanel>
        </div>
      </main>
    </div>
  );
}
