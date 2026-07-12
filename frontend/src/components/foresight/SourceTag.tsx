import { cn } from "@/lib/utils";

export function SourceTag({ name, className }: { name: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border border-border bg-surface px-2 py-1 font-mono text-[10px] tracking-wider uppercase text-text-secondary",
        className,
      )}
    >
      {name}
    </span>
  );
}
