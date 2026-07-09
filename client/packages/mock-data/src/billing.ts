import type {
  AmcRecord,
  Invoice,
  InvoiceLine,
  InvoiceStatus,
  PaymentRecord,
  PurchaseOrder,
} from '@cyberops/types';
import { mockProjects, projectsById } from './projects';
import { mockClients, clientsById } from './clients';

/**
 * Today anchor — keep aligned with kpis.ts. Used by overdue + aging math.
 */
const TODAY = new Date('2026-05-25');

const GST_RATE = 18;

function gstify(subtotal: number): { gstTotal: number; total: number } {
  const gstTotal = Math.round(subtotal * (GST_RATE / 100));
  return { gstTotal, total: subtotal + gstTotal };
}

function line(
  id: string,
  description: string,
  quantity: number,
  unitPrice: number,
): InvoiceLine {
  const amount = quantity * unitPrice;
  return { id, description, quantity, unitPrice, amount, gstPercent: GST_RATE };
}

function makeInvoice(input: {
  id: string;
  number: string;
  clientId: string;
  projectId?: string;
  poId?: string;
  status: InvoiceStatus;
  issueDate: string;
  dueDate: string;
  paidDate?: string;
  lines: InvoiceLine[];
  notes?: string;
}): Invoice {
  const subtotal = input.lines.reduce((acc, l) => acc + l.amount, 0);
  const { gstTotal, total } = gstify(subtotal);
  return {
    ...input,
    subtotal,
    gstTotal,
    total,
    currency: 'INR',
  };
}

// ── Purchase Orders ────────────────────────────────────────────────────────
// Generate one PO per project that has a poNumber. POs are tied to the client.
// Status: project closed → consumed; project active → active; project beyond
// validity (older > 12 months) → expired.

function poStatusFor(receivedAt: string, projectStatus: string): PurchaseOrder['status'] {
  if (projectStatus === 'closed') return 'consumed';
  const received = new Date(receivedAt);
  const monthsAgo = (TODAY.getTime() - received.getTime()) / (1000 * 60 * 60 * 24 * 30);
  if (monthsAgo > 14) return 'expired';
  return 'active';
}

function inferPoReceivedAt(projectStart?: string, createdAt?: string): string {
  if (projectStart) {
    const d = new Date(projectStart);
    d.setDate(d.getDate() - 14);
    return d.toISOString().slice(0, 10);
  }
  if (createdAt) return createdAt.slice(0, 10);
  return '2026-01-01';
}

export const mockPurchaseOrders: PurchaseOrder[] = mockProjects
  .filter((p) => p.poNumber && typeof p.poValue === 'number')
  .map((p) => {
    const receivedAt = inferPoReceivedAt(p.startDate, p.createdAt);
    const validUntilDate = new Date(receivedAt);
    validUntilDate.setMonth(validUntilDate.getMonth() + 12);
    return {
      id: `po-${p.id}`,
      number: p.poNumber!,
      clientId: p.clientId,
      projectIds: [p.id],
      amount: p.poValue!,
      currency: 'INR' as const,
      receivedAt,
      validUntil: validUntilDate.toISOString().slice(0, 10),
      status: poStatusFor(receivedAt, p.status),
    };
  });

// ── Invoices ────────────────────────────────────────────────────────────────
// Hand-curated for status spread + interlink demos. Each invoice ties to a PO
// (via poId) and a project. Line items reflect VAPT/Compliance/Retest deliverables.

