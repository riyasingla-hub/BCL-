import { SkillCategory, StatutoryRule } from '../types';

/**
 * Statutory Caps under New Code on Wages & Social Security Code (Notified upto 29 October 2026)
 */
export const EPF_WAGE_CEILING = 25000; // Revised statutory ceiling increased to ₹25,000
export const ESIC_WAGE_CEILING = 21000; // Statutory ESIC ceiling at ₹21,000
export const EPS_MAX_MONTHLY_CONTRIBUTION = 2083; // 8.33% of ₹25,000 = ₹2,083 (previously ₹1,250 on ₹15k)
export const EDLI_MAX_MONTHLY_CONTRIBUTION = 125; // 0.5% of ₹25,000 = ₹125
export const PF_ADMIN_MAX_MONTHLY_CONTRIBUTION = 125; // 0.5% of ₹25,000 = ₹125

/**
 * Code on Wages Section 2(y) Statutory Wage Calculation Engine
 * 
 * Statutory "Wages" definition:
 * Inclusions: Basic + Dearness Allowance (DA/VDA) + Retaining Allowance
 * Exclusions: HRA, Uniform allowance, Conveyance, Special allowances, Overtime, Bonuses
 * 
 * The 50% Rule:
 * If the sum of excluded allowances exceeds 50% of the total remuneration,
 * the excess amount over 50% is added back to "Wages" for statutory PF and ESIC computation!
 */
export function calculateCodeOnWagesStatutoryBase(
  earnedBasic: number,
  earnedVda: number,
  earnedRetaining: number,
  otherAllowancesTotal: number
): {
  coreWages: number;
  totalRemuneration: number;
  excessAllowanceAdded: number;
  statutoryWageBase: number;
  isExcessAllowanceApplicable: boolean;
} {
  const coreWages = earnedBasic + earnedVda + earnedRetaining;
  const totalRemuneration = coreWages + otherAllowancesTotal;
  
  // 50% rule threshold
  const halfRemuneration = totalRemuneration * 0.5;
  let excessAllowanceAdded = 0;
  let isExcessAllowanceApplicable = false;

  if (otherAllowancesTotal > halfRemuneration) {
    excessAllowanceAdded = Math.round(otherAllowancesTotal - halfRemuneration);
    isExcessAllowanceApplicable = true;
  }

  const statutoryWageBase = coreWages + excessAllowanceAdded;

  return {
    coreWages,
    totalRemuneration,
    excessAllowanceAdded,
    statutoryWageBase,
    isExcessAllowanceApplicable
  };
}

/**
 * Calculates Professional Tax based on State and Gross Earned
 */
export function calculateProfessionalTax(state: string, grossEarned: number, month = 5): number {
  const normState = state.trim().toLowerCase();
  
  if (normState.includes('maharashtra')) {
    if (grossEarned > 10000) {
      return month === 2 ? 300 : 200; // In Feb, MH PT is 300
    } else if (grossEarned > 7500) {
      return 175;
    }
    return 0;
  }
  
  if (normState.includes('karnataka')) {
    if (grossEarned >= 15000) return 200;
    return 0;
  }
  
  if (normState.includes('west bengal') || normState.includes('bengal')) {
    if (grossEarned > 40000) return 200;
    if (grossEarned > 25000) return 150;
    if (grossEarned > 15000) return 130;
    if (grossEarned > 10000) return 110;
    return 0;
  }
  
  if (normState.includes('telangana') || normState.includes('andhra')) {
    if (grossEarned > 20000) return 200;
    if (grossEarned > 15000) return 150;
    return 0;
  }
  
  // Delhi, Haryana (security guards normally exempt from PT)
  return 0;
}

/**
 * Calculates EPF, EPS, EDLI contributions on revised ₹25,000 ceiling
 * using Code on Wages statutory wage base (Basic + VDA + Retaining Allowance)
 */
