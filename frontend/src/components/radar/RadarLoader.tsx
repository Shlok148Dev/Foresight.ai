import { RadarArc } from "./PrimaryButton";
import { Wordmark } from "./Wordmark";

export function RadarLoader({ label = "Checking your session" }: { label?: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-6">
        <Wordmark className="text-lg" />
        <RadarArc size={40} color="var(--accent-primary)" />
        <div className="mono-label">{label}</div>
      </div>
    </div>
  );
}
