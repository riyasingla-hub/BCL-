import {
  Employee,
  AttendanceRecord,
  PayrollRecord,
  EcrRecord,
  EsicContributionRecord,
  ChallanRecord,
  ClientRateCard,
  ComplianceObservation,
  AuditLogEntry,
  ERPConnectionConfig,
  OnlineServerConfig,
  ImportBatch
} from '../types';
import {
  calculateCodeOnWagesStatutoryBase,
  calculateEPFContributions,
  calculateESICContributions,
  calculateProfessionalTax,
  checkMinimumWageCompliance
} from '../utils/statutoryRules';

export const INITIAL_EMPLOYEES: Employee[] = [
  {
    id: 'EMP-001',
    empCode: 'BCL-1001',
    name: 'Rameshwar Singh',
    gender: 'MALE',
    joiningDate: '2023-03-15',
    status: 'ACTIVE',
    designation: 'Armed Security Guard',
    workerCategory: 'ARMED_GUARD',
    skillCategory: 'SKILLED',
    state: 'Delhi',
    branch: 'Delhi NCR Hub',
    client: 'DLF Cyber City Towers',
    site: 'Tower B & C Main Lobby',
    department: 'Manned Guarding',
    costCenter: 'CC-DLF-01',
    panNumber: 'ABCPS1234D',
    panVerified: true,
    aadhaarMasked: 'XXXX-XXXX-4819',
    aadhaarVerified: true,
    uan: '100918273645',
    uanVerified: true,
    esicIpNumber: '2019482710',
    esicEligible: false, // Statutory wage > 21,000
    bankAccount: '918237461928',
    bankIfsc: 'SBIN0001245',
    bankName: 'State Bank of India',
    basicRate: 18000,
    vdaRate: 6000,
    retainingAllowance: 1200,
    hraRate: 2500,
    uniformAllowance: 800,
    conveyanceAllowance: 1200,
    specialAllowance: 1500,
    grossSalaryRate: 31200,
    dataSource: 'ERP_DIRECT',
    sourceBatchId: 'SYNC-ERP-202605',
    lastUpdated: '2026-10-29 09:30:00'
  },
  {
    id: 'EMP-002',
    empCode: 'BCL-1002',
    name: 'Sunita Devi',
    gender: 'FEMALE',
    joiningDate: '2024-01-10',
    status: 'ACTIVE',
    designation: 'Lady Searcher / Security',
    workerCategory: 'LADY_GUARD',
    skillCategory: 'SEMI_SKILLED',
    state: 'Delhi',
    branch: 'Delhi NCR Hub',
    client: 'DLF Cyber City Towers',
    site: 'Access Gate 3',
    department: 'Manned Guarding',
    costCenter: 'CC-DLF-01',
    panNumber: 'BLPPD9821K',
    panVerified: true,
    aadhaarMasked: 'XXXX-XXXX-7123',
    aadhaarVerified: true,
    uan: '101293847561',
    uanVerified: true,
    esicIpNumber: '2019948273',
    esicEligible: true, // Gross <= 21,000
    bankAccount: '109283746519',
    bankIfsc: 'PUNB0124500',
    bankName: 'Punjab National Bank',
    basicRate: 15500,
    vdaRate: 5000,
    retainingAllowance: 400,
    hraRate: 0,
    uniformAllowance: 400,
    conveyanceAllowance: 0,
    specialAllowance: 0,
    grossSalaryRate: 21300,
    dataSource: 'EXCEL_UPLOAD',
    sourceBatchId: 'BATCH-EXCEL-01',
    lastUpdated: '2026-10-29 11:20:00'
  },
  {
    id: 'EMP-003',
    empCode: 'BCL-1003',
    name: 'Balwant Yadav',
    gender: 'MALE',
    joiningDate: '2022-08-01',
    status: 'ACTIVE',
    designation: 'Security Supervisor',
    workerCategory: 'SUPERVISOR',
    skillCategory: 'HIGHLY_SKILLED',
    state: 'Maharashtra',
    branch: 'Mumbai Central',
    client: 'Godrej One Vikhroli',
    site: 'Corporate Campus Alpha',
    department: 'Supervisory Operations',
    costCenter: 'CC-GDJ-09',
    panNumber: 'AYIPY7741M',
    panVerified: true,
    aadhaarMasked: 'XXXX-XXXX-1938',
    aadhaarVerified: true,
    uan: '100874629103',
    uanVerified: true,
    esicIpNumber: '2018374619',
    esicEligible: false,
    bankAccount: '50100293847162',
    bankIfsc: 'HDFC0000128',
    bankName: 'HDFC Bank',
    basicRate: 22000,
    vdaRate: 7000,
    retainingAllowance: 1500,
    hraRate: 4000,
    uniformAllowance: 1000,
    conveyanceAllowance: 2000,
    specialAllowance: 2000,
    grossSalaryRate: 39500,
    dataSource: 'ERP_DIRECT',
    sourceBatchId: 'SYNC-ERP-202605',
    lastUpdated: '2026-10-29 09:30:00'
  },
  {
    id: 'EMP-004',
    empCode: 'BCL-1004',
    name: 'Sachin Patil',
    gender: 'MALE',
    joiningDate: '2024-06-15',
    status: 'ACTIVE',
    designation: 'Commercial Security Guard',
    workerCategory: 'SECURITY_GUARD',
    skillCategory: 'SEMI_SKILLED',
    state: 'Maharashtra',
    branch: 'Mumbai Central',
    client: 'Godrej One Vikhroli',
    site: 'Basement Parking & Perimeter',
    department: 'Manned Guarding',
    costCenter: 'CC-GDJ-09',
    panNumber: 'BKPP84729L',
    panVerified: true,
    aadhaarMasked: 'XXXX-XXXX-6612',
    aadhaarVerified: true,
    uan: '101482910482',
    uanVerified: true,
    esicIpNumber: '2019384726',
    esicEligible: true,
    bankAccount: '302918274610',
    bankIfsc: 'ICIC0000045',
    bankName: 'ICICI Bank',
    basicRate: 14500,
    vdaRate: 4500,
    retainingAllowance: 500,
    hraRate: 0,
    uniformAllowance: 500,
    conveyanceAllowance: 0,
    specialAllowance: 0,
    grossSalaryRate: 20000,
    dataSource: 'ONLINE_SERVER',
    sourceBatchId: 'SYNC-PG-202605',
    lastUpdated: '2026-10-29 10:15:00'
  },
  {
    id: 'EMP-005',
    empCode: 'BCL-1005',
    name: 'Anand Kumar Jha',
    gender: 'MALE',
    joiningDate: '2025-02-01',
    status: 'ACTIVE',
    designation: 'Security Guard',
    workerCategory: 'SECURITY_GUARD',
    skillCategory: 'SEMI_SKILLED',
    state: 'Haryana',
    branch: 'Gurugram Operational Base',
    client: 'Maruti Suzuki Logistics Yard',
    site: 'Manesar Logistics Bay 4',
    department: 'Manned Guarding',
    costCenter: 'CC-MSIL-04',
    panNumber: 'BKPPA1029R',
    panVerified: false, // Notice: Gap for KYC
    aadhaarMasked: 'XXXX-XXXX-3829',
    aadhaarVerified: true,
    uan: '', // Notice: Missing UAN Gap!
    uanVerified: false,
    esicIpNumber: '2019882736',
    esicEligible: true,
    bankAccount: '628192837461',
    bankIfsc: 'BARB0GURBAN',
    bankName: 'Bank of Baroda',
    basicRate: 12500,
    vdaRate: 4000,
    retainingAllowance: 300, // Total = 16,800 < Haryana Oct 2026 Min wage (17,628) -> Deficit Alert!
    hraRate: 0,
    uniformAllowance: 400,
    conveyanceAllowance: 0,
    specialAllowance: 0,
    grossSalaryRate: 17200,
    dataSource: 'EXCEL_UPLOAD',
    sourceBatchId: 'BATCH-EXCEL-01',
    lastUpdated: '2026-10-29 11:20:00'
  },
  {
    id: 'EMP-006',
    empCode: 'BCL-1006',
    name: 'Kavita Kumari',
    gender: 'FEMALE',
    joiningDate: '2024-11-01',
    status: 'ACTIVE',
    designation: 'Housekeeping Supervisor',
    workerCategory: 'HOUSEKEEPING',
    skillCategory: 'SKILLED',
    state: 'Karnataka',
    branch: 'Bengaluru South Base',
    client: 'Prestige Tech Park Hub',
    site: 'Block 2 Corporate Suites',
    department: 'Soft Facility Services',
    costCenter: 'CC-PTP-02',
    panNumber: 'CYKPK9018P',
    panVerified: true,
    aadhaarMasked: 'XXXX-XXXX-9901',
    aadhaarVerified: true,
    uan: '101384729182',
    uanVerified: true,
    esicIpNumber: '2018847291',
    esicEligible: true,
    bankAccount: '04820100029384',
    bankIfsc: 'CNRB0001092',
    bankName: 'Canara Bank',
    basicRate: 14000,
    vdaRate: 4200,
    retainingAllowance: 600,
    hraRate: 1200,
    uniformAllowance: 600,
    conveyanceAllowance: 0,
    specialAllowance: 0,
    grossSalaryRate: 20600,
    dataSource: 'ERP_DIRECT',
    sourceBatchId: 'SYNC-ERP-202605',
    lastUpdated: '2026-10-29 09:30:00'
  },
  {
    id: 'EMP-007',
    empCode: 'BCL-1007',
    name: 'Nagaraj Gowda',
    gender: 'MALE',
    joiningDate: '2023-09-12',
    status: 'ACTIVE',
    designation: 'Head Security Guard',
    workerCategory: 'HEAD_GUARD',
    skillCategory: 'SKILLED',
    state: 'Karnataka',
    branch: 'Bengaluru South Base',
    client: 'Prestige Tech Park Hub',
    site: 'Visitor Management Gate 1',
    department: 'Manned Guarding',
    costCenter: 'CC-PTP-02',
    panNumber: 'BGTPG8172F',
    panVerified: true,
    aadhaarMasked: 'XXXX-XXXX-2049',
    aadhaarVerified: true,
    uan: '101182746193',
    uanVerified: true,
    esicIpNumber: '2018746192',
    esicEligible: true,
    bankAccount: '110293847561',
    bankIfsc: 'SBIN0008472',
    bankName: 'State Bank of India',
    basicRate: 14500,
    vdaRate: 4000,
    retainingAllowance: 500,
    hraRate: 1000,
    uniformAllowance: 500,
    conveyanceAllowance: 0,
    specialAllowance: 0,
    grossSalaryRate: 20500,
    dataSource: 'ERP_DIRECT',
    sourceBatchId: 'SYNC-ERP-202605',
    lastUpdated: '2026-10-29 09:30:00'
  },
  {
    id: 'EMP-008',
    empCode: 'BCL-1008',
    name: 'Deepak Sharma',
    gender: 'MALE',
    joiningDate: '2024-04-01',
    status: 'ACTIVE',
    designation: 'Facility Operations Lead',
    workerCategory: 'FACILITY_MANAGER',
    skillCategory: 'HIGHLY_SKILLED',
    state: 'Delhi',
    branch: 'Delhi NCR Hub',
    client: 'TCS Olympus Campus',
    site: 'Facility Operations Wing',
    department: 'Operations',
    costCenter: 'CC-TCS-07',
    panNumber: 'AAEPD4819Q',
    panVerified: true,
    aadhaarMasked: 'XXXX-XXXX-8374',
    aadhaarVerified: true,
    uan: '100748291038',
    uanVerified: true,
    esicIpNumber: '',
    esicEligible: false,
    bankAccount: '001928374619',
    bankIfsc: 'KKBK0000192',
    bankName: 'Kotak Mahindra Bank',
    basicRate: 28000,
    vdaRate: 8000,
    retainingAllowance: 2000,
    hraRate: 5000,
    uniformAllowance: 1200,
    conveyanceAllowance: 2800,
    specialAllowance: 3000,
    grossSalaryRate: 50000,
    dataSource: 'ERP_DIRECT',
    sourceBatchId: 'SYNC-ERP-202605',
    lastUpdated: '2026-10-29 09:30:00'
  }
];

