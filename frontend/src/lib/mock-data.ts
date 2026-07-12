export type SignalStatus = "emerging" | "trending" | "steady" | "declining";

export type Trend = {
  id: string;
  name: string;
  description: string;
  status: SignalStatus;
  statusLabel: string;
  momentum: number; // 0-100
  momentumLabel: string;
  sources: string[];
  firstSpotted: string;
  timestamp: string;
  // radar coords: angle in deg, distance 0-1 from center
  angle: number;
  distance: number;
  // waveform points 0-1 amplitude
  history: number[];
  prediction: number[];
  peakDate: string;
  agreement: "agree" | "diverge" | "gathering";
  simulatedPosts: SimulatedPost[];
};

export type SimulatedPost = {
  id: string;
  persona: string;
  handle: string;
  timestamp: string;
  text: string;
};

const wave = (seed: number, len: number, base = 0.5, amp = 0.25, freq = 0.6) =>
  Array.from({ length: len }, (_, i) => {
    const x = i * freq + seed;
    return Math.max(
      0.05,
      Math.min(
        0.95,
        base +
          amp * Math.sin(x) +
          amp * 0.4 * Math.sin(x * 2.3 + seed) +
          amp * 0.2 * Math.sin(x * 5.1 + seed * 0.7),
      ),
    );
  });