export const mockInvoices: Invoice[] = [
  // ── Paid (cleanly closed) ─────────────────────────────────────────────────
  makeInvoice({
    id: 'inv-001',
    number: 'INV-2026-0135',
    clientId: 'c-sah',
    projectId: 'p-021',
    poId: 'po-p-021',
    status: 'paid',
    issueDate: '2026-03-16',
    dueDate: '2026-04-15',
    paidDate: '2026-04-09',
    lines: [
      line('l-001-1', 'Ground Station VAPT — Stage 1 deliverable', 1, 480_000),
      line('l-001-2', 'Stage 2 revalidation + closure report', 1, 180_000),
    ],
    notes: 'Final close-out invoice. Cleared in full on first reminder.',
  }),
  makeInvoice({
    id: 'inv-002',
    number: 'INV-2026-0142',
    clientId: 'c-bec',
    projectId: 'p-013',
    poId: 'po-p-013',
    status: 'paid',
    issueDate: '2026-02-12',
    dueDate: '2026-03-14',
    paidDate: '2026-05-12',
    lines: [
      line('l-002-1', 'AMC Quarterly VAPT — Q1 2026', 1, 240_000),
      line('l-002-2', 'CERT-In compliance certificate', 1, 50_000),
    ],
    notes: 'Closed under AMC quarterly cadence.',
  }),
  makeInvoice({
    id: 'inv-003',
    number: 'INV-2025-0118',
    clientId: 'c-arav',
    projectId: 'p-003',
    poId: 'po-p-003',
    status: 'paid',
    issueDate: '2026-01-20',
    dueDate: '2026-02-19',
    paidDate: '2026-02-18',
    lines: [line('l-003-1', 'Hospital Web App VAPT — final delivery', 1, 380_000)],
  }),

  // ── Sent (awaiting payment, within due window) ───────────────────────────
  makeInvoice({
    id: 'inv-004',
    number: 'INV-2026-0141',
    clientId: 'c-shi',
    projectId: 'p-014',
    poId: 'po-p-014',
    status: 'sent',
    issueDate: '2026-05-10',
    dueDate: '2026-06-09',
    lines: [
      line('l-004-1', 'Mobile Banking VAPT — Stage 1', 1, 420_000),
      line('l-004-2', 'OWASP MASVS gap analysis report', 1, 80_000),
    ],
    notes: 'First milestone. Stage 2 will invoice separately after retest closure.',
  }),
  makeInvoice({
    id: 'inv-005',
    number: 'INV-2026-0140',
    clientId: 'c-arav',
    projectId: 'p-022',
    poId: 'po-p-022',
    status: 'sent',
    issueDate: '2026-05-06',
    dueDate: '2026-06-05',
    lines: [line('l-005-1', 'AMC retest — Q2 2026 (mobile clinic app)', 1, 165_000)],
  }),

  // ── Overdue ──────────────────────────────────────────────────────────────
  makeInvoice({
    id: 'inv-006',
    number: 'INV-2026-0138',
    clientId: 'c-vin',
    projectId: 'p-005',
    poId: 'po-p-005',
    status: 'overdue',
    issueDate: '2026-04-18',
    dueDate: '2026-05-18',
    lines: [
      line('l-006-1', 'Cloud workload config audit — Stage 1', 1, 350_000),
      line('l-006-2', 'CIS benchmarks gap report', 1, 105_000),
    ],
    notes: '2 reminders sent. Client AP team reorganising — expected clearance early June.',
  }),
  makeInvoice({
    id: 'inv-007',
    number: 'INV-2026-0132',
    clientId: 'c-kon',
    projectId: 'p-006',
    poId: 'po-p-006',
    status: 'overdue',
    issueDate: '2026-03-28',
    dueDate: '2026-04-27',
    lines: [line('l-007-1', 'Annual Portal VAPT — milestone 1', 1, 180_000)],
    notes: 'Project went on_hold while client legal reviewed RoE. Invoice pre-dates hold.',
  }),
  makeInvoice({
    id: 'inv-008',
    number: 'INV-2026-0125',
    clientId: 'c-vin',
    projectId: 'p-009',
    poId: 'po-p-009',
    status: 'overdue',
    issueDate: '2026-02-25',
    dueDate: '2026-03-27',
    lines: [
      line('l-008-1', 'Vindhya Telecom — perimeter network VAPT', 1, 410_000),
      line('l-008-2', 'Wireless coverage audit add-on', 1, 90_000),
    ],
    notes: 'Past 60d. Escalated to AM + CFO of client. Awaiting credit note clarification.',
  }),

  // ── Partially paid ────────────────────────────────────────────────────────
  makeInvoice({
    id: 'inv-009',
    number: 'INV-2026-0136',
    clientId: 'c-pseb',
    projectId: 'p-008',
    poId: 'po-p-008',
    status: 'partially_paid',
    issueDate: '2026-04-14',
    dueDate: '2026-05-14',
    lines: [
      line('l-009-1', 'Consumer Portal VAPT — Stage 1 delivery', 1, 280_000),
      line('l-009-2', 'Stage 2 retest cycle 1', 1, 90_000),
    ],
    notes: '70% paid against milestone 1. Balance pending Stage 2 sign-off.',
  }),
  makeInvoice({
    id: 'inv-010',
    number: 'INV-2026-0143',
    clientId: 'c-icd',
    projectId: 'p-004',
    poId: 'po-p-004',
    status: 'partially_paid',
    issueDate: '2026-05-15',
    dueDate: '2026-06-14',
    lines: [
      line('l-010-1', 'ICD Red Team Engagement — Phase 1 kickoff', 1, 500_000),
      line('l-010-2', 'C2 infrastructure provisioning', 1, 150_000),
    ],
    notes: 'Phase 1 advance received. Balance against Phase 2 deliverable.',
  }),

  // ── Pending approval (internal review) ───────────────────────────────────
  makeInvoice({
    id: 'inv-011',
    number: 'INV-2026-0144',
    clientId: 'c-pss',
    projectId: 'p-021',
    poId: 'po-p-021',
    status: 'pending_approval',
    issueDate: '2026-05-22',
    dueDate: '2026-06-21',
    lines: [line('l-011-1', 'Add-on: post-closure threat-hunting retainer (May)', 1, 220_000)],
    notes: 'Awaiting Tech Head sign-off before sending — disputed scope still being verified.',
  }),

  // ── Draft (in flight, not yet for approval) ──────────────────────────────
  makeInvoice({
    id: 'inv-012',
    number: 'INV-2026-DRAFT-A',
    clientId: 'c-bec',
    projectId: 'p-023',
    poId: 'po-p-023',
    status: 'draft',
    issueDate: '2026-05-24',
    dueDate: '2026-06-23',
    lines: [
      line('l-012-1', 'AMC Quarterly VAPT — Q2 2026 (Stage 1)', 1, 280_000),
      line('l-012-2', 'Add-on: SOC2 control mapping', 1, 60_000),
    ],
    notes: 'Stage 1 still in patch window — invoice held until findings sent to client.',
  }),
  makeInvoice({
    id: 'inv-013',
    number: 'INV-2026-DRAFT-B',
    clientId: 'c-mop',
    projectId: 'p-007',
    poId: 'po-p-007',
    status: 'draft',
    issueDate: '2026-05-23',
    dueDate: '2026-06-22',
    lines: [line('l-013-1', 'CERT-In Quarterly Compliance Audit — Q2', 1, 500_000)],
  }),

  // ── Cancelled ────────────────────────────────────────────────────────────
  makeInvoice({
    id: 'inv-014',
    number: 'INV-2026-0128',
    clientId: 'c-net',
    projectId: 'p-010',
    poId: 'po-p-010',
    status: 'cancelled',
    issueDate: '2026-03-10',
    dueDate: '2026-04-09',
    lines: [line('l-014-1', 'Netra Power Grid SCADA pen-test — initial draft', 1, 320_000)],
    notes: 'Cancelled: project scope renegotiated, replaced by INV-2026-0148 (later issued).',
  }),

  // ── Extra paid (historical close-out) ────────────────────────────────────
  makeInvoice({
    id: 'inv-015',
    number: 'INV-2026-0119',
    clientId: 'c-sah',
    projectId: 'p-021',
    poId: 'po-p-021',
    status: 'paid',
    issueDate: '2026-02-22',
    dueDate: '2026-03-24',
    paidDate: '2026-03-15',
    lines: [line('l-015-1', 'Ground Station VAPT — Stage 1 milestone advance', 1, 380_000)],
  }),

  // ── Recent sent (mobile project second milestone) ────────────────────────
  makeInvoice({
    id: 'inv-016',
    number: 'INV-2026-0145',
    clientId: 'c-pseb',
    projectId: 'p-008',
    poId: 'po-p-008',
    status: 'sent',
    issueDate: '2026-05-20',
    dueDate: '2026-06-19',
    lines: [line('l-016-1', 'Consumer Portal VAPT — Stage 2 retest cycle 2', 1, 110_000)],
  }),
];

