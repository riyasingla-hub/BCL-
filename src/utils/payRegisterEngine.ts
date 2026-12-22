/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  PAY_REGISTER_COLUMNS,
  BANK_TRANSFER_COLUMNS,
  PayRegisterColumn,
  PayRegisterRow,
  PayRegisterBatch,
  UnitVerificationState,
} from '../types/payRegister';
import { Employee, AttendanceRecord, PayrollRecord } from '../types';

export function num(value: string | number | undefined): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  const cleaned = String(value ?? '').replace(/,/g, '').trim();
  if (!cleaned) return 0;
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function fmtNum(value: number): string {
  const rounded = Math.round((value + Number.EPSILON) * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}

export function createEmptyPrFields(): Record<PayRegisterColumn, string> {
  const fields = {} as Record<PayRegisterColumn, string>;
  PAY_REGISTER_COLUMNS.forEach((col) => {
    fields[col] = '';
  });
  return fields;
}

/**
 * RFC-4180 compliant CSV parser for browser-side uploads.
 */
export function parseCsvMatrix(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        currentRow.push(currentField);
        currentField = '';
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentField);
        if (currentRow.some((c) => c.trim() !== '')) rows.push(currentRow);
        currentRow = [];
        currentField = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentField);
        if (currentRow.some((c) => c.trim() !== '')) rows.push(currentRow);
        currentRow = [];
        currentField = '';
      } else {
        currentField += ch;
      }
    }
  }

  currentRow.push(currentField);
  if (currentRow.some((c) => c.trim() !== '')) rows.push(currentRow);
  return rows;
}

export function buildPrRowsFromCsvText(
  csvText: string,
  maxRows = 500
): PayRegisterRow[] {
  const matrix = parseCsvMatrix(csvText);
  if (matrix.length < 2) return [];
  const rawHeaders = matrix[0].map((h) => h.trim());

  const headerIndexMap = new Map<string, number>();
  rawHeaders.forEach((h, idx) => {
    headerIndexMap.set(h.toLowerCase(), idx);
  });

  const rows: PayRegisterRow[] = [];
  const limit = Math.min(matrix.length, maxRows + 1);
  for (let r = 1; r < limit; r++) {
    const line = matrix[r];
    const fields = createEmptyPrFields();
    PAY_REGISTER_COLUMNS.forEach((col) => {
      const idx = headerIndexMap.get(col.toLowerCase());
      if (idx !== undefined && idx < line.length) {
        fields[col] = (line[idx] ?? '').trim();
      }
    });
    if (!fields.EMPCODE && !fields.EMPNAME && !fields.UNITCODE) continue;
    rows.push({
      rowId: `PR-${Date.now()}-${r}`,
      fields,
    });
  }
  return rows;
}

export function buildUnitVerifications(
  rows: PayRegisterRow[],
  existing?: Record<string, UnitVerificationState>
): Record<string, UnitVerificationState> {
  const map: Record<string, UnitVerificationState> = {};
  rows.forEach((row) => {
    const unitCode = (row.fields.UNITCODE || 'DEFAULT').trim();
    const unitName = (row.fields.UNITNAME || 'Unnamed Unit').trim();
    if (!map[unitCode]) {
      const prev = existing?.[unitCode];
      map[unitCode] = {
        unitCode,
        unitName,
        employeeCount: 0,
        payrollVerified: prev?.payrollVerified ?? false,
        payrollVerifiedBy: prev?.payrollVerifiedBy,
        payrollVerifiedAt: prev?.payrollVerifiedAt,
        attendanceVerified: prev?.attendanceVerified ?? false,
        attendanceVerifiedBy: prev?.attendanceVerifiedBy,
        attendanceVerifiedAt: prev?.attendanceVerifiedAt,
        attendanceNote: prev?.attendanceNote,
      };
    }
    map[unitCode].employeeCount += 1;
  });
  return map;
}

/**
 * Recomputes dependent Pay Register totals after a Payroll Officer edits a component.
 */
