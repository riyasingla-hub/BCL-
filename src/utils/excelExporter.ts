import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import { Employee, PayrollRecord, AttendanceRecord, EcrRecord } from '../types';

/**
 * Universal XLSX exporter
 */
export function exportToExcel(data: any[], fileName: string, sheetName = 'Sheet1') {
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, `${fileName}.xlsx`);
}

/**
 * Download sample import template for users
 */
export function downloadSampleExcelTemplate() {
  const sampleData = [
    {
      'Employee Code': 'BCL-1009',
      'Full Name': 'Vikramaditya Sharma',
      'Gender': 'MALE',
      'Designation': 'Security Guard',
      'Worker Category': 'SECURITY_GUARD',
      'Skill Category': 'SEMI_SKILLED',
      'State': 'Delhi',
      'Branch': 'Delhi NCR Hub',
      'Client Name': 'DLF Cyber City Towers',
      'Site Name': 'Tower B Main Lobby',
      'Joining Date': '2025-06-01',
      'PAN': 'BNMPK9182S',
      'Aadhaar Masked': 'XXXX-XXXX-9912',
      'UAN': '101928374619',
      'ESIC IP': '2019882736',
      'Bank Account': '918273645102',
      'IFSC': 'SBIN0001010',
      'Basic Rate': 15500,
      'VDA Rate': 5200,
      'Retaining Allowance': 500, // Code on Wages Retaining Allowance
      'HRA Rate': 1500,
      'Uniform Allowance': 500,
      'Conveyance': 0,
      'Special Allowance': 0,
      'Present Days': 26,
      'Weekly Offs': 4,
      'Paid Holidays': 1,
      'Overtime Hours': 12
    },
    {
      'Employee Code': 'BCL-1010',
      'Full Name': 'Pooja Rawat',
      'Gender': 'FEMALE',
      'Designation': 'Lady Searcher',
      'Worker Category': 'LADY_GUARD',
      'Skill Category': 'SEMI_SKILLED',
      'State': 'Maharashtra',
      'Branch': 'Mumbai Central',
      'Client Name': 'Godrej One Vikhroli',
      'Site Name': 'Access Gate 2',
      'Joining Date': '2025-08-15',
      'PAN': 'BTRPR1092M',
      'Aadhaar Masked': 'XXXX-XXXX-1123',
      'UAN': '101293847599',
      'ESIC IP': '2019482910',
      'Bank Account': '501009283746',
      'IFSC': 'HDFC0000210',
      'Basic Rate': 14800,
      'VDA Rate': 4600,
      'Retaining Allowance': 400,
      'HRA Rate': 1200,
      'Uniform Allowance': 500,
      'Conveyance': 0,
      'Special Allowance': 0,
      'Present Days': 25,
      'Weekly Offs': 4,
      'Paid Holidays': 1,
      'Overtime Hours': 8
    }
  ];

  exportToExcel(sampleData, 'BCL_HR_Import_Template_Oct2026', 'Template');
}

/**
 * Export Form A - Employee Register under Code on Wages & OSH
 */
export function downloadFormAEmployeeRegister(employees: Employee[]) {
  const formatted = employees.map(e => ({
    'Emp Code': e.empCode,
    'Employee Name': e.name,
    'Gender': e.gender,
    'Designation': e.designation,
    'Category': e.workerCategory,
    'Skill Level': e.skillCategory,
    'Date of Joining': e.joiningDate,
    'Status': e.status,
    'State': e.state,
    'Branch': e.branch,
    'Client Site': `${e.client} - ${e.site}`,
    'UAN': e.uan || 'N/A (GAP)',
    'ESIC IP': e.esicIpNumber || 'EXEMPT/NA',
    'PAN': e.panNumber,
    'Bank Account': e.bankAccount,
    'IFSC': e.bankIfsc,
    'Basic Rate': e.basicRate,
    'VDA Rate': e.vdaRate,
    'Retaining Allowance': e.retainingAllowance || 0,
    'Core Statutory Wage (Basic+VDA+Retaining)': e.basicRate + e.vdaRate + (e.retainingAllowance || 0),
    'Gross Monthly Rate': e.grossSalaryRate,
    'Data Source': e.dataSource
  }));

  exportToExcel(formatted, 'Form_A_Employee_Register_BCL', 'Form A');
}

/**
 * Export Form B - Wage Register under Code on Wages
 */