// ── Payments ────────────────────────────────────────────────────────────────

export const mockPaymentRecords: PaymentRecord[] = [
  // Full payment against inv-001 (Ground Station closeout)
  {
    id: 'pay-001',
    invoiceId: 'inv-001',
    amount: 778_800, // 660,000 + 18% GST
    receivedOn: '2026-04-09',
    method: 'bank_transfer',
    reference: 'NEFT/CITINPL/240489001',
  },
  // Full payment against inv-002 (BEC Q1)
  {
    id: 'pay-002',
    invoiceId: 'inv-002',
    amount: 342_200, // 290,000 + 18% GST
    receivedOn: '2026-05-12',
    method: 'bank_transfer',
    reference: 'NEFT/BECINPL/250512033',
  },
  // Full payment against inv-003 (Aravali)
  {
    id: 'pay-003',
    invoiceId: 'inv-003',
    amount: 448_400, // 380,000 + 18% GST
    receivedOn: '2026-02-18',
    method: 'bank_transfer',
    reference: 'NEFT/AARV/260218011',
  },
  // Partial payment against inv-009 (PSEB)
  {
    id: 'pay-004',
    invoiceId: 'inv-009',
    amount: 305_466, // ~70% of 436,380 (370k + 18% GST)
    receivedOn: '2026-04-30',
    method: 'bank_transfer',
    reference: 'RTGS/PSEB/260430077',
  },
  // Partial payment against inv-010 (ICD red team phase 1 advance)
  {
    id: 'pay-005',
    invoiceId: 'inv-010',
    amount: 384_000,
    receivedOn: '2026-05-18',
    method: 'bank_transfer',
    reference: 'RTGS/ICD/260518009',
  },
  // Full payment against inv-015
  {
    id: 'pay-006',
    invoiceId: 'inv-015',
    amount: 448_400,
    receivedOn: '2026-03-15',
    method: 'cheque',
    reference: 'CHQ/SBI/119831',
  },
];

