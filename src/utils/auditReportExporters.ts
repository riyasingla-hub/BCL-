/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import { 
  Document, 
  Packer, 
  Paragraph, 
  TextRun, 
  HeadingLevel, 
  Table, 
  TableRow, 
  TableCell, 
  WidthType, 
  BorderStyle, 
  AlignmentType 
} from 'docx';
import { PayrollAuditReport } from '../types/payrollAudit';

/**
 * Exports the complete 7-section Payroll Audit & Legal Risk Report as a multi-tab Excel file
 */
export function exportPayrollAuditToExcel(report: PayrollAuditReport) {
  const wb = XLSX.utils.book_new();

  // 1. Sheet 1: Executive Summary
  const summaryRows = [
    ['BCL SECURE PREMISES PRIVATE LIMITED'],
    ['AI PAYROLL AUDIT, LEGAL RISK & FINANCIAL EXPOSURE EXECUTIVE REPORT'],
    [`Reporting Period: ${report.reportingPeriod} | Source: ${report.sourceFileName}`],
    [`Generated: ${report.uploadTimestamp} | Audited By: ${report.auditedBy}`],
    [''],
    ['EXECUTIVE FINANCIAL METRICS', 'AMOUNT (INR)', 'AUDIT STATUS / NOTES'],
    ['Total Records & Headcount Examined', report.financialSummary.totalHeadcount, 'Full Payroll Dataset Ingested'],
    ['Total Gross Wages Payable', report.financialSummary.totalGrossWages, 'Sum of all earnings heads'],
    ['Total Deductions Recovered', report.financialSummary.totalDeductions, 'Statutory & Non-Statutory Deductions'],
    ['Total Net Take-Home Disbursed', report.financialSummary.totalNetDisbursed, 'Direct Electronic Bank Disbursement'],
    ['Total Employer CTC Cost', report.financialSummary.totalCtcCost, 'Including statutory contributions'],
    [''],
    ['FINANCIAL EXPOSURE CATEGORIES (AVOIDING DOUBLE COUNTING)', 'AMOUNT AT RISK (INR)', 'EXPOSURE CLASSIFICATION'],
    ['Wage Shortfall & Overtime Arrears (Payable to Workers)', report.financialSummary.wageShortfallArrears, 'Direct Employee Liability'],
    ['Statutory Contribution Shortfall (EPF / ESIC / PT / LWF)', report.financialSummary.statutoryContributionShortfall, 'Statutory Authority Assessment Risk'],
    ['Unauthorized & Excess Deductions (>50% Cap)', report.financialSummary.unauthorisedDeductionsRecoverable, 'Mandatory Refund / Adjustment'],
    ['Estimated Interest & Liquidated Damages (12% Statutory)', report.financialSummary.potentialInterestDamages, 'Compounding Interest Risk'],
    ['TOTAL ESTIMATED FINANCIAL EXPOSURE', report.financialSummary.totalEstimatedExposure, 'Total Net Exposure'],
    [''],
    ['MANAGEMENT DECISION & RECOMMENDATION', report.financialSummary.managementConclusion, report.financialSummary.conclusionRationale],
    [''],
    ['TOP CRITICAL COMPLIANCE FINDINGS REQUIRING IMMEDIATE ACTION:']
  ];

  report.financialSummary.topCriticalIssues.forEach((issue, idx) => {
    summaryRows.push([`${idx + 1}.`, issue, 'Critical Priority Action']);
  });

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Executive_Summary');

  // 2. Sheet 2: Detailed Observations Register
  const obsRows = report.observations.map(o => ({
    'Observation ID': o.id,
    'Category': o.category,
    'Severity': o.severity,
    'Classification': o.classification,
    'Employee Code': o.empCode || 'Multi-Unit',
    'Employee Name': o.empName || 'Aggregated Group',
    'Unit Code': o.unitCode || 'All Units',
    'Client / Establishment': o.client || 'BCL Sites',
    'State / Jurisdiction': o.state,
    'Title': o.title,
    'Observed Finding': o.observedValue,
    'Statutory Expected': o.expectedValue,
    'Variance': o.varianceValue,
    'Amount at Risk (₹)': o.amountAtRisk,
    'Affected Workers': o.affectedEmployeesCount,
    'Legal Reference': `${o.legalAct} (${o.legalSection})`,
    'Official Gazette Ref': o.officialGazetteRef,
    'Penalty & Arrears Note': o.penaltyExposureNote,
    'Immediate Containment': o.immediateContainment,
    'Corrective Action': o.correctiveAction,
    'Preventive Control': o.preventiveControl,
    'Responsible Owner': o.responsibleOwner,
    'Target Due Date': o.targetDueDate,
    'Audit Status': o.status
  }));
  const wsObs = XLSX.utils.json_to_sheet(obsRows);
  XLSX.utils.book_append_sheet(wb, wsObs, 'Detailed_Observations');

  // 3. Sheet 3: Category & State Breakdown
  const catRows = Object.entries(report.categoryBreakdown).map(([cat, val]) => ({
    'Observation Category': cat,
    'Total Findings Count': val.count,
    'Affected Workforce Count': val.affectedEmployees,
    'Estimated Financial Exposure (₹)': val.exposure
  }));
  const wsCat = XLSX.utils.json_to_sheet(catRows);
  XLSX.utils.book_append_sheet(wb, wsCat, 'Category_Breakdown');

  // 4. Sheet 4: Action Plan & SLA Tracker
  const actionRows = report.observations.map(o => ({
    'Action Item': o.id,
    'Issue Title': o.title,
    'Priority': o.severity,
    'Immediate Action': o.immediateContainment,
    'Systemic Fix': o.correctiveAction,
    'Preventive Control': o.preventiveControl,
    'Required Evidence': o.requiredEvidence,
    'Action Owner': o.responsibleOwner,
    'SLA Due Date': o.targetDueDate,
    'Current Status': o.status
  }));
  const wsAction = XLSX.utils.json_to_sheet(actionRows);
  XLSX.utils.book_append_sheet(wb, wsAction, 'Action_Plan_Tracker');

  XLSX.writeFile(wb, `BCL_PAYROLL_AUDIT_REPORT_${report.reportingPeriod.replace(/\s+/g, '_')}_2026.xlsx`);
}

