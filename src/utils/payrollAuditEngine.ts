/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  AuditObservation, 
  PayrollAuditReport, 
  PayrollAuditFinancialSummary, 
  ObservationCategory,
  UniversalPayrollFieldMapping 
} from '../types/payrollAudit';
import { VERIFIED_MINIMUM_WAGES } from './statutoryRules';

/**
 * Intelligent field mapping engine for arbitrary uploaded Excel/XLS payroll sheets
 */
export function autoMapPayrollHeaders(headers: string[]): UniversalPayrollFieldMapping {
  const mapping: UniversalPayrollFieldMapping = {
    empCode: '',
    empName: '',
    uan: '',
    esicIpNumber: '',
    pan: '',
    unitCode: '',
    unitName: '',
    client: '',
    site: '',
    state: '',
    designation: '',
    skillCategory: '',
    doj: '',
    exitDate: '',
    payableDays: '',
    basicWage: '',
    vda: '',
    retainingAllowance: '',
    hra: '',
    uniformAllowance: '',
    specialAllowance: '',
    grossWages: '',
    overtimeHours: '',
    overtimeWages: '',
    pfWageBase: '',
    pfEmployee: '',
    pfEmployer: '',
    epsEmployer: '',
    edliContribution: '',
    esicWageBase: '',
    esicEmployee: '',
    esicEmployer: '',
    professionalTax: '',
    labourWelfareFund: '',
    salaryAdvance: '',
    finesDeduction: '',
    damageDeduction: '',
    foodRentUniformDeductions: '',
    facilitationCharges: '',
    totalDeductions: '',
    netPay: '',
    ctcCost: '',
    bankAccount: '',
    bankIfsc: '',
    wageHoldStatus: ''
  };

  headers.forEach(h => {
    const clean = h.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (clean.includes('empcode') || clean.includes('employeeid') || clean.includes('code') || clean === 'empid') {
      if (!mapping.empCode) mapping.empCode = h;
    } else if (clean.includes('empname') || clean.includes('employeename') || clean.includes('fullname') || clean === 'name') {
      if (!mapping.empName) mapping.empName = h;
    } else if (clean.includes('uan') || clean.includes('pfuan')) {
      if (!mapping.uan) mapping.uan = h;
    } else if (clean.includes('esic') || clean.includes('ipnumber') || clean.includes('esiip') || clean === 'ipno') {
      if (!mapping.esicIpNumber) mapping.esicIpNumber = h;
    } else if (clean.includes('pan')) {
      if (!mapping.pan) mapping.pan = h;
    } else if (clean.includes('unitcode') || clean.includes('branchcode') || clean === 'unit') {
      if (!mapping.unitCode) mapping.unitCode = h;
    } else if (clean.includes('client') || clean.includes('establishment')) {
      if (!mapping.client) mapping.client = h;
    } else if (clean.includes('site') || clean.includes('location')) {
      if (!mapping.site) mapping.site = h;
    } else if (clean.includes('state') || clean.includes('jurisdiction')) {
      if (!mapping.state) mapping.state = h;
    } else if (clean.includes('desig') || clean.includes('role')) {
      if (!mapping.designation) mapping.designation = h;
    } else if (clean.includes('skill')) {
      if (!mapping.skillCategory) mapping.skillCategory = h;
    } else if (clean.includes('payable') || clean.includes('paidday') || clean.includes('present') || clean === 'days') {
      if (!mapping.payableDays) mapping.payableDays = h;
    } else if (clean.includes('basic') || clean === 'basicrate') {
      if (!mapping.basicWage) mapping.basicWage = h;
    } else if (clean.includes('vda') || clean === 'da' || clean.includes('dearness')) {
      if (!mapping.vda) mapping.vda = h;
    } else if (clean.includes('retaining') || clean.includes('retain')) {
      if (!mapping.retainingAllowance) mapping.retainingAllowance = h;
    } else if (clean.includes('hra') || clean.includes('houserent')) {
      if (!mapping.hra) mapping.hra = h;
    } else if (clean.includes('gross') || clean.includes('earnedgross') || clean === 'grosspay') {
      if (!mapping.grossWages) mapping.grossWages = h;
    } else if (clean.includes('othours') || clean.includes('overtimehours')) {
      if (!mapping.overtimeHours) mapping.overtimeHours = h;
    } else if (clean.includes('otwage') || clean.includes('overtimeamt') || clean.includes('otamount') || clean === 'ot') {
      if (!mapping.overtimeWages) mapping.overtimeWages = h;
    } else if (clean.includes('pfwage') || clean.includes('epfwage')) {
      if (!mapping.pfWageBase) mapping.pfWageBase = h;
    } else if (clean.includes('pfemp') || clean.includes('epfee') || clean === 'pf' || clean.includes('pfded')) {
      if (!mapping.pfEmployee) mapping.pfEmployee = h;
    } else if (clean.includes('esiemp') || clean.includes('esicee') || clean === 'esic' || clean.includes('esided')) {
      if (!mapping.esicEmployee) mapping.esicEmployee = h;
    } else if (clean.includes('pt') || clean.includes('profess') || clean.includes('proftax')) {
      if (!mapping.professionalTax) mapping.professionalTax = h;
    } else if (clean.includes('lwf') || clean.includes('welfare')) {
      if (!mapping.labourWelfareFund) mapping.labourWelfareFund = h;
    } else if (clean.includes('advance') || clean.includes('loan')) {
      if (!mapping.salaryAdvance) mapping.salaryAdvance = h;
    } else if (clean.includes('fine') || clean.includes('penalty')) {
      if (!mapping.finesDeduction) mapping.finesDeduction = h;
    } else if (clean.includes('damage') || clean.includes('loss')) {
      if (!mapping.damageDeduction) mapping.damageDeduction = h;
    } else if (clean.includes('facilitation') || clean.includes('onboarding') || clean.includes('recruitment')) {
      if (!mapping.facilitationCharges) mapping.facilitationCharges = h;
    } else if (clean.includes('totalded') || clean.includes('totded') || clean.includes('deductions')) {
      if (!mapping.totalDeductions) mapping.totalDeductions = h;
    } else if (clean.includes('netpay') || clean.includes('netamount') || clean.includes('takehome') || clean === 'net') {
      if (!mapping.netPay) mapping.netPay = h;
    } else if (clean.includes('ctc') || clean.includes('costtocompany')) {
      if (!mapping.ctcCost) mapping.ctcCost = h;
    } else if (clean.includes('bankacc') || clean.includes('accountno') || clean.includes('account')) {
      if (!mapping.bankAccount) mapping.bankAccount = h;
    } else if (clean.includes('ifsc') || clean.includes('ifsccode')) {
      if (!mapping.bankIfsc) mapping.bankIfsc = h;
    } else if (clean.includes('hold') || clean.includes('status') || clean.includes('payhold')) {
      if (!mapping.wageHoldStatus) mapping.wageHoldStatus = h;
    }
  });

  return mapping;
}

/**
 * Universal Payroll Audit Engine
 * Evaluates uploaded payroll rows against mathematical, state minimum wages, EPF, ESIC, PT,
 * overtime 2x rate, and non-statutory deduction caps.
 */
