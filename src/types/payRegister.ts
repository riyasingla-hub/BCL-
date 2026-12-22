/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const PAY_REGISTER_COLUMNS = [
  'UNITCODE',
  'DesiCode',
  'UNITNAME',
  'StateName',
  'BranchName',
  'Location',
  'DeptName',
  'EMPCODE',
  'ClientEmpCode',
  'EMPNAME',
  'FatherName',
  'EmpDOB',
  'EMPDOJ',
  'Gender',
  'DESINAME',
  'MonthDays',
  'SALDAY',
  'WOff',
  'Holiday',
  'EL',
  'CL',
  'Total Payable Days',
  'OTDays',
  'OTHrs',
  'Basic+DA',
  'HRA',
  'DA',
  'Wash All',
  'OTHER ALL',
  'SPL ALL',
  'CONV. ALL',
  'NATIONAL HOLIDAY',
  'SUPERVISORY/SKILL AL',
  'LEAVE ALL',
  'ADV. BONUS',
  'NIGHT/HARDSHIP ALL',
  'REL.CHARGE',
  'GRADUITY',
  'MED. ALL',
  'MPP',
  'GROSS',
  'OTDayRate',
  'OTHrsRate',
  'Basic+DA1',
  'HRA1',
  'DA1',
  'Wash All1',
  'OTHER ALL1',
  'SPL ALL1',
  'CONV. ALL1',
  'NATIONAL HOLIDAY1',
  'SUPERVISORY/SKILL AL1',
  'LEAVE ALL1',
  'ADV. BONUS1',
  'NIGHT/HARDSHIP ALL1',
  'REL.CHARGE1',
  'GRADUITY1',
  'MED. ALL1',
  'MPP1',
  'El Encash',
  'Gross1',
  'PF Wages',
  'ESI Wages',
  'PF',
  'ESI',
  'LWF',
  'Ptax',
  'IncomeTaxDed',
  'Adv',
  'Facilitation Charge',
  'SleepDed',
  'MedDed',
  'InsDed',
  'RecvDed',
  'FoodDed',
  'Onboarding Charge',
  'RentDed',
  'FineDed',
  'PVDed',
  'Ded. EDLI Charges',
  'OthDed',
  'MiscDed',
  'SecDep',
  'EEB Ded',
  'StaffWelFareAmt',
  'SupportCostAmt',
  'TotDed',
  'GrossEarnAfterDed',
  'Incentive/Pending',
  'Net Pay',
  'KOTDayAmt',
  'KOTHrsAmt',
  'TotOT',
  'KOTEsi',
  'OTPay',
  'PAYMODE',
  'BankIFSCCode',
  'CARDACCNO',
  'BANKNAME',
  'PANNo',
  'AadharCardNo',
  'UANNUMBER',
  'PFNO',
  'ESINO',
  'SalMonth',
  'SalaryStatus',
  'Remarks',
  'MobileNo',
  'BonusProcess',
  'Lot No',
] as const;

export type PayRegisterColumn = (typeof PAY_REGISTER_COLUMNS)[number];

export const BANK_TRANSFER_COLUMNS = [
  'SrNo',
  'Emp.Code',
  'Beneficiary Name',
  'Beneficiary  A/c No.',
  'IFSCCode',
  'Transaction Amount',
  'DepositMode',
  'bankname',
  'UnitCode',
  'desicode',
  'Month Name',
  'Client Name',
  'Location',
  'Tran_Type',
  'StateName',
  'Remarks',
  'Payment status',
  'LotNo',
] as const;

export const PR_COLUMN_GROUPS: Array<{
  id: string;
  label: string;
  columns: readonly PayRegisterColumn[];
}> = [
  {
    id: 'employee',
    label: 'Unit & Employee',
    columns: [
      'UNITCODE',
      'DesiCode',
      'UNITNAME',
      'StateName',
      'BranchName',
      'Location',
      'DeptName',
      'EMPCODE',
      'ClientEmpCode',
      'EMPNAME',
      'FatherName',
      'EmpDOB',
      'EMPDOJ',
      'Gender',
      'DESINAME',
    ],
  },
  {
    id: 'attendance',
    label: 'Days & OT',
    columns: [
      'MonthDays',
      'SALDAY',
      'WOff',
      'Holiday',
      'EL',
      'CL',
      'Total Payable Days',
      'OTDays',
      'OTHrs',
    ],
  },
  {
    id: 'rates',
    label: 'Fixed Wage Structure',
    columns: [
      'Basic+DA',
      'HRA',
      'DA',
      'Wash All',
      'OTHER ALL',
      'SPL ALL',
      'CONV. ALL',
      'NATIONAL HOLIDAY',
      'SUPERVISORY/SKILL AL',
      'LEAVE ALL',
      'ADV. BONUS',
      'NIGHT/HARDSHIP ALL',
      'REL.CHARGE',
      'GRADUITY',
      'MED. ALL',
      'MPP',
      'GROSS',
      'OTDayRate',
      'OTHrsRate',
    ],
  },
  {
    id: 'earned',
    label: 'Earned Wages',
    columns: [
      'Basic+DA1',
      'HRA1',
      'DA1',
      'Wash All1',
      'OTHER ALL1',
      'SPL ALL1',
      'CONV. ALL1',
      'NATIONAL HOLIDAY1',
      'SUPERVISORY/SKILL AL1',
      'LEAVE ALL1',
      'ADV. BONUS1',
      'NIGHT/HARDSHIP ALL1',
      'REL.CHARGE1',
      'GRADUITY1',
      'MED. ALL1',
      'MPP1',
      'El Encash',
      'Gross1',
      'PF Wages',
      'ESI Wages',
    ],
  },
  {
    id: 'deductions',
    label: 'All Deductions',
    columns: [
      'PF',
      'ESI',
      'LWF',
      'Ptax',
      'IncomeTaxDed',
      'Adv',
      'Facilitation Charge',
      'SleepDed',
      'MedDed',
      'InsDed',
      'RecvDed',
      'FoodDed',
      'Onboarding Charge',
      'RentDed',
      'FineDed',
      'PVDed',
      'Ded. EDLI Charges',
      'OthDed',
      'MiscDed',
      'SecDep',
      'EEB Ded',
      'StaffWelFareAmt',
      'SupportCostAmt',
      'TotDed',
    ],
  },
  {
    id: 'net-ot',
    label: 'Net Pay & OT',
    columns: [
      'GrossEarnAfterDed',
      'Incentive/Pending',
      'Net Pay',
      'KOTDayAmt',
      'KOTHrsAmt',
      'TotOT',
      'KOTEsi',
      'OTPay',
    ],
  },
  {
    id: 'bank-kyc',
    label: 'Bank, Statutory IDs & Lot',
    columns: [
      'PAYMODE',
      'BankIFSCCode',
      'CARDACCNO',
      'BANKNAME',
      'PANNo',
      'AadharCardNo',
      'UANNUMBER',
      'PFNO',
      'ESINO',
      'SalMonth',
      'SalaryStatus',
      'Remarks',
      'MobileNo',
      'BonusProcess',
      'Lot No',
    ],
  },
];

