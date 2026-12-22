export type DataSourceType = 'EXCEL_UPLOAD' | 'ERP_DIRECT' | 'ONLINE_SERVER';

export type EmploymentStatus = 'ACTIVE' | 'RESIGNED' | 'TERMINATED' | 'ON_HOLD';

export type SkillCategory = 'UNSKILLED' | 'SEMI_SKILLED' | 'SKILLED' | 'HIGHLY_SKILLED';

export type WorkerCategory = 'SECURITY_GUARD' | 'HEAD_GUARD' | 'ARMED_GUARD' | 'LADY_GUARD' | 'HOUSEKEEPING' | 'SUPERVISOR' | 'FACILITY_MANAGER' | 'FIELD_OFFICER';

export interface Employee {
  id: string;
  empCode: string;
  name: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  joiningDate: string;
  exitDate?: string;
  status: EmploymentStatus;
  designation: string;
  workerCategory: WorkerCategory;
  skillCategory: SkillCategory;
  state: string;
  branch: string;
  client: string;
  site: string;
  department: string;
  costCenter: string;
  
  // KYC & Statutory Identifiers
  panNumber: string;
  panVerified: boolean;
  aadhaarMasked: string; // e.g. "XXXX-XXXX-1234"
  aadhaarVerified: boolean;
  uan: string; // 12-digit UAN
  uanVerified: boolean;
  esicIpNumber: string; // 10-digit IP number
  esicEligible: boolean;
  bankAccount: string;
  bankIfsc: string;
  bankName: string;
  
  // Salary Structure (Monthly Rates)
  basicRate: number;
  vdaRate: number; // Variable Dearness Allowance
  retainingAllowance: number; // Code on Wages Retaining Allowance
  hraRate: number;
  uniformAllowance: number;
  conveyanceAllowance: number;
  specialAllowance: number;
  grossSalaryRate: number;
  
  // Data Lineage
  dataSource: DataSourceType;
  sourceBatchId: string;
  lastUpdated: string;
}

export interface AttendanceRecord {
  id: string;
  empCode: string;
  monthYear: string; // "2026-05"
  totalDays: number;
  presentDays: number;
  weeklyOffs: number;
  paidHolidays: number;
  paidLeaveDays: number;
  lossOfPayDays: number; // LOP
  payableDays: number;
  overtimeHours: number;
  shiftMismatchCount: number;
  missingPunches: number;
  dataSource: DataSourceType;
}

export interface PayrollRecord {
  id: string;
  empCode: string;
  empName: string;
  monthYear: string;
  designation: string;
  state: string;
  client: string;
  site: string;
  payableDays: number;
  totalMonthDays: number;
  overtimeHours: number;
  
  // Earned Wage Components
  earnedBasic: number;
  earnedVda: number;
  earnedRetainingAllowance: number; // Earned Retaining Allowance (Code on Wages)
  earnedHra: number;
  earnedUniform: number;
  earnedConveyance: number;
  earnedSpecial: number;
  earnedOvertimeWage: number;
  grossEarned: number;
  
  // Statutory Wage Bases (Code on Wages: Basic + DA + Retaining Allowance + 50% rule excess)
  statutoryWageBase: number; // Raw Base: Basic + VDA + Retaining (+ 50% excess if allowances > 50%)
  pfWageBase: number; // Capped at ₹25,000 statutory limit
  esicWageBase: number; // Subject to ₹21,000 limit
  isExcessAllowanceApplicable: boolean; // Triggered if allowances exceed 50%
  
  // Deductions - Employee Share
  epfEmployee: number; // 12%
  esicEmployee: number; // 0.75%
  professionalTax: number; // State-based PT slab
  labourWelfareFundEmp: number; // LWF employee share
  canteenDeductions: number;
  uniformDeductions: number;
  salaryAdvanceRecovery: number;
  totalDeductions: number;
  
  // Net Payable
  netPay: number;
  
  // Employer Statutory Contributions
  epfEmployerShare: number; // 3.67%
  epsEmployerShare: number; // 8.33% capped at 1250
  edliContribution: number; // 0.5%
  pfAdminCharges: number; // 0.5%
  esicEmployerShare: number; // 3.25%
  labourWelfareFundEmplr: number;
  totalCtcCost: number;
  
  // Compliance Flags
  isMinimumWageCompliant: boolean;
  minWageDeficit: number;
  payrollStatus: 'DRAFT' | 'MAKER_CHECKED' | 'APPROVED' | 'RELEASED';
  dataSource: DataSourceType;
}

export interface StatutoryRule {
  id: string;
  ruleCategory: 'MINIMUM_WAGE' | 'EPF' | 'ESIC' | 'PROFESSIONAL_TAX' | 'BONUS' | 'GRATUITY' | 'LWF';
  state: string;
  zone?: string;
  skillCategory?: SkillCategory;
  effectiveFrom: string;
  effectiveTo?: string;
  notificationRef: string;
  minBasicPerDay: number;
  minVdaPerDay: number;
  totalMinWagePerDay: number;
  totalMinWageMonthly: number;
  verificationStatus: 'OFFICIALLY_NOTIFIED' | 'LEGAL_VERIFICATION_REQUIRED';
  lastVerifiedDate: string;
}

