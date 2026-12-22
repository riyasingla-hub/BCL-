import React, { useState } from 'react';
import { 
  CalendarDays, 
  Search, 
  Download, 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  Filter,
  FileSpreadsheet,
} from 'lucide-react';
import { AttendanceRecord, Employee } from '../types';
import { AppUser } from '../types/auth';
import { PayRegisterBatch } from '../types/payRegister';
import { exportToExcel } from '../utils/excelExporter';
import { PayRegisterWorkflowView } from './PayRegisterWorkflowView';

interface AttendanceMusterViewProps {
  attendances: AttendanceRecord[];
  employees: Employee[];
  token?: string;
  currentUser?: AppUser | null;
  payRegisterBatches?: PayRegisterBatch[];
  onPayRegisterBatchesChange?: (batches: PayRegisterBatch[]) => void;
  onNotify?: (message: string, type?: 'success' | 'info' | 'warning') => void;
}

export const AttendanceMusterView: React.FC<AttendanceMusterViewProps> = ({
  attendances,
  employees,
  token = '',
  currentUser = null,
  payRegisterBatches = [],
  onPayRegisterBatchesChange,
  onNotify,
}) => {
  const pendingPrCount = payRegisterBatches.filter(
    (b) => b.status === 'SENT_TO_ATTENDANCE_VERIFICATION'
  ).length;
  const [activeSubTab, setActiveSubTab] = useState<'MUSTER' | 'PR_VERIFY'>(
    pendingPrCount > 0 ? 'PR_VERIFY' : 'MUSTER'
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [exceptionFilter, setExceptionFilter] = useState('ALL');

  const combinedRecords = attendances.map(att => {
    const emp = employees.find(e => e.empCode === att.empCode);
    return {
      ...att,
      empName: emp?.name || 'Unknown Guard',
      designation: emp?.designation || 'Security Guard',
      client: emp?.client || 'BCL Deployed Site',
      site: emp?.site || 'Main Gate',
      state: emp?.state || 'Delhi'
    };
  });

  const filtered = combinedRecords.filter(item => {
    const matchesSearch = 
      item.empName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.empCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.client.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (exceptionFilter === 'PUNCH_MISMATCH') {
      return matchesSearch && (item.shiftMismatchCount > 0 || item.missingPunches > 0);
    }
    if (exceptionFilter === 'LOP') {
      return matchesSearch && item.lossOfPayDays > 0;
    }
    if (exceptionFilter === 'OVERTIME') {
      return matchesSearch && item.overtimeHours > 0;
    }
    return matchesSearch;
  });

  const handleExportFormD = () => {
    const formatted = combinedRecords.map(r => ({
      'Emp Code': r.empCode,
      'Name of Employee': r.empName,
      'Designation': r.designation,
      'Client Site': `${r.client} - ${r.site}`,
      'Total Month Days': r.totalDays,
      'Days Present': r.presentDays,
      'Weekly Offs (WO)': r.weeklyOffs,
      'Paid Holidays (PH)': r.paidHolidays,
      'Loss of Pay (LOP)': r.lossOfPayDays,
      'Net Payable Days': r.payableDays,
      'Overtime Hours': r.overtimeHours,
      'Missing Punches': r.missingPunches,
      'Data Source': r.dataSource
    }));

    exportToExcel(formatted, 'Form_D_Attendance_Muster_May2026', 'Form D');
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation between Muster Roll & Pay Register Verification Inbox */}
      {currentUser && token && onPayRegisterBatchesChange && (
        <div className="flex flex-wrap items-center gap-2 bg-white border border-slate-200 rounded-xl p-2 shadow-sm">
          <button
            type="button"
            onClick={() => setActiveSubTab('PR_VERIFY')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors ${
              activeSubTab === 'PR_VERIFY'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Pay Register Verification Inbox</span>
            {pendingPrCount > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                  activeSubTab === 'PR_VERIFY'
                    ? 'bg-white text-indigo-700'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {pendingPrCount} Pending
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('MUSTER')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap transition-colors ${
              activeSubTab === 'MUSTER'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <CalendarDays className="w-4 h-4" />
            <span>Attendance Register &amp; Muster Roll (Form D)</span>
          </button>
        </div>
      )}

      {activeSubTab === 'PR_VERIFY' &&
      currentUser &&
      token &&
      onPayRegisterBatchesChange ? (
        <PayRegisterWorkflowView
          mode="ATTENDANCE"
          token={token}
          currentUser={currentUser}
          batches={payRegisterBatches}
          onBatchesChange={onPayRegisterBatchesChange}
          employees={employees}
          attendances={attendances}
          onNotify={(msg, type) => onNotify?.(msg, type)}
        />
      ) : (
        <>
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-emerald-600" />
            <span>Attendance Register & Muster Roll (Form D)</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Reconciles biometric IN/OUT punch logs, field officer duty cards, and ERP attendance feeds.
          </p>
        </div>

        <button
          onClick={handleExportFormD}
          className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-2 shadow-sm"
        >
          <Download className="w-4 h-4 text-slate-600" />
          <span>Export Muster Roll (Excel)</span>
        </button>
      </div>

      {/* Quick Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by Employee, Code, or Client..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50 focus:bg-white text-slate-800 placeholder-slate-400"
          />
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-500">Muster Filter:</span>
          <select
            value={exceptionFilter}
            onChange={e => setExceptionFilter(e.target.value)}
            className="bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-800 font-medium"
          >
            <option value="ALL">All Muster Records</option>
            <option value="PUNCH_MISMATCH">Biometric Punch Exceptions</option>
            <option value="OVERTIME">Overtime (OT &gt; 0 hrs)</option>
            <option value="LOP">Loss of Pay (LOP &gt; 0)</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-3 px-3">Emp Code</th>
                <th className="py-3 px-3">Employee Name</th>
                <th className="py-3 px-3">Client Deployment</th>
                <th className="py-3 px-3 text-center">Month Days</th>
                <th className="py-3 px-3 text-center">Present</th>
                <th className="py-3 px-3 text-center">W/O + PH</th>
                <th className="py-3 px-3 text-center">LOP</th>
                <th className="py-3 px-3 text-center font-bold text-slate-900">Payable Days</th>
                <th className="py-3 px-3 text-center">OT Hours</th>
                <th className="py-3 px-3">Exceptions</th>
                <th className="py-3 px-3">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map(rec => (
                <tr key={rec.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-3 font-mono font-bold text-indigo-700">
                    {rec.empCode}
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-semibold text-slate-900">{rec.empName}</div>
                    <div className="text-[11px] text-slate-500">{rec.designation}</div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-medium text-slate-800">{rec.client}</div>
                    <div className="text-[11px] text-slate-500">{rec.site}</div>
                  </td>
                  <td className="py-3 px-3 text-center font-mono tabular-nums text-slate-600">
                    {rec.totalDays}
                  </td>
                  <td className="py-3 px-3 text-center font-mono tabular-nums text-emerald-700 font-medium">
                    {rec.presentDays}
                  </td>
                  <td className="py-3 px-3 text-center font-mono tabular-nums text-slate-600">
                    {rec.weeklyOffs + rec.paidHolidays}
                  </td>
                  <td className="py-3 px-3 text-center font-mono tabular-nums text-rose-700">
                    {rec.lossOfPayDays > 0 ? rec.lossOfPayDays : '-'}
                  </td>
                  <td className="py-3 px-3 text-center font-mono tabular-nums font-bold text-indigo-900 bg-indigo-50/50">
                    {rec.payableDays}
                  </td>
                  <td className="py-3 px-3 text-center font-mono tabular-nums font-medium text-amber-700">
                    {rec.overtimeHours > 0 ? `${rec.overtimeHours} hrs` : '-'}
                  </td>
                  <td className="py-3 px-3">
                    {rec.missingPunches > 0 ? (
                      <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200 font-semibold text-[10px] flex items-center gap-1 w-fit">
                        <AlertTriangle className="w-3 h-3 text-rose-600" />
                        <span>{rec.missingPunches} Missing Punches</span>
                      </span>
                    ) : (
                      <span className="text-[11px] text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Reconciled</span>
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                      {rec.dataSource}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}
    </div>
  );
};