export const INITIAL_ATTENDANCE: AttendanceRecord[] = [
  {
    id: 'ATT-1001',
    empCode: 'BCL-1001',
    monthYear: '2026-05',
    totalDays: 31,
    presentDays: 26,
    weeklyOffs: 4,
    paidHolidays: 1,
    paidLeaveDays: 0,
    lossOfPayDays: 0,
    payableDays: 31,
    overtimeHours: 16,
    shiftMismatchCount: 0,
    missingPunches: 0,
    dataSource: 'ERP_DIRECT'
  },
  {
    id: 'ATT-1002',
    empCode: 'BCL-1002',
    monthYear: '2026-05',
    totalDays: 31,
    presentDays: 24,
    weeklyOffs: 4,
    paidHolidays: 1,
    paidLeaveDays: 1,
    lossOfPayDays: 1,
    payableDays: 30,
    overtimeHours: 8,
    shiftMismatchCount: 1,
    missingPunches: 0,
    dataSource: 'EXCEL_UPLOAD'
  },
  {
    id: 'ATT-1003',
    empCode: 'BCL-1003',
    monthYear: '2026-05',
    totalDays: 31,
    presentDays: 26,
    weeklyOffs: 4,
    paidHolidays: 1,
    paidLeaveDays: 0,
    lossOfPayDays: 0,
    payableDays: 31,
    overtimeHours: 24,
    shiftMismatchCount: 0,
    missingPunches: 0,
    dataSource: 'ERP_DIRECT'
  },
  {
    id: 'ATT-1004',
    empCode: 'BCL-1004',
    monthYear: '2026-05',
    totalDays: 31,
    presentDays: 23,
    weeklyOffs: 4,
    paidHolidays: 1,
    paidLeaveDays: 0,
    lossOfPayDays: 3,
    payableDays: 28,
    overtimeHours: 12,
    shiftMismatchCount: 2,
    missingPunches: 1,
    dataSource: 'ONLINE_SERVER'
  },
  {
    id: 'ATT-1005',
    empCode: 'BCL-1005',
    monthYear: '2026-05',
    totalDays: 31,
    presentDays: 25,
    weeklyOffs: 4,
    paidHolidays: 1,
    paidLeaveDays: 0,
    lossOfPayDays: 1,
    payableDays: 30,
    overtimeHours: 20,
    shiftMismatchCount: 0,
    missingPunches: 2, // Biometric mismatch
    dataSource: 'EXCEL_UPLOAD'
  },
  {
    id: 'ATT-1006',
    empCode: 'BCL-1006',
    monthYear: '2026-05',
    totalDays: 31,
    presentDays: 25,
    weeklyOffs: 4,
    paidHolidays: 1,
    paidLeaveDays: 1,
    lossOfPayDays: 0,
    payableDays: 31,
    overtimeHours: 0,
    shiftMismatchCount: 0,
    missingPunches: 0,
    dataSource: 'ERP_DIRECT'
  },
  {
    id: 'ATT-1007',
    empCode: 'BCL-1007',
    monthYear: '2026-05',
    totalDays: 31,
    presentDays: 26,
    weeklyOffs: 4,
    paidHolidays: 1,
    paidLeaveDays: 0,
    lossOfPayDays: 0,
    payableDays: 31,
    overtimeHours: 10,
    shiftMismatchCount: 0,
    missingPunches: 0,
    dataSource: 'ERP_DIRECT'
  },
  {
    id: 'ATT-1008',
    empCode: 'BCL-1008',
    monthYear: '2026-05',
    totalDays: 31,
    presentDays: 26,
    weeklyOffs: 4,
    paidHolidays: 1,
    paidLeaveDays: 0,
    lossOfPayDays: 0,
    payableDays: 31,
    overtimeHours: 0,
    shiftMismatchCount: 0,
    missingPunches: 0,
    dataSource: 'ERP_DIRECT'
  }
];

