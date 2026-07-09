import {
  Briefcase,
  Handshake,
  ShieldAlert,
  Wrench,
  ShieldCheck,
  Shield,
  ShieldHalf,
  GraduationCap,
  Wallet,
  BadgeCheck,
  Globe,
  type LucideIcon,
} from 'lucide-react';
import type { Role } from '@cyberops/types';

type Tier = 'senior' | 'auditor' | 'support' | 'client';

interface RoleMeta {
  icon: LucideIcon;
  tier: Tier;
}

export const ROLE_META: Record<Role, RoleMeta> = {
  business_head: { icon: Briefcase, tier: 'senior' },
  account_manager: { icon: Handshake, tier: 'senior' },
  technical_head: { icon: ShieldAlert, tier: 'senior' },
  technical_lead: { icon: Wrench, tier: 'senior' },
  l3: { icon: ShieldCheck, tier: 'auditor' },
  l2: { icon: Shield, tier: 'auditor' },
  l1: { icon: ShieldHalf, tier: 'auditor' },
  intern: { icon: GraduationCap, tier: 'auditor' },
  finance: { icon: Wallet, tier: 'support' },
  qa: { icon: BadgeCheck, tier: 'support' },
  client: { icon: Globe, tier: 'client' },
};

export const TIER_CLASSES: Record<
  Tier,
  { badge: string; ring: string; text: string; chevronHover: string }
> = {
  senior: {
    badge: 'bg-neon-cyan/15 text-neon-cyan ring-neon-cyan/30',
    ring: 'hover:ring-neon-cyan/60',
    text: 'text-neon-cyan',
    chevronHover: 'group-hover:text-neon-cyan',
  },
  auditor: {
    badge: 'bg-neon-violet/15 text-neon-violet ring-neon-violet/30',
    ring: 'hover:ring-neon-violet/60',
    text: 'text-neon-violet',
    chevronHover: 'group-hover:text-neon-violet',
  },
  support: {
    badge: 'bg-neon-amber/15 text-neon-amber ring-neon-amber/30',
    ring: 'hover:ring-neon-amber/60',
    text: 'text-neon-amber',
    chevronHover: 'group-hover:text-neon-amber',
  },
  client: {
    badge: 'bg-neon-pink/15 text-neon-pink ring-neon-pink/30',
    ring: 'hover:ring-neon-pink/60',
    text: 'text-neon-pink',
    chevronHover: 'group-hover:text-neon-pink',
  },
};
