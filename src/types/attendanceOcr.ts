/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type DocumentSourceType = 
  | 'DIGITAL_PDF' 
  | 'SCANNED_PDF' 
  | 'PRINTED_SHEET_IMAGE' 
  | 'HANDWRITTEN_REGISTER_PHOTO';

export type EmployeeMatchStatus = 
  | 'EXACT_CODE_UNIT_MATCH' 
  | 'EXACT_CODE_SITE_MATCH' 
  | 'UNIT_TRANSFER_DETECTED' 
  | 'UAN_MATCHED' 
  | 'FUZZY_NAME_SUGGESTION' 
  | 'UNMATCHED_MISSING_CODE' 
  | 'UNMATCHED_NOT_IN_MASTER';

export type NormalizedAttendanceCode =
  | 'P'
  | 'PP'
  | 'PPP'
  | 'A'
  | 'WO'
  | 'H'
  | 'CL'
  | 'SL'
  | 'PL'
  | 'EL'
  | 'OD'
  | 'HD'
  | 'NA'
  | 'UNCLEAR';

export type StandardizedDesignation = 'SSO' | 'ASO' | 'SO' | 'S/Sup' | 'LG' | 'SG' | string;

export interface AttendanceCellData {
  day: number;
  rawMark: string; // e.g. "P", "P/P", "WO", "A", "-", "", "HD", "CL"
  normalizedCode: NormalizedAttendanceCode;
  dutyValue?: number; // 1 for P, 2 for PP (double duty), 0.5 for HD, 0 for A/WO/blank/dash
  inTime?: string;
  outTime?: string;
  otHours?: number;
  confidence: number; // 0 - 100%
  isLowConfidence: boolean;
  isManuallyCorrected: boolean;
}

export interface DesignationSummaryEntry {
  designation: string;
  headcount: number;
  totalDuty: number;
}

export interface ExtractedAttendanceRow {
  rowId: string;
  pageNumber: number;
  srNo?: string;
  
  // Identifiers
  rawEmpCode: string;
  matchedEmpCode?: string;
  matchStatus: EmployeeMatchStatus;
  matchConfidence: number;
  rawUnitCode: string;
  matchedUnitCode?: string;
  
  // Person Details
  employeeName: string;
  fatherName?: string;
  designation: StandardizedDesignation;
  rawDesignation?: string;
  client: string;
  site: string;
  state: string;
  
  // Daily Attendance Map (1 to 31)
  dailyAttendance: Record<number, AttendanceCellData>;
  
  // Monthly Totals
  sourceTotalPresent: number;
  calculatedPresent: number; // Includes double duties (P/P = 2)
  doubleDutyCount?: number;
  totalWeeklyOffs: number;
  totalPaidHolidays: number;
  totalLossOfPay: number; // Includes A, X, dash (-), and blank cells in active month days
  totalOvertimeHours: number;
  
  // Validation Exceptions
  hasTotalMismatch: boolean;
  hasMissingCode: boolean;
  hasTransferFlag: boolean;
  validationIssues: string[];
  
  // Interactive Verification
  cropImageUrl?: string; // Visual crop for human-in-the-loop inspection
  isApprovedForPayroll: boolean;
}

export interface AttendanceOcrDocumentBatch {
  id: string;
  fileName: string;
  fileSize: number;
  documentType: DocumentSourceType;
  uploadedAt: string;
  reportingPeriod: string; // "Nov-26" / "November 2026"
  unitCode?: string;
  daysInMonth?: number;
  clientName: string;
  siteName: string;
  state: string;
  fieldOfficerName?: string;
  fieldOfficerMobile?: string;
  summaryNote?: string;
  sheetSummaryTotalDuty?: number;
  sheetDesignationSummary?: DesignationSummaryEntry[];
  sourcePreviewUrl?: string;
  totalPages: number;
  totalRowsDetected: number;
  matchedRowsCount: number;
  unmatchedRowsCount: number;
  lowConfidenceCellsCount: number;
  averageConfidence: number;
  extractedRows: ExtractedAttendanceRow[];
  processingStatus: 'PARSING' | 'REVIEW_REQUIRED' | 'VERIFIED' | 'COMMITTED_TO_PAYROLL';
  isVerifiedForPayroll?: boolean;
  verifiedBy?: string;
  verifiedAt?: string;
}

export interface OcrValidationSummary {
  totalExtractedWorkers: number;
  exactCodeUnitMatches: number;
  exactCodeSiteMatches: number;
  uanMatches: number;
  fuzzySuggestionsPendingConfirmation: number;
  unmatchedMissingCodes: number;
  totalMusterMismatches: number;
  totalLowConfidenceMarks: number;
  readyForPayrollTransfer: boolean;
}

export interface OcrPayrollBatchMeta {
  batchId: string;
  fileName: string;
  clientName: string;
  unitCode?: string;
  siteName: string;
  state: string;
  reportingPeriod: string;
  totalPayableDays: number;
  empCodes: string[];
  verifiedBy: string;
  verifiedAt: string;
}