export function generatePayrollFromRecords(
  employees: Employee[],
  attendances: AttendanceRecord[],
  monthYear = '2026-05'
): PayrollRecord[] {
  return employees.map(emp => {
    const att = attendances.find(a => a.empCode === emp.empCode) || {
      payableDays: 30,
      totalDays: 31,
      overtimeHours: 0,
      dataSource: emp.dataSource
    };

    const ratio = att.payableDays / (att.totalDays || 31);
    const earnedBasic = Math.round(emp.basicRate * ratio);
    const earnedVda = Math.round(emp.vdaRate * ratio);
    const earnedRetainingAllowance = Math.round((emp.retainingAllowance || 0) * ratio);
    const earnedHra = Math.round(emp.hraRate * ratio);
    const earnedUniform = Math.round(emp.uniformAllowance * ratio);
    const earnedConveyance = Math.round(emp.conveyanceAllowance * ratio);
    const earnedSpecial = Math.round(emp.specialAllowance * ratio);

    // Overtime hourly calculation: 2x hourly wage rate under Code on Wages
    const dailyWage = (emp.basicRate + emp.vdaRate + (emp.retainingAllowance || 0)) / 26;
    const hourlyOtRate = (dailyWage / 8) * 2;
    const earnedOvertimeWage = Math.round(att.overtimeHours * hourlyOtRate);

    const grossEarned =
      earnedBasic +
      earnedVda +
      earnedRetainingAllowance +
      earnedHra +
      earnedUniform +
      earnedConveyance +
      earnedSpecial +
      earnedOvertimeWage;

    // Code on Wages (Section 2(y)) Statutory Wage Base:
    // Core = Basic + VDA + Retaining Allowance
    // Other allowances = HRA + Uniform + Conveyance + Special + Overtime
    const otherAllowances = earnedHra + earnedUniform + earnedConveyance + earnedSpecial + earnedOvertimeWage;
    const wageBaseCalc = calculateCodeOnWagesStatutoryBase(
      earnedBasic,
      earnedVda,
      earnedRetainingAllowance,
      otherAllowances
    );

    // PF calculations with revised ₹25,000 ceiling
    const pf = calculateEPFContributions(wageBaseCalc.statutoryWageBase);

    // ESIC calculations with ₹21,000 ceiling evaluated on Code on Wages statutory base
    const esic = calculateESICContributions(wageBaseCalc.statutoryWageBase, emp.esicEligible);

    // Professional Tax
    const pt = calculateProfessionalTax(emp.state, grossEarned, 5);

    // LWF (Labour welfare fund)
    const lwfEmp = emp.state.toLowerCase().includes('maharashtra') ? 12 : 6;
    const lwfEmplr = emp.state.toLowerCase().includes('maharashtra') ? 36 : 18;

    const totalDeductions = pf.epfEmployee + esic.esicEmployee + pt + lwfEmp;
    const netPay = grossEarned - totalDeductions;

    const totalCtcCost = grossEarned + pf.totalEmployerPfCost + esic.esicEmployer + lwfEmplr;

    // Min wage compliance incorporating Retaining Allowance under Code on Wages
    const mwCheck = checkMinimumWageCompliance(
      emp.state,
      emp.skillCategory,
      emp.basicRate,
      emp.vdaRate,
      emp.retainingAllowance
    );

    return {
      id: `PAY-${emp.empCode}-${monthYear}`,
      empCode: emp.empCode,
      empName: emp.name,
      monthYear,
      designation: emp.designation,
      state: emp.state,
      client: emp.client,
      site: emp.site,
      payableDays: att.payableDays,
      totalMonthDays: att.totalDays || 31,
      overtimeHours: att.overtimeHours,
      earnedBasic,
      earnedVda,
      earnedRetainingAllowance,
      earnedHra,
      earnedUniform,
      earnedConveyance,
      earnedSpecial,
      earnedOvertimeWage,
      grossEarned,
      statutoryWageBase: wageBaseCalc.statutoryWageBase,
      isExcessAllowanceApplicable: wageBaseCalc.isExcessAllowanceApplicable,
      pfWageBase: pf.pfWageBase,
      esicWageBase: esic.esicWageBase,
      epfEmployee: pf.epfEmployee,
      esicEmployee: esic.esicEmployee,
      professionalTax: pt,
      labourWelfareFundEmp: lwfEmp,
      canteenDeductions: 0,
      uniformDeductions: 0,
      salaryAdvanceRecovery: 0,
      totalDeductions,
      netPay,
      epfEmployerShare: pf.epfEmployer,
      epsEmployerShare: pf.epsEmployer,
      edliContribution: pf.edli,
      pfAdminCharges: pf.adminCharge,
      esicEmployerShare: esic.esicEmployer,
      labourWelfareFundEmplr: lwfEmplr,
      totalCtcCost,
      isMinimumWageCompliant: mwCheck.isCompliant,
      minWageDeficit: mwCheck.deficit,
      payrollStatus: 'MAKER_CHECKED',
      dataSource: emp.dataSource
    };
  });
}

