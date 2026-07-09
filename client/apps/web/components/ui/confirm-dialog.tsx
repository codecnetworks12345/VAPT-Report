'use client';

import { type ReactNode } from 'react';
import Swal from 'sweetalert2';
import 'sweetalert2/dist/sweetalert2.min.css';

export interface ConfirmOptions {
  /** Short question, e.g. `Delete “Test2”?` */
  title: string;
  /** Optional consequence line shown under the title. */
  description?: string;
  /** Confirm button label — defaults to "Confirm" ("Delete" reads better for danger). */
  confirmLabel?: string;
  cancelLabel?: string;
  /** danger = destructive red action (default) · primary = neutral/blue action */
  tone?: 'danger' | 'primary';
  /**
   * The work to do when the user confirms. Runs inside the SAME popup: the
   * confirm button shows a loader, a thrown error appears inline, and on
   * success the popup morphs into the animated check-mark before closing —
   * no second popup.
   */
  action?: () => Promise<unknown> | unknown;
  /** Title of the morphed success state (only used with `action`). */
  successMessage?: string;
}

/* SweetAlert2 pre-configured to the app's dark design system. Buttons are
 * styled with Tailwind classes (buttonsStyling: false) so tokens stay the
 * single source of truth. */
const swal = Swal.mixin({
  buttonsStyling: false,
  reverseButtons: true,
  focusCancel: true,
  // Keep Escape/typing inside the alert from reaching modals underneath.
  keydownListenerCapture: true,
});

const confirmButtonBase =
  'inline-flex items-center gap-1.5 rounded-full px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:brightness-110 focus:outline-none focus:ring-2';

/** Full class set per call — SweetAlert2 replaces (not merges) `customClass`
 *  passed to fire(), so every key must be present each time. */
function classes(tone: 'danger' | 'primary') {
  return {
    popup:
      '!w-[92%] !max-w-md !rounded-xl !border !border-border !bg-card !text-foreground !shadow-glow',
    title: '!pt-2 !text-lg !font-semibold !tracking-tight !text-foreground',
    htmlContainer: '!text-sm !leading-relaxed !text-muted-foreground',
    actions: '!mt-2 !gap-3',
    icon: '!mt-6',
    validationMessage: '!bg-severity-critical/10 !text-severity-critical !text-sm',
    cancelButton:
      'inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/50 px-6 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-secondary focus:outline-none focus:ring-2 focus:ring-primary/60',
    confirmButton:
      tone === 'danger'
        ? `${confirmButtonBase} bg-severity-critical focus:ring-severity-critical/60`
        : `${confirmButtonBase} bg-primary text-primary-foreground focus:ring-primary/60`,
  };
}

const SUCCESS_MS = 1400;

/**
 * Promise-based replacement for `window.confirm` (SweetAlert2). With an
 * `action`, the whole flow lives in ONE popup: confirm → loader → inline
 * error OR animated success check → auto-close.
 *
 *   const confirm = useConfirm();
 *   await confirm({
 *     title: 'Delete “Test2”?',
 *     action: () => deleteAssessmentType(id),
 *     successMessage: 'Type of assessment deleted',
 *   });
 */
export function useConfirm() {
  return confirmDialog;
}

/** Standalone animated check-mark flash (for actions without a confirm step). */
export function useSuccess() {
  return successFlash;
}

export async function confirmDialog(opts: ConfirmOptions): Promise<boolean> {
  const { title, description, confirmLabel, cancelLabel = 'Cancel', tone = 'danger' } = opts;
  const danger = tone === 'danger';

  // Set once the action has succeeded and the popup is showing the morphed
  // success state — locks dismissal so the timed close (isConfirmed) wins.
  let succeeded = false;

  const result = await swal.fire({
    title,
    text: description,
    icon: danger ? 'warning' : 'question',
    iconColor: danger ? '#ef4444' : '#3b82f6',
    showCancelButton: true,
    confirmButtonText: confirmLabel ?? (danger ? 'Delete' : 'Confirm'),
    cancelButtonText: cancelLabel,
    customClass: classes(tone),
    ...(opts.action
      ? {
          showLoaderOnConfirm: true,
          allowOutsideClick: () => !Swal.isLoading() && !succeeded,
          allowEscapeKey: () => !succeeded,
          preConfirm: async () => {
            try {
              await opts.action!();
            } catch (err) {
              Swal.showValidationMessage(
                err instanceof Error ? err.message : 'Something went wrong',
              );
              return false;
            }
            // Morph THIS popup into the success state instead of closing and
            // reopening a second one. Freeze the box at its current size first
            // so the shorter success content doesn't shrink it mid-swap.
            succeeded = true;
            const sizeBefore = {
              width: Swal.getPopup()?.offsetWidth ?? 0,
              height: Swal.getPopup()?.offsetHeight ?? 0,
            };
            Swal.hideLoading();
            Swal.update({
              icon: 'success',
              iconColor: '#22c55e',
              title: opts.successMessage ?? 'Done',
              text: '',
              showConfirmButton: false,
              showCancelButton: false,
              customClass: classes('primary'),
            });
            const popup = Swal.getPopup();
            if (popup && sizeBefore.height) {
              popup.style.width = `${sizeBefore.width}px`;
              popup.style.minHeight = `${sizeBefore.height}px`;
              // Center the icon + message inside the kept-tall box.
              popup.style.display = 'grid';
              popup.style.alignContent = 'center';
            }
            setTimeout(
              () => Swal.close({ isConfirmed: true, isDenied: false, isDismissed: false }),
              SUCCESS_MS,
            );
            return false; // keep the popup open for the morph; the timer closes it
          },
        }
      : {}),
  });
  return result.isConfirmed;
}

/** SweetAlert2's animated drawn check-mark, auto-dismissed. */
export function successFlash(message = 'Done') {
  void swal.fire({
    title: message,
    icon: 'success',
    iconColor: '#22c55e',
    timer: 1500,
    showConfirmButton: false,
    customClass: classes('primary'),
  });
}

/** Kept for API compatibility — SweetAlert2 needs no React provider. */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