export function downloadFormBWageRegister(payroll: PayrollRecord[]) {
  const formatted = payroll.map(p => ({
    'Emp Code': p.empCode,
    'Employee Name': p.empName,
    'Wage Month': p.monthYear,
    'Designation': p.designation,
    'Client / Site': `${p.client} (${p.site})`,
    'Payable Days': p.payableDays,
    'OT Hours': p.overtimeHours,
    'Earned Basic': p.earnedBasic,
    'Earned VDA': p.earnedVda,
    'Earned Retaining Allowance': p.earnedRetainingAllowance || 0,
    'Earned HRA': p.earnedHra,
    'Uniform': p.earnedUniform,
    'OT Wage': p.earnedOvertimeWage,
    'Gross Wages Earned': p.grossEarned,
    'Statutory Wage Base (Code on Wages)': p.statutoryWageBase,
    'PF Wage Base (₹25k Cap)': p.pfWageBase,
    'ESIC Wage Base (₹21k Cap)': p.esicWageBase,
    'EPF (EE 12%)': p.epfEmployee,
    'ESIC (EE 0.75%)': p.esicEmployee,
    'PTax': p.professionalTax,
    'LWF': p.labourWelfareFundEmp,
    'Total Deductions': p.totalDeductions,
    'Net Pay Disbursed': p.netPay,
    'EPF (ER 3.67%)': p.epfEmployerShare,
    'EPS (ER 8.33% up to ₹2083)': p.epsEmployerShare,
    'EDLI (ER 0.5% up to ₹125)': p.edliContribution,
    'ESIC (ER 3.25%)': p.esicEmployerShare,
    'Total CTC Cost': p.totalCtcCost,
    'MW Compliant': p.isMinimumWageCompliant ? 'YES' : 'NO (DEFICIT)'
  }));

  exportToExcel(formatted, 'Form_B_Wage_Register_Oct2026', 'Form B');
}

/**
 * Export PF ECR Reconciliation
 */
export function downloadPfReconciliation(payroll: PayrollRecord[], ecr: EcrRecord[]) {
  const combined = payroll.map(p => {
    const matched = ecr.find(e => e.memberName.toLowerCase() === p.empName.toLowerCase() || e.grossWages === p.grossEarned);
    return {
      'Emp Code': p.empCode,
      'Employee Name': p.empName,
      'Payroll Gross': p.grossEarned,
      'Payroll EPF Deduction': p.epfEmployee,
      'ECR Status': matched ? 'MATCHED' : 'MISSING IN ECR',
      'ECR Gross': matched ? matched.grossWages : 0,
      'ECR EE Remitted': matched ? matched.eeShareRemitted : 0,
      'ECR EPS Remitted': matched ? matched.epsRemitted : 0,
      'ECR ER Remitted': matched ? matched.erShareRemitted : 0,
      'Variance Amount': matched ? p.epfEmployee - matched.eeShareRemitted : p.epfEmployee,
      'Reconciliation Note': matched ? 'Clean reconciliation' : 'ECR upload pending or wage difference'
    };
  });

  exportToExcel(combined, 'PF_ECR_Reconciliation_May2026', 'PF Reconciliation');
}

/**
 * Generate official Salary Slip PDF using jsPDF
 */