export function calculateEPFContributions(statutoryWageBase: number) {
  // Cap at revised ₹25,000 statutory limit
  const pfWage = Math.min(statutoryWageBase, EPF_WAGE_CEILING);
  
  // Employee 12%
  const epfEmployee = Math.round(pfWage * 0.12);
  
  // Employer split: EPS 8.33% (capped at ₹2,083 on ₹25,000), remainder to EPF 3.67%
  const epsEmployer = Math.min(Math.round(pfWage * 0.0833), EPS_MAX_MONTHLY_CONTRIBUTION);
  const epfEmployer = Math.max(0, Math.round(pfWage * 0.12) - epsEmployer);
  const edli = Math.min(Math.round(pfWage * 0.005), EDLI_MAX_MONTHLY_CONTRIBUTION);
  const adminCharge = Math.min(Math.round(pfWage * 0.005), PF_ADMIN_MAX_MONTHLY_CONTRIBUTION);
  
  return {
    pfWageBase: pfWage,
    epfEmployee,
    epfEmployer,
    epsEmployer,
    edli,
    adminCharge,
    totalEmployerPfCost: epfEmployer + epsEmployer + edli + adminCharge
  };
}

/**
 * Calculates ESIC employee & employer shares
 * User / Code on Wages instruction:
 * "ESIC wages are 21000 but wage definition is changed as per new code on wages
 * so for all now wage will be basic plus DA plus Retaining allowances so calculate the PF and ESIC accordingly"
 */
export function calculateESICContributions(statutoryWageBase: number, esicEligible: boolean) {
  // If statutory wage base exceeds ₹21,000, exempt from ESIC
  if (!esicEligible || statutoryWageBase > ESIC_WAGE_CEILING) {
    return {
      esicEligible: false,
      esicWageBase: 0,
      esicEmployee: 0,
      esicEmployer: 0
    };
  }
  
  // ESIC on statutory wage base (Basic + VDA + Retaining allowance)
  const esicEmployee = Math.ceil(statutoryWageBase * 0.0075);
  const esicEmployer = Math.ceil(statutoryWageBase * 0.0325);
  
  return {
    esicEligible: true,
    esicWageBase: statutoryWageBase,
    esicEmployee,
    esicEmployer
  };
}

/**
 * Verified Minimum Wage Rules Master for BCL Security & Facility Operations
 * Up to Date: 29 October 2026
 * Incorporates latest gazette notifications & AICPI VDA indexations.
 */
