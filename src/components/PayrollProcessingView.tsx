import React, { useState, useEffect, useMemo } from 'react';
import { 
  FileSpreadsheet, 
  Download, 
  FileText, 
  Printer, 
  CheckCircle2, 
  AlertTriangle, 
  X, 
  Building2, 
  CreditCard,
  Lock,
  ArrowRight,
  LogOut,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { PayrollRecord, Employee, AttendanceRecord } from '../types';
import { AppUser } from '../types/auth';
import { PayRegisterBatch } from '../types/payRegister';
import { OcrPayrollBatchMeta } from '../types/attendanceOcr';
import { downloadFormBWageRegister, generateSalarySlipPdf } from '../utils/excelExporter';
import { PayRegisterWorkflowView } from './PayRegisterWorkflowView';

export interface PayrollTeamSession {
  operatorName: string;
  email: string;
  role: 'PAYROLL_MAKER' | 'PAYROLL_CHECKER';
  loggedInAt: string;
}

interface PayrollProcessingViewProps {
  payrollRecords: PayrollRecord[];
  employees: Employee[];
  attendances?: AttendanceRecord[];
  payrollStatus: 'DRAFT' | 'MAKER_CHECKED' | 'APPROVED' | 'RELEASED';
  onUpdatePayrollStatus: (status: 'DRAFT' | 'MAKER_CHECKED' | 'APPROVED' | 'RELEASED') => void;
  payrollTeamSession?: PayrollTeamSession | null;
  onPayrollLogin?: (session: PayrollTeamSession) => void;
  onPayrollLogout?: () => void;
  activeWagePeriod?: string;
  incomingOcrBatch?: OcrPayrollBatchMeta | null;
  token?: string;
  currentUser?: AppUser | null;
  payRegisterBatches?: PayRegisterBatch[];
  onPayRegisterBatchesChange?: (batches: PayRegisterBatch[]) => void;
  onNotify?: (message: string, type?: 'success' | 'info' | 'warning') => void;
}

export const PayrollProcessingView: React.FC<PayrollProcessingViewProps> = ({
  payrollRecords,
  employees,
  attendances = [],
  payrollStatus,
  onUpdatePayrollStatus,
  payrollTeamSession,
  onPayrollLogout,
  activeWagePeriod = 'May 2026',
  incomingOcrBatch = null,
  token = '',
  currentUser = null,
  payRegisterBatches = [],
  onPayRegisterBatchesChange,
  onNotify,
}) => {
  const [selectedRecord, setSelectedRecord] = useState<PayrollRecord | null>(null);
  const [viewMode, setViewMode] = useState<'BATCH' | 'ALL'>(incomingOcrBatch ? 'BATCH' : 'ALL');
  const [workbenchTab, setWorkbenchTab] = useState<'PAY_REGISTER_110' | 'SLIPS'>(
    'PAY_REGISTER_110'
  );

  useEffect(() => {
    if (incomingOcrBatch) {
      setViewMode('BATCH');
      setWorkbenchTab('PAY_REGISTER_110');
    }
  }, [incomingOcrBatch?.batchId]);

  const displayedRecords = useMemo(() => {
    if (viewMode === 'BATCH' && incomingOcrBatch && incomingOcrBatch.empCodes.length > 0) {
      const codeSet = new Set(incomingOcrBatch.empCodes.map((c) => c.toUpperCase()));
      const matched = payrollRecords.filter((r) => codeSet.has(r.empCode.toUpperCase()));
      if (matched.length > 0) return matched;
    }
    return payrollRecords;
  }, [payrollRecords, viewMode, incomingOcrBatch]);

  const totalGross = displayedRecords.reduce((acc, r) => acc + r.grossEarned, 0);
  const totalNet = displayedRecords.reduce((acc, r) => acc + r.netPay, 0);
  const totalEpf = displayedRecords.reduce((acc, r) => acc + r.epfEmployee, 0);
  const totalEsic = displayedRecords.reduce((acc, r) => acc + r.esicEmployee, 0);
  const totalCtc = displayedRecords.reduce((acc, r) => acc + r.totalCtcCost, 0);

  const selectedEmp = selectedRecord 
    ? employees.find(e => e.empCode === selectedRecord.empCode)
    : undefined;

  return (
    <div className="space-y-6">
      {/* Payroll Workbench Mode Switcher */}
      {currentUser && token && onPayRegisterBatchesChange && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-2 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setWorkbenchTab('PAY_REGISTER_110')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors ${
                workbenchTab === 'PAY_REGISTER_110'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>110-Column Pay Register &amp; Unit Verification</span>
              {payRegisterBatches.filter((b) => b.status === 'ATTENDANCE_VERIFIED').length > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                  {payRegisterBatches.filter((b) => b.status === 'ATTENDANCE_VERIFIED').length} Verified
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setWorkbenchTab('SLIPS')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors ${
                workbenchTab === 'SLIPS'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Summary Register &amp; Wage Slips</span>
            </button>
          </div>

          <span className="px-3 text-[11px] text-slate-600 font-medium whitespace-nowrap">
            Signed in: <strong className="text-slate-900">{currentUser.name}</strong>
          </span>
        </div>
      )}

      {workbenchTab === 'PAY_REGISTER_110' &&
      currentUser &&
      token &&
      onPayRegisterBatchesChange ? (
        <PayRegisterWorkflowView
          mode="PAYROLL"
          token={token}
          currentUser={currentUser}
          batches={payRegisterBatches}
          onBatchesChange={onPayRegisterBatchesChange}
          payrollRecords={displayedRecords}
          employees={employees}
          attendances={attendances}
          activeWagePeriod={activeWagePeriod}
          onNotify={(msg, type) => onNotify?.(msg, type)}
        />
      ) : (
        <>
      {/* Payroll Team Session & Incoming Verified Attendance Banner */}
      <div className="bg-slate-900 text-slate-100 rounded-xl px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-400">
            <UserCheck className="w-4 h-4" />
            <span>
              Payroll Officer Active:{' '}
              {currentUser?.name || payrollTeamSession?.operatorName || 'Payroll Team'}
            </span>
          </span>
          <span className="text-slate-500">&bull;</span>
          <span className="text-slate-300 font-mono">
            {currentUser?.email || payrollTeamSession?.email || 'authenticated'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {incomingOcrBatch && (
            <div className="flex items-center bg-slate-800 p-0.5 rounded-lg border border-slate-700">
              <button
                type="button"
                onClick={() => setViewMode('BATCH')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                  viewMode === 'BATCH'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Processed Batch ({incomingOcrBatch.empCodes.length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode('ALL')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                  viewMode === 'ALL'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                All Employees ({payrollRecords.length})
              </button>
            </div>
          )}

          {onPayrollLogout && (
            <button
              type="button"
              onClick={onPayrollLogout}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          )}
        </div>
      </div>

      {incomingOcrBatch && (
        <div className="bg-emerald-50 border border-emerald-300 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-950">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <p className="font-bold">
                Salary Sheet Prepared for {incomingOcrBatch.clientName} (Unit {incomingOcrBatch.unitCode || 'N/A'}) &mdash; {incomingOcrBatch.reportingPeriod}
              </p>
              <p className="text-emerald-800 text-[11px]">
                Source: {incomingOcrBatch.fileName} &bull; {incomingOcrBatch.empCodes.length} Verified Personnel &bull; {incomingOcrBatch.totalPayableDays} Payable Days
              </p>
            </div>
          </div>
          <span className="font-mono font-bold text-emerald-800">
            Batch Net Pay: ₹{totalNet.toLocaleString('en-IN')}
          </span>
        </div>
      )}

      {/* Top Banner & Maker-Checker Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-amber-700 uppercase tracking-wide">
            <span>Wage Month: {activeWagePeriod} · Digital Payroll Engine</span>
            <span className="text-slate-400">·</span>
            <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded border border-indigo-200 normal-case">
              PF Ceiling: ₹25,000 · ESIC: ₹21,000
            </span>
            <span className="bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded border border-emerald-200 normal-case">
              Code on Wages Sec 2(y): Basic + DA + Retaining Allowance
            </span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 mt-1 flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-indigo-600" />
            <span>Monthly Payroll Register &amp; Wage Slips</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Calculated under Code on Wages Section 2(y) &amp; statutory EPF/ESIC schedules from verified muster rolls.
          </p>
        </div>

        {/* Maker-Checker Workflow & Export */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => downloadFormBWageRegister(displayedRecords)}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-2 shadow-sm cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-slate-600" />
            <span>Export Wage Register (Excel)</span>
          </button>

          {/* Workflow state selector */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs">
            <button
              onClick={() => onUpdatePayrollStatus('MAKER_CHECKED')}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                payrollStatus === 'MAKER_CHECKED'
                  ? 'bg-white text-slate-900 shadow-sm font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              1. Maker Verified
            </button>
            <button
              onClick={() => onUpdatePayrollStatus('APPROVED')}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                payrollStatus === 'APPROVED'
                  ? 'bg-white text-indigo-700 shadow-sm font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              2. Checker Approved
            </button>
            <button
              onClick={() => onUpdatePayrollStatus('RELEASED')}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                payrollStatus === 'RELEASED'
                  ? 'bg-emerald-600 text-white shadow-sm font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              3. Release &amp; Disburse
            </button>
          </div>
        </div>
      </div>

      {/* Financial Summary KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide block">Gross Wages Earned</span>
          <span className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-1 block">
            ₹{totalGross.toLocaleString('en-IN')}
          </span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide block">Net Take-Home Pay</span>
          <span className="text-lg font-bold font-mono tabular-nums text-indigo-700 mt-1 block">
            ₹{totalNet.toLocaleString('en-IN')}
          </span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide block">EPF Remittance (₹25k Cap)</span>
          <span className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-1 block">
            ₹{totalEpf.toLocaleString('en-IN')}
          </span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide block">ESIC (Basic+DA+Retain)</span>
          <span className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-1 block">
            ₹{totalEsic.toLocaleString('en-IN')}
          </span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide block">Total Employer CTC</span>
          <span className="text-lg font-bold font-mono tabular-nums text-emerald-700 mt-1 block">
            ₹{totalCtc.toLocaleString('en-IN')}
          </span>
        </div>
      </div>

      {/* Payroll Records Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-3 px-3">Emp Code</th>
                <th className="py-3 px-3">Employee Name</th>
                <th className="py-3 px-3 text-center">Days</th>
                <th className="py-3 px-3 text-right">Earned Basic</th>
                <th className="py-3 px-3 text-right">VDA</th>
                <th className="py-3 px-3 text-right">Retaining</th>
                <th className="py-3 px-3 text-right font-medium text-indigo-900">Statutory Base</th>
                <th className="py-3 px-3 text-right font-bold text-slate-900">Gross</th>
                <th className="py-3 px-3 text-right">EPF (12%)</th>
                <th className="py-3 px-3 text-right">ESIC (0.75%)</th>
                <th className="py-3 px-3 text-right">PT / LWF</th>
                <th className="py-3 px-3 text-right font-bold text-indigo-700">Net Take-Home</th>
                <th className="py-3 px-3 text-right font-medium text-emerald-800">Employer CTC</th>
                <th className="py-3 px-3 text-center">Payslip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedRecords.map(rec => (
                <tr key={rec.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-3 font-mono font-bold text-indigo-700">
                    {rec.empCode}
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-semibold text-slate-900">{rec.empName}</div>
                    <div className="text-[11px] text-slate-500">{rec.designation}</div>
                  </td>
                  <td className="py-3 px-3 text-center font-mono tabular-nums text-slate-700">
                    {rec.payableDays}/{rec.totalMonthDays}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                    ₹{rec.earnedBasic.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                    ₹{rec.earnedVda.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-indigo-700 font-medium">
                    ₹{(rec.earnedRetainingAllowance || 0).toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-indigo-900 bg-indigo-50/50">
                    ₹{rec.statutoryWageBase.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-slate-900 bg-slate-50/40">
                    ₹{rec.grossEarned.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                    ₹{rec.epfEmployee.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                    {rec.esicEmployee > 0 ? `₹${rec.esicEmployee.toLocaleString('en-IN')}` : 'Exempt (>21k)'}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                    ₹{(rec.professionalTax + rec.labourWelfareFundEmp).toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-indigo-700 bg-indigo-50/40">
                    ₹{rec.netPay.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-medium text-emerald-800">
                    ₹{rec.totalCtcCost.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-3 text-center">
                    <button
                      onClick={() => setSelectedRecord(rec)}
                      className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded border border-slate-300 transition-colors inline-flex items-center gap-1 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Slip</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Salary Slip Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full border border-slate-200 overflow-hidden flex flex-col my-8">
            
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base tracking-wide">
                  BCL Secure Premises Pvt. Ltd. · Salary Slip
                </h3>
                <p className="text-xs text-slate-400">
                  Month: {selectedRecord.monthYear} · Emp: {selectedRecord.empCode} ({selectedRecord.empName})
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => generateSalarySlipPdf(selectedRecord, selectedEmp)}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg flex items-center gap-1.5 shadow-sm"
                  title="Download crisp PDF document"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
                <button
                  onClick={() => window.print()}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
                  title="Print Slip"
                >
                  <Printer className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setSelectedRecord(null)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Slip Content */}
            <div className="p-6 space-y-6 text-xs overflow-y-auto max-h-[75vh]">
              
              {/* Employee Meta Grid */}
              <div className="border border-slate-200 rounded-lg p-3.5 bg-slate-50 grid grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-500 block text-[10px]">Employee Name:</span>
                  <span className="font-bold text-slate-900 text-sm">{selectedRecord.empName}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">Employee Code:</span>
                  <span className="font-mono font-bold text-indigo-700">{selectedRecord.empCode}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">Designation:</span>
                  <span className="font-medium text-slate-800">{selectedRecord.designation}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">Client / Deployment Site:</span>
                  <span className="font-medium text-slate-800">{selectedRecord.client} ({selectedRecord.site})</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">UAN:</span>
                  <span className="font-mono font-medium text-slate-800">{selectedEmp?.uan || '100918273645'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">ESIC IP:</span>
                  <span className="font-mono font-medium text-slate-800">{selectedEmp?.esicIpNumber || 'EXEMPT'}</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">Bank Account & IFSC:</span>
                  <span className="font-mono font-medium text-slate-800">{selectedEmp?.bankAccount} ({selectedEmp?.bankIfsc})</span>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">Payable Days / OT:</span>
                  <span className="font-mono font-medium text-slate-800">{selectedRecord.payableDays} Days (OT: {selectedRecord.overtimeHours} hrs)</span>
                </div>
              </div>

              {/* Code on Wages Statutory Base Box */}
              <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3 space-y-1.5">
                <div className="flex items-center justify-between text-indigo-950 font-bold">
                  <span>Code on Wages Sec 2(y) Statutory Wage Base:</span>
                  <span className="font-mono text-sm">₹{selectedRecord.statutoryWageBase.toLocaleString('en-IN')}</span>
                </div>
                <div className="text-[11px] text-indigo-800 flex flex-wrap items-center justify-between gap-1">
                  <span>Core: Basic (₹{selectedRecord.earnedBasic}) + VDA (₹{selectedRecord.earnedVda}) + Retaining (₹{selectedRecord.earnedRetainingAllowance || 0})</span>
                  <span className="font-semibold">PF Cap: ₹25,000 · ESIC Cap: ₹21,000</span>
                </div>
              </div>

              {/* Earnings vs Deductions Columns */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Earnings */}
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <div className="bg-slate-100 px-3 py-2 font-bold text-slate-800 border-b border-slate-200 flex justify-between">
                    <span>EARNINGS</span>
                    <span>AMOUNT (₹)</span>
                  </div>
                  <div className="p-3 space-y-2 text-slate-700">
                    <div className="flex justify-between">
                      <span>Basic Wage:</span>
                      <span className="font-mono tabular-nums">₹{selectedRecord.earnedBasic.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Variable DA (VDA):</span>
                      <span className="font-mono tabular-nums">₹{selectedRecord.earnedVda.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-indigo-900 font-medium">
                      <span>Retaining Allowance:</span>
                      <span className="font-mono tabular-nums">₹{(selectedRecord.earnedRetainingAllowance || 0).toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>House Rent (HRA):</span>
                      <span className="font-mono tabular-nums">₹{selectedRecord.earnedHra.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Uniform Allowance:</span>
                      <span className="font-mono tabular-nums">₹{selectedRecord.earnedUniform.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Overtime Pay (2x):</span>
                      <span className="font-mono tabular-nums">₹{selectedRecord.earnedOvertimeWage.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Special Allowance:</span>
                      <span className="font-mono tabular-nums">₹{selectedRecord.earnedSpecial.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-slate-900">
                      <span>Total Gross Earnings:</span>
                      <span className="font-mono tabular-nums">₹{selectedRecord.grossEarned.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                </div>

                {/* Deductions */}
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <div className="bg-slate-100 px-3 py-2 font-bold text-slate-800 border-b border-slate-200 flex justify-between">
                    <span>DEDUCTIONS</span>
                    <span>AMOUNT (₹)</span>
                  </div>
                  <div className="p-3 space-y-2 text-slate-700">
                    <div className="flex justify-between">
                      <span>EPF (EE 12% on ₹25k cap):</span>
                      <span className="font-mono tabular-nums">₹{selectedRecord.epfEmployee.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>ESIC (EE 0.75% on ₹21k cap):</span>
                      <span className="font-mono tabular-nums">{selectedRecord.esicEmployee > 0 ? `₹${selectedRecord.esicEmployee.toLocaleString('en-IN')}` : 'Exempt'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Professional Tax (PT):</span>
                      <span className="font-mono tabular-nums">₹{selectedRecord.professionalTax.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Labour Welfare Fund (LWF):</span>
                      <span className="font-mono tabular-nums">₹{selectedRecord.labourWelfareFundEmp.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Uniform Deductions:</span>
                      <span className="font-mono tabular-nums">₹0</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Salary Advances:</span>
                      <span className="font-mono tabular-nums">₹0</span>
                    </div>
                    <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-slate-900">
                      <span>Total Deductions:</span>
                      <span className="font-mono tabular-nums">₹{selectedRecord.totalDeductions.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                </div>

              </div>

              {/* Net Pay Callout */}
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 flex items-center justify-between text-emerald-950">
                <div>
                  <span className="text-xs uppercase font-semibold text-emerald-800 block">Net Take-Home Salary</span>
                  <span className="text-[11px] text-emerald-700">Directly credited to verified bank account</span>
                </div>
                <span className="text-2xl font-bold font-mono tabular-nums text-emerald-800">
                  ₹{selectedRecord.netPay.toLocaleString('en-IN')}
                </span>
              </div>

              {/* Statutory Note */}
              <div className="text-[11px] text-slate-500 bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1">
                <div>Employer EPF & EPS Remitted: ₹{selectedRecord.epfEmployerShare + selectedRecord.epsEmployerShare} (Not deducted from salary)</div>
                <div>Minimum Wage Status: <strong>{selectedRecord.isMinimumWageCompliant ? 'Compliant with State Schedule' : 'Pending Minimum Wage Arrear Adjustment'}</strong></div>
                <div>Ingested via: <span className="font-mono font-medium">{selectedRecord.dataSource}</span></div>
              </div>

            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <span className="text-xs text-slate-500">
                System-generated payslip authenticated under Digital Labour Record Standards.
              </span>
              <button
                onClick={() => setSelectedRecord(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
};
