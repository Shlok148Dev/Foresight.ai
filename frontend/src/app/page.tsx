"use client";

import { useState } from "react";
import Link from "next/link";
import { RadarInstrument, type RadarBlip } from "@/components/foresight/RadarInstrument";
import { Waveform } from "@/components/foresight/Waveform";
import { SignalLogEntry } from "@/components/foresight/SignalLogEntry";
import { SectionHeader } from "@/components/foresight/SectionHeader";
import { ConsolePanel } from "@/components/foresight/ConsolePanel";
import { PrimaryButton, GhostButton } from "@/components/foresight/PrimaryButton";
import { Wordmark } from "@/components/foresight/Wordmark";
import { trends, trackedSources } from "@/lib/mock-data";
import { ArrowRight } from "lucide-react";

export default function LandingPage() {
  const heroBlips: RadarBlip[] = trends.map((t) => ({
    id: t.id,
    angle: t.angle,
    distance: t.distance,
    status: t.status,
    label: t.name,
  }));

  return (
    <div className="min-h-screen bg-background text-text-primary noise-overlay">
      {/* HERO */}
      <section className="relative flex min-h-screen items-center justify-center overflow-hidden pt-14">
        {/* Full-bleed radar background */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <RadarInstrument
            size="min(1200px, 130vh, 130vw)"
            blips={heroBlips}
            ringCount={5}
            sweepDuration={5.5}
            showLabels
            interactive
            intensity="hero"
          />
        </div>
        {/* dark vignette + text scrim */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 55% 45% at center, rgba(5,5,8,0.55) 0%, rgba(5,5,8,0.15) 55%, rgba(5,5,8,0.5) 90%, #050508 100%)",
          }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-background"
        />

        {/* Top nav */}
        <div className="absolute inset-x-0 top-0 z-20">
          <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between px-6 sm:px-12">
            <Wordmark />
            <div className="flex items-center gap-4">
              <Link
                href="/dashboard"
                className="text-sm text-text-secondary transition-colors hover:text-text-primary"
              >
                Dashboard
              </Link>
              <Link
                href="/login"
                className="text-sm text-text-secondary transition-colors hover:text-text-primary"
              >
                Sign in
              </Link>
              <Link href="/signup">
                <PrimaryButton className="px-3 py-1.5 text-sm">Start free</PrimaryButton>
              </Link>
            </div>
          </div>
        </div>

        {/* Hero content, floating */}
        <div className="relative z-10 mx-auto max-w-3xl px-6 text-center animate-fade-rise">
          <div className="mono-label mx-auto inline-flex items-center gap-2">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full rounded-full bg-signal-emerging opacity-75 animate-ping" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-signal-emerging" />
            </span>
            SCANNING 50+ SOURCES
            <span className="animate-cursor-blink text-signal-emerging">_</span>
          </div>

          <h1 className="mt-8 text-5xl font-semibold leading-[1.05] tracking-tight sm:text-6xl md:text-7xl">
            Know what's next
            <br />
            <span className="gradient-text">before everyone else does.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-base text-text-secondary sm:text-lg">
            We watch what's happening across the internet right now and catch what's about to
            blow up — usually 1 to 3 weeks before everyone else notices.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
            <Link href="/signup">
              <PrimaryButton className="text-base">
                Start detecting trends <ArrowRight className="h-4 w-4" />
              </PrimaryButton>
            </Link>
            <a href="#how-it-works">
              <GhostButton className="text-base">See how it works</GhostButton>
            </a>
          </div>

          <div className="mt-16 flex flex-col items-center gap-3">
            <div className="mono-label">TRACKING</div>
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-text-muted">
              {trackedSources.map((s) => (
                <span key={s} className="font-mono tracking-wide">
                  {s}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2 - How it works */}
      <section id="how-it-works" className="relative py-24 sm:py-32">
        <div className="mx-auto max-w-[1280px] px-6 sm:px-12">
          <SectionHeader
            eyebrow="THE PROCESS"
            title="From first signal to early warning."
            subtitle="Three things happen in the background so you can just check a feed."
            align="center"
          />
          <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3 items-stretch">
            <HowItWorksCard
              index={0}
              label="STEP 01 — DETECT"
              title="We're always watching"
              body="Reddit, Twitter, YouTube, and more — scanned constantly so you don't have to."
              visual={
                <RadarInstrument
                  size="180px"
                  blips={[
                    { id: "a", angle: 40, distance: 0.55, status: "emerging" },
                    { id: "b", angle: 210, distance: 0.7, status: "trending" },
                    { id: "c", angle: 300, distance: 0.4, status: "emerging" },
                  ]}
                  ringCount={3}
                  sweepDuration={4.2}
                  intensity="panel"
                />
              }
            />
            <HowItWorksCard
              index={1}
              label="STEP 02 — PREDICT"
              title="We predict what happens next"
              body="Using several independent ways of reading the data, we tell you how big this could get, and when."
              visual={
                <div className="w-full max-w-[220px]">
                  <Waveform
                    history={[0.3, 0.35, 0.42, 0.48, 0.52, 0.6, 0.65, 0.7]}
                    prediction={[0.75, 0.78, 0.8, 0.82, 0.8]}
                    height={120}
                    showBand
                  />
                </div>
              }
            />
            <HowItWorksCard
              index={2}
              label="STEP 03 — SIMULATE"
              title="We simulate the internet's reaction"
              body="A live simulation of how real people would talk about and react to this — a second opinion, built differently."
              visual={<ClusterVisual />}
            />
          </div>
        </div>
      </section>

      {/* SECTION 3 - Live console */}
      <LiveConsoleSection />

      {/* SECTION 4 - Dual prediction */}
      <section className="relative py-24 sm:py-32">
        <div className="mx-auto max-w-[1280px] px-6 sm:px-12">
          <SectionHeader
            eyebrow="TWO WAYS OF SEEING THE FUTURE"
            title="We never rely on just one method."
            subtitle="Two independent predictions for every trend — so you get the full picture."
            align="center"
          />
          <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-2 items-stretch">
            <ConsolePanel label="METHOD A" className="p-8">
              <div className="mono-label" style={{ color: "var(--accent-primary)" }}>
                THE DATA-DRIVEN PREDICTION
              </div>
              <h3 className="mt-3 text-2xl font-semibold">Built from history.</h3>
              <p className="mt-2 text-text-secondary">
                Built from real historical patterns — how similar things have grown before,
                tracked and measured.
              </p>
              <div className="mt-6">
                <Waveform
                  history={[0.25, 0.3, 0.38, 0.4, 0.5, 0.55, 0.62, 0.65, 0.68, 0.72]}
                  prediction={[0.75, 0.78, 0.82, 0.84, 0.82, 0.8]}
                  height={180}
                  bandLabel="LIKELY RANGE"
                />
              </div>
            </ConsolePanel>
            <ConsolePanel label="METHOD B" className="p-8">
              <div className="mono-label" style={{ color: "var(--accent-secondary)" }}>
                THE SIMULATED REACTION
              </div>
              <h3 className="mt-3 text-2xl font-semibold">A live rehearsal of the internet.</h3>
              <p className="mt-2 text-text-secondary">
                A live simulation of how real people would actually respond, post, and talk
                about this.
              </p>
              <div className="mt-6 flex h-[180px] items-center justify-center">
                <ClusterVisual size={220} />
              </div>
            </ConsolePanel>
          </div>
          <p className="mx-auto mt-8 max-w-2xl text-center text-sm italic text-text-secondary">
            Two completely different ways of predicting the future. We show you both, so you get
            the full picture.
          </p>
        </div>
      </section>

      {/* SECTION 5 - What you actually get */}
      <section className="relative py-24 sm:py-32">
        <div className="mx-auto max-w-[1280px] px-6 sm:px-12">
          <SectionHeader eyebrow="WHAT YOU GET" title="What you actually get." align="center" />
          <div className="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-2 items-stretch">
            {[
              {
                title: "Real trends, spotted early",
                body: "Not just what's already viral everywhere else.",
              },
              {
                title: "Two independent predictions",
                body: "Every trend is read two different ways, so you're never relying on just one method.",
              },
              {
                title: "A live feed you can check daily",
                body: "New trends detected continuously, not a one-time report.",
              },
              {
                title: "Free to start",
                body: "See real predictions before you pay for anything.",
              },
            ].map((c, i) => (
              <ConsolePanel key={i} className="p-6 animate-fade-rise" noNoise>
                <div
                  className="animate-fade-rise"
                  style={{ animationDelay: `${i * 80}ms` }}
                >
                  <div className="mono-label" style={{ color: "var(--accent-primary)" }}>
                    0{i + 1}
                  </div>
                  <div className="mt-2 text-lg font-semibold">{c.title}</div>
                  <div className="mt-1 text-sm text-text-secondary">{c.body}</div>
                </div>
              </ConsolePanel>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 6 - CTA footer */}
      <section className="relative overflow-hidden py-24 sm:py-32">
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-40">
          <RadarInstrument
            size="min(900px, 90vw)"
            blips={[]}
            ringCount={5}
            sweepDuration={7}
            intensity="subtle"
          />
        </div>
        <div className="relative mx-auto max-w-2xl px-6 text-center">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-5xl">
            Start detecting signals
            <br />
            <span className="gradient-text">before they surface.</span>
          </h2>
          <p className="mx-auto mt-4 max-w-md text-text-secondary">
            Free tier includes real predictions. No card required.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Link href="/signup">
              <PrimaryButton className="text-base">
                Start free <ArrowRight className="h-4 w-4" />
              </PrimaryButton>
            </Link>
          </div>
          <div className="mono-label mt-4">FREE FOREVER • NO CARD REQUIRED</div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-border bg-surface/40">
        <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-8 px-6 py-12 sm:grid-cols-4 sm:px-12">
          <div>
            <Wordmark />
            <p className="mt-3 max-w-xs text-sm text-text-secondary">
              A live signal detection console. Catch it before it surfaces.
            </p>
          </div>
          <FooterColumn
            title="Product"
            items={[
              { label: "Dashboard", href: "/dashboard" },
              { label: "Explore", href: "/explore" },
              { label: "Search", href: "/search" },
            ]}
          />
          <FooterColumn
            title="Company"
            items={[
              { label: "About", href: "#" },
              { label: "Careers", href: "#" },
              { label: "Contact", href: "#" },
            ]}
          />
          <FooterColumn
            title="Legal"
            items={[
              { label: "Privacy", href: "#" },
              { label: "Terms", href: "#" },
            ]}
          />
        </div>
        <div className="border-t border-border">
          <div className="mx-auto max-w-[1280px] px-6 py-4 font-mono text-[11px] text-text-muted sm:px-12">
            © 2026 FORESIGHT — ALL SIGNALS RESERVED
          </div>
        </div>
      </footer>
    </div>
  );
}

function HowItWorksCard({
  index,
  label,
  title,
  body,
  visual,
}: {
  index: number;
  label: string;
  title: string;
  body: string;
  visual: React.ReactNode;
}) {
  return (
    <ConsolePanel
      className="flex h-full flex-col items-center p-8 text-center animate-fade-rise"
    >
      <div className="animate-fade-rise" style={{ animationDelay: `${index * 90}ms` }}>
        <div className="mono-label" style={{ color: "var(--accent-primary)" }}>
          {label}
        </div>
        <div className="mt-6 flex h-[200px] items-center justify-center">{visual}</div>
        <h3 className="mt-6 text-xl font-semibold">{title}</h3>
        <p className="mt-2 text-sm text-text-secondary">{body}</p>
      </div>
    </ConsolePanel>
  );
}

function ClusterVisual({ size = 180 }: { size?: number }) {
  const dots = [
    { x: 50, y: 50, s: "emerging", d: 0 },
    { x: 35, y: 40, s: "trending", d: 0.3 },
    { x: 62, y: 38, s: "emerging", d: 0.6 },
    { x: 40, y: 62, s: "steady", d: 0.9 },
    { x: 68, y: 60, s: "trending", d: 1.2 },
    { x: 28, y: 55, s: "emerging", d: 1.5 },
    { x: 72, y: 48, s: "steady", d: 1.8 },
    { x: 55, y: 30, s: "emerging", d: 0.5 },
    { x: 48, y: 70, s: "trending", d: 1.0 },
  ];
  const color = (s: string) =>
    s === "emerging"
      ? "var(--signal-emerging)"
      : s === "trending"
        ? "var(--signal-trending)"
        : "var(--accent-primary)";
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <div
        aria-hidden
        className="absolute inset-0 rounded-full"
        style={{
          background: "radial-gradient(circle, rgba(139,92,246,0.18), transparent 65%)",
          filter: "blur(12px)",
        }}
      />
      {dots.map((d, i) => (
        <span
          key={i}
          className="absolute h-2 w-2 rounded-full"
          style={{
            left: `${d.x}%`,
            top: `${d.y}%`,
            transform: "translate(-50%, -50%)",
            background: color(d.s),
            boxShadow: `0 0 10px ${color(d.s)}, 0 0 20px ${color(d.s)}80`,
            animation: `blip-pulse ${2 + (i % 3) * 0.3}s ease-in-out infinite`,
            animationDelay: `${d.d}s`,
          }}
        />
      ))}
    </div>
  );
}

function LiveConsoleSection() {
  const [selected, setSelected] = useState(trends[0].id);
  const blips: RadarBlip[] = trends.map((t) => ({
    id: t.id,
    angle: t.angle,
    distance: t.distance,
    status: t.status,
    label: t.name,
  }));

  return (
    <section className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-[1280px] px-6 sm:px-12">
        <div className="flex items-end justify-between gap-4">
          <SectionHeader
            eyebrow="LIVE SIGNAL LOG — DEMO MODE"
            title="Watch signals as they surface."
            subtitle="Click any entry to inspect its position on the radar."
          />
          <div className="mono-label hidden items-center gap-2 md:inline-flex">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full rounded-full bg-signal-emerging opacity-75 animate-ping" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-signal-emerging" />
            </span>
            LIVE
          </div>
        </div>
        <ConsolePanel className="mt-10 grid grid-cols-1 gap-0 overflow-hidden md:grid-cols-[minmax(0,4fr)_minmax(0,6fr)]" label="TRACKING">
          <div className="max-h-[520px] overflow-y-auto border-b border-border p-4 md:border-b-0 md:border-r">
            <div className="flex flex-col gap-2">
              {trends.slice(0, 8).map((t, i) => (
                <SignalLogEntry
                  key={t.id}
                  timestamp={t.timestamp}
                  name={t.name}
                  description={t.description}
                  status={t.status}
                  statusLabel={t.statusLabel}
                  momentum={t.momentum}
                  selected={selected === t.id}
                  onClick={() => setSelected(t.id)}
                  index={i}
                />
              ))}
            </div>
          </div>
          <div className="flex items-center justify-center p-6">
            <RadarInstrument
              size="clamp(300px, 40vw, 480px)"
              blips={blips}
              interactive
              selectedId={selected}
              onSelect={setSelected}
              showLabels
              ringCount={4}
              sweepDuration={5}
              intensity="panel"
            />
          </div>
        </ConsolePanel>
      </div>
    </section>
  );
}

function FooterColumn({
  title,
  items,
}: {
  title: string;
  items: { label: string; href: string }[];
}) {
  return (
    <div>
      <div className="mono-label">{title}</div>
      <ul className="mt-3 space-y-2 text-sm">
        {items.map((i) => (
          <li key={i.label}>
            <Link
              href={i.href}
              className="text-text-secondary transition-colors hover:text-text-primary"
            >
              {i.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
