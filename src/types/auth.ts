/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { NavTab } from '../components/Navbar';

export type UserRole =
  | 'MASTER_ADMIN'
  | 'PAYROLL_OFFICER'
  | 'ATTENDANCE_OFFICER'
  | 'COMPLIANCE_OFFICER'
  | 'VIEWER';

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  allowedModules: NavTab[];
  assignedUnits: string[]; // ['ALL'] or specific unit codes
  isActive: boolean;
  createdAt: string;
  createdBy: string;
  lastLoginAt?: string;
}

export interface AuthSession {
  token: string;
  user: AppUser;
  authMode: 'ENV_ADMIN' | 'ACCOUNT';
}

export interface AuthStatusResponse {
  needsBootstrap: boolean;
  envAdminConfigured: boolean;
  defaultAdminEmail: string;
  userCount: number;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  MASTER_ADMIN: 'Master / Admin (Developer)',
  PAYROLL_OFFICER: 'Payroll Officer',
  ATTENDANCE_OFFICER: 'Attendance Punching Officer',
  COMPLIANCE_OFFICER: 'Compliance Officer',
  VIEWER: 'Read-Only Viewer',
};

export const ALL_NAV_MODULES: Array<{ id: NavTab; label: string; group: string }> = [
  { id: 'data-sources', label: 'Data Source Center', group: 'Data & Workforce' },
  { id: 'employees', label: 'Employee Master', group: 'Data & Workforce' },
  { id: 'attendance', label: 'Muster Roll & PR Verification', group: 'Attendance & Muster' },
  { id: 'attendance-ocr', label: 'Attendance OCR', group: 'Attendance & Muster' },
  { id: 'payroll', label: 'Payroll Processing & Pay Register', group: 'Payroll & Audit' },
  { id: 'payroll-audit', label: 'Audit Intelligence', group: 'Payroll & Audit' },
  { id: 'reconciliation', label: 'Statutory & ECR', group: 'Statutory & Registers' },
  { id: 'statutory-registers', label: 'CLRA & Statutory Registers', group: 'Statutory & Registers' },
  { id: 'challans', label: 'Challan Manager', group: 'Statutory & Registers' },
  { id: 'client-rates', label: 'Client Rates', group: 'MIS & Governance' },
  { id: 'dashboard', label: 'MIS Dashboard', group: 'MIS & Governance' },
  { id: 'observations', label: 'Compliance Issues', group: 'MIS & Governance' },
  { id: 'audit-logs', label: 'Audit Logs', group: 'MIS & Governance' },
  { id: 'admin-users', label: 'Admin & User Management', group: 'MIS & Governance' },
];

export const DEFAULT_MODULES_BY_ROLE: Record<UserRole, NavTab[]> = {
  MASTER_ADMIN: ALL_NAV_MODULES.map((m) => m.id),
  PAYROLL_OFFICER: [
    'payroll',
    'payroll-audit',
    'reconciliation',
    'employees',
    'challans',
    'audit-logs',
  ],
  ATTENDANCE_OFFICER: [
    'attendance',
    'attendance-ocr',
    'employees',
    'data-sources',
    'observations',
  ],
  COMPLIANCE_OFFICER: [
    'statutory-registers',
    'reconciliation',
    'challans',
    'observations',
    'dashboard',
    'audit-logs',
    'payroll-audit',
  ],
  VIEWER: ['dashboard', 'employees', 'statutory-registers'],
};
