/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type AuditSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export type ObservationClassification =
  | 'CONFIRMED_ARITHMETIC_ERROR'
  | 'POTENTIAL_STATUTORY_NON_COMPLIANCE'
  | 'MISSING_EVIDENCE'
  | 'POLICY_PROCESS_WEAKNESS'
  | 'LEGAL_INTERPRETATION_REQUIRED';

export type ObservationCategory =
  | 'MINIMUM_WAGE'
  | 'PF_UAN'
  | 'ESIC'
  | 'PROFESSIONAL_TAX'
  | 'LWF'
  | 'OVERTIME'
  | 'DEDUCTIONS'
  | 'BENEFITS'
  | 'MATHEMATICAL_INTEGRITY'
  | 'BANKING_KYC';

export type AuditClosureStatus = 'OPEN' | 'UNDER_REVIEW' | 'CORRECTED' | 'APPROVED_EXCEPTION' | 'RESOLVED';

export interface AuditObservation {
  id: string; // e.g. "OBS-2026-09-MW-001"
  category: ObservationCategory;
  severity: AuditSeverity;
  classification: ObservationClassification;
  empCode?: string;
  empName?: string;
  unitCode?: string;
  unitName?: string;
  client?: string;
  state: string;
  payrollPeriod: string; // e.g. "September 2026"
  title: string;
  description: string;
  observedValue: string | number;
  expectedValue: string | number;
  varianceValue: number;
  amountAtRisk: number; // Potential financial exposure (INR)
  affectedEmployeesCount: number;
  
  // Legal Reference & Penalty Intelligence
  legalAct: string;
  legalSection: string;
  officialGazetteRef: string;
  effectiveDate: string;
  potentialConsequence: string;
  penaltyExposureNote: string; // Separates arrears, shortfall, interest, or "Legal review required — penalty not quantified"
  isRepeatOffenceRisk: boolean;

  // Corrective Action & Accountability
  rootCause: string;
  immediateContainment: string;
  correctiveAction: string;
  preventiveControl: string;
  requiredEvidence: string;
  responsibleOwner: string;
  targetDueDate: string;
  status: AuditClosureStatus;
  confidenceScore: number; // 0 - 100%
  reviewerNotes?: string;
}

export interface UniversalPayrollFieldMapping {
  empCode: string;
  empName: string;
  uan: string;
  esicIpNumber: string;
  pan: string;
  unitCode: string;
  unitName: string;
  client: string;
  site: string;
  state: string;
  designation: string;
  skillCategory: string;
  doj: string;
  exitDate: string;
  payableDays: string;
  basicWage: string;
  vda: string;
  retainingAllowance: string;
  hra: string;
  uniformAllowance: string;
  specialAllowance: string;
  grossWages: string;
  overtimeHours: string;
  overtimeWages: string;
  pfWageBase: string;
  pfEmployee: string;
  pfEmployer: string;
  epsEmployer: string;
  edliContribution: string;
  esicWageBase: string;
  esicEmployee: string;
  esicEmployer: string;
  professionalTax: string;
  labourWelfareFund: string;
  salaryAdvance: string;
  finesDeduction: string;
  damageDeduction: string;
  foodRentUniformDeductions: string;
  facilitationCharges: string;
  totalDeductions: string;
  netPay: string;
  ctcCost: string;
  bankAccount: string;
  bankIfsc: string;
  wageHoldStatus: string;
}

export interface PayrollAuditFinancialSummary {
  totalRecordsAnalysed: number;
  totalHeadcount: number;
  totalGrossWages: number;
  totalDeductions: number;
  totalNetDisbursed: number;
  totalCtcCost: number;
  
  // Categorized Financial Exposures (Avoiding Double Counting)
  wageShortfallArrears: number; // Directly payable to workers
  statutoryContributionShortfall: number; // EPF / ESIC / PT / LWF liability
  unauthorisedDeductionsRecoverable: number; // Excess deductions requiring refund/adjustment
  potentialInterestDamages: number;
  unverifiedPenaltyExposure: number;
  totalEstimatedExposure: number;

  // Observations by Severity
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  
  // Top 5 Critical Issues for Management Deciders
  topCriticalIssues: string[];
  managementConclusion: 'READY_FOR_APPROVAL' | 'CORRECTION_REQUIRED_BEFORE_APPROVAL' | 'LEGAL_COMPLIANCE_REVIEW_REQUIRED' | 'INCOMPLETE_DATA_HALT';
  conclusionRationale: string;
}

export interface PayrollAuditReport {
  id: string;
  reportTitle: string;
  reportingPeriod: string;
  sourceFileName: string;
  uploadTimestamp: string;
  auditedBy: string;
  approvalStatus: 'DRAFT' | 'REVIEWED' | 'MANAGEMENT_APPROVED';
  financialSummary: PayrollAuditFinancialSummary;
  observations: AuditObservation[];
  categoryBreakdown: Record<ObservationCategory, { count: number; exposure: number; affectedEmployees: number }>;
  stateBreakdown: Record<string, { count: number; exposure: number }>;
  clientBreakdown: Record<string, { count: number; exposure: number }>;
}