export const INITIAL_ECR_RECORDS: EcrRecord[] = [
  {
    id: 'ECR-001',
    uan: '100918273645',
    memberId: 'DLCPM00982710001001',
    memberName: 'Rameshwar Singh',
    grossWages: 31200,
    epfWages: 25000, // Revised ₹25,000 ceiling
    epsWages: 25000,
    edliWages: 25000,
    eeShareRemitted: 3000, // 12% of 25,000
    epsRemitted: 2083, // 8.33% capped at 2,083
    erShareRemitted: 917, // 3.67%
    ncpDays: 0,
    refundOfAdvances: 0,
    monthYear: '2026-05'
  },
  {
    id: 'ECR-002',
    uan: '101293847561',
    memberId: 'DLCPM00982710001002',
    memberName: 'Sunita Devi',
    grossWages: 21300,
    epfWages: 20900, // Basic + VDA + Retaining
    epsWages: 20900,
    edliWages: 20900,
    eeShareRemitted: 2508, // 12% of 20,900
    epsRemitted: 1741, // 8.33%
    erShareRemitted: 767,
    ncpDays: 1,
    refundOfAdvances: 0,
    monthYear: '2026-05'
  },
  {
    id: 'ECR-003',
    uan: '100874629103',
    memberId: 'MHBAN00874610001003',
    memberName: 'Balwant Yadav',
    grossWages: 39500,
    epfWages: 25000, // Capped at revised ₹25,000 ceiling
    epsWages: 25000,
    edliWages: 25000,
    eeShareRemitted: 3000,
    epsRemitted: 2083,
    erShareRemitted: 917,
    ncpDays: 0,
    refundOfAdvances: 0,
    monthYear: '2026-05'
  },
  {
    id: 'ECR-004',
    uan: '101482910482',
    memberId: 'MHBAN00874610001004',
    memberName: 'Sachin Patil',
    grossWages: 20000,
    epfWages: 19500,
    epsWages: 19500,
    edliWages: 19500,
    eeShareRemitted: 2340,
    epsRemitted: 1624,
    erShareRemitted: 716,
    ncpDays: 3,
    refundOfAdvances: 0,
    monthYear: '2026-05'
  }
];

