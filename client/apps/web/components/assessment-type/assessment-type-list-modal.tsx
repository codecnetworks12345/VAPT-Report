'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useConfirm } from '@/components/ui/confirm-dialog';
import type { ApiAssessmentType } from '@/lib/api/assessment-types';

interface AssessmentTypeListModalProps {
  open: boolean;
  types: ApiAssessmentType[];
  /** Type ids that have saved details — shown as configured, warned on delete. */
  detailByTypeId?: Record<string, { summary: string; objective: string; approach: string }>;
  onClose: () => void;
  onCreate: (name: string, description?: string) => Promise<ApiAssessmentType>;
  onRename: (id: string, name: string, description?: string) => Promise<ApiAssessmentType>;
  onDelete: (id: string) => Promise<void>;
}

/** CRUD table over the "types of assessment" catalog, stacked above the
 *  Assessment details modal. */
export function AssessmentTypeListModal({
  open,
  types,
  detailByTypeId,
  onClose,
  onCreate,
  onRename,
  onDelete,
}: AssessmentTypeListModalProps) {
  const confirm = useConfirm();
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  /** 'create' | a type id — which action is in flight. */
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Reset transient state whenever the modal opens.
  useEffect(() => {
    if (!open) return;
    setNewName('');
    setNewDesc('');
    setEditingId(null);
    setEditName('');
    setEditDesc('');
    setBusy(null);
    setError(null);
  }, [open]);

  // Close on Escape.
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  async function handleCreate() {
    const name = newName.trim();
    if (!name) return;
    setBusy('create');
    setError(null);
    try {
      await onCreate(name, newDesc.trim());
      setNewName('');
      setNewDesc('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add type of assessment');
    } finally {
      setBusy(null);
    }
  }

  function startEdit(t: ApiAssessmentType) {
    setEditingId(t.id);
    setEditName(t.name);
    setEditDesc(t.description ?? '');
  }

  async function handleSaveEdit(id: string) {
    const name = editName.trim();
    if (!name) return;
    setBusy(id);
    setError(null);
    try {
      await onRename(id, name, editDesc.trim());
      setEditingId(null);
      setEditName('');
      setEditDesc('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update type of assessment');
    } finally {
      setBusy(null);
    }
  }

  async function handleDelete(t: ApiAssessmentType) {
    const configured = detailByTypeId?.[t.id];
    await confirm({
      title: `Delete type of assessment “${t.name}”?`,
      description: configured
        ? 'Its saved Summary, Objective, Approach and mapped tools are deleted too.'
        : 'This removes it from the catalog and every dropdown that lists it.',
      confirmLabel: 'Delete',
      successMessage: 'Type of assessment deleted',
      action: () => onDelete(t.id),
    });
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="assessment-type-list-title"
    >
      <div
        className="absolute inset-0 bg-background/80 backdrop-blur-sm animate-fade-in"
        onClick={onClose}
      />

      <div className="relative z-10 flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-border bg-card shadow-glow animate-fade-in">
        <div className="flex items-start justify-between border-b border-border/60 px-6 py-4">
          <div className="space-y-1">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              Manage catalog
            </p>
            <h2 id="assessment-type-list-title" className="text-lg font-semibold tracking-tight">
              List of assessment
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-6 py-5">
          {/* Add a new type */}
          <div className="flex gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleCreate();
                }
              }}
              placeholder="New type of assessment (e.g. Web Application)"
              className={inputClass}
            />
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleCreate();
                }
              }}
              placeholder="Description (optional)"
              className={inputClass}
            />
            <button
              type="button"
              onClick={() => void handleCreate()}
              disabled={busy === 'create' || !newName.trim()}
              className="inline-flex shrink-0 items-center gap-1 rounded-md border border-primary/40 bg-primary/10 px-3 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" /> {busy === 'create' ? 'Adding…' : 'Add'}
            </button>
          </div>

          {error && (
            <p className="rounded-md border border-severity-critical/40 bg-severity-critical/10 px-3 py-2 text-xs text-severity-critical">
              {error}
            </p>
          )}

          {types.length === 0 ? (
            <p className="rounded-md border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
              No types of assessment yet — add the first one above.
            </p>
          ) : (
            <div className="overflow-hidden rounded-lg border border-border">
              <table className="w-full text-sm">
                <thead className="bg-secondary/30 text-left">
                  <tr className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    <th className="px-4 py-2.5 font-medium">Type of assessment</th>
                    <th className="px-4 py-2.5 font-medium">Description</th>
                    <th className="px-4 py-2.5 font-medium">Details</th>
                    <th className="px-4 py-2.5 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {types.map((t) => (
                    <tr key={t.id} className="align-top transition-colors hover:bg-secondary/20">
                      <td className="px-4 py-2.5 font-medium text-foreground">
                        {editingId === t.id ? (
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                void handleSaveEdit(t.id);
                              }
                            }}
                            autoFocus
                            className={inputClass}
                          />
                        ) : (
                          t.name
                        )}
                      </td>
                      <td className="max-w-[280px] px-4 py-2.5 text-muted-foreground">
                        {editingId === t.id ? (
                          <input
                            type="text"
                            value={editDesc}
                            onChange={(e) => setEditDesc(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                void handleSaveEdit(t.id);
                              }
                            }}
                            placeholder="Description"
                            className={inputClass}
                          />
                        ) : t.description ? (
                          <span className="line-clamp-2" title={t.description}>
                            {t.description}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-muted-foreground">
                        {detailByTypeId?.[t.id] ? (
                          <span className="inline-flex items-center gap-1 text-neon-green">
                            <Check className="h-3.5 w-3.5" /> Configured
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center justify-end gap-1">
                          {editingId === t.id ? (
                            <>
                              <button
                                type="button"
                                onClick={() => void handleSaveEdit(t.id)}
                                disabled={busy === t.id || !editName.trim()}
                                aria-label={`Save changes to ${t.name}`}
                                className="rounded-md border border-primary/40 bg-primary/10 p-1.5 text-primary transition-colors hover:bg-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingId(null);
                                  setEditName('');
                                  setEditDesc('');
                                }}
                                aria-label="Cancel edit"
                                className="rounded-md border border-border p-1.5 text-muted-foreground transition-colors hover:text-foreground"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => startEdit(t)}
                                aria-label={`Edit ${t.name}`}
                                title="Edit name & description"
                                className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDelete(t)}
                                disabled={busy === t.id}
                                aria-label={`Delete ${t.name}`}
                                title="Delete"
                                className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-severity-critical/10 hover:text-severity-critical disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

const inputClass =
  'w-full rounded-md border border-border bg-background/60 px-3 py-2 text-sm text-foreground ' +
  'placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary';