// ── AMC records ─────────────────────────────────────────────────────────────

function amcStatusFor(renewalDate: string): AmcRecord['status'] {
  const renewal = new Date(renewalDate).getTime();
  const days = Math.round((renewal - TODAY.getTime()) / (1000 * 60 * 60 * 24));
  if (days < 0) return 'expired';
  if (days <= 60) return 'expiring';
  return 'active';
}

export const mockAmcRecords: AmcRecord[] = mockClients
  .filter((c) => c.amcActive && c.amcRenewalDate)
  .map((c, idx) => {
    const start = new Date(c.amcRenewalDate!);
    start.setFullYear(start.getFullYear() - 1);
    const renewal = c.amcRenewalDate!;
    return {
      id: `amc-${c.id}`,
      clientId: c.id,
      startDate: start.toISOString().slice(0, 10),
      endDate: renewal,
      amount: [600_000, 480_000, 420_000, 540_000, 720_000, 360_000, 660_000, 540_000][idx] ?? 500_000,
      currency: 'INR' as const,
      status: amcStatusFor(renewal),
      renewalReminderSent: amcStatusFor(renewal) === 'expiring',
    };
  });

// ── Lookups ─────────────────────────────────────────────────────────────────

export const invoicesById: Record<string, Invoice | undefined> = Object.fromEntries(
  mockInvoices.map((i) => [i.id, i]),
);
export const posById: Record<string, PurchaseOrder | undefined> = Object.fromEntries(
  mockPurchaseOrders.map((p) => [p.id, p]),
);
export const amcsById: Record<string, AmcRecord | undefined> = Object.fromEntries(
  mockAmcRecords.map((a) => [a.id, a]),
);

export function invoicesByClientId(clientId: string): Invoice[] {
  return mockInvoices
    .filter((i) => i.clientId === clientId)
    .sort((a, b) => b.issueDate.localeCompare(a.issueDate));
}

export function invoicesByProjectId(projectId: string): Invoice[] {
  return mockInvoices
    .filter((i) => i.projectId === projectId)
    .sort((a, b) => b.issueDate.localeCompare(a.issueDate));
}

export function invoicesByStatus(status: InvoiceStatus): Invoice[] {
  return mockInvoices.filter((i) => i.status === status);
}

export function outstandingInvoiceValue(): number {
  return mockInvoices
    .filter((i) =>
      ['sent', 'overdue', 'partially_paid', 'pending_approval'].includes(i.status),
    )
    .reduce((acc, i) => {
      if (i.status === 'partially_paid') {
        const paid = mockPaymentRecords
          .filter((p) => p.invoiceId === i.id)
          .reduce((s, p) => s + p.amount, 0);
        return acc + Math.max(0, i.total - paid);
      }
      return acc + i.total;
    }, 0);
}

export function overdueInvoices(): Invoice[] {
  return mockInvoices.filter((i) => i.status === 'overdue');
}