/**
 * Generates and downloads a formal Word (.docx) audit report using docx
 */
export async function exportPayrollAuditToWord(report: PayrollAuditReport) {
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          // Header / Title
          new Paragraph({
            text: 'BCL SECURE PREMISES PRIVATE LIMITED',
            heading: HeadingLevel.HEADING_1,
            alignment: AlignmentType.CENTER
          }),
          new Paragraph({
            text: 'ENTERPRISE AI PAYROLL AUDIT & STATUTORY COMPLIANCE REPORT',
            heading: HeadingLevel.HEADING_2,
            alignment: AlignmentType.CENTER
          }),
          new Paragraph({
            children: [
              new TextRun({ text: `Reporting Period: ${report.reportingPeriod}  |  File: ${report.sourceFileName}\n`, bold: true }),
              new TextRun({ text: `Audited by: ${report.auditedBy}  |  Date: ${report.uploadTimestamp}\n`, italics: true }),
              new TextRun({ text: `Management Status: ${report.financialSummary.managementConclusion}\n`, bold: true, color: 'B91C1C' })
            ],
            alignment: AlignmentType.CENTER
          }),
          new Paragraph({ text: '' }),

          // Executive Summary Heading
          new Paragraph({
            text: '1. Executive Financial & Exposure Summary',
            heading: HeadingLevel.HEADING_2
          }),
          new Paragraph({
            text: `During the comprehensive audit of the ${report.reportingPeriod} payroll dataset comprising ${report.financialSummary.totalHeadcount.toLocaleString('en-IN')} personnel across multiple client sites and states, the engine identified a total financial exposure of ₹${report.financialSummary.totalEstimatedExposure.toLocaleString('en-IN')} across ${report.observations.length} key statutory observations.`
          }),
          new Paragraph({ text: '' }),

          // Financial Table
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Financial Metric', bold: true })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Amount (INR)', bold: true })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Statutory Exposure Classification', bold: true })] })] })
                ]
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph('Total Gross Wages Payable')] }),
                  new TableCell({ children: [new Paragraph(`₹${report.financialSummary.totalGrossWages.toLocaleString('en-IN')}`)] }),
                  new TableCell({ children: [new Paragraph('Baseline Gross Earnings')] })
                ]
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph('Direct Wage & OT Shortfall Arrears')] }),
                  new TableCell({ children: [new Paragraph(`₹${report.financialSummary.wageShortfallArrears.toLocaleString('en-IN')}`)] }),
                  new TableCell({ children: [new Paragraph('Directly payable to workers under Sec 6/59')] })
                ]
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph('Statutory Shortfall (PF / ESIC / PT / LWF)')] }),
                  new TableCell({ children: [new Paragraph(`₹${report.financialSummary.statutoryContributionShortfall.toLocaleString('en-IN')}`)] }),
                  new TableCell({ children: [new Paragraph('Statutory Authorities Remittance Risk')] })
                ]
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph('Unauthorized Deductions (>50% & Fees)')] }),
                  new TableCell({ children: [new Paragraph(`₹${report.financialSummary.unauthorisedDeductionsRecoverable.toLocaleString('en-IN')}`)] }),
                  new TableCell({ children: [new Paragraph('Mandatory Refund / Adjustment under Sec 18')] })
                ]
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Total Net Financial Exposure', bold: true })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: `₹${report.financialSummary.totalEstimatedExposure.toLocaleString('en-IN')}`, bold: true })] })] }),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: 'Immediate Management Action Required', bold: true })] })] })
                ]
              })
            ]
          }),
          new Paragraph({ text: '' }),

          // Key Observations Heading
          new Paragraph({
            text: '2. Top Critical Statutory Findings & Legal Exposure',
            heading: HeadingLevel.HEADING_2
          }),
          ...report.observations.map(obs => new Paragraph({
            children: [
              new TextRun({ text: `[${obs.severity}] ${obs.id}: ${obs.title}\n`, bold: true, color: obs.severity === 'CRITICAL' ? 'B91C1C' : 'D97706' }),
              new TextRun({ text: `Legal Basis: ${obs.legalAct} (${obs.legalSection}) - Ref: ${obs.officialGazetteRef}\n`, italics: true }),
              new TextRun({ text: `Description: ${obs.description}\n` }),
              new TextRun({ text: `Observed: ${obs.observedValue} | Expected: ${obs.expectedValue} | Financial Risk: ₹${obs.amountAtRisk.toLocaleString('en-IN')}\n` }),
              new TextRun({ text: `Action Plan: ${obs.immediateContainment} (Owner: ${obs.responsibleOwner}, Due: ${obs.targetDueDate})\n\n` })
            ]
          })),

          // Management Decision & Sign-Off
          new Paragraph({
            text: '3. Management Decision & Release Controls',
            heading: HeadingLevel.HEADING_2
          }),
          new Paragraph({
            children: [
              new TextRun({ text: `Conclusion: ${report.financialSummary.managementConclusion}\n`, bold: true }),
              new TextRun({ text: `${report.financialSummary.conclusionRationale}\n\n` })
            ]
          }),
          new Paragraph({
            children: [
              new TextRun({
                text: 'Report Signed & Certified by BCL Compliance Directorate & Legal Counsel.',
                italics: true
              })
            ]
          })
        ]
      }
    ]
  });

  const buffer = await Packer.toBlob(doc);
  const url = URL.createObjectURL(buffer);
  const a = document.createElement('a');
  a.href = url;
  a.download = `BCL_PAYROLL_AUDIT_REPORT_${report.reportingPeriod.replace(/\s+/g, '_')}_2026.docx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Generates and downloads a clean, printable PDF version of the Payroll Audit Report
 */
export function exportPayrollAuditToPdf(report: PayrollAuditReport) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = doc.internal.pageSize.getWidth();

  // Top Dark Header Banner
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 30, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('BCL SECURE PREMISES PRIVATE LIMITED', 14, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('AI PAYROLL AUDIT, LEGAL RISK & FINANCIAL EXPOSURE INTELLIGENCE REPORT', 14, 17);
  doc.text(`Reporting Period: ${report.reportingPeriod}  |  File: ${report.sourceFileName}  |  Date: ${report.uploadTimestamp}`, 14, 23);

  // Status Badge
  const isApproved = report.financialSummary.managementConclusion === 'READY_FOR_APPROVAL';
  doc.setFillColor(isApproved ? 16 : 185, isApproved ? 185 : 28, isApproved ? 129 : 28);
  doc.roundedRect(pageWidth - 58, 8, 44, 14, 2, 2, 'F');
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'bold');
  doc.text(isApproved ? 'AUDIT PASSED' : 'CORRECTION REQ', pageWidth - 54, 16);

  // Section 1: Financial Exposure Box
  let y = 38;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'bold');
  doc.text('1. Financial Exposure & Payroll Summary', 14, y);

  y += 5;
  doc.setDrawColor(226, 232, 240);
  doc.setFillColor(248, 250, 252);
  doc.rect(14, y, pageWidth - 28, 42, 'FD');

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);

  doc.text(`Total Records Analysed: ${report.financialSummary.totalHeadcount.toLocaleString('en-IN')}`, 18, y + 7);
  doc.text(`Gross Wages Payable: ₹${report.financialSummary.totalGrossWages.toLocaleString('en-IN')}`, 18, y + 14);
  doc.text(`Total Deductions: ₹${report.financialSummary.totalDeductions.toLocaleString('en-IN')}`, 18, y + 21);
  doc.text(`Net Pay Disbursed: ₹${report.financialSummary.totalNetDisbursed.toLocaleString('en-IN')}`, 18, y + 28);
  doc.text(`Total CTC Cost: ₹${report.financialSummary.totalCtcCost.toLocaleString('en-IN')}`, 18, y + 35);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(185, 28, 28);
  doc.text(`Wage Arrears Payable: ₹${report.financialSummary.wageShortfallArrears.toLocaleString('en-IN')}`, 110, y + 7);
  doc.text(`Statutory Contribution Shortfall: ₹${report.financialSummary.statutoryContributionShortfall.toLocaleString('en-IN')}`, 110, y + 14);
  doc.text(`Unauthorized Deductions: ₹${report.financialSummary.unauthorisedDeductionsRecoverable.toLocaleString('en-IN')}`, 110, y + 21);
  doc.text(`Estimated Damages (12%): ₹${report.financialSummary.potentialInterestDamages.toLocaleString('en-IN')}`, 110, y + 28);
  doc.setFontSize(9);
  doc.text(`Total Exposure at Risk: ₹${report.financialSummary.totalEstimatedExposure.toLocaleString('en-IN')}`, 110, y + 36);

  // Section 2: Observations List
  y += 50;
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.text(`2. Key Statutory Observations (${report.observations.length} Issues Identified)`, 14, y);

  y += 6;
  report.observations.slice(0, 5).forEach((obs, idx) => {
    doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
    doc.rect(14, y, pageWidth - 28, 24, 'F');
    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(obs.severity === 'CRITICAL' ? 185 : 217, obs.severity === 'CRITICAL' ? 28 : 119, obs.severity === 'CRITICAL' ? 28 : 6);
    doc.text(`[${obs.severity}] ${obs.id}: ${obs.title}`, 18, y + 5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);
    doc.text(`Legal: ${obs.legalAct} (${obs.legalSection}) · Ref: ${obs.officialGazetteRef}`, 18, y + 10);
    doc.text(`Finding: Observed ${obs.observedValue} vs Expected ${obs.expectedValue} | Exposure: ₹${obs.amountAtRisk.toLocaleString('en-IN')}`, 18, y + 15);
    doc.text(`Action: ${obs.immediateContainment} (Owner: ${obs.responsibleOwner}, Due: ${obs.targetDueDate})`, 18, y + 20);

    y += 26;
  });

  // Section 3: Management Conclusion Box
  y += 4;
  doc.setFillColor(241, 245, 249);
  doc.rect(14, y, pageWidth - 28, 26, 'FD');
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('3. Management Decision & Release Controls', 18, y + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(report.financialSummary.conclusionRationale, 18, y + 12, { maxWidth: pageWidth - 36, lineHeightFactor: 1.25 });

  // Sign-off
  y += 36;
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Prepared by: BCL AI Audit Intelligence', 18, y);
  doc.text('Approved by: Head of Legal & Compliance', pageWidth - 80, y);

  doc.save(`BCL_PAYROLL_AUDIT_REPORT_${report.reportingPeriod.replace(/\s+/g, '_')}_2026.pdf`);
}
