export type OrgCategory =
  | 'Central Ministry/ Department'
  | 'Organization under Government Department'
  | 'Private Sector'
  | 'Public sector organisations'
  | 'State Government Department';

export type Sector =
  | 'Agriculture'
  | 'Defence'
  | 'Education'
  | 'Energy'
  | 'Finance'
  | 'Healthcare'
  | 'Information_and_Broadcasting'
  | 'Information_and_Communication_Technology'
  | 'Law_Enforcement_and_Security'
  | 'Public_Essential_Services_and_Utilities'
  | 'Space'
  | 'Transportation';

export type IndianStateUT =
  | 'Andaman and Nicobar'
  | 'Andhra Pradesh'
  | 'Arunachal Pradesh'
  | 'Assam'
  | 'Bihar'
  | 'Chandigarh'
  | 'Chhattisgarh'
  | 'Dadra and Nagar Haveli and Daman and Diu'
  | 'Delhi'
  | 'Goa'
  | 'Gujarat'
  | 'Haryana'
  | 'Himachal Pradesh'
  | 'Jammu and Kashmir'
  | 'Jharkhand'
  | 'Karnataka'
  | 'Kerala'
  | 'Ladakh'
  | 'Lakshadweep'
  | 'Madhya Pradesh'
  | 'Maharashtra'
  | 'Manipur'
  | 'Meghalaya'
  | 'Mizoram'
  | 'Nagaland'
  | 'Odisha'
  | 'Puducherry'
  | 'Punjab'
  | 'Rajasthan'
  | 'Sikkim'
  | 'Tamil Nadu'
  | 'Telangana'
  | 'Tripura'
  | 'Uttar Pradesh'
  | 'Uttarakhand'
  | 'West Bengal';

export type NdaStatus = 'not_required' | 'pending' | 'sent' | 'signed' | 'expired';

export interface ClientContact {
  id: string;
  name: string;
  designation: string;
  email: string;
  phone?: string;
  isPrimary: boolean;
}

export interface Client {
  id: string;
  name: string;
  shortCode: string;
  category: OrgCategory;
  sector: Sector;
  subSector?: string;
  stateUT: IndianStateUT;
  city?: string;
  website?: string;
  logoUrl?: string;
  accountManagerId: string;
  contacts: ClientContact[];
  ndaStatus: NdaStatus;
  ndaExpiresAt?: string;
  amcActive: boolean;
  amcRenewalDate?: string;
  onboardedAt: string;
  tags: string[];
  notes?: string;
}
