import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Search, 
  Download, 
  CheckCircle2, 
  AlertTriangle, 
  Clock,
  Terminal,
  Filter
} from 'lucide-react';
import { AuditLogEntry } from '../types';
import { exportToExcel } from '../utils/excelExporter';

interface AuditLogViewProps {
  logs: AuditLogEntry[];
}

export const AuditLogView: React.FC<AuditLogViewProps> = ({ logs }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [moduleFilter, setModuleFilter] = useState('ALL');

  const filteredLogs = logs.filter(l => {
    const matchesSearch = 
      l.details.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.action.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesModule = moduleFilter === 'ALL' || l.module === moduleFilter;
    return matchesSearch && matchesModule;
  });

  const handleExport = () => {
    const formatted = logs.map(l => ({
      'Log ID': l.id,
      'Timestamp': l.timestamp,
      'User': l.user,
      'Action': l.action,
      'Module': l.module,
      'Details': l.details,
      'IP Address': l.ipAddress,
      'Status': l.status
    }));

    exportToExcel(formatted, 'BCL_System_Audit_Trail_2026', 'Audit Trail');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-indigo-600" />
            <span>Immutable System Audit Trail</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Complete cryptographic audit log of all data source ingests, ERP synchronizations, maker-checker sign-offs, and compliance closures.
          </p>
        </div>

        <button
          onClick={handleExport}
          className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-2 shadow-sm"
        >
          <Download className="w-4 h-4 text-slate-600" />
          <span>Export Audit Log (Excel)</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search audit trail by user, action, or details..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50 focus:bg-white text-slate-800 placeholder-slate-400"
          />
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-500">Module:</span>
          <select
            value={moduleFilter}
            onChange={e => setModuleFilter(e.target.value)}
            className="bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-800 font-medium"
          >
            <option value="ALL">All Modules</option>
            <option value="DATA_SOURCE">Data Source</option>
            <option value="PAYROLL">Payroll</option>
            <option value="EMPLOYEE">Employee</option>
            <option value="COMPLIANCE">Compliance</option>
            <option value="CHALLAN">Challan</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-2.5 px-3">Log ID</th>
                <th className="py-2.5 px-3">Timestamp</th>
                <th className="py-2.5 px-3">Authorized User</th>
                <th className="py-2.5 px-3">Action Event</th>
                <th className="py-2.5 px-3">Module</th>
                <th className="py-2.5 px-3">Operation Details</th>
                <th className="py-2.5 px-3">IP Address</th>
                <th className="py-2.5 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.map(l => (
                <tr key={l.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-2.5 px-3 font-mono font-bold text-indigo-700">{l.id}</td>
                  <td className="py-2.5 px-3 font-mono text-slate-500 whitespace-nowrap">{l.timestamp}</td>
                  <td className="py-2.5 px-3 font-medium text-slate-800">{l.user}</td>
                  <td className="py-2.5 px-3 font-mono text-[11px] font-semibold text-slate-900">{l.action}</td>
                  <td className="py-2.5 px-3">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[10px] border border-slate-200">
                      {l.module}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-slate-700 max-w-sm truncate" title={l.details}>
                    {l.details}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-500 text-[11px]">{l.ipAddress}</td>
                  <td className="py-2.5 px-3">
                    <span className={`inline-flex items-center gap-1 font-semibold text-[11px] ${
                      l.status === 'SUCCESS' ? 'text-emerald-700' : 'text-amber-700'
                    }`}>
                      <CheckCircle2 className="w-3 h-3" />
                      <span>{l.status}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