export function invoicedThisQuarter(): number {
  // Anchor: Q2 2026 = Apr–Jun. Filter issueDate within current quarter.
  const start = new Date('2026-04-01').getTime();
  const end = new Date('2026-06-30').getTime();
  return mockInvoices
    .filter((i) => {
      if (i.status === 'cancelled' || i.status === 'draft') return false;
      const d = new Date(i.issueDate).getTime();
      return d >= start && d <= end;
    })
    .reduce((acc, i) => acc + i.total, 0);
}

export function posByClientId(clientId: string): PurchaseOrder[] {
  return mockPurchaseOrders.filter((p) => p.clientId === clientId);
}

export function posByProjectId(projectId: string): PurchaseOrder[] {
  return mockPurchaseOrders.filter((p) => p.projectIds.includes(projectId));
}

export function paymentsByInvoiceId(invoiceId: string): PaymentRecord[] {
  return mockPaymentRecords
    .filter((p) => p.invoiceId === invoiceId)
    .sort((a, b) => a.receivedOn.localeCompare(b.receivedOn));
}

export function paidAmountFor(invoiceId: string): number {
  return paymentsByInvoiceId(invoiceId).reduce((acc, p) => acc + p.amount, 0);
}

export function balanceFor(invoice: Invoice): number {
  return Math.max(0, invoice.total - paidAmountFor(invoice.id));
}

export function amcsByClientId(clientId: string): AmcRecord[] {
  return mockAmcRecords.filter((a) => a.clientId === clientId);
}

export function amcsExpiringSoon(withinDays = 60): AmcRecord[] {
  return mockAmcRecords.filter((a) => {
    const renewal = new Date(a.endDate).getTime();
    const days = Math.round((renewal - TODAY.getTime()) / (1000 * 60 * 60 * 24));
    return days >= 0 && days <= withinDays;
  });
}

// ── Aging buckets (for overdue invoices) ───────────────────────────────────

export type AgingBand = '0-30' | '31-60' | '61-90' | '90+';

export function agingBandFor(invoice: Invoice, today: Date = TODAY): AgingBand | null {
  if (!['overdue', 'sent', 'partially_paid'].includes(invoice.status)) return null;
  const due = new Date(invoice.dueDate).getTime();
  const days = Math.round((today.getTime() - due) / (1000 * 60 * 60 * 24));
  if (days <= 0) return null;
  if (days <= 30) return '0-30';
  if (days <= 60) return '31-60';
  if (days <= 90) return '61-90';
  return '90+';
}

export function daysOverdue(invoice: Invoice, today: Date = TODAY): number {
  const due = new Date(invoice.dueDate).getTime();
  return Math.max(0, Math.round((today.getTime() - due) / (1000 * 60 * 60 * 24)));
}

export function agingBuckets(): Record<AgingBand, { count: number; value: number }> {
  const buckets: Record<AgingBand, { count: number; value: number }> = {
    '0-30': { count: 0, value: 0 },
    '31-60': { count: 0, value: 0 },
    '61-90': { count: 0, value: 0 },
    '90+': { count: 0, value: 0 },
  };
  for (const inv of mockInvoices) {
    const band = agingBandFor(inv);
    if (!band) continue;
    buckets[band].count += 1;
    buckets[band].value += balanceFor(inv);
  }
  return buckets;
}

// ── KPI roll-up ─────────────────────────────────────────────────────────────

export function billingKpis() {
  return {
    invoicedThisQuarterINR: invoicedThisQuarter(),
    outstandingINR: outstandingInvoiceValue(),
    overdueCount: overdueInvoices().length,
    overdueValueINR: overdueInvoices().reduce((acc, i) => acc + balanceFor(i), 0),
    paidCount: mockInvoices.filter((i) => i.status === 'paid').length,
    sentCount: mockInvoices.filter((i) => i.status === 'sent').length,
    draftCount: mockInvoices.filter((i) => i.status === 'draft').length,
    pendingApprovalCount: mockInvoices.filter((i) => i.status === 'pending_approval').length,
    amcRenewing30dCount: amcsExpiringSoon(30).length,
    amcRenewing60dCount: amcsExpiringSoon(60).length,
    activePoCount: mockPurchaseOrders.filter((p) => p.status === 'active').length,
    expiredPoCount: mockPurchaseOrders.filter((p) => p.status === 'expired').length,
  };
}

// Defensive touch — keeps lookups from being tree-shaken in odd build envs.
void invoicesById;
void posById;
void amcsById;
void projectsById;
void clientsById;