export function recalculatePrRow(row: PayRegisterRow): PayRegisterRow {
  const f = { ...row.fields };

  const totalPayable =
    num(f.SALDAY) + num(f.WOff) + num(f.Holiday) + num(f.EL) + num(f.CL);
  if (totalPayable > 0 || f.SALDAY !== '') {
    f['Total Payable Days'] = fmtNum(totalPayable);
  }

  const fixedGross =
    num(f['Basic+DA']) +
    num(f.HRA) +
    num(f.DA) +
    num(f['Wash All']) +
    num(f['OTHER ALL']) +
    num(f['SPL ALL']) +
    num(f['CONV. ALL']) +
    num(f['NATIONAL HOLIDAY']) +
    num(f['SUPERVISORY/SKILL AL']) +
    num(f['LEAVE ALL']) +
    num(f['ADV. BONUS']) +
    num(f['NIGHT/HARDSHIP ALL']) +
    num(f['REL.CHARGE']) +
    num(f.GRADUITY) +
    num(f['MED. ALL']) +
    num(f.MPP);
  f.GROSS = fmtNum(fixedGross);

  const earnedGross =
    num(f['Basic+DA1']) +
    num(f.HRA1) +
    num(f.DA1) +
    num(f['Wash All1']) +
    num(f['OTHER ALL1']) +
    num(f['SPL ALL1']) +
    num(f['CONV. ALL1']) +
    num(f['NATIONAL HOLIDAY1']) +
    num(f['SUPERVISORY/SKILL AL1']) +
    num(f['LEAVE ALL1']) +
    num(f['ADV. BONUS1']) +
    num(f['NIGHT/HARDSHIP ALL1']) +
    num(f['REL.CHARGE1']) +
    num(f.GRADUITY1) +
    num(f['MED. ALL1']) +
    num(f.MPP1) +
    num(f['El Encash']);
  f.Gross1 = fmtNum(earnedGross);

  const totalDed =
    num(f.PF) +
    num(f.ESI) +
    num(f.LWF) +
    num(f.Ptax) +
    num(f.IncomeTaxDed) +
    num(f.Adv) +
    num(f['Facilitation Charge']) +
    num(f.SleepDed) +
    num(f.MedDed) +
    num(f.InsDed) +
    num(f.RecvDed) +
    num(f.FoodDed) +
    num(f['Onboarding Charge']) +
    num(f.RentDed) +
    num(f.FineDed) +
    num(f.PVDed) +
    num(f['Ded. EDLI Charges']) +
    num(f.OthDed) +
    num(f.MiscDed) +
    num(f.SecDep) +
    num(f['EEB Ded']) +
    num(f.StaffWelFareAmt) +
    num(f.SupportCostAmt);
  f.TotDed = fmtNum(totalDed);

  const grossAfterDed = Math.max(0, earnedGross - totalDed);
  f.GrossEarnAfterDed = fmtNum(grossAfterDed);

  const netPay = grossAfterDed + num(f['Incentive/Pending']);
  f['Net Pay'] = fmtNum(netPay);

  const totOt = num(f.KOTDayAmt) + num(f.KOTHrsAmt);
  f.TotOT = fmtNum(totOt);
  f.OTPay = fmtNum(Math.max(0, totOt - num(f.KOTEsi)));

  return { ...row, fields: f };
}

/**
 * Generates exact 110-column Pay Register rows from verified OCR/Muster payroll records.
 */
