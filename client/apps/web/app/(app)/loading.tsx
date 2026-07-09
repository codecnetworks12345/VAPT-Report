import { Loader2 } from 'lucide-react';

/** Route-transition fallback for every page in the (app) group. Shows the
 *  instant a nav link is clicked, so slow compiles (dev) or data fetches
 *  never leave a click looking like it did nothing. */
export default function Loading() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="flex items-center gap-3 rounded-lg border border-border bg-card/60 px-6 py-4">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">Loading…</p>
      </div>
    </div>
  );
}
