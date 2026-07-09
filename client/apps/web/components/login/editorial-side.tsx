'use client';

import { ShieldCheck } from 'lucide-react';

export function EditorialSide() {
  return (
    <section className="relative flex h-full flex-col justify-between gap-10 overflow-hidden px-8 py-10 lg:px-14 lg:py-16">
      {/* Brand */}
      <header className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-foreground/[0.05] ring-1 ring-inset ring-border">
          <ShieldCheck className="h-4 w-4 text-primary" />
        </div>
        <div className="leading-tight">
          <p className="text-sm font-semibold">CyberOps</p>
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
            Project Management
          </p>
        </div>
      </header>

      {/* Hero */}
      <div className="max-w-md space-y-6 animate-fade-in">
        <h1 className="font-serif text-5xl leading-[1.02] tracking-tight sm:text-6xl">
          The audit
          <br />
          workspace,
          <br />
          <em className="italic text-muted-foreground/80">not the spreadsheet.</em>
        </h1>
        <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
          A single console for the full VAPT lifecycle &mdash; lead capture, allocation,
          Stage&nbsp;1, patch cycle, Stage&nbsp;2 revalidation, reporting, and CERT-In metadata
          export. Built for CERT-In empanelled audit teams.
        </p>
      </div>

      {/* Footer badges */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground/80">
        <Badge>CERT-In empanelled</Badge>
        <Badge>ISO 27001</Badge>
        <Badge muted>build v0.1 &middot; phase 1</Badge>
      </div>
    </section>
  );
}

function Badge({ children, muted = false }: { children: React.ReactNode; muted?: boolean }) {
  return (
    <span className={muted ? 'text-muted-foreground/60' : 'text-foreground/70'}>{children}</span>
  );
}