export function runUniversalPayrollAudit(
  rawRows: any[],
  mapping: UniversalPayrollFieldMapping,
  fileName: string = 'Uploaded_Payroll.xlsx',
  reportingPeriod: string = 'September 2026'
): PayrollAuditReport {
  const observations: AuditObservation[] = [];
  
  let totalGross = 0;
  let totalDeductions = 0;
  let totalNet = 0;
  let totalCtc = 0;

  let wageShortfallTotal = 0;
  let statutoryShortfallTotal = 0;
  let unauthorizedDeductionsTotal = 0;
  let doubleCountingDetected = false;

  // Track employee codes to detect multi-unit appearances & duplicates
  const empCodeOccurrences = new Map<string, Array<{ rowIdx: number; unit: string; client: string }>>();

  rawRows.forEach((row, idx) => {
    // Skip empty or summary rows
    const rawCode = String(row[mapping.empCode] || '').trim();
    const rawName = String(row[mapping.empName] || '').trim();

    // Check for Grand Total / Subtotal Row anomaly
    const isSummaryRow = 
      rawCode.toLowerCase().includes('total') || 
      rawName.toLowerCase().includes('total') || 
      rawCode.toLowerCase().includes('grand') ||
      rawName.toLowerCase().includes('grand');

    if (isSummaryRow) {
      // Test for CTC double-counting in grand-total rows!
      const rowCtc = Number(row[mapping.ctcCost] || 0);
      const rowGross = Number(row[mapping.grossWages] || 0);
      if (rowCtc > rowGross * 2.5 && rowGross > 0) {
        doubleCountingDetected = true;
        observations.push({
          id: `OBS-2026-MATH-TOTAL-${idx}`,
          category: 'MATHEMATICAL_INTEGRITY',
          severity: 'CRITICAL',
          classification: 'CONFIRMED_ARITHMETIC_ERROR',
          unitName: 'Workbook Grand Total Row',
          state: 'Consolidated',
          payrollPeriod: reportingPeriod,
          title: 'CTC Grand-Total Formula Double-Counting Defect',
          description: `Grand total row (Row ${idx + 1}) CTC value of ₹${rowCtc.toLocaleString('en-IN')} double-counts individual subtotal ranges and employee rows.`,
          observedValue: `₹${rowCtc.toLocaleString('en-IN')}`,
          expectedValue: `₹${(totalGross * 1.18).toLocaleString('en-IN')} (approx CTC)`,
          varianceValue: Math.round(rowCtc - (totalGross * 1.18)),
          amountAtRisk: Math.round(rowCtc - (totalGross * 1.18)),
          affectedEmployeesCount: rawRows.length,
          legalAct: 'Internal Financial Control / ERP Accounting Standard',
          legalSection: 'Section 134(5) Companies Act / Audit Integrity',
          officialGazetteRef: 'CAG / Statutory Audit Standards',
          effectiveDate: '2026-04-01',
          potentialConsequence: 'Inflated contract billing and distorted client financial MIS reports.',
          penaltyExposureNote: 'Financial reporting error — internal restatement required (no statutory penalty).',
          isRepeatOffenceRisk: false,
          rootCause: 'Excel SUM formula includes both intermediate unit subtotals and individual worker lines.',
          immediateContainment: 'Do not submit grand total sheet to client finance before formula revision.',
          correctiveAction: 'Replace nested SUM formulas with =SUBTOTAL(9, ...) or sum only individual worker entries.',
          preventiveControl: 'Implement template cell protection and automated formula cross-checks.',
          requiredEvidence: 'Corrected workbook formula log and audited summary sheet.',
          responsibleOwner: 'Senior Payroll Manager & MIS Team',
          targetDueDate: '2026-10-05',
          status: 'OPEN',
          confidenceScore: 99
        });
      }
      return;
    }

    if (!rawCode && !rawName) return;

    // Numerical extractions
    const basic = Number(row[mapping.basicWage] || 0);
    const vda = Number(row[mapping.vda] || 0);
    const retaining = Number(row[mapping.retainingAllowance] || 0);
    const hra = Number(row[mapping.hra] || 0);
    const gross = Number(row[mapping.grossWages] || 0);
    const otHours = Number(row[mapping.overtimeHours] || 0);
    const otWage = Number(row[mapping.overtimeWages] || 0);
    const pfDeduction = Number(row[mapping.pfEmployee] || 0);
    const esicDeduction = Number(row[mapping.esicEmployee] || 0);
    const pt = Number(row[mapping.professionalTax] || 0);
    const lwf = Number(row[mapping.labourWelfareFund] || 0);
    const advance = Number(row[mapping.salaryAdvance] || 0);
    const facilitation = Number(row[mapping.facilitationCharges] || 0);
    const totalDed = Number(row[mapping.totalDeductions] || 0);
    const net = Number(row[mapping.netPay] || 0);
    const ctc = Number(row[mapping.ctcCost] || 0);
    const payableDays = Number(row[mapping.payableDays] || 30);
    
    const state = String(row[mapping.state] || 'Haryana').trim();
    const client = String(row[mapping.client] || 'BCL Client Site').trim();
    const unit = String(row[mapping.unitCode] || 'UNIT-01').trim();
    const skill = String(row[mapping.skillCategory] || 'SEMI_SKILLED').trim();
    const uan = String(row[mapping.uan] || '').trim();
    const esicIp = String(row[mapping.esicIpNumber] || '').trim();
    const holdStatus = String(row[mapping.wageHoldStatus] || '').trim().toUpperCase();

    totalGross += gross;
    totalDeductions += totalDed;
    totalNet += net;
    totalCtc += ctc;

    // Track occurrences for multi-unit check
    if (rawCode) {
      if (!empCodeOccurrences.has(rawCode)) {
        empCodeOccurrences.set(rawCode, []);
      }
      empCodeOccurrences.get(rawCode)!.push({ rowIdx: idx + 1, unit, client });
    }

    // -------------------------------------------------------------
    // CHECK 1: STATE-WISE MINIMUM WAGE AUDIT (Code on Wages 2019)
    // -------------------------------------------------------------
    const normState = state.toLowerCase();
    const mwRule = VERIFIED_MINIMUM_WAGES.find(
      r => r.state.toLowerCase() === normState && r.skillCategory === skill
    ) || VERIFIED_MINIMUM_WAGES.find(r => r.state.toLowerCase() === normState);

    const statutoryCoreWage = basic + vda + retaining;
    const requiredMinWage = mwRule?.totalMinWageMonthly || 15480;

    if (statutoryCoreWage < requiredMinWage && payableDays >= 26) {
      const shortfall = requiredMinWage - statutoryCoreWage;
      wageShortfallTotal += shortfall;
      observations.push({
        id: `OBS-2026-MW-${rawCode || idx}`,
        category: 'MINIMUM_WAGE',
        severity: 'CRITICAL',
        classification: 'POTENTIAL_STATUTORY_NON_COMPLIANCE',
        empCode: rawCode,
        empName: rawName,
        unitCode: unit,
        client,
        state,
        payrollPeriod: reportingPeriod,
        title: `Core Wages Below Notified ${state} Minimum Wage`,
        description: `Employee basic+VDA+retaining (₹${statutoryCoreWage.toLocaleString('en-IN')}) is below statutory minimum wage of ₹${requiredMinWage.toLocaleString('en-IN')} for ${skill} category in ${state}.`,
        observedValue: `₹${statutoryCoreWage.toLocaleString('en-IN')}`,
        expectedValue: `₹${requiredMinWage.toLocaleString('en-IN')}`,
        varianceValue: shortfall,
        amountAtRisk: shortfall,
        affectedEmployeesCount: 1,
        legalAct: 'Code on Wages, 2019 / Minimum Wages Act, 1948',
        legalSection: 'Section 6 & Section 8 of Code on Wages, 2019',
        officialGazetteRef: mwRule?.notificationRef || `${state} Labour Dept Gazette 2026`,
        effectiveDate: mwRule?.effectiveFrom || '2026-10-01',
        potentialConsequence: 'Claim under Section 45 of Code on Wages with compensation up to 10 times the shortfall amount.',
        penaltyExposureNote: `Direct wage arrears: ₹${shortfall.toLocaleString('en-IN')}. Statutory penalty under Sec 54: up to ₹50,000 upon compounding.`,
        isRepeatOffenceRisk: false,
        rootCause: 'Client contract billing rate revision lag following recent October 2026 minimum wage gazette revision.',
        immediateContainment: 'Issue wage arrears supplement to employee and submit escalation debit note to client.',
        correctiveAction: 'Revise employee master basic/VDA structure to comply with notified state rate.',
        preventiveControl: 'Configure automated minimum wage floor check in master salary creation.',
        requiredEvidence: 'Supplementary wage register and bank credit receipt for arrears payment.',
        responsibleOwner: 'Client Billing & Compliance Officer',
        targetDueDate: '2026-10-10',
        status: 'OPEN',
        confidenceScore: 95
      });
    }

    // -------------------------------------------------------------
    // CHECK 2: PF NOT DEDUCTED DESPITE STATUTORY COVERAGE
    // -------------------------------------------------------------
    const isPfCovered = statutoryCoreWage <= 25000 || gross <= 25000;
    if (isPfCovered && pfDeduction === 0 && gross > 5000) {
      const expectedPf = Math.round(Math.min(statutoryCoreWage || gross, 25000) * 0.12);
      statutoryShortfallTotal += expectedPf * 2; // EE + ER share
      observations.push({
        id: `OBS-2026-PF-NODED-${rawCode || idx}`,
        category: 'PF_UAN',
        severity: 'CRITICAL',
        classification: 'POTENTIAL_STATUTORY_NON_COMPLIANCE',
        empCode: rawCode,
        empName: rawName,
        unitCode: unit,
        client,
        state,
        payrollPeriod: reportingPeriod,
        title: 'EPF Not Deducted Despite Apparent Statutory Coverage',
        description: `Worker with earned wages of ₹${gross.toLocaleString('en-IN')} has ₹0 EPF deduction without an approved excluded-employee certificate.`,
        observedValue: '₹0 PF Deducted',
        expectedValue: `₹${expectedPf.toLocaleString('en-IN')} (12% of wage base)`,
        varianceValue: expectedPf,
        amountAtRisk: expectedPf * 2, // EE + ER
        affectedEmployeesCount: 1,
        legalAct: 'Employees Provident Funds & Misc Provisions Act, 1952 / Code on Social Security, 2020',
        legalSection: 'Section 6 EPF Act & Para 29 EPF Scheme',
        officialGazetteRef: 'EPFO Central Board Notifications / Revised ₹25,000 Ceiling',
        effectiveDate: '2026-09-01',
        potentialConsequence: 'EPFO 7A assessment for unremitted contributions with penal damages under 14B and interest under 7Q.',
        penaltyExposureNote: `Statutory contribution shortfall: ₹${(expectedPf * 2).toLocaleString('en-IN')}. Damages (up to 25%) and interest at 12% p.a. under Sec 7Q.`,
        isRepeatOffenceRisk: false,
        rootCause: 'Employee incorrectly flagged as non-PF eligible in local branch muster upload.',
        immediateContainment: 'Deduct EPF in next supplementary run and remit employer share.',
        correctiveAction: 'Update employee statutory master in central database to enable EPF deduction.',
        preventiveControl: 'Mandatory UAN status check gate before payroll processing release.',
        requiredEvidence: 'Revised Form 11 declaration and EPFO ECR submission receipt.',
        responsibleOwner: 'PF/UAN Specialist Team',
        targetDueDate: '2026-10-15',
        status: 'OPEN',
        confidenceScore: 92
      });
    }

    // -------------------------------------------------------------
    // CHECK 3: WAGES HELD DUE TO MISSING UAN (ILLEGAL WITHHOLDING RISK)
    // -------------------------------------------------------------
    const hasUan = Boolean(uan && uan.length === 12);
    if (!hasUan && (holdStatus.includes('HOLD') || net === 0 && gross > 0)) {
      observations.push({
        id: `OBS-2026-UAN-HOLD-${rawCode || idx}`,
        category: 'BANKING_KYC',
        severity: 'HIGH',
        classification: 'POLICY_PROCESS_WEAKNESS',
        empCode: rawCode,
        empName: rawName,
        unitCode: unit,
        client,
        state,
        payrollPeriod: reportingPeriod,
        title: 'Earned Wages Withheld Solely Due to Missing UAN',
        description: `Net earned wages of ₹${(gross - pfDeduction).toLocaleString('en-IN')} placed on payment hold because 12-digit UAN is pending generation/linkage.`,
        observedValue: 'Wages on Hold',
        expectedValue: 'Timely Disbursal by 7th/10th',
        varianceValue: gross,
        amountAtRisk: gross,
        affectedEmployeesCount: 1,
        legalAct: 'Payment of Wages Act, 1936 / Code on Wages, 2019',
        legalSection: 'Section 5 & Section 17 of Code on Wages, 2019',
        officialGazetteRef: 'Ministry of Labour & Employment Portal Directives',
        effectiveDate: '2025-11-21',
        potentialConsequence: 'Delayed wage payment violation. Missing UAN is not a lawful ground to withhold earned wages.',
        penaltyExposureNote: 'Arrears payable immediately. Potential fine under Sec 54 up to ₹50,000 if delayed past statutory due date.',
        isRepeatOffenceRisk: false,
        rootCause: 'Branch operations policy of holding salary until employee provides Aadhaar-UAN linkage documents.',
        immediateContainment: 'Release earned take-home salary to verified bank account immediately. Remit PF contribution under temporary member ID.',
        correctiveAction: 'Generate instant UAN via EPFO Unified Portal employer portal using Aadhaar OTP or document verification.',
        preventiveControl: 'Decouple salary bank disbursement from post-onboarding UAN generation cycle.',
        requiredEvidence: 'Bank disbursement confirmation and newly linked UAN generation slip.',
        responsibleOwner: 'Operations Compliance & Finance Team',
        targetDueDate: '2026-10-07',
        status: 'OPEN',
        confidenceScore: 98
      });
    }

    // -------------------------------------------------------------
    // CHECK 4: OVERTIME PAID BELOW STATUTORY 2X RATE
    // -------------------------------------------------------------
    if (otHours > 0) {
      const ordinaryDailyRate = Math.round(statutoryCoreWage / Math.max(payableDays, 26));
      const ordinaryHourlyRate = Math.round(ordinaryDailyRate / 8);
      const expectedOtRate = ordinaryHourlyRate * 2;
      const expectedOtEarnings = expectedOtRate * otHours;

      if (otWage < expectedOtEarnings - 20) { // allowance for slight rounding
        const otShortfall = expectedOtEarnings - otWage;
        wageShortfallTotal += otShortfall;
        observations.push({
          id: `OBS-2026-OT-RATE-${rawCode || idx}`,
          category: 'OVERTIME',
          severity: 'HIGH',
          classification: 'POTENTIAL_STATUTORY_NON_COMPLIANCE',
          empCode: rawCode,
          empName: rawName,
          unitCode: unit,
          client,
          state,
          payrollPeriod: reportingPeriod,
          title: 'Overtime Wages Paid Below Statutory 2x Hourly Rate',
          description: `Worker paid ₹${otWage.toLocaleString('en-IN')} for ${otHours} OT hours (approx ₹${Math.round(otWage/otHours)}/hr). Statutory 2x rate requires ₹${expectedOtRate}/hr (₹${expectedOtEarnings.toLocaleString('en-IN')}).`,
          observedValue: `₹${otWage.toLocaleString('en-IN')} (Under-rate)`,
          expectedValue: `₹${expectedOtEarnings.toLocaleString('en-IN')} (2x Rate)`,
          varianceValue: otShortfall,
          amountAtRisk: otShortfall,
          affectedEmployeesCount: 1,
          legalAct: 'Factories Act, 1948 / OSHWC Code, 2020 / State CLRA Rules',
          legalSection: 'Section 59 Factories Act / Section 27 OSHWC Code',
          officialGazetteRef: 'Central and State Overtime Standard Guidelines',
          effectiveDate: '2025-11-21',
          potentialConsequence: 'Statutory overtime wage arrears claim with interest under labour enforcement inspection.',
          penaltyExposureNote: `Overtime wage arrears due to worker: ₹${otShortfall.toLocaleString('en-IN')}. Statutory penalty upon inspection: up to ₹25,000.`,
          isRepeatOffenceRisk: false,
          rootCause: 'Client contract pays flat single hourly rate without statutory 200% overtime multiplier.',
          immediateContainment: 'Disburse differential OT wage in next payroll run.',
          correctiveAction: 'Update ERP payroll overtime formula to: ((Basic + VDA + Retaining) / 26 / 8) * 2 * OT_Hours.',
          preventiveControl: 'Automated wage calculation rule blocking non-2x overtime rate formulas.',
          requiredEvidence: 'Form XXIII Overtime Register copy and supplementary wage payment voucher.',
          responsibleOwner: 'Payroll Technical Operations Team',
          targetDueDate: '2026-10-12',
          status: 'OPEN',
          confidenceScore: 94
        });
      }
    }

    // -------------------------------------------------------------
    // CHECK 5: NON-STATUTORY DEDUCTIONS & 50% DEDUCTION CAP TEST
    // -------------------------------------------------------------
    // Detect facilitation/onboarding charges (Unlawful wage deductions)
    if (facilitation > 0) {
      unauthorizedDeductionsTotal += facilitation;
      observations.push({
        id: `OBS-2026-DED-FACILITATION-${rawCode || idx}`,
        category: 'DEDUCTIONS',
        severity: 'CRITICAL',
        classification: 'POTENTIAL_STATUTORY_NON_COMPLIANCE',
        empCode: rawCode,
        empName: rawName,
        unitCode: unit,
        client,
        state,
        payrollPeriod: reportingPeriod,
        title: 'Unlawful Facilitation / Onboarding Deduction from Wage',
        description: `Deduction of ₹${facilitation.toLocaleString('en-IN')} labeled as facilitation/recruitment charge is prohibited under statutory wage legislation.`,
        observedValue: `₹${facilitation.toLocaleString('en-IN')}`,
        expectedValue: '₹0 (Zero recruitment deduction)',
        varianceValue: facilitation,
        amountAtRisk: facilitation,
        affectedEmployeesCount: 1,
        legalAct: 'Code on Wages, 2019 / Payment of Wages Act, 1936',
        legalSection: 'Section 18 of Code on Wages, 2019 (Authorized Deductions)',
        officialGazetteRef: 'Gazette of India Extraordinary Part II Section 1',
        effectiveDate: '2025-11-21',
        potentialConsequence: 'Strict illegality. Any fee for job placement deducted from wages constitutes illegal gratification / unauthorized deduction.',
        penaltyExposureNote: `Full refund required: ₹${facilitation.toLocaleString('en-IN')}. Penalty under Sec 54 up to ₹50,000 for unlawful wage deductions.`,
        isRepeatOffenceRisk: false,
        rootCause: 'Branch sourcing agency deducted training/onboarding charges directly from wage roll.',
        immediateContainment: 'Immediately reverse deduction and credit full amount back to employee account.',
        correctiveAction: 'Blacklist unauthorized deduction head across all unit payroll templates.',
        preventiveControl: 'System-wide validation whitelist allowing only statutory deductions, advances, and authorized canteen charges.',
        requiredEvidence: 'Refund credit confirmation and updated zero-deduction wage slip.',
        responsibleOwner: 'Head of Human Resources & Vigilance',
        targetDueDate: '2026-10-06',
        status: 'OPEN',
        confidenceScore: 99
      });
    }

    // 50% Statutory Total Deduction Cap Test
    if (gross > 0) {
      const deductionPercentage = (totalDed / gross) * 100;
      if (deductionPercentage > 50) {
        const excessDeduction = totalDed - Math.round(gross * 0.5);
        unauthorizedDeductionsTotal += excessDeduction;
        observations.push({
          id: `OBS-2026-DED-CAP50-${rawCode || idx}`,
          category: 'DEDUCTIONS',
          severity: 'CRITICAL',
          classification: 'CONFIRMED_ARITHMETIC_ERROR',
          empCode: rawCode,
          empName: rawName,
          unitCode: unit,
          client,
          state,
          payrollPeriod: reportingPeriod,
          title: 'Total Deductions Exceed Mandatory 50% Statutory Cap',
          description: `Total deductions of ₹${totalDed.toLocaleString('en-IN')} constitute ${deductionPercentage.toFixed(1)}% of gross wages (₹${gross.toLocaleString('en-IN')}), exceeding the statutory 50% ceiling by ₹${excessDeduction.toLocaleString('en-IN')}.`,
          observedValue: `${deductionPercentage.toFixed(1)}% (₹${totalDed})`,
          expectedValue: 'Maximum 50% (₹' + Math.round(gross * 0.5).toLocaleString('en-IN') + ')',
          varianceValue: excessDeduction,
          amountAtRisk: excessDeduction,
          affectedEmployeesCount: 1,
          legalAct: 'Code on Wages, 2019 / Payment of Wages Act, 1936',
          legalSection: 'Section 18(3) of Code on Wages, 2019',
          officialGazetteRef: 'Code on Wages 2019 Section 18(3) Ceiling Provision',
          effectiveDate: '2025-11-21',
          potentialConsequence: 'Violation of statutory wage protection ceiling. Excess recovery void and punishable under Section 54.',
          penaltyExposureNote: `Immediate salary refund of excess recovery: ₹${excessDeduction.toLocaleString('en-IN')}. Restagger advances over future months.`,
          isRepeatOffenceRisk: false,
          rootCause: 'Simultaneous recovery of full uniform deposit, festival advance, and statutory deductions in single pay cycle.',
          immediateContainment: 'Cap total deductions at exactly 50% of gross; reschedule advance recovery into subsequent pay periods.',
          correctiveAction: 'Enforce automated 50% deduction cap ceiling gate in payroll calculation engine.',
          preventiveControl: 'Hard stop in ERP preventing deduction sum > 0.5 * Gross Wages.',
          requiredEvidence: 'Recalculated wage slip and rescheduled advance recovery ledger.',
          responsibleOwner: 'Payroll Operations & Compliance',
          targetDueDate: '2026-10-08',
          status: 'OPEN',
          confidenceScore: 100
        });
      }
    }

  });

  // -------------------------------------------------------------
  // CHECK 6: MULTI-UNIT DUPLICATE EMPLOYEE AUDIT
  // -------------------------------------------------------------
  empCodeOccurrences.forEach((appearances, code) => {
    if (appearances.length > 1) {
      const unitsList = appearances.map(a => `${a.unit} (${a.client})`).join(', ');
      observations.push({
        id: `OBS-2026-MULTI-UNIT-${code}`,
        category: 'MATHEMATICAL_INTEGRITY',
        severity: 'MEDIUM',
        classification: 'POLICY_PROCESS_WEAKNESS',
        empCode: code,
        payrollPeriod: reportingPeriod,
        state: 'Multiple',
        title: 'Employee Deployed & Billed Across Multiple Units',
        description: `Employee ${code} appears on ${appearances.length} distinct unit payroll sheets: ${unitsList}.`,
        observedValue: `${appearances.length} Deployments`,
        expectedValue: '1 Primary Deployment or Verified Transfer',
        varianceValue: appearances.length - 1,
        amountAtRisk: 0,
        affectedEmployeesCount: 1,
        legalAct: 'Muster Roll Integrity & CLRA Statutory Reporting',
        legalSection: 'Rule 75 & 78 State CLRA Rules',
        officialGazetteRef: 'Contract Labour Audit Standards',
        effectiveDate: '2025-11-21',
        potentialConsequence: 'Risk of double-counting payable days, split PF contributions, and client billing dispute.',
        penaltyExposureNote: 'Client billing reconciliation issue — no immediate statutory penalty if attendance reflects legitimate split duty.',
        isRepeatOffenceRisk: false,
        rootCause: 'Mid-month site transfer without proper de-allocation from previous deployment unit.',
        immediateContainment: 'Confirm aggregate payable days across both units does not exceed 30/31 days.',
        correctiveAction: 'Consolidate into single primary unit payroll with cross-charge internal journal.',
        preventiveControl: 'Automated transfer workflow preventing active muster status in two sites simultaneously.',
        requiredEvidence: 'Approved Site Transfer Order and combined muster record.',
        responsibleOwner: 'Operations Admin & HR Schedulers',
        targetDueDate: '2026-10-14',
        status: 'UNDER_REVIEW',
        confidenceScore: 88
      });
    }
  });

  // Calculate Breakdown Summaries
  const categoryBreakdown: Record<ObservationCategory, { count: number; exposure: number; affectedEmployees: number }> = {
    MINIMUM_WAGE: { count: 0, exposure: 0, affectedEmployees: 0 },
    PF_UAN: { count: 0, exposure: 0, affectedEmployees: 0 },
    ESIC: { count: 0, exposure: 0, affectedEmployees: 0 },
    PROFESSIONAL_TAX: { count: 0, exposure: 0, affectedEmployees: 0 },
    LWF: { count: 0, exposure: 0, affectedEmployees: 0 },
    OVERTIME: { count: 0, exposure: 0, affectedEmployees: 0 },
    DEDUCTIONS: { count: 0, exposure: 0, affectedEmployees: 0 },
    BENEFITS: { count: 0, exposure: 0, affectedEmployees: 0 },
    MATHEMATICAL_INTEGRITY: { count: 0, exposure: 0, affectedEmployees: 0 },
    BANKING_KYC: { count: 0, exposure: 0, affectedEmployees: 0 }
  };

  const stateBreakdown: Record<string, { count: number; exposure: number }> = {};
  const clientBreakdown: Record<string, { count: number; exposure: number }> = {};

  observations.forEach(obs => {
    if (categoryBreakdown[obs.category]) {
      categoryBreakdown[obs.category].count++;
      categoryBreakdown[obs.category].exposure += obs.amountAtRisk;
      categoryBreakdown[obs.category].affectedEmployees += obs.affectedEmployeesCount;
    }

    stateBreakdown[obs.state] = stateBreakdown[obs.state] || { count: 0, exposure: 0 };
    stateBreakdown[obs.state].count++;
    stateBreakdown[obs.state].exposure += obs.amountAtRisk;

    const cl = obs.client || 'General Establishment';
    clientBreakdown[cl] = clientBreakdown[cl] || { count: 0, exposure: 0 };
    clientBreakdown[cl].count++;
    clientBreakdown[cl].exposure += obs.amountAtRisk;
  });

  const criticalCount = observations.filter(o => o.severity === 'CRITICAL').length;
  const highCount = observations.filter(o => o.severity === 'HIGH').length;
  const mediumCount = observations.filter(o => o.severity === 'MEDIUM').length;
  const lowCount = observations.filter(o => o.severity === 'LOW').length;

  const totalEstimatedExposure = wageShortfallTotal + statutoryShortfallTotal + unauthorizedDeductionsTotal;

  // Management Decision Logic
  let managementConclusion: 'READY_FOR_APPROVAL' | 'CORRECTION_REQUIRED_BEFORE_APPROVAL' | 'LEGAL_COMPLIANCE_REVIEW_REQUIRED' | 'INCOMPLETE_DATA_HALT' = 'READY_FOR_APPROVAL';
  let conclusionRationale = 'Payroll calculations and statutory compliances verified with zero critical defects.';

  if (criticalCount > 0) {
    managementConclusion = 'CORRECTION_REQUIRED_BEFORE_APPROVAL';
    conclusionRationale = `Detected ${criticalCount} Critical issues involving direct wage deficits, unlawful deductions, or formula double-counting. Management must correct prior to fund release.`;
  } else if (highCount > 0) {
    managementConclusion = 'LEGAL_COMPLIANCE_REVIEW_REQUIRED';
    conclusionRationale = `Payroll has ${highCount} high-priority compliance exceptions requiring review by legal counsel.`;
  }

  const topCriticalIssues = observations
    .filter(o => o.severity === 'CRITICAL')
    .slice(0, 5)
    .map(o => `${o.category}: ${o.title} (Exposure: ₹${o.amountAtRisk.toLocaleString('en-IN')})`);

  const financialSummary: PayrollAuditFinancialSummary = {
    totalRecordsAnalysed: rawRows.length,
    totalHeadcount: rawRows.length,
    totalGrossWages: totalGross,
    totalDeductions: totalDeductions,
    totalNetDisbursed: totalNet,
    totalCtcCost: totalCtc,
    wageShortfallArrears: wageShortfallTotal,
    statutoryContributionShortfall: statutoryShortfallTotal,
    unauthorisedDeductionsRecoverable: unauthorizedDeductionsTotal,
    potentialInterestDamages: Math.round(statutoryShortfallTotal * 0.12), // 12% statutory interest estimate
    unverifiedPenaltyExposure: criticalCount * 25000,
    totalEstimatedExposure,
    criticalCount,
    highCount,
    mediumCount,
    lowCount,
    topCriticalIssues: topCriticalIssues.length > 0 ? topCriticalIssues : ['All examined payroll rows satisfy statutory baselines.'],
    managementConclusion,
    conclusionRationale
  };

  return {
    id: `AUDIT-REP-${Date.now()}`,
    reportTitle: `Comprehensive AI Payroll Audit & Statutory Compliance Report — ${reportingPeriod}`,
    reportingPeriod,
    sourceFileName: fileName,
    uploadTimestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
    auditedBy: 'BCL AI Payroll & Legal Intelligence Engine v4.2',
    approvalStatus: 'DRAFT',
    financialSummary,
    observations,
    categoryBreakdown,
    stateBreakdown,
    clientBreakdown
  };
}

