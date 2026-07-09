import type { Role } from './roles';

export type Certification = 'CISSP' | 'CISA' | 'CISM' | 'ISO' | 'DISA' | 'OSCP' | 'CEH';

export type Skill =
  | 'Web App VAPT'
  | 'API VAPT'
  | 'Mobile VAPT'
  | 'Network VAPT'
  | 'Cloud Security'
  | 'Red Team'
  | 'Active Directory'
  | 'Wireless'
  | 'SCADA/ICS/OT'
  | 'SOC / Threat Hunting'
  | 'Source Code Review'
  | 'Config Review';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: Role;
  avatar?: string;
  designation?: string;
  status: 'active' | 'inactive' | 'on-leave';
  mfaEnabled: boolean;
  joinedAt: string;
  lastLoginAt?: string;
  certifications: Certification[];
  skills: Skill[];
  yearsOfExperience: number;
  utilizationPercent: number;
}
