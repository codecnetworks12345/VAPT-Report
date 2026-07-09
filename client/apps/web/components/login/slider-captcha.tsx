'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronsRight, Lock, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

const HANDLE_PX = 44;
const VERIFY_THRESHOLD = 0.94;

export interface SliderSolution {
  dragMs: number;
  reached: boolean;
}

interface SliderCaptchaProps {
  onVerify: (solution: SliderSolution) => void;
  onReset?: () => void;
  disabled?: boolean;
  resetSignal?: number;
}

export function SliderCaptcha({ onVerify, onReset, disabled, resetSignal }: SliderCaptchaProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragStartX = useRef(0);
  const dragStartProgress = useRef(0);
  const dragStartedAt = useRef(0);

  const [progress, setProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [verified, setVerified] = useState(false);
  const [containerWidth, setContainerWidth] = useState(0);

  const trackWidth = useCallback(() => {
    if (!trackRef.current) return 1;
    return Math.max(1, trackRef.current.offsetWidth - HANDLE_PX);
  }, []);

  useEffect(() => {
    if (!trackRef.current) return;
    const update = () => setContainerWidth(trackRef.current?.offsetWidth ?? 0);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(trackRef.current);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (resetSignal === undefined) return;
    setVerified(false);
    setProgress(0);
  }, [resetSignal]);

  function emitSolution(reached: boolean) {
    const dragMs = dragStartedAt.current ? Date.now() - dragStartedAt.current : 0;
    onVerify({ dragMs, reached });
  }

  const onPointerDown: React.PointerEventHandler<HTMLButtonElement> = (e) => {
    if (verified || disabled) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartX.current = e.clientX;
    dragStartProgress.current = progress;
    if (!dragStartedAt.current) dragStartedAt.current = Date.now();
    setDragging(true);
  };

  const onPointerMove: React.PointerEventHandler<HTMLButtonElement> = (e) => {
    if (!dragging) return;
    const delta = (e.clientX - dragStartX.current) / trackWidth();
    setProgress(Math.max(0, Math.min(1, dragStartProgress.current + delta)));
  };

  const releaseDrag: React.PointerEventHandler<HTMLButtonElement> = () => {
    if (!dragging) return;
    setDragging(false);
    if (progress >= VERIFY_THRESHOLD) {
      setProgress(1);
      setVerified(true);
      emitSolution(true);
    } else {
      setProgress(0);
      emitSolution(false);
      dragStartedAt.current = 0;
    }
  };

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (verified || disabled) return;
      if (document.activeElement?.getAttribute('data-captcha-handle') !== 'true') return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!dragStartedAt.current) dragStartedAt.current = Date.now() - 400;
        setProgress(1);
        setVerified(true);
        emitSolution(true);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [verified, disabled]);

  function reset() {
    setVerified(false);
    setProgress(0);
    dragStartedAt.current = 0;
    onReset?.();
  }

  const handleLeftPx = 4 + progress * Math.max(0, containerWidth - HANDLE_PX - 8);
  const widthPercent = progress * 100;

  return (
    <div className="space-y-1.5">
      <div
        ref={trackRef}
        className={cn(
          'relative h-12 select-none overflow-hidden rounded-lg border border-border/80 bg-background/60 backdrop-blur',
          verified && 'border-neon-green/50 bg-neon-green/5',
          disabled && 'opacity-60',
        )}
      >
        <div
          className={cn(
            'absolute inset-y-0 left-0 rounded-l-lg',
            verified ? 'bg-neon-green/20' : 'bg-primary/15',
            !dragging && 'transition-[width] duration-300 ease-out',
          )}
          style={{ width: `${widthPercent}%` }}
        />

        <div
          className={cn(
            'pointer-events-none absolute inset-0 flex items-center justify-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] transition-opacity',
            verified ? 'opacity-0' : progress > 0.3 ? 'opacity-30' : 'opacity-70',
            'text-foreground',
          )}
        >
          <ChevronsRight className="h-3.5 w-3.5 animate-pulse text-primary" />
          drag the lock to verify
        </div>

        {verified && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-neon-green animate-fade-in">
            <ShieldCheck className="h-3.5 w-3.5" />
            verified
          </div>
        )}

        <div
          className={cn(
            'pointer-events-none absolute inset-y-1 right-1 flex w-10 items-center justify-center rounded-md border transition-colors',
            verified
              ? 'border-neon-green/0 bg-neon-green/0'
              : 'border-dashed border-border bg-background/40',
          )}
        />

        <button
          type="button"
          aria-label="Drag the lock across the track to verify you're human"
          data-captcha-handle="true"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={releaseDrag}
          onPointerCancel={releaseDrag}
          onClick={(e) => e.preventDefault()}
          disabled={verified || disabled}
          className={cn(
            'absolute top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md border border-primary/40 bg-card text-primary shadow-glow-sm outline-none focus:ring-2 focus:ring-primary/40',
            dragging ? 'cursor-grabbing scale-105' : 'cursor-grab',
            !dragging && 'transition-[left,transform] duration-300 ease-out',
            verified && 'border-neon-green/50 bg-neon-green/15 text-neon-green',
          )}
          style={{ left: `${handleLeftPx}px` }}
        >
          {verified ? <ShieldCheck className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
        </button>
      </div>

      <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
        <span>turnstile-style &middot; client-side challenge</span>
        {verified ? (
          <button
            type="button"
            onClick={reset}
            className="text-muted-foreground/70 underline-offset-2 hover:text-foreground hover:underline"
          >
            reset
          </button>
        ) : (
          <span className="text-muted-foreground/60">drag &middot; or hit enter</span>
        )}
      </div>
    </div>
  );
}
