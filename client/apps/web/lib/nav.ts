import {
  LayoutDashboard,
  FolderKanban,
  ClipboardCheck,
  FileText,
  FileSpreadsheet,
  type LucideIcon,
} from 'lucide-react';
import { hasAnyCapability, type Capability, type Role } from '@cyberops/types';

export type NavStatus = 'live' | 'soon';

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** User needs at least ONE of these capabilities to see the item. */
  requires: Capability | Capability[];
  status: NavStatus;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const NAV: NavGroup[] = [
  {
    title: 'Workspace',
    items: [
      {
        label: 'Dashboard',
        href: '/dashboard',
        icon: LayoutDashboard,
        requires: [
          'dashboard:executive',
          'dashboard:technical',
          'dashboard:finance',
          'dashboard:employee',
        ],
        status: 'live',
      },
      {
        label: 'Projects',
        href: '/projects',
        icon: FolderKanban,
        requires: 'projects:read',
        status: 'live',
      },
      // {
      //   label: 'Engagements',
      //   href: '/engagements',
      //   icon: Handshake,
      //   requires: 'engagement:read',
      //   status: 'live',
      // },
      // {
      //   label: 'Assessments',
      //   href: '/assessments',
      //   icon: ClipboardCheck,
      //   requires: 'assessment:read',
      //   status: 'live',
      // },
      // {
      //   label: 'Vulnerabilities',
      //   href: '/vulnerabilities',
      //   icon: Bug,
      //   requires: 'vulnerability:read',
      //   status: 'live',
      // },
      // {
      //   label: 'Stage 2',
      //   href: '/stage2',
      //   icon: RotateCcw,
      //   requires: 'stage2:read',
      //   status: 'live',
      // },
      {
        label: 'Reports',
        href: '/reports',
        icon: FileText,
        requires: 'report:read',
        status: 'live',
      },
      {
        label: 'Assessment Details',
        href: '/assessment-types',
        icon: ClipboardCheck,
        requires: 'report:read',
        status: 'live',
      },
      {
        label: 'CERT-In Metadata',
        href: '/metadata',
        icon: FileSpreadsheet,
        requires: 'metadata:read',
        status: 'live',
      },
    ],
  },
  // Coming soon:
  // {
  //   title: 'Operations',
  //   items: [
  //     {
  //       label: 'Billing',
  //       href: '/billing',
  //       icon: CreditCard,
  //       requires: 'billing:read',
  //       status: 'live',
  //     },
  //     {
  //       label: 'Employees',
  //       href: '/employees',
  //       icon: UserSquare2,
  //       requires: 'employee:read',
  //       status: 'live',
  //     },
  //   ],
  // },
  // {
  //   title: 'System',
  //   items: [
  //     {
  //       label: 'Audit Log',
  //       href: '/audit-log',
  //       icon: ScrollText,
  //       requires: 'audit_log:read',
  //       status: 'soon',
  //     },
  //     {
  //       label: 'Settings',
  //       href: '/settings',
  //       icon: Settings,
  //       requires: 'settings:read',
  //       status: 'soon',
  //     },
  //   ],
  // },
  // {
  //   title: 'Client Portal',
  //   items: [
  //     {
  //       label: 'Portal Home',
  //       href: '/portal',
  //       icon: Globe,
  //       requires: 'client_portal:access',
  //       status: 'soon',
  //     },
  //   ],
  // },
];

export function filterNavForRole(role: Role): NavGroup[] {
  return NAV.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      const caps = Array.isArray(item.requires) ? item.requires : [item.requires];
      return hasAnyCapability(role, caps);
    }),
  })).filter((group) => group.items.length > 0);
}

export function findNavItemByPath(pathname: string): NavItem | undefined {
  for (const group of NAV) {
    for (const item of group.items) {
      if (item.href === pathname || pathname.startsWith(item.href + '/')) {
        return item;
      }
    }
  }
  return undefined;
}
