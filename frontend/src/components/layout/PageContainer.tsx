import React from "react";

export function PageContainer({ children }: { children: React.ReactNode }) {
  return (
    <div className="max-w-[1280px] mx-auto px-6 md:px-12 lg:px-16 w-full relative z-10">
      {children}
    </div>
  );
}
