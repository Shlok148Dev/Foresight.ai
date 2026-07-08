'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleScrollTo = (id: string) => (e: React.MouseEvent) => {
    if (pathname === '/') {
      e.preventDefault();
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 backdrop-blur-md bg-[#050508]/80 ${
        scrolled ? 'border-b border-[var(--color-border)]' : 'border-b border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
        {/* Left: Brand Logo */}
        <Link href="/" className="flex items-center gap-2 group">
          <span className="font-mono tracking-widest text-lg font-bold text-primary transition-colors duration-200 group-hover:text-[var(--color-accent-primary)]">
            FORESIGHT
          </span>
          <div className="w-2 h-2 rounded-full bg-[var(--color-accent-primary)] pulse-dot" />
        </Link>

        {/* Center: Navigation Links */}
        <div className="hidden md:flex items-center gap-6">
          <Link
            href="/dashboard"
            className="text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors duration-200"
          >
            Dashboard
          </Link>
          <Link
            href={pathname === '/' ? '#pipeline' : '/dashboard'}
            onClick={handleScrollTo('pipeline')}
            className="text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors duration-200"
          >
            Trends
          </Link>
          <Link
            href={pathname === '/' ? '#demo' : '/dashboard'}
            onClick={handleScrollTo('demo')}
            className="text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors duration-200"
          >
            Propagation
          </Link>
          <Link
            href="/api-docs"
            className="text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors duration-200"
          >
            API
          </Link>
        </div>

        {/* Right: Badge + Avatar */}
        <div className="flex items-center gap-4">
          <span className="text-xs px-2 py-1 rounded bg-[var(--color-bg-elevated)] border border-[var(--color-border)] font-mono text-[var(--color-accent-primary)] font-bold">
            PRO PLAN
          </span>
          <div className="w-8 h-8 rounded-full bg-[var(--color-bg-elevated)] border border-[var(--color-border)] flex items-center justify-center font-mono text-xs font-semibold text-[var(--color-text-secondary)]">
            S
          </div>
        </div>
      </div>
    </nav>
  );
}
