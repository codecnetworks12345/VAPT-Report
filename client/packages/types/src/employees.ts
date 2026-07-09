export interface EmployeeMetric {
  userId: string;
  period: string; // YYYY-MM
  projectsAllocated: number;
  projectsCompleted: number;
  timelineAdherencePercent: number;
  slaCompliancePercent: number;
  averageClosureDays: number;
  vulnerabilitiesCritical: number;
  vulnerabilitiesHigh: number;
  vulnerabilitiesMedium: number;
  vulnerabilitiesLow: number;
  vulnerabilitiesInfo: number;
  reopenRatio: number; // 0-1
  qaRejectionRate: number; // 0-1
  billableUtilizationPercent: number;
  scoreOutOfHundred: number;
}

export interface SkillMatrixEntry {
  userId: string;
  skill: string;
  level: 1 | 2 | 3 | 4 | 5;
  projectsCount: number;
}