export interface EcrRecord {
  id: string;
  uan: string;
  memberId: string;
  memberName: string;
  grossWages: number;
  epfWages: number;
  epsWages: number;
  edliWages: number;
  eeShareRemitted: number;
  epsRemitted: number;
  erShareRemitted: number;
  ncpDays: number; // Non-contributing period
  refundOfAdvances: number;
  monthYear: string;
}

export interface EsicContributionRecord {
  id: string;
  ipNumber: string;
  ipName: string;
  totalDays: number;
  totalWages: number;
  employeeContribution: number;
  employerContribution: number;
  reasonForZeroWorkingDays?: string;
  monthYear: string;
}

export interface ChallanRecord {
  id: string;
  challanNumber: string;
  trrnNumber?: string; // For PF
  statutoryType: 'EPF_ECR' | 'ESIC' | 'PROFESSIONAL_TAX' | 'LWF';
  monthYear: string;
  establishmentId: string;
  establishmentName: string;
  branch: string;
  dueDate: string;
  paymentDate?: string;
  challanAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  paymentReference?: string;
  paymentStatus: 'PAID' | 'PENDING' | 'OVERDUE' | 'DISCREPANCY';
  reconciledWithPayroll: boolean;
  varianceAmount: number;
  responsibleOwner: string;
  evidenceDocumentName?: string;
}

export interface ClientRateCard {
  id: string;
  clientName: string;
  siteName: string;
  state: string;
  roleCategory: WorkerCategory;
  approvedRatePerMonth: number;
  relieverChargePercentage: number;
  uniformKitAllowance: number;
  serviceChargePercentage: number;
  totalBillingRate: number;
  effectiveDate: string;
  actualDirectCost: number;
  marginAmount: number;
  marginPercentage: number;
  recoveryStatus: 'PROFITABLE' | 'UNDER_RECOVERY' | 'CRITICAL_LEAKAGE';
}

export interface ComplianceObservation {
  id: string;
  category: 'UAN_EPF' | 'ESIC' | 'MINIMUM_WAGE' | 'ATTENDANCE_PUNCH' | 'CHALLAN' | 'KYC_BANK';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  empCode?: string;
  empName?: string;
  branch: string;
  client: string;
  monthYear: string;
  title: string;
  description: string;
  financialImpact: number;
  complianceRisk: string;
  recommendedAction: string;
  assignedTeam: 'PF/UAN' | 'ESIC' | 'Payroll' | 'Compliance' | 'Operations';
  targetDate: string; // 7-day cleanup SLA
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'VERIFIED';
  createdDate: string;
  closureNotes?: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  user: string;
  action: string;
  module: 'DATA_SOURCE' | 'PAYROLL' | 'EMPLOYEE' | 'COMPLIANCE' | 'CHALLAN' | 'RULES';
  details: string;
  ipAddress: string;
  status: 'SUCCESS' | 'WARNING' | 'REJECTED';
}

export interface ERPConnectionConfig {
  id: string;
  erpName: string; // e.g. "Darwinbox HR", "SAP S/4HANA", "greytHR", "ZingHR", "Custom REST API"
  connectionMethod: 'REST_API' | 'SOAP_API' | 'SFTP_SCHEDULED' | 'DATABASE_DIRECT';
  endpointUrl: string;
  authType: 'BEARER_TOKEN' | 'API_KEY' | 'OAUTH2' | 'BASIC_AUTH';
  apiKey?: string;
  readOnlyDefault: boolean;
  status: 'CONNECTED' | 'DISCONNECTED' | 'CONFIGURATION_REQUIRED' | 'TESTING';
  lastSyncTime?: string;
  nextScheduledSync?: string;
  recordsReceived: number;
  recordsUpdated: number;
  recordsRejected: number;
  syncFrequency: 'MANUAL' | 'DAILY' | 'HOURLY' | 'WEEKLY';
  syncCategories: {
    employeeMaster: boolean;
    attendance: boolean;
    salaryRevisions: boolean;
    statutoryData: boolean;
  };
}

export interface OnlineServerConfig {
  id: string;
  serverName: string;
  serverType: 'POSTGRESQL' | 'MYSQL' | 'SQL_SERVER' | 'SFTP_REPO' | 'SECURE_API';
  host: string;
  port: number;
  databaseName: string;
  username: string;
  sslEncrypted: boolean;
  readOnlyRole: boolean;
  status: 'CONNECTED' | 'DISCONNECTED' | 'PENDING';
  lastSyncTime?: string;
  syncedTables: string[];
}

export interface ImportBatch {
  id: string;
  sourceType: DataSourceType;
  sourceName: string;
  fileName?: string;
  importedAt: string;
  reportingPeriod: string;
  totalRows: number;
  successRows: number;
  errorRows: number;
  warningRows: number;
  status: 'COMPLETED' | 'DRY_RUN_PASSED' | 'FAILED' | 'ROLLED_BACK';
}
