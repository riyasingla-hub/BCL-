/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Employee, PayrollRecord, AttendanceRecord, SkillCategory, WorkerCategory } from './index';

export type JurisdictionGovt = 'CENTRAL' | 'STATE';

export type ResponsibleParty = 'CONTRACTOR_BCL' | 'PRINCIPAL_EMPLOYER' | 'JOINT_SHARED';

export type LegalVerificationStatus = 
  | 'VERIFIED_ENFORCEABLE' 
  | 'TRANSITIONAL_HYBRID' 
  | 'HISTORICAL_LEGACY' 
  | 'PENDING_LEGAL_REVIEW';

export type AuditItemStatus = 
  | 'GENERATED_COMPLIANT' 
  | 'MISSING_DATA_GAP' 
  | 'PENDING_REVIEW' 
  | 'PENDING_APPROVAL' 
  | 'NOT_APPLICABLE' 
  | 'CLIENT_SPECIFIC';

export interface EstablishmentDeployment {
  id: string;
  clientName: string;
  siteName: string;
  address: string;
  district: string;
  state: string;
  appropriateGovt: JurisdictionGovt;
  establishmentType: 'SECURITY_SERVICES' | 'FACILITY_MANAGEMENT' | 'MANUFACTURING' | 'LOGISTICS_WAREHOUSE' | 'HEALTHCARE' | 'CORPORATE_OFFICE';
  natureOfWork: string;
  
  // Principal Employer Master Details
  principalEmployerName: string;
  principalEmployerAddress: string;
  peRegistrationNumber: string;
  peRegistrationDate: string;
  peMaxContractLabourPermitted: number;

  // Contractor (BCL Secure Premises Pvt. Ltd.) Master Details
  contractorName: string;
  contractorAddress: string;
  contractorLicenceNumber: string;
  contractorLicenceIssueDate: string;
  contractorLicenceExpiryDate: string;
  contractorMaxLabourSanctioned: number;
  actualManpowerDeployed: number;
  contractWorkOrderNo: string;
  contractStartDate: string;
  contractEndDate: string;
  
  // Statutory applicability thresholds
  clraThresholdApplicable: number; // e.g. 20 (Central/Delhi) or 50 (Haryana amendment / OSH Code)
  isThresholdMet: boolean;
  labourCodesActive: boolean; // Four Labour Codes effective 21 Nov 2025
}

export interface PrescribedFormDefinition {
  formId: string;
  formNumber: string; // e.g. "Form XVI", "Form 8", "Form XXV", "Form A"
  title: string;
  governingActOrCode: string; // e.g. "Contract Labour (R&A) Haryana Rules, 1975"
  ruleReference: string; // e.g. "Rule 78(1)(a)(i)"
  state: string; // "Haryana", "Delhi", "Maharashtra", "Karnataka", "Uttar Pradesh", "Central"
  responsibleParty: ResponsibleParty;
  category: 
    | 'EMPLOYMENT_WORKFORCE' 
    | 'ATTENDANCE_WORKING_HOURS' 
    | 'WAGES_PAYROLL' 
    | 'SOCIAL_SECURITY' 
    | 'SAFETY_ACCIDENT' 
    | 'ESTABLISHMENT_CONTRACTOR' 
    | 'STATUTORY_RETURNS';
  frequency: 'MONTHLY' | 'HALF_YEARLY' | 'ANNUAL' | 'EVENT_BASED' | 'PERPETUAL';
  retentionPeriodYears: number; // typically 3 to 5 years
  prescribedColumns: string[];
  verificationStatus: LegalVerificationStatus;
  legalGazetteRef: string;
  notes: string;
}

export interface PreGenReconciliationCheck {
  id: string;
  title: string;
  category: 'WORKFORCE' | 'ATTENDANCE' | 'WAGES' | 'STATUTORY' | 'BANK_DISBURSEMENT';
  description: string;
  expectedMetric: string;
  actualMetric: string;
  varianceValue: number;
  status: 'PASSED' | 'WARNING' | 'CRITICAL_DEFICIT';
  details: string;
  actionRequired?: string;
}

export interface ClraAuditChecklistItem {
  id: string;
  formId: string;
  formNumber: string;
  documentTitle: string;
  governingLaw: string;
  responsibleParty: ResponsibleParty;
  status: AuditItemStatus;
  recordsCount: number;
  lastGeneratedTime?: string;
  verifiedBy?: string;
  approvalStatus: 'DRAFT' | 'REVIEWED' | 'APPROVED';
  exceptionNotes?: string;
  isLegalMandate: boolean;
}

export interface StateRuleAdminEntry {
  ruleId: string;
  state: string;
  actTitle: string;
  ruleTitle: string;
  formNumber: string;
  gazetteCitation: string;
  gazetteDate: string;
  effectiveFrom: string;
  status: LegalVerificationStatus;
  transitionalCodeMapping?: string; // e.g. "Replaces Form XVI Muster Roll with OSHWC Code Form D"
  affectedSitesCount: number;
  reviewedBy: string;
  lastReviewDate: string;
}
