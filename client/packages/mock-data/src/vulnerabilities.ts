import type {
  Severity,
  VulnStatus,
  Vulnerability,
} from '@cyberops/types';

/**
 * Severity ordering used by the list page sort + filter — Critical at the top.
 * Mirrors the canonical visual order from `tailwind.preset.ts` severity tokens.
 */
export const SEVERITY_ORDER: Severity[] = [
  'Critical',
  'High',
  'Medium',
  'Low',
  'Informational',
];

/**
 * Vuln status ordering — active states first, terminal states last. Used for
 * the list-page status filter and for default sort within a severity bucket.
 */
export const VULN_STATUS_ORDER: VulnStatus[] = [
  'Reopened',
  'Open',
  'Partially Fixed',
  'Fixed',
  'Risk Accepted',
  'False Positive',
];

/**
 * Counts per assessment must stay in sync with
 * `mockAssessments[*].vulnerabilitiesIdentified`. See the sync helper at the
 * bottom of this file — when adding/removing records, update both this list
 * AND the integer on the matching Assessment.
 */
export const mockVulnerabilities: Vulnerability[] = [
  // ── p-001 Internet Banking Stack VAPT (stage1_in_progress) ────────────
  {
    id: 'v-001',
    projectId: 'p-001',
    assessmentId: 'a-001-s1-1',
    identifier: 'VULN-2026-0001',
    title: 'BOLA on /accounts/{id}/transactions',
    description:
      'Account-number IDOR allows any authenticated customer to enumerate transaction history of any other customer by tampering with the {id} path parameter. No server-side ownership check.',
    affectedAsset: 'api.shivalik.example/accounts/{id}/transactions',
    vulnerabilityType: 'Coding Error',
    severity: 'Critical',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:C/C:H/I:H/A:N',
      score: 9.3,
    },
    cweId: 'CWE-639',
    owaspCategory: 'API1:2023 Broken Object Level Authorization',
    reproductionSteps: [
      'Log in as customer A.',
      'Capture the GET /accounts/A123/transactions request in Burp.',
      'Replay the same request changing A123 → B456 (different customer).',
      'Observe customer B\'s full transaction history is returned with HTTP 200.',
    ],
    impact:
      'Full read access to any customer\'s transaction history, including counterparty names, amounts, and reference notes. PCI DSS + RBI Cyber Security violation; potential class-action exposure.',
    recommendation:
      'Enforce server-side ownership check on every account-scoped endpoint. Reject any request where the authenticated subject is not the account owner. Add automated regression test.',
    references: [
      'https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/',
      'https://cwe.mitre.org/data/definitions/639.html',
    ],
    discoveredById: 'u-l3-1',
    discoveredAt: '2026-05-14T11:30:00+05:30',
    evidence: [
      {
        id: 'ev-001-1',
        type: 'request',
        caption: 'Tampered request returning victim transactions',
        createdAt: '2026-05-14T11:30:00+05:30',
      },
      {
        id: 'ev-001-2',
        type: 'screenshot',
        caption: 'Burp Repeater diff between owner + attacker calls',
        createdAt: '2026-05-14T11:33:00+05:30',
      },
    ],
    tags: ['idor', 'pci', 'rbi', 'api'],
  },
  {
    id: 'v-002',
    projectId: 'p-001',
    assessmentId: 'a-001-s1-1',
    identifier: 'VULN-2026-0002',
    title: 'Blind SQL injection in beneficiary search',
    description:
      'The beneficiary-search endpoint concatenates user input into a SQL LIKE clause without parameterisation. Time-based blind SQLi confirmed via SLEEP() payload.',
    affectedAsset: 'api.shivalik.example/beneficiaries/search',
    vulnerabilityType: 'Coding Error',
    severity: 'High',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:N',
      score: 8.1,
    },
    cweId: 'CWE-89',
    owaspCategory: 'A03:2021 Injection',
    reproductionSteps: [
      "Authenticated GET /beneficiaries/search?q=test' AND SLEEP(5)-- -",
      'Observe consistent 5-second response delay vs. baseline 80ms.',
      'Confirm DB user has read access to customer + transaction tables.',
    ],
    impact:
      'Database exfiltration of customer PII and transaction history. Service degradation via heavy DB queries.',
    recommendation:
      'Replace string concatenation with parameterised queries (PreparedStatement). Add ORM-level safeguards.',
    references: ['https://cwe.mitre.org/data/definitions/89.html'],
    discoveredById: 'u-l3-1',
    discoveredAt: '2026-05-15T09:45:00+05:30',
    evidence: [
      {
        id: 'ev-002-1',
        type: 'request',
        caption: 'SLEEP-based payload with 5s delay',
        createdAt: '2026-05-15T09:45:00+05:30',
      },
    ],
    tags: ['sqli', 'injection', 'pci'],
  },
  {
    id: 'v-003',
    projectId: 'p-001',
    assessmentId: 'a-001-s1-1',
    identifier: 'VULN-2026-0003',
    title: 'Weak TLS cipher suite on auth API',
    description:
      'Auth API endpoint supports TLS_RSA_WITH_AES_128_CBC_SHA and TLS_RSA_WITH_3DES_EDE_CBC_SHA. No forward-secrecy ciphers prioritised.',
    affectedAsset: 'auth-api.shivalik.example:443',
    vulnerabilityType: 'Configuration Error',
    severity: 'Medium',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:U/C:L/I:N/A:N',
      score: 3.7,
    },
    cweId: 'CWE-327',
    owaspCategory: 'A02:2021 Cryptographic Failures',
    reproductionSteps: [
      'Run `nmap --script ssl-enum-ciphers -p 443 auth-api.shivalik.example`.',
      'Observe CBC + 3DES cipher suites accepted.',
    ],
    impact:
      'Possible downgrade to weak crypto; loss of forward secrecy on intercepted sessions.',
    recommendation:
      'Disable CBC + 3DES; prefer AES-GCM + CHACHA20 with ECDHE key exchange. Enforce TLS 1.2 minimum.',
    references: ['https://wiki.mozilla.org/Security/Server_Side_TLS'],
    discoveredById: 'u-l2-1',
    discoveredAt: '2026-05-18T14:20:00+05:30',
    evidence: [
      {
        id: 'ev-003-1',
        type: 'log',
        caption: 'nmap output',
        createdAt: '2026-05-18T14:20:00+05:30',
      },
    ],
    tags: ['tls', 'crypto'],
  },
  {
    id: 'v-004',
    projectId: 'p-001',
    assessmentId: 'a-001-s1-1',
    identifier: 'VULN-2026-0004',
    title: 'Verbose error responses expose stack traces',
    description:
      'Unhandled exceptions surface full Java stack traces with package names, ORM table names, and library versions.',
    affectedAsset: 'api.shivalik.example/* (any endpoint)',
    vulnerabilityType: 'Configuration Error',
    severity: 'Low',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:L/I:N/A:N',
      score: 5.3,
    },
    cweId: 'CWE-209',
    owaspCategory: 'A05:2021 Security Misconfiguration',
    reproductionSteps: [
      'Send malformed JSON to POST /transfers.',
      'Server responds 500 with the full Spring stack trace and entity column names.',
    ],
    impact:
      'Aids attacker reconnaissance (framework + version, table structure).',
    recommendation:
      'Set a global error handler returning sanitised messages; configure Spring profile=prod.',
    references: ['https://cwe.mitre.org/data/definitions/209.html'],
    discoveredById: 'u-l2-1',
    discoveredAt: '2026-05-19T10:15:00+05:30',
    evidence: [
      {
        id: 'ev-004-1',
        type: 'response',
        caption: 'Stack-trace response',
        createdAt: '2026-05-19T10:15:00+05:30',
      },
    ],
    tags: ['info-disclosure', 'config'],
  },
  {
    id: 'v-005',
    projectId: 'p-001',
    assessmentId: 'a-001-s1-1',
    identifier: 'VULN-2026-0005',
    title: 'X-Frame-Options + CSP frame-ancestors missing',
    description:
      'Login page can be embedded in an iframe — classic UI-redress / clickjacking opportunity.',
    affectedAsset: 'app.shivalik.example/login',
    vulnerabilityType: 'Configuration Error',
    severity: 'Informational',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:H/PR:N/UI:R/S:U/C:N/I:L/A:N',
      score: 2.6,
    },
    cweId: 'CWE-1021',
    owaspCategory: 'A05:2021 Security Misconfiguration',
    reproductionSteps: [
      'Create an HTML page with <iframe src="https://app.shivalik.example/login">.',
      'Load — page renders successfully inside the frame.',
    ],
    impact:
      'Phishing UI overlay (clickjacking). Limited impact given non-bank-transfer destination.',
    recommendation:
      "Set X-Frame-Options: DENY and Content-Security-Policy: frame-ancestors 'none' on all auth pages.",
    references: [
      'https://owasp.org/www-community/attacks/Clickjacking',
    ],
    discoveredById: 'u-l2-1',
    discoveredAt: '2026-05-20T13:00:00+05:30',
    evidence: [],
    tags: ['clickjacking', 'headers'],
  },

  // ── p-003 HMS Web Application VAPT (stage1_qa) ───────────────────────
  {
    id: 'v-006',
    projectId: 'p-003',
    assessmentId: 'a-003-s1-1',
    identifier: 'VULN-2026-0006',
    title: 'OPD nurse can view IPD discharge summaries (BOLA)',
    description:
      'Role-based access control enforced on UI only — direct API call to /ipd/discharge/{id} returns the full summary regardless of role.',
    affectedAsset: 'hms-api.aravali.example/ipd/discharge/{id}',
    vulnerabilityType: 'Design Error',
    severity: 'High',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N',
      score: 6.5,
    },
    cweId: 'CWE-862',
    owaspCategory: 'A01:2021 Broken Access Control',
    reproductionSteps: [
      'Log in as an OPD nurse (low-priv role).',
      'Call GET /ipd/discharge/9412 directly — bypassing the UI restriction.',
      'Response returns full discharge summary including diagnoses + prescriptions.',
    ],
    impact:
      'Patient data confidentiality breach. Violates DPDP Act + hospital ethics. Likely auditable HIPAA-equivalent finding for the international clientele.',
    recommendation:
      'Enforce role-based authorisation at the API layer using a middleware/policy engine. UI gating is not access control.',
    references: ['https://owasp.org/Top10/A01_2021-Broken_Access_Control/'],
    discoveredById: 'u-l2-1',
    discoveredAt: '2026-05-13T11:00:00+05:30',
    evidence: [
      {
        id: 'ev-006-1',
        type: 'request',
        caption: 'Nurse-role token + IPD endpoint access',
        createdAt: '2026-05-13T11:00:00+05:30',
      },
    ],
    tags: ['authorization', 'dpdp', 'phi'],
  },
  {
    id: 'v-007',
    projectId: 'p-003',
    assessmentId: 'a-003-s1-1',
    identifier: 'VULN-2026-0007',
    title: 'Patient PII written to application debug logs',
    description:
      'Aadhaar IDs, phone numbers, and email addresses are logged at INFO level by the appointment-booking service.',
    affectedAsset: 'hms-app server log files',
    vulnerabilityType: 'Coding Error',
    severity: 'High',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:L/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N',
      score: 6.0,
    },
    cweId: 'CWE-532',
    owaspCategory: 'A09:2021 Security Logging and Monitoring Failures',
    reproductionSteps: [
      'Trace booking flow through /book endpoint.',
      'Inspect logs in /var/log/hms-app/booking.log — find raw Aadhaar in request bodies.',
    ],
    impact:
      'PII exposure to anyone with log access (ops, SRE, log-aggregator vendor).',
    recommendation:
      'Mask Aadhaar, phone, email in request/response logs. Add an automated log-scanner CI check.',
    references: ['https://cwe.mitre.org/data/definitions/532.html'],
    discoveredById: 'u-l2-1',
    discoveredAt: '2026-05-14T15:00:00+05:30',
    evidence: [
      {
        id: 'ev-007-1',
        type: 'log',
        caption: 'Sample log line with full Aadhaar number',
        createdAt: '2026-05-14T15:00:00+05:30',
      },
    ],
    tags: ['logging', 'pii', 'dpdp'],
  },
  {
    id: 'v-008',
    projectId: 'p-003',
    assessmentId: 'a-003-s1-1',
    identifier: 'VULN-2026-0008',
    title: 'Session timeout 24h instead of 15-min policy',
    description:
      'Hospital security policy mandates 15-minute idle timeout; HMS portal retains active sessions for 24 hours.',
    affectedAsset: 'hms.aravali.example/* (session config)',
    vulnerabilityType: 'Configuration Error',
    severity: 'Medium',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:P/AC:L/PR:N/UI:N/S:U/C:L/I:L/A:N',
      score: 4.6,
    },
    cweId: 'CWE-613',
    owaspCategory: 'A07:2021 Identification and Authentication Failures',
    reproductionSteps: [
      'Log in, leave session idle for 20 minutes.',
      'Refresh any page — still authenticated.',
    ],
    impact:
      'Unattended workstation in OPD = anyone can browse patient records using the prior user\'s session.',
    recommendation:
      'Set server-side session idle timeout to 15 min. Force re-auth on sensitive flows (prescription edit).',
    references: ['https://cwe.mitre.org/data/definitions/613.html'],
    discoveredById: 'u-l1-1',
    discoveredAt: '2026-05-15T11:30:00+05:30',
    evidence: [],
    tags: ['session', 'policy', 'config'],
  },
  {
    id: 'v-009',
    projectId: 'p-003',
    assessmentId: 'a-003-s1-1',
    identifier: 'VULN-2026-0009',
    title: 'jQuery 1.11.3 with known XSS bypass',
    description:
      'Patient-portal frontend bundles jQuery 1.11.3 (released 2015). Affected by multiple known XSS bypass primitives.',
    affectedAsset: 'hms.aravali.example/static/vendor/jquery-1.11.3.min.js',
    vulnerabilityType: 'Vulnerable Software Versions',
    severity: 'Medium',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:R/S:C/C:L/I:L/A:N',
      score: 6.1,
    },
    cweId: 'CWE-1035',
    cveIds: ['CVE-2015-9251', 'CVE-2019-11358'],
    owaspCategory: 'A06:2021 Vulnerable and Outdated Components',
    reproductionSteps: [
      'View page source — confirm `<script src="jquery-1.11.3.min.js">`.',
      'Verify CVE-2019-11358 (prototype pollution) is unpatched.',
    ],
    impact:
      'Increased exploitability surface for any future XSS sink in the codebase.',
    recommendation:
      'Upgrade to jQuery 3.7.x, or migrate to vanilla JS / a maintained framework.',
    references: [
      'https://nvd.nist.gov/vuln/detail/CVE-2019-11358',
    ],
    discoveredById: 'u-l1-1',
    discoveredAt: '2026-05-15T16:00:00+05:30',
    evidence: [],
    tags: ['outdated-deps', 'cve'],
  },

  // ── p-004 Tri-Service Red Team Engagement (stage1_in_progress) ───────
  {
    id: 'v-010',
    projectId: 'p-004',
    assessmentId: 'a-004-s1-1',
    identifier: 'VULN-2026-0010',
    title: 'Domain admin credential reuse across 3 tier-0 hosts',
    description:
      'Same local administrator password set on PDC, ADCS, and exchange server. Pass-the-hash from any of the three compromises the others.',
    affectedAsset: 'tier0-pdc, tier0-adcs, tier0-exch.internal',
    vulnerabilityType: 'Configuration Error',
    severity: 'Critical',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:A/AC:L/PR:L/UI:N/S:C/C:H/I:H/A:H',
      score: 9.0,
    },
    cweId: 'CWE-262',
    mitreTechnique: 'T1078',
    reproductionSteps: [
      'Compromise tier0-pdc via assumed-breach foothold.',
      'Dump local SAM with mimikatz.',
      'Pass-the-hash to tier0-adcs and tier0-exch — both succeed.',
    ],
    impact:
      'Full domain compromise from single host compromise. Crown-jewel data accessible.',
    recommendation:
      'Deploy LAPS for all tier-0 hosts. Rotate compromised hashes immediately. Implement tier-0 isolation per Microsoft\'s Privileged Access Strategy.',
    references: [
      'https://learn.microsoft.com/en-us/security/privileged-access-workstations/',
    ],
    discoveredById: 'u-l3-2',
    discoveredAt: '2026-04-08T14:00:00+05:30',
    evidence: [
      {
        id: 'ev-010-1',
        type: 'log',
        caption: 'mimikatz output showing reused NTLM hash',
        createdAt: '2026-04-08T14:00:00+05:30',
      },
    ],
    tags: ['ad', 'tier0', 'pth', 'mitre'],
  },
  {
    id: 'v-011',
    projectId: 'p-004',
    assessmentId: 'a-004-s1-1',
    identifier: 'VULN-2026-0011',
    title: 'ADCS template allows ESC1 abuse',
    description:
      'Certificate template "UserAuth" allows requester to supply SubjectAltName, enabling impersonation of any AD account including Domain Admin.',
    affectedAsset: 'tier0-adcs.internal — CertTemplate=UserAuth',
    vulnerabilityType: 'Configuration Error',
    severity: 'Critical',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:A/AC:L/PR:L/UI:N/S:C/C:H/I:H/A:N',
      score: 8.5,
    },
    cweId: 'CWE-269',
    mitreTechnique: 'T1649',
    reproductionSteps: [
      'Enumerate ADCS templates with Certify.exe find.',
      'Identify UserAuth allows enrolee-supplied SAN.',
      'Request cert with SAN=Administrator@domain.internal — Certify.exe request.',
      'Use cert to authenticate as Domain Admin via Rubeus asktgt.',
    ],
    impact:
      'Trivial domain-admin escalation from any authenticated user.',
    recommendation:
      'Remove ENROLLEE_SUPPLIES_SUBJECT flag from template. Restrict enrolment to specific groups. Audit all templates.',
    references: [
      'https://posts.specterops.io/certified-pre-owned-d95910965cd2',
    ],
    discoveredById: 'u-l3-2',
    discoveredAt: '2026-04-12T10:30:00+05:30',
    evidence: [
      {
        id: 'ev-011-1',
        type: 'log',
        caption: 'Certify.exe template enumeration showing ESC1',
        createdAt: '2026-04-12T10:30:00+05:30',
      },
    ],
    tags: ['adcs', 'esc1', 'privesc', 'mitre'],
  },
  {
    id: 'v-012',
    projectId: 'p-004',
    assessmentId: 'a-004-s1-1',
    identifier: 'VULN-2026-0012',
    title: 'Kerberoastable service accounts with weak passwords',
    description:
      '12 service accounts have SPN set + weak passwords (cracked in <2 hours with hashcat).',
    affectedAsset: 'AD Forest icd-forest.internal',
    vulnerabilityType: 'Configuration Error',
    severity: 'High',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:A/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:N',
      score: 8.0,
    },
    cweId: 'CWE-916',
    mitreTechnique: 'T1558.003',
    reproductionSteps: [
      'Run GetUserSPNs.py on any domain user.',
      'Capture TGS hashes for 12 SPN-enabled accounts.',
      'Crack with hashcat using rockyou.txt — 9 of 12 fall in 2h.',
    ],
    impact:
      'Lateral movement + privilege escalation via service-account abuse.',
    recommendation:
      'Migrate service accounts to gMSAs. Enforce 25+ character random passwords for any remaining classic service accounts.',
    references: [
      'https://attack.mitre.org/techniques/T1558/003/',
    ],
    discoveredById: 'u-l3-1',
    discoveredAt: '2026-04-15T13:00:00+05:30',
    evidence: [],
    tags: ['kerberoast', 'mitre', 'ad'],
  },
  {
    id: 'v-013',
    projectId: 'p-004',
    assessmentId: 'a-004-s1-1',
    identifier: 'VULN-2026-0013',
    title: 'EDR fails to block LSASS dumping via direct syscall',
    description:
      'Installed EDR blocks classic ReadProcessMemory on lsass.exe but is bypassed by direct-syscall variants (NtReadVirtualMemory via Hell\'s Gate).',
    affectedAsset: 'Endpoint EDR agent (vendor on-record)',
    vulnerabilityType: 'Design Error',
    severity: 'High',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:L/AC:H/PR:H/UI:N/S:C/C:H/I:N/A:N',
      score: 5.4,
    },
    cweId: 'CWE-693',
    mitreTechnique: 'T1003.001',
    reproductionSteps: [
      'Deploy DonPAPI / Hell\'s Gate variant on a foothold workstation.',
      'Extract LSASS minidump.',
      'EDR records no alert; minidump uploaded successfully.',
    ],
    impact:
      'Stealth credential harvesting from any compromised endpoint.',
    recommendation:
      'Engage EDR vendor for direct-syscall coverage. Enable LSASS protection (RunAsPPL) on all servers.',
    references: [
      'https://attack.mitre.org/techniques/T1003/001/',
    ],
    discoveredById: 'u-l3-2',
    discoveredAt: '2026-04-20T16:00:00+05:30',
    evidence: [],
    tags: ['edr-bypass', 'lsass', 'mitre'],
  },

  // ── p-005 Cloud Workload Config Audit (stage1_under_review) ──────────
  {
    id: 'v-014',
    projectId: 'p-005',
    assessmentId: 'a-005-s1-1',
    identifier: 'VULN-2026-0014',
    title: '4 production IAM users without MFA',
    description:
      'Four console-enabled IAM users in the production account have no MFA device attached. All four have AdministratorAccess.',
    affectedAsset: 'AWS account 555666777888 (prod)',
    vulnerabilityType: 'Configuration Error',
    severity: 'High',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H',
      score: 7.5,
    },
    cweId: 'CWE-308',
    owaspCategory: 'A07:2021 Identification and Authentication Failures',
    reproductionSteps: [
      'aws iam list-virtual-mfa-devices + cross-reference with list-users.',
      'Identify 4 console users without an MFA device attached.',
    ],
    impact:
      'Full account takeover from a single phished credential set.',
    recommendation:
      'Enforce MFA via SCP. Remove console access for non-human accounts. Move humans to SSO.',
    references: [
      'https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html',
    ],
    discoveredById: 'u-l3-2',
    discoveredAt: '2026-05-17T10:00:00+05:30',
    evidence: [
      {
        id: 'ev-014-1',
        type: 'log',
        caption: 'aws iam audit output',
        createdAt: '2026-05-17T10:00:00+05:30',
      },
    ],
    tags: ['aws', 'iam', 'mfa', 'cis-1'],
  },
  {
    id: 'v-015',
    projectId: 'p-005',
    assessmentId: 'a-005-s1-1',
    identifier: 'VULN-2026-0015',
    title: 'S3 bucket public-read on application backup logs',
    description:
      'Bucket vindhya-app-backups has BlockPublicAccess disabled and bucket-policy grants s3:GetObject to Principal "*". Contents include rotated app logs with PII.',
    affectedAsset: 's3://vindhya-app-backups',
    vulnerabilityType: 'Configuration Error',
    severity: 'Critical',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N',
      score: 7.5,
    },
    cweId: 'CWE-200',
    owaspCategory: 'A01:2021 Broken Access Control',
    reproductionSteps: [
      'aws s3 ls s3://vindhya-app-backups --no-sign-request',
      'Download any object anonymously.',
    ],
    impact:
      'Public exfiltration of customer PII embedded in old application logs. DPDP Act breach with 72h notification trigger.',
    recommendation:
      'Enable BlockPublicAccess at account + bucket level. Audit existing principals on every bucket policy.',
    references: [
      'https://docs.aws.amazon.com/AmazonS3/latest/userguide/access-control-block-public-access.html',
    ],
    discoveredById: 'u-l3-2',
    discoveredAt: '2026-05-18T14:30:00+05:30',
    evidence: [
      {
        id: 'ev-015-1',
        type: 'log',
        caption: 'Anonymous s3 ls output',
        createdAt: '2026-05-18T14:30:00+05:30',
      },
    ],
    tags: ['aws', 's3', 'public', 'dpdp'],
  },
  {
    id: 'v-016',
    projectId: 'p-005',
    assessmentId: 'a-005-s1-1',
    identifier: 'VULN-2026-0016',
    title: 'KMS customer-managed keys not rotated annually',
    description:
      '7 customer-managed KMS keys have key rotation disabled. CIS AWS Foundations 3.8 violation.',
    affectedAsset: 'AWS KMS in 555666777888',
    vulnerabilityType: 'Configuration Error',
    severity: 'Low',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:L/AC:H/PR:H/UI:N/S:U/C:L/I:N/A:N',
      score: 2.0,
    },
    cweId: 'CWE-324',
    reproductionSteps: [
      'aws kms list-keys → describe each → check KeyRotationStatus.',
      '7 CMKs return RotationEnabled=false.',
    ],
    impact:
      'Compromised key material would have indefinite validity.',
    recommendation:
      'aws kms enable-key-rotation for every CMK. Document exceptions if any.',
    references: [
      'https://docs.aws.amazon.com/kms/latest/developerguide/rotate-keys.html',
    ],
    discoveredById: 'u-l3-2',
    discoveredAt: '2026-05-19T11:30:00+05:30',
    evidence: [],
    tags: ['aws', 'kms', 'cis-3'],
  },

  // ── p-006 Annual Portal VAPT (on_hold mid-stage1) ────────────────────
  {
    id: 'v-017',
    projectId: 'p-006',
    assessmentId: 'a-006-s1-1',
    identifier: 'VULN-2026-0017',
    title: 'Reflected XSS in shipper-lookup search field',
    description:
      'Search query parameter is reflected into the response page unescaped. Discovered before engagement was paused for AMC renewal.',
    affectedAsset: 'portal.konkan.example/shipper-lookup?q=*',
    vulnerabilityType: 'Coding Error',
    severity: 'Medium',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:R/S:C/C:L/I:L/A:N',
      score: 6.1,
    },
    cweId: 'CWE-79',
    owaspCategory: 'A03:2021 Injection',
    reproductionSteps: [
      'GET /shipper-lookup?q=<script>alert(1)</script>',
      'Payload executes in browser context.',
    ],
    impact:
      'Account hijack via session-cookie theft if HttpOnly not set on auth cookie.',
    recommendation:
      'HTML-escape user-controlled output. Add CSP with strict script-src.',
    references: ['https://owasp.org/www-community/attacks/xss/'],
    discoveredById: 'u-l2-2',
    discoveredAt: '2026-04-10T15:00:00+05:30',
    evidence: [
      {
        id: 'ev-017-1',
        type: 'screenshot',
        caption: 'Alert popup from XSS payload',
        createdAt: '2026-04-10T15:00:00+05:30',
      },
    ],
    tags: ['xss', 'on-hold'],
  },

  // ── p-007 CERT-In Quarterly Compliance Audit (awaiting_patch) ────────
  {
    id: 'v-018',
    projectId: 'p-007',
    assessmentId: 'a-007-s1-1',
    identifier: 'VULN-2026-0018',
    title: 'Application logs purged at 30 days (CERT-In non-conformance)',
    description:
      'CERT-In direction 4.1 requires 180-day retention; application currently purges at 30 days.',
    affectedAsset: 'Logging infrastructure (Elastic cluster)',
    vulnerabilityType: 'Configuration Error',
    severity: 'High',
    status: 'Partially Fixed',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:L/AC:L/PR:H/UI:N/S:U/C:L/I:H/A:L',
      score: 5.1,
    },
    cweId: 'CWE-778',
    owaspCategory: 'A09:2021 Security Logging and Monitoring Failures',
    reproductionSteps: [
      'curl elastic:9200/_ilm/policy/app-logs → maxAge: 30d.',
      'Confirm with retention policy doc + CERT-In Direction 4.1.',
    ],
    impact:
      'CERT-In non-conformance with regulatory financial penalty exposure.',
    recommendation:
      'Update ILM policy to 180d. Migrate cold tier to S3 + Glacier for cost.',
    references: [
      'https://www.cert-in.org.in/Directions70B.jsp',
    ],
    discoveredById: 'u-l3-1',
    discoveredAt: '2026-04-15T09:30:00+05:30',
    evidence: [],
    tags: ['cert-in', 'logging', 'compliance'],
  },
  {
    id: 'v-019',
    projectId: 'p-007',
    assessmentId: 'a-007-s1-1',
    identifier: 'VULN-2026-0019',
    title: 'TLS 1.0 still enabled on legacy reporting endpoint',
    description:
      'Reporting endpoint accepts TLS 1.0/1.1 in addition to TLS 1.2/1.3.',
    affectedAsset: 'reporting.mop.example:443',
    vulnerabilityType: 'Configuration Error',
    severity: 'Medium',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:U/C:L/I:L/A:N',
      score: 4.8,
    },
    cweId: 'CWE-327',
    reproductionSteps: [
      'sslscan reporting.mop.example — both TLS 1.0 + 1.1 accepted.',
    ],
    impact:
      'Possible downgrade attacks on intercepted sessions.',
    recommendation:
      'Disable TLS 1.0 + 1.1 at load-balancer.',
    references: [
      'https://datatracker.ietf.org/doc/html/rfc8996',
    ],
    discoveredById: 'u-l2-1',
    discoveredAt: '2026-04-18T11:00:00+05:30',
    evidence: [],
    tags: ['tls', 'cert-in'],
  },
  {
    id: 'v-020',
    projectId: 'p-007',
    assessmentId: 'a-007-s1-1',
    identifier: 'VULN-2026-0020',
    title: 'Default credentials on monitoring portal',
    description:
      'Vendor monitoring portal accessible on a non-routable subnet still has admin/admin default credentials.',
    affectedAsset: 'monitoring.internal.mop.example',
    vulnerabilityType: 'Configuration Error',
    severity: 'Critical',
    status: 'Partially Fixed',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:A/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H',
      score: 8.8,
    },
    cweId: 'CWE-798',
    owaspCategory: 'A07:2021 Identification and Authentication Failures',
    reproductionSteps: [
      'Browse to https://monitoring.internal.mop.example',
      'Log in with admin/admin — full administrative access granted.',
    ],
    impact:
      'Full grid-monitoring takeover from anywhere on the internal network.',
    recommendation:
      'Rotate credentials. Enforce MFA. Move portal behind SSO.',
    references: ['https://cwe.mitre.org/data/definitions/798.html'],
    discoveredById: 'u-l3-1',
    discoveredAt: '2026-04-22T14:00:00+05:30',
    evidence: [
      {
        id: 'ev-020-1',
        type: 'screenshot',
        caption: 'Admin dashboard after default-cred login',
        createdAt: '2026-04-22T14:00:00+05:30',
      },
    ],
    tags: ['default-creds', 'monitoring', 'cert-in'],
  },
  {
    id: 'v-021',
    projectId: 'p-007',
    assessmentId: 'a-007-s1-1',
    identifier: 'VULN-2026-0021',
    title: 'Outdated kernel on 12 production VMs (CVE-2024-1086 et al.)',
    description:
      '12 production VMs on RHEL 8.4 with kernel 4.18.0-305 — known LPE vulnerabilities CVE-2024-1086, CVE-2024-26581.',
    affectedAsset: 'prod-vm-001 through prod-vm-012',
    vulnerabilityType: 'Vulnerable Software Versions',
    severity: 'High',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:L/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:H',
      score: 7.8,
    },
    cweId: 'CWE-1035',
    cveIds: ['CVE-2024-1086', 'CVE-2024-26581'],
    owaspCategory: 'A06:2021 Vulnerable and Outdated Components',
    reproductionSteps: [
      'SSH to any host, uname -r → 4.18.0-305.x.',
      'Cross-reference with NVD for unpatched LPEs.',
    ],
    impact:
      'Local privilege escalation on any compromised low-priv account.',
    recommendation:
      'Patch to kernel-4.18.0-553 or later (RHEL 8.10 baseline).',
    references: [
      'https://nvd.nist.gov/vuln/detail/CVE-2024-1086',
    ],
    discoveredById: 'u-l3-1',
    discoveredAt: '2026-04-25T10:00:00+05:30',
    evidence: [],
    tags: ['patch-mgmt', 'cve', 'lpe'],
  },
  {
    id: 'v-022',
    projectId: 'p-007',
    assessmentId: 'a-007-s1-1',
    identifier: 'VULN-2026-0022',
    title: 'No log integrity protection (logs not signed)',
    description:
      'Application + system logs are stored without HMAC or write-once protection. Modification by anyone with shell access is undetectable.',
    affectedAsset: '/var/log/* on all production hosts',
    vulnerabilityType: 'Design Error',
    severity: 'Medium',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:L/AC:H/PR:H/UI:N/S:U/C:N/I:H/A:N',
      score: 4.4,
    },
    cweId: 'CWE-345',
    owaspCategory: 'A09:2021 Security Logging and Monitoring Failures',
    reproductionSteps: [
      'echo "fake event" >> /var/log/app/audit.log.',
      'No integrity violation alert generated downstream.',
    ],
    impact:
      'Attacker can tamper with logs to hide actions; defeats forensic timeline.',
    recommendation:
      'Ship logs to immutable storage (S3 Object Lock or a WORM disk) immediately on emission.',
    references: ['https://cwe.mitre.org/data/definitions/345.html'],
    discoveredById: 'u-l2-1',
    discoveredAt: '2026-04-28T15:30:00+05:30',
    evidence: [],
    tags: ['logging', 'integrity'],
  },
  {
    id: 'v-023',
    projectId: 'p-007',
    assessmentId: 'a-007-s1-1',
    identifier: 'VULN-2026-0023',
    title: 'NTP not pointing to NPL CSIR time servers',
    description:
      'CERT-In Direction 4.2 requires NTP sync to NPL or NIC servers. Current config uses pool.ntp.org.',
    affectedAsset: '/etc/chrony.conf on all production hosts',
    vulnerabilityType: 'Configuration Error',
    severity: 'Low',
    status: 'Partially Fixed',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:H/PR:H/UI:N/S:U/C:N/I:L/A:L',
      score: 2.5,
    },
    cweId: 'CWE-296',
    reproductionSteps: [
      'cat /etc/chrony.conf → pool.ntp.org listed.',
      'Cross-check with CERT-In Direction 4.2.',
    ],
    impact:
      'Minor CERT-In non-conformance. Time-source drift if pool fails.',
    recommendation:
      'Add NPL CSIR (samay1.nplindia.org + samay2.nplindia.org) as primary.',
    references: [
      'https://www.cert-in.org.in/Directions70B.jsp',
    ],
    discoveredById: 'u-l2-1',
    discoveredAt: '2026-04-30T12:00:00+05:30',
    evidence: [],
    tags: ['ntp', 'cert-in', 'compliance'],
  },

  // ── p-008 Consumer Portal VAPT (closed Stage 1) ──────────────────────
  {
    id: 'v-024',
    projectId: 'p-008',
    assessmentId: 'a-008-s1-1',
    identifier: 'VULN-2026-0024',
    title: 'IDOR on order-history endpoint',
    description:
      'Order ID is a sequential integer; no ownership check on /orders/{id}.',
    affectedAsset: 'api.pseb.example/orders/{id}',
    vulnerabilityType: 'Coding Error',
    severity: 'High',
    status: 'Fixed',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N',
      score: 6.5,
    },
    cweId: 'CWE-639',
    owaspCategory: 'A01:2021 Broken Access Control',
    reproductionSteps: [
      'Authenticated GET /orders/12345 returns any user\'s order including PII.',
    ],
    impact:
      'Customer PII leak across the entire user base.',
    recommendation:
      'Enforce ownership at API layer. Use GUID order IDs as defence-in-depth.',
    references: ['https://cwe.mitre.org/data/definitions/639.html'],
    discoveredById: 'u-l3-1',
    discoveredAt: '2026-03-22T11:00:00+05:30',
    closedAt: '2026-04-13T15:00:00+05:30',
    closedById: 'u-qa',
    evidence: [],
    tags: ['idor', 'closed'],
  },
  {
    id: 'v-025',
    projectId: 'p-008',
    assessmentId: 'a-008-s1-1',
    identifier: 'VULN-2026-0025',
    title: 'Stored XSS in support-ticket title',
    description:
      'Support-ticket title field accepted HTML — agent dashboard rendered it unescaped.',
    affectedAsset: 'agent.pseb.example/tickets/*',
    vulnerabilityType: 'Coding Error',
    severity: 'Medium',
    status: 'Fixed',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:R/S:C/C:L/I:L/A:N',
      score: 5.4,
    },
    cweId: 'CWE-79',
    owaspCategory: 'A03:2021 Injection',
    reproductionSteps: [
      'Submit ticket with title <img src=x onerror=alert(1)>.',
      'Open ticket in agent dashboard — payload fires.',
    ],
    impact:
      'Agent session theft → escalation to customer impersonation.',
    recommendation:
      'Output-encode at template layer. Add CSP.',
    references: ['https://owasp.org/www-community/attacks/xss/'],
    discoveredById: 'u-l3-1',
    discoveredAt: '2026-03-25T09:30:00+05:30',
    closedAt: '2026-04-13T15:00:00+05:30',
    closedById: 'u-qa',
    evidence: [],
    tags: ['xss', 'closed'],
  },
  {
    id: 'v-026',
    projectId: 'p-008',
    assessmentId: 'a-008-s1-1',
    identifier: 'VULN-2026-0026',
    title: 'Password hashing uses MD5(unsalted)',
    description:
      'Legacy user table stores MD5(password) with no salt. Discovered during code review of auth service.',
    affectedAsset: 'auth-service database users table',
    vulnerabilityType: 'Coding Error',
    severity: 'Critical',
    status: 'Fixed',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:L/PR:H/UI:N/S:C/C:H/I:H/A:N',
      score: 8.2,
    },
    cweId: 'CWE-916',
    owaspCategory: 'A02:2021 Cryptographic Failures',
    reproductionSteps: [
      'Inspect users.password column — 32-char hex strings.',
      'Rainbow-table cracks common passwords instantly.',
    ],
    impact:
      'Full credential exposure on any DB compromise.',
    recommendation:
      'Migrate to Argon2id (or bcrypt with cost 12+). Force password reset on next login.',
    references: ['https://cwe.mitre.org/data/definitions/916.html'],
    discoveredById: 'u-l3-1',
    discoveredAt: '2026-03-29T14:00:00+05:30',
    closedAt: '2026-04-13T15:00:00+05:30',
    closedById: 'u-qa',
    evidence: [],
    tags: ['crypto', 'closed'],
  },

  // ── p-008 Stage 2 (in_progress, revalidation) ────────────────────────
  {
    id: 'v-027',
    projectId: 'p-008',
    assessmentId: 'a-008-s2-1',
    identifier: 'VULN-2026-0027',
    title: 'IDOR re-introduced after auth refactor (regression of VULN-0024)',
    description:
      'New OIDC auth integration on /orders skipped the ownership-check middleware. Stage-1 IDOR has returned on the same endpoint.',
    affectedAsset: 'api.pseb.example/orders/{id}',
    vulnerabilityType: 'Coding Error',
    severity: 'High',
    status: 'Reopened',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N',
      score: 6.5,
    },
    cweId: 'CWE-639',
    owaspCategory: 'A01:2021 Broken Access Control',
    reproductionSteps: [
      'Same as VULN-0024 — confirmed regression on 2026-05-08.',
    ],
    impact:
      'Same customer-PII leak as the original Stage-1 finding.',
    recommendation:
      'Wire ownership middleware on the new OIDC handler. Add regression test in CI based on original repro.',
    references: ['https://cwe.mitre.org/data/definitions/639.html'],
    discoveredById: 'u-l3-1',
    discoveredAt: '2026-05-08T10:00:00+05:30',
    evidence: [],
    tags: ['idor', 'regression', 'stage2'],
  },
  {
    id: 'v-028',
    projectId: 'p-008',
    assessmentId: 'a-008-s2-1',
    identifier: 'VULN-2026-0028',
    title: 'Session fixation via new OIDC redirect flow',
    description:
      'Session ID is set before authentication completes; attacker-controlled session can be promoted on successful login.',
    affectedAsset: 'auth.pseb.example/oidc/callback',
    vulnerabilityType: 'Design Error',
    severity: 'Medium',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:H/PR:N/UI:R/S:U/C:H/I:H/A:N',
      score: 6.1,
    },
    cweId: 'CWE-384',
    owaspCategory: 'A07:2021 Identification and Authentication Failures',
    reproductionSteps: [
      'Browse to /login — note JSESSIONID cookie set.',
      'Send same JSESSIONID to victim; victim logs in.',
      'Reuse JSESSIONID from attacker browser — authenticated as victim.',
    ],
    impact:
      'Account takeover via phishing link with pre-set session.',
    recommendation:
      'Regenerate session ID on successful auth. Set Secure + HttpOnly + SameSite=Lax.',
    references: ['https://owasp.org/www-community/attacks/Session_fixation'],
    discoveredById: 'u-l3-1',
    discoveredAt: '2026-05-09T14:00:00+05:30',
    evidence: [],
    tags: ['session', 'oidc', 'stage2'],
  },

  // ── p-009 SOC Threat Hunt (stage1_sent) ──────────────────────────────
  {
    id: 'v-029',
    projectId: 'p-009',
    assessmentId: 'a-009-s1-1',
    identifier: 'VULN-2026-0029',
    title: 'Two stale admin accounts active >120 days with no logins',
    description:
      'Domain admin accounts svc-deploy and admin-old have no auth events in 120+ days but remain enabled with full privileges.',
    affectedAsset: 'AD Forest icd-forest.internal',
    vulnerabilityType: 'Operation Error',
    severity: 'High',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:C/C:H/I:H/A:N',
      score: 8.2,
    },
    cweId: 'CWE-672',
    mitreTechnique: 'T1078',
    reproductionSteps: [
      'Get-ADUser -Filter "Enabled -eq $true" + sort by LastLogonDate.',
      'Two accounts with LastLogonDate > 120d.',
    ],
    impact:
      'Increased attack surface via dormant privileged credentials.',
    recommendation:
      'Disable accounts unused >90d. Implement quarterly account-attestation process.',
    references: ['https://attack.mitre.org/techniques/T1078/'],
    discoveredById: 'u-l3-2',
    discoveredAt: '2026-05-15T10:00:00+05:30',
    evidence: [],
    tags: ['ad', 'stale-accts', 'mitre'],
  },
  {
    id: 'v-030',
    projectId: 'p-009',
    assessmentId: 'a-009-s1-1',
    identifier: 'VULN-2026-0030',
    title: 'SIEM has no detection rule for LSASS dumping',
    description:
      'No correlation rule fires on Sysmon Event 10 with TargetImage=lsass.exe + GrantedAccess=0x1010.',
    affectedAsset: 'Joint SOC SIEM (Splunk)',
    vulnerabilityType: 'Configuration Error',
    severity: 'Medium',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:L/AC:H/PR:H/UI:N/S:U/C:H/I:N/A:N',
      score: 4.7,
    },
    cweId: 'CWE-693',
    mitreTechnique: 'T1003.001',
    reproductionSteps: [
      'Trigger procdump -ma lsass.exe in a sandbox.',
      'Confirm Sysmon 10 event emitted but no SIEM alert.',
    ],
    impact:
      'Credential-dumping attacks proceed undetected.',
    recommendation:
      'Add Sigma rule for LSASS access with suspicious GrantedAccess flags.',
    references: [
      'https://github.com/SigmaHQ/sigma/tree/master/rules/windows',
    ],
    discoveredById: 'u-l3-2',
    discoveredAt: '2026-05-17T11:30:00+05:30',
    evidence: [],
    tags: ['siem', 'detection', 'mitre'],
  },
  {
    id: 'v-031',
    projectId: 'p-009',
    assessmentId: 'a-009-s1-1',
    identifier: 'VULN-2026-0031',
    title: 'Scheduled-task persistence undetected',
    description:
      'Test persistence via schtasks /create on a sample workstation generated no alert.',
    affectedAsset: 'Joint SOC SIEM + endpoint detection',
    vulnerabilityType: 'Configuration Error',
    severity: 'Medium',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:L/AC:H/PR:L/UI:N/S:U/C:N/I:H/A:N',
      score: 4.7,
    },
    cweId: 'CWE-693',
    mitreTechnique: 'T1053.005',
    reproductionSteps: [
      'schtasks /create /tn test /tr "cmd /c whoami" /sc onlogon',
      'No alert in SIEM or EDR.',
    ],
    impact:
      'Persistence mechanism survives reboot, evades detection.',
    recommendation:
      'Add Event 4698 monitoring with allow-listed task patterns.',
    references: ['https://attack.mitre.org/techniques/T1053/005/'],
    discoveredById: 'u-l2-2',
    discoveredAt: '2026-05-19T13:00:00+05:30',
    evidence: [],
    tags: ['persistence', 'detection', 'mitre'],
  },

  // ── p-010 Satellite Telemetry Source Review (stage1_in_progress) ─────
  {
    id: 'v-032',
    projectId: 'p-010',
    assessmentId: 'a-010-s1-1',
    identifier: 'VULN-2026-0032',
    title: 'Critical CVE in protobuf runtime (CVE-2024-7254)',
    description:
      'Telemetry uplink pipeline pins protobuf v3.20.1 — affected by CVE-2024-7254 (DoS via deeply nested messages).',
    affectedAsset: 'telemetry/go.mod + telemetry/requirements.txt',
    vulnerabilityType: 'Vulnerable Software Versions',
    severity: 'Critical',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:H',
      score: 7.5,
    },
    cweId: 'CWE-1035',
    cveIds: ['CVE-2024-7254'],
    owaspCategory: 'A06:2021 Vulnerable and Outdated Components',
    reproductionSteps: [
      'cat go.mod → google.golang.org/protobuf v1.28.x.',
      'NVD confirms CVE-2024-7254 affects <v1.34.2.',
    ],
    impact:
      'Pipeline DoS from a crafted uplink message — potential satellite-command queue stall.',
    recommendation:
      'Upgrade google.golang.org/protobuf to v1.34.2+. Add depth-limit guard on inbound messages.',
    references: [
      'https://nvd.nist.gov/vuln/detail/CVE-2024-7254',
    ],
    discoveredById: 'u-l3-1',
    discoveredAt: '2026-05-12T10:30:00+05:30',
    evidence: [],
    tags: ['cve', 'dependency', 'dos'],
  },

  // ── p-013 AMC Quarterly Q1 (closed) ──────────────────────────────────
  {
    id: 'v-033',
    projectId: 'p-013',
    assessmentId: 'a-013-s1-1',
    identifier: 'VULN-2026-0033',
    title: 'IDOR in customer-care portal (Q1)',
    description:
      'Q1 AMC engagement finding — sequential ticket IDs allowed cross-customer enumeration.',
    affectedAsset: 'care.bharatenergy.example/tickets/{id}',
    vulnerabilityType: 'Coding Error',
    severity: 'High',
    status: 'Fixed',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N',
      score: 6.5,
    },
    cweId: 'CWE-639',
    owaspCategory: 'A01:2021 Broken Access Control',
    reproductionSteps: [
      'Authenticated GET /tickets/{n} returned any customer\'s ticket.',
    ],
    impact:
      'Cross-customer ticket exposure.',
    recommendation:
      'Server-side ownership check + UUID ticket IDs.',
    references: ['https://cwe.mitre.org/data/definitions/639.html'],
    discoveredById: 'u-l3-1',
    discoveredAt: '2026-01-15T11:00:00+05:30',
    closedAt: '2026-02-09T16:00:00+05:30',
    closedById: 'u-qa',
    evidence: [],
    tags: ['idor', 'closed', 'amc'],
  },
  {
    id: 'v-034',
    projectId: 'p-013',
    assessmentId: 'a-013-s1-1',
    identifier: 'VULN-2026-0034',
    title: 'API broken authentication on /accounts (Q1)',
    description:
      'Bearer token validated against JWT but issuer not checked — any signed-but-foreign JWT accepted.',
    affectedAsset: 'care-api.bharatenergy.example/accounts',
    vulnerabilityType: 'Coding Error',
    severity: 'Medium',
    status: 'Fixed',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:U/C:L/I:L/A:N',
      score: 4.8,
    },
    cweId: 'CWE-287',
    owaspCategory: 'API2:2023 Broken Authentication',
    reproductionSteps: [
      'Sign a JWT with same alg + secret but iss=evil — accepted.',
    ],
    impact:
      'Auth bypass when token-signing material is shared (or leaks).',
    recommendation:
      'Validate iss + aud claims. Pin to JWKS.',
    references: ['https://owasp.org/API-Security/editions/2023/en/0xa2-broken-authentication/'],
    discoveredById: 'u-l2-1',
    discoveredAt: '2026-01-18T14:30:00+05:30',
    closedAt: '2026-02-09T16:00:00+05:30',
    closedById: 'u-qa',
    evidence: [],
    tags: ['jwt', 'closed', 'amc'],
  },

  // ── p-014 Mobile Banking VAPT (closed Stage 1) ───────────────────────
  {
    id: 'v-035',
    projectId: 'p-014',
    assessmentId: 'a-014-s1-1',
    identifier: 'VULN-2026-0035',
    title: 'Auth token cached in plaintext on Android internal storage',
    description:
      'OAuth access + refresh tokens written to SharedPreferences without encryption. Root or backup access exposes them.',
    affectedAsset: 'com.shivalik.mobile (Android)',
    vulnerabilityType: 'Coding Error',
    severity: 'High',
    status: 'Fixed',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:L/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:N',
      score: 7.1,
    },
    cweId: 'CWE-312',
    owaspCategory: 'MASVS-M2 Insecure Data Storage',
    reproductionSteps: [
      'adb backup -f bk.ab com.shivalik.mobile',
      'Extract preferences XML — tokens visible plaintext.',
    ],
    impact:
      'Token theft from rooted device or backup file.',
    recommendation:
      'Use EncryptedSharedPreferences (AES-GCM, AndroidKeyStore-backed).',
    references: ['https://mas.owasp.org/MASVS/'],
    discoveredById: 'u-l2-2',
    discoveredAt: '2026-04-28T09:30:00+05:30',
    closedAt: '2026-05-12T17:30:00+05:30',
    closedById: 'u-qa',
    evidence: [],
    tags: ['mobile', 'storage', 'closed', 'masvs'],
  },
  {
    id: 'v-036',
    projectId: 'p-014',
    assessmentId: 'a-014-s1-1',
    identifier: 'VULN-2026-0036',
    title: 'Biometric auth bypass via deep-link',
    description:
      'Deep-link app://transfer skipped the biometric gate that normally guards money-movement screens.',
    affectedAsset: 'com.shivalik.mobile (intent handler)',
    vulnerabilityType: 'Coding Error',
    severity: 'High',
    status: 'Fixed',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:L/AC:L/PR:L/UI:R/S:U/C:H/I:H/A:N',
      score: 6.3,
    },
    cweId: 'CWE-287',
    owaspCategory: 'MASVS-M4 Insecure Authentication',
    reproductionSteps: [
      'adb shell am start -W -a android.intent.action.VIEW -d "app://transfer?to=X&amt=100"',
      'Transfer screen opens without biometric prompt.',
    ],
    impact:
      'Unauthorised transfers from unlocked device.',
    recommendation:
      'Require biometric on every sensitive-flow entry point regardless of nav source.',
    references: ['https://mas.owasp.org/MASVS/'],
    discoveredById: 'u-l2-2',
    discoveredAt: '2026-05-02T11:00:00+05:30',
    closedAt: '2026-05-12T17:30:00+05:30',
    closedById: 'u-qa',
    evidence: [],
    tags: ['mobile', 'auth', 'closed'],
  },
  {
    id: 'v-037',
    projectId: 'p-014',
    assessmentId: 'a-014-s1-1',
    identifier: 'VULN-2026-0037',
    title: 'No root-detection on production build',
    description:
      'Production APK runs unmodified on rooted devices — no warning, no exit.',
    affectedAsset: 'com.shivalik.mobile (production APK)',
    vulnerabilityType: 'Design Error',
    severity: 'Medium',
    status: 'Fixed',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:L/AC:L/PR:N/UI:N/S:U/C:L/I:L/A:N',
      score: 4.4,
    },
    cweId: 'CWE-602',
    owaspCategory: 'MASVS-M9 Reverse Engineering Protection',
    reproductionSteps: [
      'Install on rooted device — runs normally without warning.',
    ],
    impact:
      'Higher exploitability on rooted devices (hook + inject).',
    recommendation:
      'Integrate SafetyNet / Play Integrity. Refuse to run on rooted devices for sensitive flows.',
    references: ['https://mas.owasp.org/MASVS/'],
    discoveredById: 'u-l1-1',
    discoveredAt: '2026-05-04T10:00:00+05:30',
    closedAt: '2026-05-12T17:30:00+05:30',
    closedById: 'u-qa',
    evidence: [],
    tags: ['mobile', 'root', 'closed'],
  },
  {
    id: 'v-038',
    projectId: 'p-014',
    assessmentId: 'a-014-s1-1',
    identifier: 'VULN-2026-0038',
    title: 'Debuggable flag in production APK',
    description:
      'android:debuggable="true" in AndroidManifest.xml of the release build — allows ADB debugging on any device.',
    affectedAsset: 'AndroidManifest.xml (release)',
    vulnerabilityType: 'Configuration Error',
    severity: 'Medium',
    status: 'Fixed',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:L/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N',
      score: 5.5,
    },
    cweId: 'CWE-489',
    owaspCategory: 'MASVS-M7 Client Code Quality',
    reproductionSteps: [
      'Decompile APK → manifest shows android:debuggable="true".',
      'adb shell run-as com.shivalik.mobile → read app private data.',
    ],
    impact:
      'Private app data readable via ADB on any non-production user device.',
    recommendation:
      'Set debuggable=false for release. Add CI lint to block re-introduction.',
    references: ['https://cwe.mitre.org/data/definitions/489.html'],
    discoveredById: 'u-l1-1',
    discoveredAt: '2026-05-05T13:00:00+05:30',
    closedAt: '2026-05-12T17:30:00+05:30',
    closedById: 'u-qa',
    evidence: [],
    tags: ['mobile', 'config', 'closed'],
  },

  // ── p-016 Patient App Mobile VAPT (qa_review) ────────────────────────
  {
    id: 'v-039',
    projectId: 'p-016',
    assessmentId: 'a-016-s1-1',
    identifier: 'VULN-2026-0039',
    title: 'No TLS certificate pinning',
    description:
      'App accepts any cert chain validated by the system trust store. MITM via custom-CA installed on rooted device succeeds.',
    affectedAsset: 'com.aravali.patient (Android)',
    vulnerabilityType: 'Design Error',
    severity: 'High',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:A/AC:H/PR:N/UI:R/S:U/C:H/I:H/A:N',
      score: 6.8,
    },
    cweId: 'CWE-295',
    owaspCategory: 'MASVS-M3 Insecure Communication',
    reproductionSteps: [
      'Install Burp CA cert as system-trusted on rooted device.',
      'Intercept API traffic — full visibility.',
    ],
    impact:
      'PHI exposure on hostile networks.',
    recommendation:
      'Implement certificate pinning via OkHttp CertificatePinner (pin to leaf + backup).',
    references: ['https://mas.owasp.org/MASVS/'],
    discoveredById: 'u-l2-2',
    discoveredAt: '2026-05-12T10:00:00+05:30',
    evidence: [],
    tags: ['mobile', 'tls', 'pinning'],
  },
  {
    id: 'v-040',
    projectId: 'p-016',
    assessmentId: 'a-016-s1-1',
    identifier: 'VULN-2026-0040',
    title: 'Hardcoded API key in APK',
    description:
      'Third-party SMS-gateway API key embedded as a string constant. Extractable via apktool in seconds.',
    affectedAsset: 'com.aravali.patient/strings.xml',
    vulnerabilityType: 'Coding Error',
    severity: 'Critical',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:N',
      score: 9.1,
    },
    cweId: 'CWE-798',
    owaspCategory: 'A02:2021 Cryptographic Failures',
    reproductionSteps: [
      'apktool d patient.apk → grep -r "API_KEY" → hardcoded value.',
    ],
    impact:
      'Attacker can send unlimited SMS at hospital\'s expense + spoof OTP delivery.',
    recommendation:
      'Move API key to backend proxy. Rotate compromised key immediately.',
    references: ['https://cwe.mitre.org/data/definitions/798.html'],
    discoveredById: 'u-l2-2',
    discoveredAt: '2026-05-14T15:30:00+05:30',
    evidence: [
      {
        id: 'ev-040-1',
        type: 'log',
        caption: 'grep output of API_KEY in decompiled APK',
        createdAt: '2026-05-14T15:30:00+05:30',
      },
    ],
    tags: ['mobile', 'secrets', 'apk'],
  },
  {
    id: 'v-041',
    projectId: 'p-016',
    assessmentId: 'a-016-s1-1',
    identifier: 'VULN-2026-0041',
    title: 'PII stored in SharedPreferences (unencrypted)',
    description:
      'Patient name + DOB + Aadhaar last-4 cached in plaintext SharedPreferences for offline access.',
    affectedAsset: 'com.aravali.patient',
    vulnerabilityType: 'Coding Error',
    severity: 'Medium',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:L/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N',
      score: 6.2,
    },
    cweId: 'CWE-312',
    owaspCategory: 'MASVS-M2 Insecure Data Storage',
    reproductionSteps: [
      'adb backup + extract preferences XML — patient PII visible.',
    ],
    impact:
      'PHI exposure on rooted device or backup file. DPDP Act exposure.',
    recommendation:
      'Use EncryptedSharedPreferences. Minimise cached PII fields.',
    references: ['https://mas.owasp.org/MASVS/'],
    discoveredById: 'u-l2-2',
    discoveredAt: '2026-05-15T11:00:00+05:30',
    evidence: [],
    tags: ['mobile', 'pii', 'storage'],
  },

  // ── p-017 ISO 27001 audit (closed) ───────────────────────────────────
  {
    id: 'v-042',
    projectId: 'p-017',
    assessmentId: 'a-017-s1-1',
    identifier: 'VULN-2026-0042',
    title: 'Backup-restore drill not performed in last 12 months (minor NC)',
    description:
      'ISO 27001 A.12.3 requires periodic restore verification. Last documented drill was 2024-09. Minor non-conformance.',
    affectedAsset: 'IT operations / backup process',
    vulnerabilityType: 'Operation Error',
    severity: 'Medium',
    status: 'Fixed',
    cweId: 'CWE-840',
    reproductionSteps: [
      'Reviewed Drive folder /Compliance/Backup-Drills — most recent log dated 2024-09-12.',
    ],
    impact:
      'Backups untested = restore failure during real incident is possible.',
    recommendation:
      'Add quarterly restore drill to ops calendar. Document outcome.',
    references: ['https://www.iso.org/standard/27001'],
    discoveredById: 'u-l3-2',
    discoveredAt: '2025-11-20T14:00:00+05:30',
    closedAt: '2025-12-28T16:00:00+05:30',
    closedById: 'u-qa',
    evidence: [],
    tags: ['iso27001', 'closed', 'minor-nc'],
  },

  // ── p-018 Campus Wireless (stage1_in_progress) ───────────────────────
  {
    id: 'v-043',
    projectId: 'p-018',
    assessmentId: 'a-018-s1-1',
    identifier: 'VULN-2026-0043',
    title: '2 rogue APs broadcasting campus SSID',
    description:
      'Survey found two unmanaged APs (likely employee-deployed) advertising the corporate SSID with weak PSK.',
    affectedAsset: 'Bengaluru campus wireless airspace',
    vulnerabilityType: 'Configuration Error',
    severity: 'High',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:A/AC:L/PR:N/UI:R/S:C/C:H/I:H/A:N',
      score: 8.2,
    },
    cweId: 'CWE-940',
    reproductionSteps: [
      'Wireshark + airodump-ng survey of campus 2.4/5 GHz.',
      'Two BSSIDs match corporate SSID but not on the controller manifest.',
    ],
    impact:
      'Credential-theft via evil-twin; lateral pivot into corp network.',
    recommendation:
      'Enable Wireless Intrusion Prevention (WIPS) on controller. Locate + remove rogue APs.',
    references: ['https://www.sans.org/white-papers/'],
    discoveredById: 'u-l2-2',
    discoveredAt: '2026-05-08T11:30:00+05:30',
    evidence: [],
    tags: ['wireless', 'rogue-ap'],
  },
  {
    id: 'v-044',
    projectId: 'p-018',
    assessmentId: 'a-018-s1-1',
    identifier: 'VULN-2026-0044',
    title: 'Guest network can reach internal subnet (no isolation)',
    description:
      'Guest WiFi handed out DHCP from a subnet that routes to the 10.40.0.0/16 corp range with no ACL.',
    affectedAsset: 'Guest WLAN + core router ACLs',
    vulnerabilityType: 'Configuration Error',
    severity: 'Medium',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:A/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N',
      score: 6.5,
    },
    cweId: 'CWE-668',
    reproductionSteps: [
      'Join guest WLAN.',
      'nmap -sn 10.40.0.0/24 — hosts respond.',
    ],
    impact:
      'Untrusted users get reachability into corp range — credential brute-force, scan.',
    recommendation:
      'Apply ACL on core router blocking guest VLAN → corp ranges.',
    references: ['https://cwe.mitre.org/data/definitions/668.html'],
    discoveredById: 'u-l2-2',
    discoveredAt: '2026-05-12T15:00:00+05:30',
    evidence: [],
    tags: ['wireless', 'segmentation'],
  },

  // ── p-019 Distribution Network Config Review (stage1_in_progress) ────
  {
    id: 'v-045',
    projectId: 'p-019',
    assessmentId: 'a-019-s1-1',
    identifier: 'VULN-2026-0045',
    title: 'SNMPv2c with default community on 14 distribution switches',
    description:
      '14 of 23 switches in distribution zone 3 still respond to SNMPv2c with community "public".',
    affectedAsset: 'Distribution Zone 3 — 14 switches',
    vulnerabilityType: 'Configuration Error',
    severity: 'High',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:A/AC:L/PR:N/UI:N/S:U/C:H/I:L/A:N',
      score: 7.1,
    },
    cweId: 'CWE-798',
    reproductionSteps: [
      'snmpwalk -v2c -c public <ip> → returns full sysDescr + interfaces.',
    ],
    impact:
      'Topology + interface enumeration; SNMP write may allow config changes.',
    recommendation:
      'Migrate to SNMPv3 with authPriv. Disable v2c.',
    references: ['https://datatracker.ietf.org/doc/html/rfc3414'],
    discoveredById: 'u-l1-1',
    discoveredAt: '2026-05-12T11:00:00+05:30',
    evidence: [],
    tags: ['snmp', 'network', 'default-creds'],
  },
  {
    id: 'v-046',
    projectId: 'p-019',
    assessmentId: 'a-019-s1-1',
    identifier: 'VULN-2026-0046',
    title: 'Weak SSH ciphers (3DES, arcfour, CBC-mode) enabled',
    description:
      'Switch IOS configs allow 3DES, arcfour, and CBC-mode SSH ciphers — known weak.',
    affectedAsset: 'Distribution Zone 3 switches (IOS config)',
    vulnerabilityType: 'Configuration Error',
    severity: 'Medium',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:U/C:L/I:N/A:N',
      score: 3.7,
    },
    cweId: 'CWE-327',
    reproductionSteps: [
      'ssh -o Ciphers=3des-cbc admin@<switch-ip> → connection succeeds.',
    ],
    impact:
      'Downgrade attacks on SSH-managed switch sessions.',
    recommendation:
      'Restrict to chacha20-poly1305 + AES-GCM. Disable 3DES + CBC + arcfour.',
    references: ['https://www.openssh.com/legacy.html'],
    discoveredById: 'u-l1-1',
    discoveredAt: '2026-05-15T14:00:00+05:30',
    evidence: [],
    tags: ['ssh', 'crypto', 'network'],
  },
  {
    id: 'v-047',
    projectId: 'p-019',
    assessmentId: 'a-019-s1-1',
    identifier: 'VULN-2026-0047',
    title: 'Management VLAN not segmented from user VLAN',
    description:
      'Switch management interfaces share VLAN 1 with general-purpose user devices.',
    affectedAsset: 'Distribution Zone 3 management plane',
    vulnerabilityType: 'Design Error',
    severity: 'Medium',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:A/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:N',
      score: 7.4,
    },
    cweId: 'CWE-668',
    reproductionSteps: [
      'Show vlan brief — management IPs live in VLAN 1.',
      'Ping switch management IP from user-VLAN host — reachable.',
    ],
    impact:
      'Lateral movement from any user-VLAN host to network infrastructure.',
    recommendation:
      'Move management to dedicated VLAN with ACL restricting access to ops bastion.',
    references: ['https://cwe.mitre.org/data/definitions/668.html'],
    discoveredById: 'u-l1-1',
    discoveredAt: '2026-05-18T10:30:00+05:30',
    evidence: [],
    tags: ['vlan', 'segmentation', 'network'],
  },

  // ── p-021 Ground Station VAPT (closed) ───────────────────────────────
  {
    id: 'v-048',
    projectId: 'p-021',
    assessmentId: 'a-021-s1-1',
    identifier: 'VULN-2026-0048',
    title: 'BOLA on telemetry-history API',
    description:
      'Telemetry endpoint exposed cross-mission data when satellite_id parameter was tampered.',
    affectedAsset: 'gs-api.pss.example/telemetry/{satellite_id}',
    vulnerabilityType: 'Coding Error',
    severity: 'High',
    status: 'Fixed',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N',
      score: 6.5,
    },
    cweId: 'CWE-639',
    owaspCategory: 'API1:2023 Broken Object Level Authorization',
    reproductionSteps: [
      'Auth as mission-A operator. GET /telemetry/mission-B → 200 with full payload.',
    ],
    impact:
      'Cross-mission telemetry exposure.',
    recommendation:
      'Mission-scoped authorisation middleware.',
    references: ['https://owasp.org/API-Security/'],
    discoveredById: 'u-l3-1',
    discoveredAt: '2026-02-20T11:00:00+05:30',
    closedAt: '2026-03-15T15:00:00+05:30',
    closedById: 'u-qa',
    evidence: [],
    tags: ['idor', 'closed'],
  },
  {
    id: 'v-049',
    projectId: 'p-021',
    assessmentId: 'a-021-s1-1',
    identifier: 'VULN-2026-0049',
    title: 'Uplink command channel lacks rate limiting',
    description:
      'Uplink command API has no per-mission rate limit. A misbehaving client (or attacker) could spam commands.',
    affectedAsset: 'gs-api.pss.example/uplink',
    vulnerabilityType: 'Design Error',
    severity: 'Medium',
    status: 'Risk Accepted',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:N/I:L/A:H',
      score: 5.4,
    },
    cweId: 'CWE-770',
    reproductionSteps: [
      'Burp Intruder sustained 200 RPS — no throttling observed.',
    ],
    impact:
      'Operational DoS on command queue; possible delivery of conflicting commands.',
    recommendation:
      'Add per-mission token-bucket rate limit at gateway.',
    references: ['https://cwe.mitre.org/data/definitions/770.html'],
    discoveredById: 'u-l3-1',
    discoveredAt: '2026-02-25T16:00:00+05:30',
    closedAt: '2026-03-15T15:00:00+05:30',
    closedById: 'u-tl-1',
    evidence: [],
    tags: ['rate-limit', 'risk-accepted'],
  },

  // ── p-021 Stage 2 (closed, 1 regression) ─────────────────────────────
  {
    id: 'v-050',
    projectId: 'p-021',
    assessmentId: 'a-021-s2-1',
    identifier: 'VULN-2026-0050',
    title: 'Session-fixation introduced during patch (regression)',
    description:
      'Stage 1 patches for the auth path inadvertently allowed pre-auth session reuse.',
    affectedAsset: 'gs-portal.pss.example/login',
    vulnerabilityType: 'Coding Error',
    severity: 'Medium',
    status: 'Fixed',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:H/PR:N/UI:R/S:U/C:H/I:H/A:N',
      score: 6.1,
    },
    cweId: 'CWE-384',
    owaspCategory: 'A07:2021 Identification and Authentication Failures',
    reproductionSteps: [
      'Same repro as session-fixation in Stage 2 scope.',
    ],
    impact:
      'Account takeover via pre-set session cookies.',
    recommendation:
      'Regenerate session ID on auth success. Add regression test.',
    references: ['https://owasp.org/www-community/attacks/Session_fixation'],
    discoveredById: 'u-l3-1',
    discoveredAt: '2026-03-13T11:00:00+05:30',
    closedAt: '2026-03-15T15:00:00+05:30',
    closedById: 'u-qa',
    evidence: [],
    tags: ['session', 'regression', 'closed', 'stage2'],
  },

  // ── p-022 Port-side WMS Bug Hunt (on_hold mid-stage1) ────────────────
  {
    id: 'v-051',
    projectId: 'p-022',
    assessmentId: 'a-022-s1-1',
    identifier: 'VULN-2026-0051',
    title: 'IDOR on shipment-status update',
    description:
      'PUT /shipments/{id}/status accepts any authenticated user regardless of shipment ownership. Engagement paused before remediation.',
    affectedAsset: 'wms-api.konkan.example/shipments/{id}/status',
    vulnerabilityType: 'Coding Error',
    severity: 'Medium',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:N/I:H/A:N',
      score: 6.5,
    },
    cweId: 'CWE-639',
    owaspCategory: 'A01:2021 Broken Access Control',
    reproductionSteps: [
      'Auth as shipper A. PUT /shipments/{B-owned-id}/status payload {"status":"delivered"} → 200.',
    ],
    impact:
      'Workflow disruption via cross-shipper tampering.',
    recommendation:
      'Server-side ownership check.',
    references: ['https://cwe.mitre.org/data/definitions/639.html'],
    discoveredById: 'u-l1-1',
    discoveredAt: '2026-03-08T10:00:00+05:30',
    evidence: [],
    tags: ['idor', 'on-hold'],
  },

  // ── p-023 AMC Quarterly Q2 (awaiting_patch) ──────────────────────────
  {
    id: 'v-052',
    projectId: 'p-023',
    assessmentId: 'a-023-s1-1',
    identifier: 'VULN-2026-0052',
    title: 'IDOR on user-profile API',
    description:
      'GET /users/{id} returns any user\'s profile (name, email, role) regardless of caller identity.',
    affectedAsset: 'care-api.bharatenergy.example/users/{id}',
    vulnerabilityType: 'Coding Error',
    severity: 'High',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N',
      score: 6.5,
    },
    cweId: 'CWE-639',
    owaspCategory: 'A01:2021 Broken Access Control',
    reproductionSteps: [
      'Auth as user A. GET /users/B → 200 with B\'s profile.',
    ],
    impact:
      'Cross-user data exposure including role + email.',
    recommendation:
      'Restrict to self or admin role.',
    references: ['https://owasp.org/Top10/A01_2021-Broken_Access_Control/'],
    discoveredById: 'u-l2-1',
    discoveredAt: '2026-05-02T11:00:00+05:30',
    evidence: [],
    tags: ['idor', 'amc'],
  },
  {
    id: 'v-053',
    projectId: 'p-023',
    assessmentId: 'a-023-s1-1',
    identifier: 'VULN-2026-0053',
    title: 'Encryption-at-rest disabled on RDS read-replica',
    description:
      'Primary RDS instance is encrypted; the read-replica created via console was launched without encryption.',
    affectedAsset: 'rds-care-prod-replica',
    vulnerabilityType: 'Configuration Error',
    severity: 'High',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:L/AC:L/PR:H/UI:N/S:U/C:H/I:N/A:N',
      score: 5.5,
    },
    cweId: 'CWE-311',
    owaspCategory: 'A02:2021 Cryptographic Failures',
    reproductionSteps: [
      'aws rds describe-db-instances → StorageEncrypted: false on replica.',
    ],
    impact:
      'PII at risk if snapshot/disk is leaked via AWS support access or backup mis-config.',
    recommendation:
      'Recreate replica with encryption + KMS CMK. Decommission unencrypted one.',
    references: ['https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Overview.Encryption.html'],
    discoveredById: 'u-l2-1',
    discoveredAt: '2026-05-05T14:30:00+05:30',
    evidence: [],
    tags: ['aws', 'rds', 'encryption'],
  },
  {
    id: 'v-054',
    projectId: 'p-023',
    assessmentId: 'a-023-s1-1',
    identifier: 'VULN-2026-0054',
    title: 'Session-fixation on legacy /portal login',
    description:
      'Legacy portal accepts session ID supplied in URL parameter; attacker can pre-set victim\'s session.',
    affectedAsset: 'care.bharatenergy.example/portal',
    vulnerabilityType: 'Design Error',
    severity: 'High',
    status: 'Partially Fixed',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:H/PR:N/UI:R/S:U/C:H/I:H/A:N',
      score: 6.1,
    },
    cweId: 'CWE-384',
    owaspCategory: 'A07:2021 Identification and Authentication Failures',
    reproductionSteps: [
      'Visit /portal?JSESSIONID=ATTACKER-VALUE → session set.',
      'Victim follows phishing link → on login, attacker reuses session.',
    ],
    impact:
      'Account takeover via phishing.',
    recommendation:
      'Reject session IDs from URL params. Regenerate ID on auth.',
    references: ['https://owasp.org/www-community/attacks/Session_fixation'],
    discoveredById: 'u-l2-1',
    discoveredAt: '2026-05-08T10:30:00+05:30',
    evidence: [],
    tags: ['session', 'auth'],
  },
  {
    id: 'v-055',
    projectId: 'p-023',
    assessmentId: 'a-023-s1-1',
    identifier: 'VULN-2026-0055',
    title: 'PII returned in error payloads',
    description:
      'Validation errors return the offending request body including PII fields (email, phone).',
    affectedAsset: 'care-api.bharatenergy.example/* (validation handler)',
    vulnerabilityType: 'Coding Error',
    severity: 'Medium',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:L/I:N/A:N',
      score: 5.3,
    },
    cweId: 'CWE-209',
    owaspCategory: 'A05:2021 Security Misconfiguration',
    reproductionSteps: [
      'POST /users with malformed email → response echoes full body.',
    ],
    impact:
      'PII may end up in logs of upstream proxies / CDNs / WAFs.',
    recommendation:
      'Strip PII from error responses. Return a stable error code + a request-id.',
    references: ['https://cwe.mitre.org/data/definitions/209.html'],
    discoveredById: 'u-l1-1',
    discoveredAt: '2026-05-10T16:00:00+05:30',
    evidence: [],
    tags: ['pii', 'errors'],
  },
  {
    id: 'v-056',
    projectId: 'p-023',
    assessmentId: 'a-023-s1-1',
    identifier: 'VULN-2026-0056',
    title: 'Weak password policy (min length 6, no complexity)',
    description:
      'Portal accepts passwords as short as 6 chars with no complexity or breach-list check.',
    affectedAsset: 'care.bharatenergy.example/* (auth)',
    vulnerabilityType: 'Configuration Error',
    severity: 'Low',
    status: 'Open',
    cvss: {
      version: '3.1',
      vector: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:L/I:N/A:N',
      score: 3.1,
    },
    cweId: 'CWE-521',
    owaspCategory: 'A07:2021 Identification and Authentication Failures',
    reproductionSteps: [
      'Sign up with password "123456" → accepted.',
    ],
    impact:
      'Brute-force / credential-stuffing exposure.',
    recommendation:
      'NIST 800-63B: minLen 12, breach-list check, no composition rules.',
    references: ['https://pages.nist.gov/800-63-3/sp800-63b.html'],
    discoveredById: 'u-l1-1',
    discoveredAt: '2026-05-12T11:30:00+05:30',
    evidence: [],
    tags: ['password-policy', 'auth'],
  },
];

