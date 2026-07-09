'use client';

import { useRef } from 'react';
import { Calendar } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DateFieldProps {
  value: string; // YYYY-MM-DD
  onChange: (value: string) => void;
  onBlur?: () => void;
  id?: string;
  min?: string;
  max?: string;
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
}

/**
 * Reusable date input that opens the native calendar on click anywhere in the
 * field (not just the tiny indicator). The webkit picker indicator is stretched
 * invisibly across the whole control; `showPicker()` is the fallback for other
 * engines (e.g. Firefox).
 */
export function DateField({
  value,
  onChange,
  onBlur,
  id,
  min,
  max,
  disabled,
  className,
  'aria-label': ariaLabel,
}: DateFieldProps) {
  const ref = useRef<HTMLInputElement>(null);

  function openPicker() {
    const el = ref.current;
    if (!el || el.disabled) return;
    if (typeof el.showPicker === 'function') {
      try {
        el.showPicker();
      } catch {
        // showPicker can throw without a user gesture — ignore.
      }
    }
  }

  return (
    <div className="relative">
      <input
        ref={ref}
        id={id}
        type="date"
        value={value}
        min={min}
        max={max}
        disabled={disabled}
        aria-label={ariaLabel}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        onClick={openPicker}
        className={cn(
          'w-full cursor-pointer rounded-md border border-border bg-background/60 px-3 py-2 pr-9 text-sm text-foreground',
          'focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary',
          'disabled:cursor-not-allowed disabled:opacity-60',
          // Stretch the native calendar indicator across the whole field and hide it,
          // so a click anywhere opens the picker (webkit / blink).
          '[&::-webkit-calendar-picker-indicator]:absolute',
          '[&::-webkit-calendar-picker-indicator]:inset-0',
          '[&::-webkit-calendar-picker-indicator]:h-full',
          '[&::-webkit-calendar-picker-indicator]:w-full',
          '[&::-webkit-calendar-picker-indicator]:cursor-pointer',
          '[&::-webkit-calendar-picker-indicator]:opacity-0',
          className,
        )}
      />
      <Calendar className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
    </div>
  );
}