export const INITIAL_ESIC_RECORDS: EsicContributionRecord[] = [
  {
    id: 'ESI-001',
    ipNumber: '2019948273',
    ipName: 'Sunita Devi',
    totalDays: 30,
    totalWages: 20900, // Code on Wages base: Basic + VDA + Retaining
    employeeContribution: 157, // 0.75% of 20,900
    employerContribution: 680, // 3.25% of 20,900
    monthYear: '2026-05'
  },
  {
    id: 'ESI-002',
    ipNumber: '2019384726',
    ipName: 'Sachin Patil',
    totalDays: 28,
    totalWages: 19500,
    employeeContribution: 147,
    employerContribution: 634,
    monthYear: '2026-05'
  },
  {
    id: 'ESI-003',
    ipNumber: '2019882736',
    ipName: 'Anand Kumar Jha',
    totalDays: 30,
    totalWages: 16800,
    employeeContribution: 126,
    employerContribution: 546,
    monthYear: '2026-05'
  },
  {
    id: 'ESI-004',
    ipNumber: '2018847291',
    ipName: 'Kavita Kumari',
    totalDays: 31,
    totalWages: 18800,
    employeeContribution: 141,
    employerContribution: 611,
    monthYear: '2026-05'
  }
];

export const INITIAL_CHALLANS: ChallanRecord[] = [
  {
    id: 'CHAL-01',
    challanNumber: 'CH-PF-202604-01',
    trrnNumber: '3192604018928',
    statutoryType: 'EPF_ECR',
    monthYear: '2026-04',
    establishmentId: 'DLCPM0098271000',
    establishmentName: 'BCL Secure Premises Pvt Ltd - Delhi RO',
    branch: 'Delhi NCR Hub',
    dueDate: '2026-05-15',
    paymentDate: '2026-05-12',
    challanAmount: 184500,
    paidAmount: 184500,
    outstandingAmount: 0,
    paymentReference: 'CRN9182746190',
    paymentStatus: 'PAID',
    reconciledWithPayroll: true,
    varianceAmount: 0,
    responsibleOwner: 'Sanjay Sharma (Compliance Head)',
    evidenceDocumentName: 'TRRN_3192604018928_Receipt.pdf'
  },
  {
    id: 'CHAL-02',
    challanNumber: 'CH-ESI-202604-01',
    statutoryType: 'ESIC',
    monthYear: '2026-04',
    establishmentId: '20000987162540001',
    establishmentName: 'BCL Secure Premises Pvt Ltd - Delhi RO',
    branch: 'Delhi NCR Hub',
    dueDate: '2026-05-15',
    paymentDate: '2026-05-14',
    challanAmount: 62400,
    paidAmount: 62400,
    outstandingAmount: 0,
    paymentReference: 'CP2918374619',
    paymentStatus: 'PAID',
    reconciledWithPayroll: true,
    varianceAmount: 0,
    responsibleOwner: 'Kishore Mathur (ESIC Specialist)',
    evidenceDocumentName: 'ESIC_Challan_May_Receipt.pdf'
  },
  {
    id: 'CHAL-03',
    challanNumber: 'CH-PF-202605-01',
    trrnNumber: '3192605029184',
    statutoryType: 'EPF_ECR',
    monthYear: '2026-05',
    establishmentId: 'DLCPM0098271000',
    establishmentName: 'BCL Secure Premises Pvt Ltd - Central',
    branch: 'Delhi NCR Hub',
    dueDate: '2026-06-15',
    paymentDate: undefined,
    challanAmount: 192800,
    paidAmount: 0,
    outstandingAmount: 192800,
    paymentStatus: 'PENDING',
    reconciledWithPayroll: true,
    varianceAmount: 0,
    responsibleOwner: 'Sanjay Sharma (Compliance Head)'
  },
  {
    id: 'CHAL-04',
    challanNumber: 'CH-PT-MH-202604',
    statutoryType: 'PROFESSIONAL_TAX',
    monthYear: '2026-04',
    establishmentId: 'PT-MH-271928374',
    establishmentName: 'BCL Secure Premises Pvt Ltd - Mumbai Branch',
    branch: 'Mumbai Central',
    dueDate: '2026-05-31',
    paymentDate: '2026-05-28',
    challanAmount: 8400,
    paidAmount: 8400,
    outstandingAmount: 0,
    paymentReference: 'MAHA-GRAS-9182374',
    paymentStatus: 'PAID',
    reconciledWithPayroll: true,
    varianceAmount: 0,
    responsibleOwner: 'Sunil Jadhav (Accounts)'
  }
];