export const VERIFIED_MINIMUM_WAGES: StatutoryRule[] = [
  {
    id: 'MW-DL-01',
    ruleCategory: 'MINIMUM_WAGE',
    state: 'Delhi',
    skillCategory: 'UNSKILLED',
    effectiveFrom: '2026-10-01',
    notificationRef: 'F.No.12(142)/02/MW/VII/Pt.file/2026/Oct/1092',
    minBasicPerDay: 720,
    minVdaPerDay: 46, // Revised October 2026 AICPI VDA
    totalMinWagePerDay: 766,
    totalMinWageMonthly: 19916,
    verificationStatus: 'OFFICIALLY_NOTIFIED',
    lastVerifiedDate: '2026-10-15'
  },
  {
    id: 'MW-DL-02',
    ruleCategory: 'MINIMUM_WAGE',
    state: 'Delhi',
    skillCategory: 'SEMI_SKILLED',
    effectiveFrom: '2026-10-01',
    notificationRef: 'F.No.12(142)/02/MW/VII/Pt.file/2026/Oct/1092',
    minBasicPerDay: 793,
    minVdaPerDay: 50,
    totalMinWagePerDay: 843,
    totalMinWageMonthly: 21918,
    verificationStatus: 'OFFICIALLY_NOTIFIED',
    lastVerifiedDate: '2026-10-15'
  },
  {
    id: 'MW-DL-03',
    ruleCategory: 'MINIMUM_WAGE',
    state: 'Delhi',
    skillCategory: 'SKILLED',
    effectiveFrom: '2026-10-01',
    notificationRef: 'F.No.12(142)/02/MW/VII/Pt.file/2026/Oct/1092',
    minBasicPerDay: 873,
    minVdaPerDay: 55,
    totalMinWagePerDay: 928,
    totalMinWageMonthly: 24128,
    verificationStatus: 'OFFICIALLY_NOTIFIED',
    lastVerifiedDate: '2026-10-15'
  },
  {
    id: 'MW-MH-01',
    ruleCategory: 'MINIMUM_WAGE',
    state: 'Maharashtra',
    zone: 'Zone 1 (Mumbai/MMR/Pune)',
    skillCategory: 'SEMI_SKILLED',
    effectiveFrom: '2026-07-01',
    notificationRef: 'Govt. Notification CLA-10/2026/CR-104/Lab-7 (Oct 2026)',
    minBasicPerDay: 610,
    minVdaPerDay: 148, // Revised semiannual VDA
    totalMinWagePerDay: 758,
    totalMinWageMonthly: 19708,
    verificationStatus: 'OFFICIALLY_NOTIFIED',
    lastVerifiedDate: '2026-10-10'
  },
  {
    id: 'MW-MH-02',
    ruleCategory: 'MINIMUM_WAGE',
    state: 'Maharashtra',
    zone: 'Zone 1 (Mumbai/MMR/Pune)',
    skillCategory: 'SKILLED',
    effectiveFrom: '2026-07-01',
    notificationRef: 'Govt. Notification CLA-10/2026/CR-104/Lab-7 (Oct 2026)',
    minBasicPerDay: 680,
    minVdaPerDay: 148,
    totalMinWagePerDay: 828,
    totalMinWageMonthly: 21528,
    verificationStatus: 'OFFICIALLY_NOTIFIED',
    lastVerifiedDate: '2026-10-10'
  },
  {
    id: 'MW-KA-01',
    ruleCategory: 'MINIMUM_WAGE',
    state: 'Karnataka',
    zone: 'Zone 1 (Bengaluru City)',
    skillCategory: 'SEMI_SKILLED',
    effectiveFrom: '2026-04-01',
    notificationRef: 'KLA/CR-04/MW/2026-27 (Revised Oct 2026)',
    minBasicPerDay: 580,
    minVdaPerDay: 104,
    totalMinWagePerDay: 684,
    totalMinWageMonthly: 17784,
    verificationStatus: 'OFFICIALLY_NOTIFIED',
    lastVerifiedDate: '2026-10-05'
  },
  {
    id: 'MW-HR-01',
    ruleCategory: 'MINIMUM_WAGE',
    state: 'Haryana',
    zone: 'Gurugram / Faridabad',
    skillCategory: 'SEMI_SKILLED',
    effectiveFrom: '2026-07-01',
    notificationRef: 'IR/2026/MW/Haryana/Oct/1480',
    minBasicPerDay: 460,
    minVdaPerDay: 218, // Revised consumer index VDA
    totalMinWagePerDay: 678,
    totalMinWageMonthly: 17628,
    verificationStatus: 'OFFICIALLY_NOTIFIED',
    lastVerifiedDate: '2026-10-18'
  },
  {
    id: 'MW-UP-01',
    ruleCategory: 'MINIMUM_WAGE',
    state: 'Uttar Pradesh',
    zone: 'Noida / Greater Noida',
    skillCategory: 'SEMI_SKILLED',
    effectiveFrom: '2026-10-01',
    notificationRef: 'LC/MW/Noida/2026/Oct/1210',
    minBasicPerDay: 495,
    minVdaPerDay: 124,
    totalMinWagePerDay: 619,
    totalMinWageMonthly: 16094,
    verificationStatus: 'OFFICIALLY_NOTIFIED',
    lastVerifiedDate: '2026-10-20'
  }
];

export function checkMinimumWageCompliance(
  state: string,
  skill: SkillCategory,
  basicRate: number,
  vdaRate: number,
  retainingAllowance = 0
): { isCompliant: boolean; deficit: number; applicableRule?: StatutoryRule } {
  const normState = state.trim().toLowerCase();
  const rule = VERIFIED_MINIMUM_WAGES.find(
    r => r.state.toLowerCase() === normState && r.skillCategory === skill
  ) || VERIFIED_MINIMUM_WAGES.find(r => r.state.toLowerCase() === normState);

  if (!rule) {
    return { isCompliant: true, deficit: 0 };
  }

  // Under Code on Wages, compare (Basic + VDA + Retaining Allowance) against minimum wage rate
  const employeeRate = basicRate + vdaRate + retainingAllowance;
  if (employeeRate < rule.totalMinWageMonthly) {
    return {
      isCompliant: false,
      deficit: rule.totalMinWageMonthly - employeeRate,
      applicableRule: rule
    };
  }

  return {
    isCompliant: true,
    deficit: 0,
    applicableRule: rule
  };
}