export const vulnerabilitiesById: Record<string, Vulnerability> = Object.fromEntries(
  mockVulnerabilities.map((v) => [v.id, v]),
);

/**
 * All vulns for a project, sorted by severity then identifier.
 */
export function vulnsByProjectId(projectId: string): Vulnerability[] {
  return mockVulnerabilities
    .filter((v) => v.projectId === projectId)
    .sort(compareBySeverityThenId);
}

/**
 * All vulns for an assessment, sorted by severity then identifier.
 */
export function vulnsByAssessmentId(assessmentId: string): Vulnerability[] {
  return mockVulnerabilities
    .filter((v) => v.assessmentId === assessmentId)
    .sort(compareBySeverityThenId);
}

/**
 * Count of currently-open critical findings across the portfolio. Used by
 * the list-page hero callout and the dashboard.
 */
export function openCriticalCount(): number {
  return mockVulnerabilities.filter(
    (v) => v.severity === 'Critical' && isOpenStatus(v.status),
  ).length;
}

/**
 * Count of all open findings (Open / Reopened / Partially Fixed).
 */
export function openVulnCount(): number {
  return mockVulnerabilities.filter((v) => isOpenStatus(v.status)).length;
}

export function isOpenStatus(status: VulnStatus): boolean {
  return status === 'Open' || status === 'Reopened' || status === 'Partially Fixed';
}

const SEVERITY_RANK: Record<Severity, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
  Informational: 4,
};

function compareBySeverityThenId(a: Vulnerability, b: Vulnerability): number {
  const sa = SEVERITY_RANK[a.severity];
  const sb = SEVERITY_RANK[b.severity];
  if (sa !== sb) return sa - sb;
  return a.identifier.localeCompare(b.identifier);
}