export const INITIAL_RATE_CARDS: ClientRateCard[] = [
  {
    id: 'RC-01',
    clientName: 'DLF Cyber City Towers',
    siteName: 'Tower B & C Main Lobby',
    state: 'Delhi',
    roleCategory: 'ARMED_GUARD',
    approvedRatePerMonth: 39500,
    relieverChargePercentage: 16.66,
    uniformKitAllowance: 1200,
    serviceChargePercentage: 8.5,
    totalBillingRate: 49850,
    effectiveDate: '2026-01-01',
    actualDirectCost: 35150,
    marginAmount: 14700,
    marginPercentage: 29.5,
    recoveryStatus: 'PROFITABLE'
  },
  {
    id: 'RC-02',
    clientName: 'DLF Cyber City Towers',
    siteName: 'Access Gate 3',
    state: 'Delhi',
    roleCategory: 'LADY_GUARD',
    approvedRatePerMonth: 27500,
    relieverChargePercentage: 16.66,
    uniformKitAllowance: 800,
    serviceChargePercentage: 8.0,
    totalBillingRate: 35100,
    effectiveDate: '2026-01-01',
    actualDirectCost: 24200,
    marginAmount: 10900,
    marginPercentage: 31.0,
    recoveryStatus: 'PROFITABLE'
  },
  {
    id: 'RC-03',
    clientName: 'Godrej One Vikhroli',
    siteName: 'Corporate Campus Alpha',
    state: 'Maharashtra',
    roleCategory: 'SUPERVISOR',
    approvedRatePerMonth: 48000,
    relieverChargePercentage: 16.66,
    uniformKitAllowance: 1500,
    serviceChargePercentage: 10.0,
    totalBillingRate: 62200,
    effectiveDate: '2026-01-01',
    actualDirectCost: 43800,
    marginAmount: 18400,
    marginPercentage: 29.6,
    recoveryStatus: 'PROFITABLE'
  },
  {
    id: 'RC-04',
    clientName: 'Maruti Suzuki Logistics Yard',
    siteName: 'Manesar Logistics Bay 4',
    state: 'Haryana',
    roleCategory: 'SECURITY_GUARD',
    approvedRatePerMonth: 18500, // Client old approved rate
    relieverChargePercentage: 10.0,
    uniformKitAllowance: 400,
    serviceChargePercentage: 5.0,
    totalBillingRate: 21675,
    effectiveDate: '2024-04-01', // Needs revision after MW hike!
    actualDirectCost: 21950,
    marginAmount: -275,
    marginPercentage: -1.2,
    recoveryStatus: 'UNDER_RECOVERY'
  }
];

