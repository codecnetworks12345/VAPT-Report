import type { ProjectStatus } from './projects';
import type { Severity } from './vulnerabilities';

export interface ExecutiveKpis {
  /** Revenue from active engagements (signed POs in flight). INR. */
  activeRevenueINR: number;
  /** Pipeline value across leads + onboarding stage. INR. */
  pipelineINR: number;
  activeProjects: number;
  /** % of closed projects delivered on or before target end date. */
  onTimePercent: number;
  projectStatusMix: Array<{ status: ProjectStatus; count: number }>;
  topClients: Array<{
    clientName: string;
    activeProjects: number;
    revenueINR: number;
  }>;
}

export interface TechnicalKpis {
  activeAssessments: number;
  /** Open + Partially Fixed + Reopened vulnerabilities, across the org. */
  totalVulnBacklog: number;
  /** Projects past target end date that are not closed. */
  slaAtRisk: number;
  vulnBySeverity: Record<Severity, number>;
  stage2Queue: Array<{
    projectId: string;
    projectCode: string;
    clientName: string;
    ageDays: number;
  }>;
  /** Projects with at least one non-closed Stage 2 round. */
  stage2InRevalidation: number;
  /** Vulnerabilities currently in Reopened status. */
  reopenedCount: number;
  /** Projects whose closure blockers are empty and have at least one round recorded. */
  stage2ReadyToClose: number;
}

/**
 * Status the dashboard collapses every invoice into for the "Recent invoices"
 * widget. The full domain status (`InvoiceStatus` in billing.ts) has 7 values;
 * the dashboard only needs to differentiate paid / sent / overdue.
 */
export type RecentInvoiceDashStatus = 'paid' | 'sent' | 'overdue';

export interface FinanceKpis {
  invoicedThisQuarterINR: number;
  outstandingINR: number;
  overdueCount: number;
  amcsRenewing30dCount: number;
  recentInvoices: Array<{
    number: string;
    clientName: string;
    amountINR: number;
    status: RecentInvoiceDashStatus;
    issuedAt: string;
  }>;
}

export interface EmployeeKpis {
  activeAssessments: number;
  draftReports: number;
  vulnsLogged: number;
}