export const trends: Trend[] = [
  {
    id: "tactile-audio-diaries",
    name: "Tactile audio diaries",
    description:
      "People recording voice notes on physical devices instead of phones — a rebound against screen-time",
    status: "emerging",
    statusLabel: "Just appeared",
    momentum: 78,
    momentumLabel: "High Momentum",
    sources: ["Reddit", "TikTok", "YouTube"],
    firstSpotted: "4 days ago",
    timestamp: "04:12:07",
    angle: 42,
    distance: 0.62,
    history: wave(1.1, 24, 0.35, 0.18),
    prediction: wave(4.2, 16, 0.72, 0.15),
    peakDate: "Feb 14",
    agreement: "agree",
    simulatedPosts: [
      {
        id: "p1",
        persona: "@thoughtful_mira",
        handle: "creator",
        timestamp: "00:04",
        text: "Ok the physical audio journal thing is actually changing my mornings. Something about a real button.",
      },
      {
        id: "p2",
        persona: "@daan_writes",
        handle: "writer",
        timestamp: "00:11",
        text: "Just recorded a whole 20 min ramble on a $40 device and I felt more honest than talking to my phone.",
      },
      {
        id: "p3",
        persona: "@ok_pilar",
        handle: "designer",
        timestamp: "00:19",
        text: "The 'notebook but for your voice' framing is why this is going to be everywhere by summer.",
      },
    ],
  },
  {
    id: "kitchen-fermenting",
    name: "At-home fermenting kits",
    description: "Beginner-friendly ferment kits with QR-code walkthroughs — beyond sourdough",
    status: "trending",
    statusLabel: "Moving unusually fast",
    momentum: 88,
    momentumLabel: "Very High Momentum",
    sources: ["Reddit", "YouTube", "TikTok"],
    firstSpotted: "9 days ago",
    timestamp: "07:41:22",
    angle: 128,
    distance: 0.48,
    history: wave(2.4, 24, 0.4, 0.22),
    prediction: wave(5.1, 16, 0.82, 0.1),
    peakDate: "Feb 20",
    agreement: "agree",
    simulatedPosts: [
      {
        id: "p1",
        persona: "@fermenty_kai",
        handle: "food",
        timestamp: "00:02",
        text: "The starter kit trend is real — three of my friends bought the same one this week.",
      },
      {
        id: "p2",
        persona: "@nell_cooks",
        handle: "creator",
        timestamp: "00:08",
        text: "Wait people are actually doing miso at home now?",
      },
    ],
  },
  {
    id: "slow-web-directories",
    name: "Slow-web directories",
    description: "Hand-curated indexes of small websites, a soft rejection of algorithmic feeds",
    status: "emerging",
    statusLabel: "Just appeared",
    momentum: 54,
    momentumLabel: "Building Momentum",
    sources: ["HackerNews", "Twitter"],
    firstSpotted: "2 days ago",
    timestamp: "01:22:59",
    angle: 210,
    distance: 0.34,
    history: wave(0.7, 24, 0.28, 0.14),
    prediction: wave(3.3, 16, 0.55, 0.18),
    peakDate: "Mar 04",
    agreement: "gathering",
    simulatedPosts: [
      {
        id: "p1",
        persona: "@small_web_ana",
        handle: "developer",
        timestamp: "00:03",
        text: "I've been maintaining a personal directory for two years and traffic just tripled.",
      },
    ],
  },
  {
    id: "single-purpose-devices",
    name: "Single-purpose desk devices",
    description: "Tiny gadgets that do one thing well — timers, focus lights, tally counters",
    status: "trending",
    statusLabel: "Moving unusually fast",
    momentum: 82,
    momentumLabel: "High Momentum",
    sources: ["Twitter", "Reddit", "YouTube"],
    firstSpotted: "11 days ago",
    timestamp: "12:04:18",
    angle: 305,
    distance: 0.55,
    history: wave(3.7, 24, 0.45, 0.2),
    prediction: wave(6.1, 16, 0.78, 0.12),
    peakDate: "Feb 25",
    agreement: "agree",
    simulatedPosts: [
      {
        id: "p1",
        persona: "@desk_setups",
        handle: "creator",
        timestamp: "00:01",
        text: "Single-purpose devices are the anti-app trend of the year, mark this post.",
      },
      {
        id: "p2",
        persona: "@zed_indie",
        handle: "maker",
        timestamp: "00:07",
        text: "Sold out of my little tally counter in 6 hours. Something is happening.",
      },
    ],
  },
  {
    id: "regional-tea-culture",
    name: "Regional Chinese tea culture",
    description: "Rise of specific regional tea traditions on English-language social",
    status: "steady",
    statusLabel: "Holding steady",
    momentum: 61,
    momentumLabel: "Steady Momentum",
    sources: ["TikTok", "YouTube"],
    firstSpotted: "24 days ago",
    timestamp: "18:33:44",
    angle: 75,
    distance: 0.78,
    history: wave(4.8, 24, 0.55, 0.12),
    prediction: wave(7.4, 16, 0.6, 0.08),
    peakDate: "Ongoing",
    agreement: "agree",
    simulatedPosts: [],
  },
  {
    id: "silent-hiking",
    name: "Silent hiking meetups",
    description: "Group hikes done in deliberate silence — an offshoot of run-club culture",
    status: "emerging",
    statusLabel: "Just appeared",
    momentum: 47,
    momentumLabel: "Building Momentum",
    sources: ["Instagram", "Reddit"],
    firstSpotted: "6 days ago",
    timestamp: "06:18:02",
    angle: 165,
    distance: 0.7,
    history: wave(5.9, 24, 0.3, 0.15),
    prediction: wave(8.5, 16, 0.5, 0.16),
    peakDate: "Mar 11",
    agreement: "gathering",
    simulatedPosts: [],
  },
  {
    id: "diy-mesh-network",
    name: "DIY neighborhood mesh networks",
    description: "Small groups setting up local peer-to-peer wifi as a hobby",
    status: "emerging",
    statusLabel: "Just appeared",
    momentum: 39,
    momentumLabel: "Building Momentum",
    sources: ["HackerNews", "Discord"],
    firstSpotted: "3 days ago",
    timestamp: "22:47:11",
    angle: 258,
    distance: 0.28,
    history: wave(6.2, 24, 0.22, 0.12),
    prediction: wave(9.1, 16, 0.42, 0.18),
    peakDate: "Apr 02",
    agreement: "gathering",
    simulatedPosts: [],
  },
  {
    id: "handwritten-newsletters",
    name: "Handwritten paper newsletters",
    description: "Creators mailing physical letters to top subscribers — small-batch, quarterly",
    status: "trending",
    statusLabel: "Moving unusually fast",
    momentum: 71,
    momentumLabel: "High Momentum",
    sources: ["Twitter", "Substack"],
    firstSpotted: "16 days ago",
    timestamp: "15:09:38",
    angle: 340,
    distance: 0.82,
    history: wave(7.3, 24, 0.5, 0.18),
    prediction: wave(10.2, 16, 0.72, 0.12),
    peakDate: "Feb 28",
    agreement: "diverge",
    simulatedPosts: [],
  },
  {
    id: "ambient-video-apps",
    name: "Ambient video companion apps",
    description: "Apps that quietly stream low-key visuals in the background of your workspace",
    status: "declining",
    statusLabel: "Cooling off",
    momentum: 28,
    momentumLabel: "Cooling",
    sources: ["ProductHunt", "Twitter"],
    firstSpotted: "42 days ago",
    timestamp: "09:55:17",
    angle: 15,
    distance: 0.9,
    history: wave(8.4, 24, 0.62, 0.16),
    prediction: wave(11.1, 16, 0.35, 0.14),
    peakDate: "Past peak",
    agreement: "agree",
    simulatedPosts: [],
  },
  {
    id: "micro-permits",
    name: "Micro-permit local commerce",
    description: "Cities issuing $5 permits for pop-up sidewalk stands run by teens",
    status: "emerging",
    statusLabel: "Just appeared",
    momentum: 44,
    momentumLabel: "Building Momentum",
    sources: ["Twitter", "Reddit"],
    firstSpotted: "5 days ago",
    timestamp: "13:27:50",
    angle: 190,
    distance: 0.5,
    history: wave(9.5, 24, 0.3, 0.16),
    prediction: wave(12.4, 16, 0.55, 0.18),
    peakDate: "Mar 22",
    agreement: "gathering",
    simulatedPosts: [],
  },
];