export const INITIAL_OBSERVATIONS: ComplianceObservation[] = [
  {
    id: 'OBS-2026-001',
    category: 'UAN_EPF',
    severity: 'CRITICAL',
    empCode: 'BCL-1005',
    empName: 'Anand Kumar Jha',
    branch: 'Gurugram Operational Base',
    client: 'Maruti Suzuki Logistics Yard',
    monthYear: '2026-05',
    title: 'Missing UAN for Active Manned Guard',
    description: 'Guard deployed at client site without 12-digit UAN linked to EPF portal. ECR filing will fail at monthly remittance.',
    financialImpact: 2160,
    complianceRisk: 'Penal damages under Section 14B of EPF & MP Act 1952 for delayed remittance.',
    recommendedAction: 'Trigger UAN generation via Aadhaar OTP or EPFO portal upload within 7-day cleanup SLA.',
    assignedTeam: 'PF/UAN',
    targetDate: '2026-05-09',
    status: 'OPEN',
    createdDate: '2026-05-02'
  },
  {
    id: 'OBS-2026-002',
    category: 'MINIMUM_WAGE',
    severity: 'CRITICAL',
    empCode: 'BCL-1005',
    empName: 'Anand Kumar Jha',
    branch: 'Gurugram Operational Base',
    client: 'Maruti Suzuki Logistics Yard',
    monthYear: '2026-05',
    title: 'Wage Rate Below Notified Haryana Minimum Wage',
    description: 'Current basic+VDA of ₹16,500 is lower than Haryana notified Semi-Skilled minimum wage of ₹17,290/month (deficit ₹790).',
    financialImpact: 790,
    complianceRisk: 'Direct violation of Minimum Wages Act 1948 / Code on Wages 2019. Potential 10x claim under Section 20.',
    recommendedAction: 'Apply salary revision to ₹17,290 with retrospective arrears and raise rate revision debit note with Maruti.',
    assignedTeam: 'Payroll',
    targetDate: '2026-05-08',
    status: 'OPEN',
    createdDate: '2026-05-02'
  },
  {
    id: 'OBS-2026-003',
    category: 'ATTENDANCE_PUNCH',
    severity: 'MEDIUM',
    empCode: 'BCL-1005',
    empName: 'Anand Kumar Jha',
    branch: 'Gurugram Operational Base',
    client: 'Maruti Suzuki Logistics Yard',
    monthYear: '2026-05',
    title: 'Biometric Missing Punches on 2 Consecutive Shifts',
    description: '2 missing OUT punches flagged by biometric reader. Manual duty slip signed by field supervisor pending approval.',
    financialImpact: 0,
    complianceRisk: 'Muster roll audit objection under Central Rules Form D.',
    recommendedAction: 'Operations Field Officer must upload verified duty card and geo-tagged site stamp.',
    assignedTeam: 'Operations',
    targetDate: '2026-05-07',
    status: 'IN_PROGRESS',
    createdDate: '2026-05-02'
  },
  {
    id: 'OBS-2026-004',
    category: 'KYC_BANK',
    severity: 'HIGH',
    empCode: 'BCL-1005',
    empName: 'Anand Kumar Jha',
    branch: 'Gurugram Operational Base',
    client: 'Maruti Suzuki Logistics Yard',
    monthYear: '2026-05',
    title: 'Unverified PAN Card Record',
    description: 'PAN card format unverified against NSDL database; TDS deductor compliance may require 20% higher withholding if invalid.',
    financialImpact: 0,
    complianceRisk: 'Income Tax Act 206AA compliance audit issue.',
    recommendedAction: 'Obtain copy of physical PAN and verify online via NSDL utility.',
    assignedTeam: 'Payroll',
    targetDate: '2026-05-10',
    status: 'OPEN',
    createdDate: '2026-05-02'
  }
];