export function generateSalarySlipPdf(record: PayrollRecord, emp?: Employee) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  // Header
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(10, 10, 190, 24, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('BCL SECURE PREMISES PRIVATE LIMITED', 15, 19);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text('Enterprise Security & Facility Services · CIN: U74920DL2014PTC271928', 15, 25);
  doc.text(`PAYSLIP FOR THE MONTH: ${record.monthYear.toUpperCase()}`, 15, 30);

  // Employee Details Card
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(9);
  doc.rect(10, 38, 190, 42);

  doc.setFont('helvetica', 'bold');
  doc.text('Employee Code:', 15, 46);
  doc.setFont('helvetica', 'normal');
  doc.text(record.empCode, 50, 46);

  doc.setFont('helvetica', 'bold');
  doc.text('Employee Name:', 105, 46);
  doc.setFont('helvetica', 'normal');
  doc.text(record.empName, 140, 46);

  doc.setFont('helvetica', 'bold');
  doc.text('Designation:', 15, 54);
  doc.setFont('helvetica', 'normal');
  doc.text(record.designation, 50, 54);

  doc.setFont('helvetica', 'bold');
  doc.text('Client & Site:', 105, 54);
  doc.setFont('helvetica', 'normal');
  doc.text(`${record.client.slice(0, 18)}.. (${record.site.slice(0, 15)})`, 140, 54);

  doc.setFont('helvetica', 'bold');
  doc.text('UAN Number:', 15, 62);
  doc.setFont('helvetica', 'normal');
  doc.text(emp?.uan || '100918273645', 50, 62);

  doc.setFont('helvetica', 'bold');
  doc.text('ESIC IP Number:', 105, 62);
  doc.setFont('helvetica', 'normal');
  doc.text(emp?.esicIpNumber || 'EXEMPT/NA', 140, 62);

  doc.setFont('helvetica', 'bold');
  doc.text('Bank A/C & IFSC:', 15, 70);
  doc.setFont('helvetica', 'normal');
  doc.text(`${emp?.bankAccount || '9182736451'} / ${emp?.bankIfsc || 'SBIN0001245'}`, 50, 70);

  doc.setFont('helvetica', 'bold');
  doc.text('Payable / Total Days:', 105, 70);
  doc.setFont('helvetica', 'normal');
  doc.text(`${record.payableDays} / ${record.totalMonthDays} Days (OT: ${record.overtimeHours} hrs)`, 145, 70);

  // Earnings & Deductions Tables
  const startY = 86;
  doc.rect(10, startY, 95, 80); // Earnings
  doc.rect(105, startY, 95, 80); // Deductions

  // Table Headers
  doc.setFillColor(241, 245, 249);
  doc.rect(10, startY, 95, 8, 'F');
  doc.rect(105, startY, 95, 8, 'F');

  doc.setFont('helvetica', 'bold');
  doc.text('EARNINGS', 15, startY + 6);
  doc.text('AMOUNT (INR)', 75, startY + 6);

  doc.text('DEDUCTIONS', 110, startY + 6);
  doc.text('AMOUNT (INR)', 170, startY + 6);

  doc.setFont('helvetica', 'normal');
  let y = startY + 16;
  
  // Earnings rows under Code on Wages Section 2(y)
  const earnings = [
    { label: 'Basic Wage', val: record.earnedBasic },
    { label: 'Variable DA (VDA)', val: record.earnedVda },
    { label: 'Retaining Allowance', val: record.earnedRetainingAllowance || 0 },
    { label: 'House Rent Allowance (HRA)', val: record.earnedHra },
    { label: 'Uniform Allowance', val: record.earnedUniform },
    { label: 'Overtime Earnings (2x)', val: record.earnedOvertimeWage },
    { label: 'Special Allowance', val: record.earnedSpecial }
  ];

  earnings.forEach(item => {
    doc.text(item.label, 15, y);
    doc.text(item.val.toLocaleString('en-IN'), 90, y, { align: 'right' });
    y += 7.5;
  });

  // Deductions rows
  y = startY + 16;
  const deductions = [
    { label: 'EPF (Employee 12% on ₹25k cap)', val: record.epfEmployee },
    { label: 'ESIC (Employee 0.75% on ₹21k cap)', val: record.esicEmployee },
    { label: 'Professional Tax (PT)', val: record.professionalTax },
    { label: 'Labour Welfare Fund (LWF)', val: record.labourWelfareFundEmp },
    { label: 'Advances / Loan Recovery', val: record.salaryAdvanceRecovery },
    { label: 'Uniform / ID Deductions', val: record.uniformDeductions }
  ];

  deductions.forEach(item => {
    doc.text(item.label, 110, y);
    doc.text(item.val.toLocaleString('en-IN'), 185, y, { align: 'right' });
    y += 8;
  });

  // Totals Line
  doc.setFillColor(248, 250, 252);
  doc.rect(10, startY + 70, 95, 10, 'F');
  doc.rect(105, startY + 70, 95, 10, 'F');

  doc.setFont('helvetica', 'bold');
  doc.text('Total Gross Earnings:', 15, startY + 76);
  doc.text(`INR ${record.grossEarned.toLocaleString('en-IN')}`, 90, startY + 76, { align: 'right' });

  doc.text('Total Deductions:', 110, startY + 76);
  doc.text(`INR ${record.totalDeductions.toLocaleString('en-IN')}`, 185, startY + 76, { align: 'right' });

  // Net Pay Callout
  doc.setFillColor(236, 253, 245); // emerald-50
  doc.rect(10, 172, 190, 16, 'F');
  doc.setDrawColor(16, 185, 129);
  doc.rect(10, 172, 190, 16, 'S');

  doc.setFontSize(11);
  doc.setTextColor(6, 95, 70);
  doc.text('NET TAKE-HOME SALARY:', 15, 182);
  doc.setFontSize(13);
  doc.text(`INR ${record.netPay.toLocaleString('en-IN')}`, 190, 182, { align: 'right' });

  // Employer Contribution & Statutory Compliance Notes
  doc.setTextColor(71, 85, 105);
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Employer Share: EPF: INR ${record.epfEmployerShare} | EPS (Cap 2,083): INR ${record.epsEmployerShare} | EDLI: INR ${record.edliContribution} | ESIC: INR ${record.esicEmployerShare} | LWF: INR ${record.labourWelfareFundEmplr}`,
    15,
    195
  );
  doc.text(
    `Statutory Base (Basic+DA+Retaining): INR ${record.statutoryWageBase} · Revised PF Cap: INR 25,000 · ESIC Cap: INR 21,000 · MW Status: ${record.isMinimumWageCompliant ? 'Compliant' : 'Subject to State Arrears'}`,
    15,
    200
  );
  doc.text(
    'Digital Salary Record compliant with Code on Wages Section 2(y) & Social Security Code (Oct 2026 Notification Standards).',
    15,
    205
  );

  doc.save(`Payslip_${record.empCode}_${record.monthYear}.pdf`);
}
