import React, { useState } from 'react';
import { 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  ShieldAlert, 
  Filter, 
  Download, 
  Search, 
  X,
  Calendar,
  Building2,
  UserCheck
} from 'lucide-react';
import { ComplianceObservation } from '../types';
import { exportToExcel } from '../utils/excelExporter';

interface ObservationsViewProps {
  observations: ComplianceObservation[];
  onResolveObservation: (obsId: string, closureNotes: string) => void;
}

export const ObservationsView: React.FC<ObservationsViewProps> = ({
  observations,
  onResolveObservation
}) => {
  const [selectedObs, setSelectedObs] = useState<ComplianceObservation | null>(null);
  const [closureNote, setClosureNote] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filtered = observations.filter(obs => {
    const matchesCat = categoryFilter === 'ALL' || obs.category === categoryFilter;
    const matchesStatus = statusFilter === 'ALL' || obs.status === statusFilter;
    return matchesCat && matchesStatus;
  });

  const openCount = observations.filter(o => o.status === 'OPEN').length;
  const inProgressCount = observations.filter(o => o.status === 'IN_PROGRESS').length;
  const resolvedCount = observations.filter(o => o.status === 'RESOLVED').length;

  const handleConfirmResolve = () => {
    if (selectedObs) {
      onResolveObservation(selectedObs.id, closureNote || 'Action completed and verified in EPF/Labour portal.');
      setSelectedObs(null);
      setClosureNote('');
    }
  };

  const handleExport = () => {
    const formatted = observations.map(o => ({
      'Observation ID': o.id,
      'Category': o.category,
      'Severity': o.severity,
      'Employee Code': o.empCode || 'N/A',
      'Employee Name': o.empName || 'General Site Issue',
      'Client / Site': `${o.client} (${o.branch})`,
      'Title': o.title,
      'Description': o.description,
      'Financial Impact (₹)': o.financialImpact,
      'Compliance Risk': o.complianceRisk,
      'Recommended Action': o.recommendedAction,
      'Assigned Team': o.assignedTeam,
      'Target Date (7-Day SLA)': o.targetDate,
      'Status': o.status,
      'Created Date': o.createdDate,
      'Closure Notes': o.closureNotes || '-'
    }));

    exportToExcel(formatted, 'Compliance_Observations_Action_Log_2026', 'Observations');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            <span>Compliance Observations & 7-Day SLA Action Tracker</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Automated discrepancy-to-task pipeline enforcing 7-day data cleanup SLAs across PF/UAN, ESIC, Minimum Wage, and KYC gaps.
          </p>
        </div>

        <button
          onClick={handleExport}
          className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-2 shadow-sm"
        >
          <Download className="w-4 h-4 text-slate-600" />
          <span>Export Action Plan (Excel)</span>
        </button>
      </div>

      {/* SLA Status Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-rose-800 uppercase tracking-wide block">Open Critical Action Items</span>
            <span className="text-2xl font-bold text-rose-900 font-mono tabular-nums mt-1 block">{openCount}</span>
          </div>
          <ShieldAlert className="w-8 h-8 text-rose-500/80" />
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-amber-800 uppercase tracking-wide block">In-Progress (Within 7-Day SLA)</span>
            <span className="text-2xl font-bold text-amber-900 font-mono tabular-nums mt-1 block">{inProgressCount}</span>
          </div>
          <Clock className="w-8 h-8 text-amber-500/80" />
        </div>

        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-emerald-800 uppercase tracking-wide block">Resolved & Verified Items</span>
            <span className="text-2xl font-bold text-emerald-900 font-mono tabular-nums mt-1 block">{resolvedCount}</span>
          </div>
          <CheckCircle2 className="w-8 h-8 text-emerald-500/80" />
        </div>
      </div>

      {/* Observations Grid / List */}
      <div className="space-y-4">
        {filtered.map(obs => (
          <div 
            key={obs.id}
            className={`bg-white border rounded-xl p-5 shadow-sm transition-all ${
              obs.status === 'RESOLVED' 
                ? 'border-slate-200 opacity-75' 
                : obs.severity === 'CRITICAL'
                ? 'border-rose-300'
                : 'border-amber-300'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-indigo-700">{obs.id}</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    obs.severity === 'CRITICAL' ? 'bg-rose-100 text-rose-900 border border-rose-300' :
                    obs.severity === 'HIGH' ? 'bg-amber-100 text-amber-900 border border-amber-300' :
                    'bg-slate-100 text-slate-800'
                  }`}>
                    {obs.severity} PRIORITY
                  </span>
                  <span className="text-xs text-slate-500">·</span>
                  <span className="text-xs font-semibold text-slate-700">{obs.category}</span>
                </div>
                <h3 className="font-bold text-slate-900 text-sm">{obs.title}</h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="text-right text-xs">
                  <span className="text-slate-400 block text-[10px]">Target 7-Day SLA:</span>
                  <span className="font-mono font-bold text-rose-700">{obs.targetDate}</span>
                </div>

                {obs.status !== 'RESOLVED' && (
                  <button
                    onClick={() => setSelectedObs(obs)}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-xs"
                  >
                    Action & Close
                  </button>
                )}
              </div>
            </div>

            <div className="pt-3 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="space-y-1 md:col-span-2">
                <div className="text-slate-700 leading-relaxed">{obs.description}</div>
                <div className="pt-1.5 text-slate-600">
                  <strong className="text-slate-800">Compliance Risk:</strong> {obs.complianceRisk}
                </div>
                <div className="pt-1 text-slate-600">
                  <strong className="text-indigo-900">Recommended Action:</strong> {obs.recommendedAction}
                </div>
              </div>

              <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1.5 self-start">
                <div className="flex justify-between">
                  <span className="text-slate-500">Employee:</span>
                  <span className="font-medium text-slate-800">{obs.empCode} ({obs.empName})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Deployment:</span>
                  <span className="font-medium text-slate-800">{obs.client}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Assigned Team:</span>
                  <span className="font-semibold text-indigo-700">{obs.assignedTeam}</span>
                </div>
                {obs.financialImpact > 0 && (
                  <div className="flex justify-between pt-1 border-t border-slate-200">
                    <span className="text-slate-500">Financial Exposure:</span>
                    <span className="font-mono font-bold text-rose-700">₹{obs.financialImpact.toLocaleString('en-IN')}</span>
                  </div>
                )}
                {obs.closureNotes && (
                  <div className="pt-1.5 border-t border-slate-200 text-emerald-800 text-[11px]">
                    <strong>Closure Note:</strong> {obs.closureNotes}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Action / Resolve Modal */}
      {selectedObs && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden p-6 space-y-4">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Resolve Compliance Observation</h3>
                <p className="text-xs text-slate-500">{selectedObs.id}: {selectedObs.title}</p>
              </div>
              <button onClick={() => setSelectedObs(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-slate-50 p-2.5 rounded border border-slate-200">
                <span className="font-medium text-slate-700 block">Required Action:</span>
                <span className="text-slate-600">{selectedObs.recommendedAction}</span>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Corrective Action Notes / Portal Evidence Reference:
                </label>
                <textarea
                  rows={3}
                  value={closureNote}
                  onChange={e => setClosureNote(e.target.value)}
                  placeholder="e.g. UAN generated on EPFO Unified Portal via Aadhaar OTP (Member ID: DLCPM00982710001005). Linked to monthly ECR schedule."
                  className="w-full bg-white border border-slate-300 rounded p-2.5 text-slate-800 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                onClick={() => setSelectedObs(null)}
                className="px-3.5 py-1.5 text-xs text-slate-600 hover:text-slate-900"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmResolve}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded shadow-sm"
              >
                Confirm Resolution & Close SLA
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