export function buildPrRowsFromPayrollRecords(
  payrollRecords: PayrollRecord[],
  employees: Employee[],
  attendances: AttendanceRecord[],
  salMonth: string,
  unitOverride?: { unitCode?: string; clientName?: string }
): PayRegisterRow[] {
  return payrollRecords.map((rec, idx) => {
    const emp = employees.find((e) => e.empCode === rec.empCode);
    const att = attendances.find((a) => a.empCode === rec.empCode);
    const f = createEmptyPrFields();

    const unitCode =
      (unitOverride?.unitCode && unitOverride.unitCode !== 'SITE-UNIT'
        ? unitOverride.unitCode
        : emp?.costCenter) || `UNIT-${idx + 1}`;
    const basicPlusDaFixed = (emp?.basicRate || rec.earnedBasic) + (emp?.vdaRate || rec.earnedVda);
    const earnedBasicPlusDa = rec.earnedBasic + rec.earnedVda;
    const totalDays = rec.totalMonthDays || att?.totalDays || 30;
    const salDay = att?.presentDays ?? rec.payableDays;
    const wOff = att?.weeklyOffs ?? 0;
    const holiday = att?.paidHolidays ?? 0;
    const el = att?.paidLeaveDays ?? 0;

    f.UNITCODE = unitCode;
    f.DesiCode = emp?.workerCategory === 'SUPERVISOR' ? '25' : '19';
    f.UNITNAME = unitOverride?.clientName || rec.client || emp?.client || 'BCL Client Site';
    f.StateName = (rec.state || emp?.state || 'UTTAR PRADESH').toUpperCase();
    f.BranchName = emp?.branch || rec.state || 'HEAD OFFICE';
    f.Location = rec.site || emp?.site || 'SITE';
    f.DeptName = emp?.department || 'SECURITY SERVICES';
    f.EMPCODE = rec.empCode;
    f.ClientEmpCode = '';
    f.EMPNAME = rec.empName;
    f.FatherName = '';
    f.EmpDOB = '';
    f.EMPDOJ = emp?.joiningDate || '';
    f.Gender = emp?.gender === 'FEMALE' ? 'Female' : 'Male';
    f.DESINAME = rec.designation;

    f.MonthDays = fmtNum(totalDays);
    f.SALDAY = fmtNum(salDay);
    f.WOff = fmtNum(wOff);
    f.Holiday = fmtNum(holiday);
    f.EL = fmtNum(el);
    f.CL = '0';
    f['Total Payable Days'] = fmtNum(rec.payableDays);
    f.OTDays = '0';
    f.OTHrs = fmtNum(rec.overtimeHours || 0);

    // Fixed rates
    f['Basic+DA'] = fmtNum(basicPlusDaFixed);
    f.HRA = fmtNum(emp?.hraRate || rec.earnedHra);
    f.DA = '0';
    f['Wash All'] = fmtNum(emp?.uniformAllowance || rec.earnedUniform);
    f['OTHER ALL'] = fmtNum(emp?.conveyanceAllowance || rec.earnedConveyance);
    f['SPL ALL'] = fmtNum(emp?.specialAllowance || rec.earnedSpecial);
    f['CONV. ALL'] = '0';
    f['NATIONAL HOLIDAY'] = '0';
    f['SUPERVISORY/SKILL AL'] = fmtNum(emp?.retainingAllowance || rec.earnedRetainingAllowance || 0);
    f['LEAVE ALL'] = '0';
    f['ADV. BONUS'] = '0';
    f['NIGHT/HARDSHIP ALL'] = '0';
    f['REL.CHARGE'] = '0';
    f.GRADUITY = '0';
    f['MED. ALL'] = '0';
    f.MPP = '0';
    f.OTDayRate = '0';
    f.OTHrsRate = fmtNum(
      rec.overtimeHours > 0 ? Math.round((rec.earnedOvertimeWage / rec.overtimeHours) * 100) / 100 : 0
    );

    // Earned wages
    f['Basic+DA1'] = fmtNum(earnedBasicPlusDa);
    f.HRA1 = fmtNum(rec.earnedHra);
    f.DA1 = '0';
    f['Wash All1'] = fmtNum(rec.earnedUniform);
    f['OTHER ALL1'] = fmtNum(rec.earnedConveyance);
    f['SPL ALL1'] = fmtNum(rec.earnedSpecial);
    f['CONV. ALL1'] = '0';
    f['NATIONAL HOLIDAY1'] = '0';
    f['SUPERVISORY/SKILL AL1'] = fmtNum(rec.earnedRetainingAllowance || 0);
    f['LEAVE ALL1'] = '0';
    f['ADV. BONUS1'] = '0';
    f['NIGHT/HARDSHIP ALL1'] = '0';
    f['REL.CHARGE1'] = '0';
    f.GRADUITY1 = '0';
    f['MED. ALL1'] = '0';
    f.MPP1 = '0';
    f['El Encash'] = '0';

    // Statutory bases & deductions
    f['PF Wages'] = fmtNum(rec.pfWageBase);
    f['ESI Wages'] = fmtNum(rec.esicWageBase);
    f.PF = fmtNum(rec.epfEmployee);
    f.ESI = fmtNum(rec.esicEmployee);
    f.LWF = fmtNum(rec.labourWelfareFundEmp);
    f.Ptax = fmtNum(rec.professionalTax);
    f.IncomeTaxDed = '0';
    f.Adv = fmtNum(rec.salaryAdvanceRecovery || 0);
    f['Facilitation Charge'] = '0';
    f.SleepDed = '0';
    f.MedDed = '0';
    f.InsDed = '0';
    f.RecvDed = '0';
    f.FoodDed = fmtNum(rec.canteenDeductions || 0);
    f['Onboarding Charge'] = '0';
    f.RentDed = '0';
    f.FineDed = '0';
    f.PVDed = '0';
    f['Ded. EDLI Charges'] = '0';
    f.OthDed = fmtNum(rec.uniformDeductions || 0);
    f.MiscDed = '0';
    f.SecDep = '0';
    f['EEB Ded'] = '0';
    f.StaffWelFareAmt = '0';
    f.SupportCostAmt = '0';

    f['Incentive/Pending'] = '0';
    f.KOTDayAmt = '0';
    f.KOTHrsAmt = fmtNum(rec.earnedOvertimeWage || 0);
    f.KOTEsi = '0';

    // Bank & KYC metadata
    f.PAYMODE = 'NEFT';
    f.BankIFSCCode = emp?.bankIfsc || '';
    f.CARDACCNO = emp?.bankAccount || '';
    f.BANKNAME = emp?.bankName || '';
    f.PANNo = emp?.panNumber || '';
    f.AadharCardNo = emp?.aadhaarMasked || '';
    f.UANNUMBER = emp?.uan || '';
    f.PFNO = '';
    f.ESINO = emp?.esicIpNumber || '';
    f.SalMonth = salMonth;
    f.SalaryStatus = 'PENDING_VERIFICATION';
    f.Remarks = '';
    f.MobileNo = '';
    f.BonusProcess = 'Monthly';
    f['Lot No'] = 'Lot-01';

    return recalculatePrRow({ rowId: `PR-${rec.empCode}-${idx + 1}`, fields: f });
  });
}