export const INITIAL_ERP_CONFIG: ERPConnectionConfig = {
  id: 'ERP-CFG-01',
  erpName: 'Darwinbox HR & Enterprise Payroll',
  connectionMethod: 'REST_API',
  endpointUrl: 'https://bclpremises.darwinbox.in/api/v2/integration',
  authType: 'BEARER_TOKEN',
  apiKey: 'dbx_live_bcl_9283746190284716',
  readOnlyDefault: true,
  status: 'CONNECTED',
  lastSyncTime: '2026-05-02 09:30:00',
  nextScheduledSync: '2026-05-03 02:00:00',
  recordsReceived: 8,
  recordsUpdated: 8,
  recordsRejected: 0,
  syncFrequency: 'DAILY',
  syncCategories: {
    employeeMaster: true,
    attendance: true,
    salaryRevisions: true,
    statutoryData: true
  }
};

export const INITIAL_ONLINE_SERVER_CONFIG: OnlineServerConfig = {
  id: 'SRV-CFG-01',
  serverName: 'BCL Enterprise Core PostgreSQL Replica',
  serverType: 'POSTGRESQL',
  host: 'db-replica.bclsecurepremises.internal',
  port: 5432,
  databaseName: 'bcl_hrms_read',
  username: 'ro_compliance_reader',
  sslEncrypted: true,
  readOnlyRole: true,
  status: 'CONNECTED',
  lastSyncTime: '2026-05-02 10:15:00',
  syncedTables: ['hrms_employees', 'muster_rolls', 'site_deployment_logs']
};

export const INITIAL_IMPORT_BATCHES: ImportBatch[] = [
  {
    id: 'SYNC-ERP-202605',
    sourceType: 'ERP_DIRECT',
    sourceName: 'Darwinbox REST API Connector',
    importedAt: '2026-05-02 09:30:00',
    reportingPeriod: '2026-05',
    totalRows: 6,
    successRows: 6,
    errorRows: 0,
    warningRows: 0,
    status: 'COMPLETED'
  },
  {
    id: 'BATCH-EXCEL-01',
    sourceType: 'EXCEL_UPLOAD',
    sourceName: 'Muster_Roll_Haryana_May2026.xlsx',
    fileName: 'Muster_Roll_Haryana_May2026.xlsx',
    importedAt: '2026-05-01 11:20:00',
    reportingPeriod: '2026-05',
    totalRows: 2,
    successRows: 2,
    errorRows: 0,
    warningRows: 1,
    status: 'COMPLETED'
  },
  {
    id: 'SYNC-PG-202605',
    sourceType: 'ONLINE_SERVER',
    sourceName: 'PostgreSQL Read Replica',
    importedAt: '2026-05-02 10:15:00',
    reportingPeriod: '2026-05',
    totalRows: 1,
    successRows: 1,
    errorRows: 0,
    warningRows: 0,
    status: 'COMPLETED'
  }
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'AUD-001',
    timestamp: '2026-05-02 10:15:00',
    user: 'sys_admin@bclpremises.com',
    action: 'ONLINE_SERVER_SYNC_SUCCESS',
    module: 'DATA_SOURCE',
    details: 'Pulled 1 active security guard record from PostgreSQL replica (site: Godrej One Vikhroli).',
    ipAddress: '10.0.12.44',
    status: 'SUCCESS'
  },
  {
    id: 'AUD-002',
    timestamp: '2026-05-02 09:30:00',
    user: 'integration_daemon',
    action: 'ERP_INCREMENTAL_SYNC',
    module: 'DATA_SOURCE',
    details: 'Darwinbox API daily sync completed: 6 employee profiles, 6 monthly muster records received.',
    ipAddress: '10.0.8.19',
    status: 'SUCCESS'
  },
  {
    id: 'AUD-003',
    timestamp: '2026-05-01 11:20:00',
    user: 'p.sharma@bclpremises.com',
    action: 'EXCEL_REGISTER_UPLOAD',
    module: 'DATA_SOURCE',
    details: 'Uploaded Muster_Roll_Haryana_May2026.xlsx. 2 records committed, 1 MW deficit warning raised.',
    ipAddress: '192.168.1.104',
    status: 'WARNING'
  },
  {
    id: 'AUD-004',
    timestamp: '2026-05-01 14:00:00',
    user: 's.singh@bclpremises.com (Maker)',
    action: 'PAYROLL_MAKER_VERIFIED',
    module: 'PAYROLL',
    details: 'Verified May 2026 provisional payroll calculations for 8 active employees across 4 client sites.',
    ipAddress: '192.168.1.112',
    status: 'SUCCESS'
  }
];
