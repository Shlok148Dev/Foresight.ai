import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  className?: string;
  label?: string; // small mono corner label like "SIGNAL STRENGTH"
  noHud?: boolean;
  noNoise?: boolean;
};

export function ConsolePanel({ children, className, label, noHud, noNoise }: Props) {
  return (
    <div
      className={cn(
        "console-panel relative overflow-hidden",
        !noHud && "hud-frame",
        !noNoise && "noise-overlay",
        className,
      )}
    >
      {!noHud && (
        <>
          <span className="hud-tl" />
          <span className="hud-tr" />
          <span className="hud-bl" />
          <span className="hud-br" />
        </>
      )}
      {label && (
        <div className="mono-label pointer-events-none absolute right-4 top-4 z-10">
          {label}
        </div>
      )}
      {children}
    </div>
  );
}