export const PR_NUMERIC_COLUMNS = new Set<string>([
  'MonthDays',
  'SALDAY',
  'WOff',
  'Holiday',
  'EL',
  'CL',
  'Total Payable Days',
  'OTDays',
  'OTHrs',
  'Basic+DA',
  'HRA',
  'DA',
  'Wash All',
  'OTHER ALL',
  'SPL ALL',
  'CONV. ALL',
  'NATIONAL HOLIDAY',
  'SUPERVISORY/SKILL AL',
  'LEAVE ALL',
  'ADV. BONUS',
  'NIGHT/HARDSHIP ALL',
  'REL.CHARGE',
  'GRADUITY',
  'MED. ALL',
  'MPP',
  'GROSS',
  'OTDayRate',
  'OTHrsRate',
  'Basic+DA1',
  'HRA1',
  'DA1',
  'Wash All1',
  'OTHER ALL1',
  'SPL ALL1',
  'CONV. ALL1',
  'NATIONAL HOLIDAY1',
  'SUPERVISORY/SKILL AL1',
  'LEAVE ALL1',
  'ADV. BONUS1',
  'NIGHT/HARDSHIP ALL1',
  'REL.CHARGE1',
  'GRADUITY1',
  'MED. ALL1',
  'MPP1',
  'El Encash',
  'Gross1',
  'PF Wages',
  'ESI Wages',
  'PF',
  'ESI',
  'LWF',
  'Ptax',
  'IncomeTaxDed',
  'Adv',
  'Facilitation Charge',
  'SleepDed',
  'MedDed',
  'InsDed',
  'RecvDed',
  'FoodDed',
  'Onboarding Charge',
  'RentDed',
  'FineDed',
  'PVDed',
  'Ded. EDLI Charges',
  'OthDed',
  'MiscDed',
  'SecDep',
  'EEB Ded',
  'StaffWelFareAmt',
  'SupportCostAmt',
  'TotDed',
  'GrossEarnAfterDed',
  'Incentive/Pending',
  'Net Pay',
  'KOTDayAmt',
  'KOTHrsAmt',
  'TotOT',
  'KOTEsi',
  'OTPay',
]);

export interface PayRegisterRow {
  rowId: string;
  fields: Record<PayRegisterColumn, string>;
}

export type PayRegisterBatchStatus =
  | 'DRAFT_PAYROLL'
  | 'SENT_TO_ATTENDANCE_VERIFICATION'
  | 'RETURNED_FOR_CORRECTION'
  | 'ATTENDANCE_VERIFIED'
  | 'FINAL_PROCESSED';

export interface UnitVerificationState {
  unitCode: string;
  unitName: string;
  employeeCount: number;
  payrollVerified: boolean;
  payrollVerifiedBy?: string;
  payrollVerifiedAt?: string;
  attendanceVerified: boolean;
  attendanceVerifiedBy?: string;
  attendanceVerifiedAt?: string;
  attendanceNote?: string;
}

export interface WorkflowHistoryEntry {
  id: string;
  action: string;
  actorName: string;
  actorEmail: string;
  actorRole: string;
  timestamp: string;
  note?: string;
}

export interface PayRegisterBatch {
  id: string;
  title: string;
  salMonth: string;
  sourceFileName: string;
  createdAt: string;
  createdBy: string;
  status: PayRegisterBatchStatus;
  rows: PayRegisterRow[];
  unitVerifications: Record<string, UnitVerificationState>;
  sentToAttendanceAt?: string;
  sentToAttendanceBy?: string;
  attendanceVerifiedAt?: string;
  attendanceVerifiedBy?: string;
  attendanceRemarks?: string;
  finalProcessedAt?: string;
  finalProcessedBy?: string;
  history: WorkflowHistoryEntry[];
}

export interface ReferenceUnitSummary {
  unitCode: string;
  unitName: string;
  stateName: string;
  salMonth: string;
  employeeCount: number;
  totalNetPay: number;
}
