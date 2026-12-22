import React, { useState } from 'react';
import { 
  BarChart3, 
  Users, 
  Download, 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  TrendingUp, 
  Building2, 
  CreditCard,
  MapPin,
  Clock,
  Layers,
  ArrowUpRight
} from 'lucide-react';
import { Employee, PayrollRecord, AttendanceRecord, ChallanRecord, ComplianceObservation } from '../types';
import { exportToExcel } from '../utils/excelExporter';

interface MISDashboardViewProps {
  employees: Employee[];
  payrollRecords: PayrollRecord[];
  attendances: AttendanceRecord[];
  challans: ChallanRecord[];
  observations: ComplianceObservation[];
  onNavigateToTab: (tab: any) => void;
}

export const MISDashboardView: React.FC<MISDashboardViewProps> = ({
  employees,
  payrollRecords,
  attendances,
  challans,
  observations,
  onNavigateToTab
}) => {
  const [selectedState, setSelectedState] = useState('ALL');

  const totalHeadcount = employees.length;
  const totalGrossPayroll = payrollRecords.reduce((acc, p) => acc + p.grossEarned, 0);
  const totalNetPayout = payrollRecords.reduce((acc, p) => acc + p.netPay, 0);
  const totalEmployerEpf = payrollRecords.reduce((acc, p) => acc + (p.epfEmployerShare + p.epsEmployerShare), 0);
  const totalEmployerEsic = payrollRecords.reduce((acc, p) => acc + p.esicEmployerShare, 0);
  
  const uanGaps = employees.filter(e => !e.uan).length;
  const esicGaps = employees.filter(e => e.esicEligible && !e.esicIpNumber).length;
  const minWageDeficits = payrollRecords.filter(p => !p.isMinimumWageCompliant).length;
  const punchExceptions = attendances.filter(a => a.missingPunches > 0 || a.shiftMismatchCount > 0).length;
  const unpaidChallansCount = challans.filter(c => c.paymentStatus !== 'PAID').length;
  const openObservationsCount = observations.filter(o => o.status === 'OPEN').length;

  // State-wise distribution
  const stateCounts = employees.reduce((acc, emp) => {
    acc[emp.state] = (acc[emp.state] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Client-wise distribution
  const clientCounts = employees.reduce((acc, emp) => {
    acc[emp.client] = (acc[emp.client] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Worker Category distribution
  const categoryCounts = employees.reduce((acc, emp) => {
    acc[emp.workerCategory] = (acc[emp.workerCategory] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const handleExportMIS = () => {
    const summary = [
      { Metric: 'Total Workforce Headcount', Value: totalHeadcount, Unit: 'Personnel' },
      { Metric: 'Gross Monthly Wages Earned', Value: totalGrossPayroll, Unit: 'INR' },
      { Metric: 'Net Disbursed Take-Home', Value: totalNetPayout, Unit: 'INR' },
      { Metric: 'Employer EPF/EPS Remittance Base', Value: totalEmployerEpf, Unit: 'INR' },
      { Metric: 'Employer ESIC Remittance', Value: totalEmployerEsic, Unit: 'INR' },
      { Metric: 'PF / UAN Gaps Flagged', Value: uanGaps, Unit: 'Guards' },
      { Metric: 'ESIC IP Number Deficits', Value: esicGaps, Unit: 'Guards' },
      { Metric: 'Minimum Wage Non-Compliance', Value: minWageDeficits, Unit: 'Guards' },
      { Metric: 'Biometric Attendance Exceptions', Value: punchExceptions, Unit: 'Muster Rows' },
      { Metric: 'Unpaid Statutory Challans', Value: unpaidChallansCount, Unit: 'Challans' },
      { Metric: 'Open Action Tasks (7-Day SLA)', Value: openObservationsCount, Unit: 'Tasks' }
    ];

    exportToExcel(summary, 'BCL_Executive_Payroll_Compliance_MIS_2026', 'Executive Summary');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-600" />
            <span>Payroll MIS & Statutory Compliance Executive Cockpit</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time management intelligence for BCL Secure Premises Pvt. Ltd. across North and South regional operations.
          </p>
        </div>

        <button
          onClick={handleExportMIS}
          className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-2 shadow-sm"
        >
          <Download className="w-4 h-4 text-slate-600" />
          <span>Export Executive MIS (Excel)</span>
        </button>
      </div>

      {/* Top Level Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Total Active Workforce</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">{totalHeadcount}</span>
            <span className="text-xs text-emerald-600 font-medium">+100% Deployed</span>
          </div>
          <span className="text-[11px] text-slate-400 mt-2">Manned Guarding & Facility Ops</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Monthly Gross Payroll</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">₹{totalGrossPayroll.toLocaleString('en-IN')}</span>
          </div>
          <span className="text-[11px] text-slate-400 mt-2">Net Disbursed: ₹{totalNetPayout.toLocaleString('en-IN')}</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Employer Statutory Overhead</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">₹{(totalEmployerEpf + totalEmployerEsic).toLocaleString('en-IN')}</span>
          </div>
          <span className="text-[11px] text-slate-400 mt-2">EPF/EPS: ₹{totalEmployerEpf} · ESIC: ₹{totalEmployerEsic}</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Compliance Health Score</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono tabular-nums text-indigo-700">92.4%</span>
            <span className="text-xs text-amber-700 font-semibold">{openObservationsCount} Action Gaps</span>
          </div>
          <span className="text-[11px] text-slate-400 mt-2">Enforcing 7-Day SLA resolution</span>
        </div>
      </div>

      {/* Compliance Exceptions & Risk Strip (Clickable Drilldowns) */}
      <div className="bg-slate-900 text-white rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-indigo-400" />
              <span>Real-Time Compliance Exceptions & Legal Vulnerabilities</span>
            </h3>
            <p className="text-xs text-slate-400">Click any risk box to jump directly into the reconciliation or task resolution view.</p>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div 
            onClick={() => onNavigateToTab('reconciliation')}
            className="bg-slate-800/80 hover:bg-slate-800 border border-slate-700 p-3.5 rounded-lg cursor-pointer transition-all hover:border-indigo-400"
          >
            <span className="text-[11px] text-slate-400 block">PF / UAN Gaps</span>
            <span className="text-xl font-bold font-mono text-rose-400 tabular-nums mt-1 block">{uanGaps}</span>
            <span className="text-[10px] text-slate-400 flex items-center gap-1 mt-1">
              <span>View ECR gaps</span>
              <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>

          <div 
            onClick={() => onNavigateToTab('reconciliation')}
            className="bg-slate-800/80 hover:bg-slate-800 border border-slate-700 p-3.5 rounded-lg cursor-pointer transition-all hover:border-indigo-400"
          >
            <span className="text-[11px] text-slate-400 block">ESIC IP Deficits</span>
            <span className="text-xl font-bold font-mono text-amber-400 tabular-nums mt-1 block">{esicGaps}</span>
            <span className="text-[10px] text-slate-400 flex items-center gap-1 mt-1">
              <span>View ESIC check</span>
              <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>

          <div 
            onClick={() => onNavigateToTab('reconciliation')}
            className="bg-slate-800/80 hover:bg-slate-800 border border-slate-700 p-3.5 rounded-lg cursor-pointer transition-all hover:border-indigo-400"
          >
            <span className="text-[11px] text-slate-400 block">MW Wage Deficit</span>
            <span className="text-xl font-bold font-mono text-rose-400 tabular-nums mt-1 block">{minWageDeficits}</span>
            <span className="text-[10px] text-slate-400 flex items-center gap-1 mt-1">
              <span>Audit Gazette Rates</span>
              <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>

          <div 
            onClick={() => onNavigateToTab('attendance')}
            className="bg-slate-800/80 hover:bg-slate-800 border border-slate-700 p-3.5 rounded-lg cursor-pointer transition-all hover:border-indigo-400"
          >
            <span className="text-[11px] text-slate-400 block">Punch Exceptions</span>
            <span className="text-xl font-bold font-mono text-amber-400 tabular-nums mt-1 block">{punchExceptions}</span>
            <span className="text-[10px] text-slate-400 flex items-center gap-1 mt-1">
              <span>View Muster Roll</span>
              <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>

          <div 
            onClick={() => onNavigateToTab('challans')}
            className="bg-slate-800/80 hover:bg-slate-800 border border-slate-700 p-3.5 rounded-lg cursor-pointer transition-all hover:border-indigo-400"
          >
            <span className="text-[11px] text-slate-400 block">Unpaid Challans</span>
            <span className="text-xl font-bold font-mono text-cyan-400 tabular-nums mt-1 block">{unpaidChallansCount}</span>
            <span className="text-[10px] text-slate-400 flex items-center gap-1 mt-1">
              <span>Manage Challans</span>
              <ArrowUpRight className="w-3 h-3" />
            </span>
          </div>
        </div>
      </div>

      {/* Operational Distributions: State-wise & Client Deployment */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* State-Wise Deployment Bar List */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <MapPin className="w-4 h-4 text-indigo-600" />
              <span>State & Regional Jurisdictions</span>
            </h3>
            <span className="text-xs text-slate-500 font-mono">{Object.keys(stateCounts).length} States</span>
          </div>

          <div className="space-y-3 pt-2">
            {Object.entries(stateCounts).map(([st, count]) => {
              const pct = Math.round((count / totalHeadcount) * 100);
              return (
                <div key={st} className="space-y-1 text-xs">
                  <div className="flex justify-between text-slate-700">
                    <span className="font-medium">{st}</span>
                    <span className="font-mono tabular-nums text-slate-900 font-semibold">{count} Guards ({pct}%)</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-indigo-600 rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Client Deployments */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-600" />
              <span>Major Client Site Deployments</span>
            </h3>
            <span className="text-xs text-slate-500 font-mono">{Object.keys(clientCounts).length} Major Clients</span>
          </div>

          <div className="space-y-3 pt-2">
            {Object.entries(clientCounts).map(([client, count]) => {
              const pct = Math.round((count / totalHeadcount) * 100);
              return (
                <div key={client} className="space-y-1 text-xs">
                  <div className="flex justify-between text-slate-700">
                    <span className="font-medium truncate max-w-[220px]">{client}</span>
                    <span className="font-mono tabular-nums text-slate-900 font-semibold">{count} Guards ({pct}%)</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-blue-600 rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </div>
  );
};
