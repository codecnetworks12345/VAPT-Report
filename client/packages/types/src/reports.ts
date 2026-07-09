export type ReportKind =
  | 'executive'
  | 'technical'
  | 'vulnerability_tracker'
  | 'compliance_summary'
  | 'red_team'
  | 'employee_monthly'
  | 'client_summary'
  | 'metadata_export';

export type ReportFormat = 'pdf' | 'docx' | 'xlsx';

export interface ReportTemplate {
  id: string;
  name: string;
  kind: ReportKind;
  description: string;
  formats: ReportFormat[];
  isDefault: boolean;
  updatedAt: string;
}

export interface GeneratedReport {
  id: string;
  templateId: string;
  projectId?: string;
  clientId?: string;
  kind: ReportKind;
  format: ReportFormat;
  generatedAt: string;
  generatedById: string;
  status: 'queued' | 'generating' | 'ready' | 'failed';
  attachmentId?: string;
  sizeBytes?: number;
}

/**
 * Stage 1 ("First Audit Report") template data shape — fed verbatim to the
 * Python docxtpl generator which renders `apps/web/lib/reports/templates/stage1.docx`.
 * Keys here MUST match the Jinja placeholders the prep script wrote into the
 * template (`{{ client.name }}`, `{{ scope }}`, `{{ findings[i].title }}`, ...).
 *
 * Slice 1 ships with most of these auto-mapped from existing portal data; only
 * the per-finding fields are editable in the UI. Slice 2 will surface
 * editability for methodology / team / tools / scope assets.
 */
export interface Stage1ReportFinding {
  title: string;
  affected_asset: string;
  cve_cwe: string;
  cvss: string;
  severity: string; // Critical / High / Medium / Low / Informational
  recommendation: string; // short — Executive Summary column
  detailed_recommendation: string; // long — Detailed Observations row
  reference: string;
  new_or_repeat: string; // "New" / "Repeat"
  description: string;
  impact: string;
  poc_text: string;
  actionable_one_liner: string;
  /**
   * Evidence images rendered after the PoC paragraph. Each is a data URL
   * (`data:image/png;base64,...`) so the entire report data can live in
   * localStorage + travel through a single JSON POST.
   */
  evidence_images: string[];
}

export interface Stage1ScopeAsset {
  description: string;
  criticality: string;
  internal_ip: string;
  url: string;
  public_ip: string;
  location: string;
  hash: string;
  version: string;
  other: string;
}

export interface Stage1TeamMember {
  name: string;
  designation: string;
  email: string;
  quals: string;
  cert_in_listed: string; // "Yes" / "No"
}

export interface Stage1Tool {
  name: string;
  version: string;
  source: string; // "Open Source" / "Licensed"
}

/** One scanning-methodology phase: a title + its bullet points. */
export interface Stage1ScanningPhase {
  title: string;
  points: string[];
}

/** The standard CNPL 6-phase scanning methodology — pre-fills new reports. */
export const STANDARD_SCANNING_PHASES: Stage1ScanningPhase[] = [
  {
    title: 'Planning & Information Gathering',
    points: [
      'Gather information about the [Scope], including its architecture, technologies used, and potential attack surfaces.',
      'Perform reconnaissance to identify all components of the application, such as web servers, APIs, databases, and third-party services.',
      'Conduct service enumeration to identify live hosts, open ports, and running services using tools like Nmap, Nikto, and Burp Suite.',
    ],
  },
  {
    title: 'Threat Modelling',
    points: [
      'Utilize the gathered information to create a threat model specific to the [Scope].',
      'Identify and prioritize potential threats and vulnerabilities based on the OWASP Top Ten list and other known attack vectors.',
      'Consider factors such as authentication mechanisms, session management, input validation, and data protection in the threat model.',
    ],
  },
  {
    title: 'Vulnerability Analysis',
    points: [
      'Perform comprehensive vulnerability assessments using automated scanning tools like OWASP ZAP (Zed Attack Proxy), Burp Suite, and Nessus.',
      'Conduct manual code reviews and configuration audits to identify security flaws and misconfigurations.',
      'Verify the existence and severity of vulnerabilities discovered through scanning and manual review.',
    ],
  },
  {
    title: 'Exploitation',
    points: [
      'Exploit vulnerabilities identified in the previous phase using exploitation frameworks like Metasploit and custom scripts.',
      "Emphasize deep dive testing to penetrate the application's defenses and assess the impact of successful exploits.",
      'Deploy payloads to exploit detected vulnerabilities and assess the feasibility of carrying out attacks.',
      'Perform penetration testing in a controlled environment to demonstrate exploitability without compromising production systems or sensitive data.',
    ],
  },
  {
    title: 'Post Exploitation',
    points: [
      'Determine the value of compromised assets, such as sensitive data stored within the [Scope] or access to other resources.',
      'Maintain control over compromised systems for further analysis or exploitation, if necessary.',
      'Assess the potential impact of compromised assets on the overall security posture of the [Scope] and network.',
    ],
  },
  {
    title: 'Reporting',
    points: [
      'Document findings, including identified vulnerabilities, exploitation techniques, and recommendations for remediation.',
      'Prioritize remediation efforts based on the severity of vulnerabilities and associated risks.',
      'Provide actionable insights and protective measures to mitigate identified risks and improve the security posture of the [Scope].',
      'Share the report with relevant stakeholders, including developers, system administrators, and management, for prompt remediation and follow-up.',
    ],
  },
];