export const communities = [
  { id: "reddit", name: "Reddit", influence: 92, kind: "forum" },
  { id: "twitter", name: "Twitter / X", influence: 88, kind: "social" },
  { id: "youtube", name: "YouTube", influence: 84, kind: "video" },
  { id: "tiktok", name: "TikTok", influence: 90, kind: "video" },
  { id: "hackernews", name: "Hacker News", influence: 71, kind: "forum" },
  { id: "discord", name: "Discord", influence: 65, kind: "chat" },
  { id: "substack", name: "Substack", influence: 58, kind: "publishing" },
  { id: "instagram", name: "Instagram", influence: 79, kind: "social" },
  { id: "producthunt", name: "Product Hunt", influence: 51, kind: "launch" },
  { id: "bluesky", name: "Bluesky", influence: 44, kind: "social" },
  { id: "mastodon", name: "Mastodon", influence: 32, kind: "social" },
  { id: "lemmy", name: "Lemmy", influence: 26, kind: "forum" },
];

export const trackedSources = [
  "Reddit",
  "Twitter",
  "YouTube",
  "HackerNews",
  "Discord",
  "TikTok",
  "Substack",
  "Instagram",
];

export const dashboardStats = [
  { label: "New today", value: 14, delta: "+3 vs yesterday", tone: "up" as const },
  { label: "Average momentum", value: 62, suffix: "", delta: "+4 this week", tone: "up" as const },
  { label: "Signals right now", value: 128, delta: "steady", tone: "flat" as const },
];

export const statusColor = (s: SignalStatus) =>
  s === "emerging"
    ? "var(--signal-emerging)"
    : s === "trending"
      ? "var(--signal-trending)"
      : s === "declining"
        ? "var(--signal-declining)"
        : "var(--accent-primary)";