function escapeCsvCell(val: string): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function triggerCsvDownload(csvContent: string, fileName: string) {
  const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Exports exact 110-column Pay Register (PR) CSV matching the user's attached template.
 */
export function exportPayRegisterCsv(batch: PayRegisterBatch) {
  const headerLine = PAY_REGISTER_COLUMNS.map(escapeCsvCell).join(',');
  const dataLines = batch.rows.map((row) =>
    PAY_REGISTER_COLUMNS.map((col) => escapeCsvCell(row.fields[col] ?? '')).join(',')
  );
  const safeMonth = (batch.salMonth || 'Period').replace(/[^a-zA-Z0-9_-]+/g, '_');
  triggerCsvDownload([headerLine, ...dataLines].join('\r\n'), `BCL_Pay_Register_PR_${safeMonth}.csv`);
}

/**
 * Exports exact 18-column Bank Transfer (BT) CSV matching the user's attached template.
 */
export function exportBankTransferCsv(batch: PayRegisterBatch) {
  const headerLine = BANK_TRANSFER_COLUMNS.map(escapeCsvCell).join(',');
  const lines: string[] = [];
  let srNo = 1;

  batch.rows.forEach((row) => {
    const f = row.fields;
    const netPay = num(f['Net Pay']);
    const otPay = num(f.OTPay);

    if (netPay > 0) {
      lines.push(
        [
          String(srNo++),
          f.EMPCODE,
          f.EMPNAME,
          f.CARDACCNO,
          f.BankIFSCCode,
          fmtNum(netPay),
          f.PAYMODE || 'NEFT',
          f.BANKNAME,
          f.UNITCODE,
          f.DesiCode,
          f.SalMonth || batch.salMonth,
          f.UNITNAME,
          f.Location,
          'Wages',
          f.StateName,
          f.Remarks,
          batch.status === 'FINAL_PROCESSED' ? 'Approved' : 'Pending',
          f['Lot No'] || 'Lot-01',
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }

    if (otPay > 0) {
      lines.push(
        [
          String(srNo++),
          f.EMPCODE,
          f.EMPNAME,
          f.CARDACCNO,
          f.BankIFSCCode,
          fmtNum(otPay),
          f.PAYMODE || 'NEFT',
          f.BANKNAME,
          f.UNITCODE,
          f.DesiCode,
          f.SalMonth || batch.salMonth,
          f.UNITNAME,
          f.Location,
          'OT',
          f.StateName,
          f.Remarks,
          batch.status === 'FINAL_PROCESSED' ? 'Approved' : 'Pending',
          f['Lot No'] || 'Lot-01',
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }
  });

  const safeMonth = (batch.salMonth || 'Period').replace(/[^a-zA-Z0-9_-]+/g, '_');
  triggerCsvDownload([headerLine, ...lines].join('\r\n'), `BCL_Bank_Transfer_BT_${safeMonth}.csv`);
}