export interface Stage1Methodology {
  summary: string;            // Intro section summary paragraph (blank = standard boilerplate)
  objective: string;          // Intro section objective paragraph
  approach: string;           // Intro section approach — rich text (HTML)
  framework: string;          // Audit Methodology — framework used
  activity_type: string;      // Audit Methodology — activity type
  audit_approach: string;     // Audit Methodology — approach (e.g. "Announced Grey Box Testing")
  scanning_intro: string;     // Scanning Methodology intro paragraph (legacy)
  /** Rich-text Scanning Methodology body (page 11) — HTML from the editor. */
  scanning_html: string;
}

const escHtml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Default rich-text Scanning Methodology body: intro + the standard 6 phases. */
export const STANDARD_SCANNING_HTML: string =
  '<p>The scope was to find out vulnerable areas of assigned [Scope] and exploiting them for ' +
  'the tests. Methodology used during this security audit test is described below in detail:</p>' +
  STANDARD_SCANNING_PHASES.map(
    (p, i) =>
      `<p><strong>${i + 1}. ${escHtml(p.title)}</strong></p>` +
      `<ul>${p.points.map((pt) => `<li>${escHtml(pt)}</li>`).join('')}</ul>`,
  ).join('');

export interface Stage1ReportData {
  client: {
    name: string;
    address: string;
    spoc_name: string;
    spoc_designation: string;
    spoc_email: string;
  };
  scope: string;
  type_of_assessment: string;
  /** Title-page label — defaults to "First Audit Report" for Stage 1. */
  report_type?: string;
  document_id: string;
  report_release_date: string; // DD.MM.YYYY
  release_date: string; // DD.MM.YYYY — used in many places
  period: { start: string; end: string };
  audit_timeline: {
    stage1: { start: string; end: string; days: number | string };
    stage2: { start: string; end: string; days: number | string };
  };
  counts: {
    critical: number;
    high: number;
    medium: number;
    low: number;
    info: number;
  };
  scope_assets: Stage1ScopeAsset[];
  team_members: Stage1TeamMember[];
  tools: Stage1Tool[];
  methodology: Stage1Methodology;
  /** Scanning-methodology phases (page 11) — title + bullet points each. */
  scanning_phases: Stage1ScanningPhase[];
  findings: Stage1ReportFinding[];
}

/**
 * Follow-up Audit Report (v1.1+) — one per Stage 2 round (iteration).
 * Re-uses the Stage 1 generator pipeline + template (with `report_type` swapped
 * to "Follow up Audit Report v1.{iter}"); per-finding revalidation status is
 * surfaced by prefixing the finding title with `[<status>]` and writing the
 * status into actionable_one_liner + impact at the mapper level.
 *
 * Net-new fields land in optional structural slots — the v1 generator ignores
 * them today but the template can opt-in to render them once enhanced for a
 * dedicated Follow-up layout.
 */
export interface FollowUpReportData extends Stage1ReportData {
  /** Stage 2 iteration number this report covers (1, 2, ...). */
  iteration: number;
  /** Counts grouped by revalidation outcome across in-scope findings. */
  retest_counts: {
    fixed: number;
    partial: number;
    open_or_reopened: number;
    risk_accepted: number;
    pending: number;
  };
  /** Stage 2 round window — start + (optional) end. */
  retest_window: { start: string; end?: string };
}

/**
 * Closure Audit Report (v1.X — typically v1.2 once the final iteration closes).
 *
 * Emitted only when the project has reached terminal posture across all rounds:
 *   - Every Stage 2 round is `closed`
 *   - Every Critical / High finding is in a terminal status
 *     (Fixed / Risk Accepted / False Positive)
 *
 * Like Follow-up, this re-uses the Stage 1 pipeline with the title-page
 * `{{ report_type }}` rendered as e.g. "Follow up and Closure Audit Report v1.2".
 * The closure-mapper rolls up *every* iteration's outcomes (not just the last
 * round) and stamps the report with final sign-off details.
 */
export interface ClosureReportData extends Stage1ReportData {
  /** Number of Stage 2 iterations the project went through before closure. */
  iterations_total: number;
  /** Whether the closure is clean (every Critical/High is Fixed) vs. with risk acceptance. */
  cleared: boolean;
  /** Person signing off the closure (usually the Technical Head or Lead Auditor). */
  final_signoff_by: string;
  /** Designation of the closer — printed under the signature block. */
  final_signoff_designation: string;
  /** ISO/DD.MM.YYYY date when the project was formally closed. */
  closure_date: string;
  /** Unique clearance certificate identifier (e.g. "CNPL-CLR-2026-0042"). */
  clearance_certificate_id: string;
  /** Roll-up of outcomes across every round of the engagement. */
  closure_counts: {
    fixed: number;
    risk_accepted: number;
    false_positive: number;
    /** Should be 0 in a clean closure — non-zero means closure with risk acceptance. */
    still_open: number;
  };
  /** Per-iteration summary — one row per Stage 2 round, oldest first. */
  iteration_history: Array<{
    iteration: number;
    window: { start: string; end?: string };
    fixed: number;
    partial: number;
    open_or_reopened: number;
    risk_accepted: number;
  }>;
}
