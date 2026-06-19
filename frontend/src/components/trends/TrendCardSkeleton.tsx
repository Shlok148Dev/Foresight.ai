'use client';

export default function TrendCardSkeleton() {
  return (
    <div className="rounded-xl p-4 bg-[var(--color-bg-surface)] border border-[var(--color-border)] h-[176px] flex flex-col justify-between">
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <div className="h-4 w-1/2 skeleton" />
          <div className="h-4 w-12 skeleton" />
        </div>
        <div className="flex gap-2">
          <div className="h-3.5 w-10 skeleton" />
          <div className="h-3.5 w-10 skeleton" />
        </div>
      </div>
      <div className="h-12 w-full skeleton my-2" />
      <div className="space-y-2">
        <div className="flex justify-between">
          <div className="h-2 w-20 skeleton" />
          <div className="h-2 w-10 skeleton" />
        </div>
        <div className="h-1.5 w-full skeleton" />
      </div>
    </div>
  );
}