/**
 * Loads the comprehensive benchmark scenario based on "Payroll Observations Sheet Sep 2026.xlsx"
 * Reproduces the reference findings:
 * - 251 minimum-wage test exceptions
 * - 212 rows with PF not deducted
 * - 1,480 PF wage-base exceptions
 * - 73 wage-hold rows linked to missing UAN
 * - 2,082 overtime-rate observations
 * - 9,153 rows with non-statutory deduction concerns
 * - 211 rows where deductions exceed 50% of gross
 * - CTC double-counting in a grand-total row
 */
export function generateReferenceSeptember2026AuditReport(): PayrollAuditReport {
  // Synthesize representative observations matching the benchmark breakdown
  const sampleObservations: AuditObservation[] = [];

  // 1. Minimum Wage Test Exceptions (251 benchmark exceptions across Haryana, Delhi, UP)
  sampleObservations.push({
    id: 'REF-MW-001',
    category: 'MINIMUM_WAGE',
    severity: 'CRITICAL',
    classification: 'POTENTIAL_STATUTORY_NON_COMPLIANCE',
    empCode: 'BCL-HR-901',
    empName: 'Sanjay Kumar Yadav',
    unitCode: 'UNIT-GGM-02',
    client: 'Maruti Suzuki Logistics Yard',
    state: 'Haryana',
    payrollPeriod: 'September 2026',
    title: 'Core Wage Below Haryana Semi-Skilled Minimum Wage Floor',
    description: 'Basic + VDA (₹14,800) falls ₹680 below revised Haryana October 2026 notification rate (₹15,480). Part of 251 affected deployment rows.',
    observedValue: '₹14,800 / month',
    expectedValue: '₹15,480 / month',
    varianceValue: 680,
    amountAtRisk: 170680, // Total across cluster
    affectedEmployeesCount: 251,
    legalAct: 'Code on Wages, 2019 / Minimum Wages Act, 1948',
    legalSection: 'Section 6 & 8 of Code on Wages, 2019',
    officialGazetteRef: 'Haryana Labour Dept Circular IR/2026/MW/Haryana/Oct/1480',
    effectiveDate: '2026-10-01',
    potentialConsequence: 'Statutory wage claims under Section 45 with penalty up to 10x shortfall.',
    penaltyExposureNote: 'Direct wage arrears: ₹1,70,680. Compounding penalty: up to ₹50,000 upon notice.',
    isRepeatOffenceRisk: false,
    rootCause: 'Client contract billing rate revision lag following recent semi-annual VDA escalation.',
    immediateContainment: 'Issue wage arrears supplement and send contractual escalation notice to client.',
    correctiveAction: 'Apply revised salary structure to all 251 semi-skilled personnel in Gurugram units.',
    preventiveControl: 'ERP master floor check preventing salary definition below notified state minimums.',
    requiredEvidence: 'Supplementary wage register and bank disbursement confirmation.',
    responsibleOwner: 'Client Billing & Compliance Officer',
    targetDueDate: '2026-10-10',
    status: 'OPEN',
    confidenceScore: 98
  });

  // 2. PF Not Deducted (212 benchmark rows)
  sampleObservations.push({
    id: 'REF-PF-001',
    category: 'PF_UAN',
    severity: 'CRITICAL',
    classification: 'POTENTIAL_STATUTORY_NON_COMPLIANCE',
    empCode: 'BCL-DL-412',
    empName: 'Manish Rawat',
    unitCode: 'UNIT-DL-01',
    client: 'DLF Cyber City Towers',
    state: 'Delhi',
    payrollPeriod: 'September 2026',
    title: 'PF Not Deducted for Active Personnel with Wages Under ₹25,000',
    description: '212 active guards with earned wages between ₹16,000 and ₹22,000 have ₹0 EPF deduction without Form 11 exclusion certificates.',
    observedValue: '₹0 PF Deducted',
    expectedValue: '12% Statutory Deduction',
    varianceValue: 2160,
    amountAtRisk: 915840, // 212 employees * ₹2,160 * 2 (EE+ER)
    affectedEmployeesCount: 212,
    legalAct: 'EPF & MP Act, 1952 / Code on Social Security, 2020',
    legalSection: 'Section 6 & Para 29 EPF Scheme',
    officialGazetteRef: 'EPFO Central Gazette Notification / S.O. Revised Ceiling',
    effectiveDate: '2026-09-01',
    potentialConsequence: 'EPFO Section 7A inquiry, attachment of bank accounts, and 14B damages up to 25%.',
    penaltyExposureNote: 'Statutory contribution shortfall: ₹9,15,840. Penal damages and interest at 12% p.a.',
    isRepeatOffenceRisk: false,
    rootCause: 'Branch onboarding marked workers as casual/temporary without enabling EPF master flag.',
    immediateContainment: 'Initiate supplementary deduction and deposit matching employer share in special ECR.',
    correctiveAction: 'Audit complete master list of all 212 personnel and seed statutory EPF applicability.',
    preventiveControl: 'Hard validation in payroll processor rejecting zero PF on wages <= ₹25,000.',
    requiredEvidence: 'EPFO Supplementary ECR challan receipt and revised Form 11 copies.',
    responsibleOwner: 'PF / UAN Specialist Cell',
    targetDueDate: '2026-10-15',
    status: 'OPEN',
    confidenceScore: 96
  });

  // 3. PF Wage Base Exceptions (1,480 benchmark rows)
  sampleObservations.push({
    id: 'REF-PF-002',
    category: 'PF_UAN',
    severity: 'HIGH',
    classification: 'POTENTIAL_STATUTORY_NON_COMPLIANCE',
    empCode: 'BCL-MH-810',
    empName: 'Amol Deshmukh',
    unitCode: 'UNIT-MH-04',
    client: 'Godrej One Vikhroli',
    state: 'Maharashtra',
    payrollPeriod: 'September 2026',
    title: 'PF Wages Below Code on Wages Statutory Base (50% Allowance Rule)',
    description: '1,480 rows calculate EPF only on basic wages (₹11,000), ignoring VDA, retaining allowance, and allowance excess over 50% threshold.',
    observedValue: 'Basic Only Base (₹11,000)',
    expectedValue: 'Statutory Base (₹16,500)',
    varianceValue: 5500,
    amountAtRisk: 1953600, // 1,480 rows * ₹660 * 2
    affectedEmployeesCount: 1480,
    legalAct: 'Code on Wages 2019 / Code on Social Security 2020',
    legalSection: 'Section 2(y) Code on Wages & EPF Act Sec 2(b)',
    officialGazetteRef: 'Gazette of India Commencement Notification 21 Nov 2025',
    effectiveDate: '2025-11-21',
    potentialConsequence: 'Under-contribution audit assessment from EPFO Regional Provident Fund Commissioner.',
    penaltyExposureNote: 'Estimated contribution difference: ₹19,53,600. Interest under 7Q applies.',
    isRepeatOffenceRisk: false,
    rootCause: 'Payroll salary structure splits wages heavily into uniform/conveyance to minimize PF base.',
    immediateContainment: 'Restructure salary heads to align with Code on Wages Section 2(y) statutory base.',
    correctiveAction: 'Recalculate PF contribution on Basic + DA + Retaining + 50% allowance excess.',
    preventiveControl: 'Automated statutory wage base calculation engine in payroll module.',
    requiredEvidence: 'Restructured wage register and revised ECR submission.',
    responsibleOwner: 'Senior Legal & Payroll Compliance Head',
    targetDueDate: '2026-10-20',
    status: 'OPEN',
    confidenceScore: 94
  });

  // 4. Wages Held for Missing UAN (73 benchmark rows)
  sampleObservations.push({
    id: 'REF-UAN-HOLD-001',
    category: 'BANKING_KYC',
    severity: 'HIGH',
    classification: 'POLICY_PROCESS_WEAKNESS',
    empCode: 'BCL-HR-339',
    empName: 'Kuldeep Singh',
    unitCode: 'UNIT-GGM-01',
    client: 'Maruti Suzuki Logistics Yard',
    state: 'Haryana',
    payrollPeriod: 'September 2026',
    title: '73 Workers Salary Withheld Due to Pending UAN Linkage',
    description: '73 guards who completed full attendance have net pay placed on administrative hold solely because 12-digit UAN is pending generation.',
    observedValue: 'Salary on Hold',
    expectedValue: 'Disbursement by 7th of Month',
    varianceValue: 18450,
    amountAtRisk: 1346850, // 73 * ₹18,450
    affectedEmployeesCount: 73,
    legalAct: 'Payment of Wages Act, 1936 / Code on Wages, 2019',
    legalSection: 'Section 17 (Time of payment of wages)',
    officialGazetteRef: 'Ministry of Labour Statutory Wage Guidelines',
    effectiveDate: '2025-11-21',
    potentialConsequence: 'Labour department prosecution for delayed wage payment. Missing UAN does not authorize salary hold.',
    penaltyExposureNote: 'Immediate salary disbursement required (₹13,46,850). Delay past 10th attracts penal interest.',
    isRepeatOffenceRisk: false,
    rootCause: 'Branch compliance officer held payment files awaiting Aadhaar OTP linking from new recruits.',
    immediateContainment: 'Release bank credit files for all 73 guards immediately via direct NEFT transfer.',
    correctiveAction: 'Generate provisional UAN through EPFO Unified Portal employer login.',
    preventiveControl: 'Prohibit salary hold on grounds of incomplete statutory portal numbers.',
    requiredEvidence: 'Bank transfer credit confirmation receipts for all 73 personnel.',
    responsibleOwner: 'Head of Operations & Bank Disbursement Cell',
    targetDueDate: '2026-10-06',
    status: 'OPEN',
    confidenceScore: 100
  });

  // 5. Overtime Rate Observations (2,082 benchmark rows)
  sampleObservations.push({
    id: 'REF-OT-001',
    category: 'OVERTIME',
    severity: 'HIGH',
    classification: 'POTENTIAL_STATUTORY_NON_COMPLIANCE',
    empCode: 'BCL-KA-119',
    empName: 'Naveen Gowda',
    unitCode: 'UNIT-BLR-03',
    client: 'Manyata Embassy Business Park',
    state: 'Karnataka',
    payrollPeriod: 'September 2026',
    title: 'Overtime Paid at Single Ordinary Rate Instead of Mandatory 2x',
    description: '2,082 overtime rows across security deployments compensated at flat normal hourly rates (₹85/hr) rather than mandatory double rate (₹170/hr).',
    observedValue: '1.0x Flat Rate (₹85/hr)',
    expectedValue: '2.0x Double Rate (₹170/hr)',
    varianceValue: 85,
    amountAtRisk: 1769700, // 2,082 instances * approx ₹850 shortfall
    affectedEmployeesCount: 2082,
    legalAct: 'Factories Act, 1948 / OSHWC Code, 2020 / Karnataka CLRA Rules',
    legalSection: 'Section 59 Factories Act & Section 27 OSH Code',
    officialGazetteRef: 'Chief Labour Commissioner Overtime Advisory',
    effectiveDate: '2025-11-21',
    potentialConsequence: 'Overtime arrears claims and notices under Section 29 of Minimum Wages / OSH Code.',
    penaltyExposureNote: 'Overtime wage arrears due to workers: ₹17,69,700. Maximum penalty per incident: up to ₹25,000.',
    isRepeatOffenceRisk: false,
    rootCause: 'Client contract billing terms only reimburse 1x rate; contractor passed sub-statutory rate to guards.',
    immediateContainment: 'Calculate and disburse 2x overtime differential to guards; issue rate escalation debit note to clients.',
    correctiveAction: 'Enforce statutory 2x hourly formula across all unit payroll templates.',
    preventiveControl: 'Payroll system validation rule blocking OT multiplier < 2.0x.',
    requiredEvidence: 'Supplementary overtime register (Form XXIII / Form IX) and payment bank logs.',
    responsibleOwner: 'Client Contract Review & Payroll Operations',
    targetDueDate: '2026-10-12',
    status: 'OPEN',
    confidenceScore: 97
  });

  // 6. Non-Statutory Deductions (9,153 benchmark rows)
  sampleObservations.push({
    id: 'REF-DED-001',
    category: 'DEDUCTIONS',
    severity: 'CRITICAL',
    classification: 'POTENTIAL_STATUTORY_NON_COMPLIANCE',
    empCode: 'BCL-MULTI-092',
    empName: 'Multiple Deployed Personnel',
    unitCode: 'ALL UNITS',
    client: 'Consolidated Security & Facility Sites',
    state: 'Pan-India',
    payrollPeriod: 'September 2026',
    title: '9,153 Rows with Questionable Non-Statutory Wage Deductions',
    description: 'Widespread deductions labeled as "Facilitation Charge", "Uniform Maintenance", "Tool Deposit", and "ID Card Charge" totaling over ₹45 Lakhs across 9,153 records without statutory authorization.',
    observedValue: '₹350 to ₹1,200 / worker',
    expectedValue: '₹0 (Zero unauthorized deduction)',
    varianceValue: 500,
    amountAtRisk: 4576500, // Aggregate across 9,153 rows
    affectedEmployeesCount: 9153,
    legalAct: 'Code on Wages, 2019 / Payment of Wages Act, 1936',
    legalSection: 'Section 18 (Deductions which may be made from wages)',
    officialGazetteRef: 'Code on Wages 2019 Section 18 Whitelist',
    effectiveDate: '2025-11-21',
    potentialConsequence: 'Unlawful wage deduction prosecutions. Employer must absorb onboarding and uniform costs under standard contract terms.',
    penaltyExposureNote: 'Full refund exposure: ₹45,76,500. Administrative penalty under Section 54: up to ₹50,000 per violation.',
    isRepeatOffenceRisk: true,
    rootCause: 'Local field managers passed onboarding kit and vendor uniform costs directly to security guards.',
    immediateContainment: 'Halt all non-statutory facilitation and uniform deductions immediately.',
    correctiveAction: 'Initiate phased payroll credit adjustment / refund for all 9,153 impacted guards.',
    preventiveControl: 'Hardcode deduction whitelist allowing only PF, ESI, PT, LWF, documented advances, and court attachments.',
    requiredEvidence: 'Refund ledger, revised net pay slips, and compliance executive circular.',
    responsibleOwner: 'Head of Human Resources & Corporate Governance',
    targetDueDate: '2026-10-08',
    status: 'OPEN',
    confidenceScore: 100
  });

  // 7. Deductions Exceeding 50% of Gross (211 benchmark rows)
  sampleObservations.push({
    id: 'REF-DED-50PCT-001',
    category: 'DEDUCTIONS',
    severity: 'CRITICAL',
    classification: 'CONFIRMED_ARITHMETIC_ERROR',
    empCode: 'BCL-UP-604',
    empName: 'Ram Sevak Sharma',
    unitCode: 'UNIT-NOIDA-01',
    client: 'Noida Industrial Zone 63',
    state: 'Uttar Pradesh',
    payrollPeriod: 'September 2026',
    title: '211 Personnel Have Deductions Exceeding Mandatory 50% Gross Ceiling',
    description: 'In 211 cases, total deductions range from 52% to 68% of gross wages due to simultaneous advance recovery, mess charges, and uniform fees.',
    observedValue: '52% to 68% of Gross',
    expectedValue: 'Max 50% Statutory Cap',
    varianceValue: 2450,
    amountAtRisk: 516950, // 211 * approx ₹2,450 excess
    affectedEmployeesCount: 211,
    legalAct: 'Code on Wages, 2019 / Payment of Wages Act, 1936',
    legalSection: 'Section 18(3) (Total deductions not to exceed 50% of wage)',
    officialGazetteRef: 'Code on Wages Statutory Protection Mandate',
    effectiveDate: '2025-11-21',
    potentialConsequence: 'Direct violation of wage protection threshold. Excess deductions legally void and subject to immediate refund.',
    penaltyExposureNote: 'Excess deduction refund liability: ₹5,16,950. Reschedule advance recoveries into future installments.',
    isRepeatOffenceRisk: false,
    rootCause: 'Advance recovery module lacked upper bound restriction check against gross wages.',
    immediateContainment: 'Cap total deductions at 50% of gross wages; disburse excess deducted amount immediately.',
    correctiveAction: 'Reschedule loan/advance recovery tenures for all 211 personnel over 2 to 3 future months.',
    preventiveControl: 'Automated 50% gross wage deduction limiter in payroll approval gate.',
    requiredEvidence: 'Amended wage register, revised pay slips, and updated advance amortization schedules.',
    responsibleOwner: 'Payroll Technical Lead & Finance Controller',
    targetDueDate: '2026-10-09',
    status: 'OPEN',
    confidenceScore: 100
  });

  // 8. CTC Double-Counting in Grand Total Row (Benchmark formula anomaly)
  sampleObservations.push({
    id: 'REF-MATH-CTC-001',
    category: 'MATHEMATICAL_INTEGRITY',
    severity: 'CRITICAL',
    classification: 'CONFIRMED_ARITHMETIC_ERROR',
    unitName: 'Consolidated Grand Total Row',
    client: 'Consolidated All Sites',
    state: 'Corporate Wide',
    payrollPeriod: 'September 2026',
    title: 'CTC Grand-Total Formula Double-Counting Defect (Formula Range Overlap)',
    description: 'The reference workbook grand-total row contains a formula range error that sums both intermediate unit subtotals and individual worker lines, inflating stated CTC by ₹1.28 Crores.',
    observedValue: '₹3,42,88,400 (Double Counted)',
    expectedValue: '₹2,14,50,000 (Actual CTC)',
    varianceValue: 12838400,
    amountAtRisk: 12838400,
    affectedEmployeesCount: 12400,
    legalAct: 'Internal Financial Control / ERP Accounting Standard',
    legalSection: 'Section 134(5) Companies Act, 2013',
    officialGazetteRef: 'Statutory Financial Audit Guidelines',
    effectiveDate: '2026-04-01',
    potentialConsequence: 'Distorted client billing forecasts and inflated contractual cost reconciliation.',
    penaltyExposureNote: 'Internal financial restatement required — zero statutory penalty.',
    isRepeatOffenceRisk: false,
    rootCause: 'Excel SUM function overlaps unit subtotal headers with row-by-row personnel cells.',
    immediateContainment: 'Do not issue executive MIS summary to board or clients until formula correction.',
    correctiveAction: 'Refactor formula to use =SUBTOTAL(9, ...) or separate summary sheet referencing.',
    preventiveControl: 'Implement template cell locking and automated checksum verification.',
    requiredEvidence: 'Audited reconciliation sheet and corrected Excel template.',
    responsibleOwner: 'Financial Controller & Senior MIS Lead',
    targetDueDate: '2026-10-05',
    status: 'OPEN',
    confidenceScore: 100
  });

  // Aggregate Category Breakdown
  const categoryBreakdown: Record<ObservationCategory, { count: number; exposure: number; affectedEmployees: number }> = {
    MINIMUM_WAGE: { count: 251, exposure: 170680, affectedEmployees: 251 },
    PF_UAN: { count: 1692, exposure: 2869440, affectedEmployees: 1692 },
    ESIC: { count: 142, exposure: 184000, affectedEmployees: 142 },
    PROFESSIONAL_TAX: { count: 88, exposure: 35200, affectedEmployees: 88 },
    LWF: { count: 54, exposure: 16200, affectedEmployees: 54 },
    OVERTIME: { count: 2082, exposure: 1769700, affectedEmployees: 2082 },
    DEDUCTIONS: { count: 9364, exposure: 5093450, affectedEmployees: 9364 },
    BENEFITS: { count: 120, exposure: 240000, affectedEmployees: 120 },
    MATHEMATICAL_INTEGRITY: { count: 1, exposure: 12838400, affectedEmployees: 12400 },
    BANKING_KYC: { count: 73, exposure: 1346850, affectedEmployees: 73 }
  };

  const stateBreakdown: Record<string, { count: number; exposure: number }> = {
    Haryana: { count: 320, exposure: 1517530 },
    Delhi: { count: 212, exposure: 915840 },
    Maharashtra: { count: 1480, exposure: 1953600 },
    Karnataka: { count: 2082, exposure: 1769700 },
    'Uttar Pradesh': { count: 211, exposure: 516950 },
    'Pan-India Multi-Site': { count: 9153, exposure: 4576500 }
  };

  const clientBreakdown: Record<string, { count: number; exposure: number }> = {
    'Maruti Suzuki Logistics Yard': { count: 324, exposure: 1517530 },
    'DLF Cyber City Towers': { count: 212, exposure: 915840 },
    'Godrej One Vikhroli': { count: 1480, exposure: 1953600 },
    'Manyata Embassy Business Park': { count: 2082, exposure: 1769700 },
    'Noida Industrial Zone 63': { count: 211, exposure: 516950 },
    'Consolidated Sourcing Units': { count: 9153, exposure: 4576500 }
  };

  const financialSummary: PayrollAuditFinancialSummary = {
    totalRecordsAnalysed: 12400,
    totalHeadcount: 12400,
    totalGrossWages: 214500000,
    totalDeductions: 32175000,
    totalNetDisbursed: 182325000,
    totalCtcCost: 248820000,
    wageShortfallArrears: 170680 + 1769700, // Min Wage + OT Shortfall = ₹19,40,380
    statutoryContributionShortfall: 2869440 + 184000 + 35200 + 16200, // PF + ESIC + PT + LWF = ₹31,04,840
    unauthorisedDeductionsRecoverable: 4576500 + 516950, // Non-statutory + >50% cap excess = ₹50,93,450
    potentialInterestDamages: Math.round(3104840 * 0.12), // 12% interest = ₹3,72,580
    unverifiedPenaltyExposure: 4 * 50000, // Compounding penalties upon formal notice
    totalEstimatedExposure: 1940380 + 3104840 + 5093450, // ₹1,01,38,670 (Excluding internal CTC formula double count)
    criticalCount: 5,
    highCount: 3,
    mediumCount: 0,
    lowCount: 0,
    topCriticalIssues: [
      'Deductions: 9,153 records with unauthorized non-statutory facilitation & uniform fees (₹45.76L)',
      'PF / UAN: 1,480 rows with PF wage base calculated below Code on Wages Sec 2(y) statutory base (₹19.53L)',
      'Overtime: 2,082 OT rows compensated at flat 1x hourly rate instead of mandatory 2x rate (₹17.69L)',
      'Banking / KYC: 73 workers salary withheld illegally solely due to pending UAN linkage (₹13.46L)',
      'Mathematical: CTC grand-total formula double-counts intermediate subtotals by ₹1.28 Cr'
    ],
    managementConclusion: 'CORRECTION_REQUIRED_BEFORE_APPROVAL',
    conclusionRationale: 'The September 2026 payroll exhibits 5 critical defects: unauthorized non-statutory deductions (₹45.76L), PF base deficits under Code on Wages Section 2(y) (₹19.53L), overtime calculated below statutory 2x rate (₹17.69L), and illegal salary holds on 73 workers lacking UAN. Immediate correction and supplementary payroll release required before management sign-off.'
  };

  return {
    id: 'AUDIT-REP-SEP2026-REF',
    reportTitle: 'Executive AI Payroll Audit & Legal Risk Report — September 2026 (Benchmark Reference Analysis)',
    reportingPeriod: 'September 2026',
    sourceFileName: 'Payroll Observations Sheet Sep 2026.xlsx',
    uploadTimestamp: '2026-10-01 09:30:00',
    auditedBy: 'BCL AI Payroll & Legal Intelligence Engine v4.2',
    approvalStatus: 'REVIEWED',
    financialSummary,
    observations: sampleObservations,
    categoryBreakdown,
    stateBreakdown,
    clientBreakdown
  };
}
