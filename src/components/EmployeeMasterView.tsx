import React, { useState } from 'react';
import { 
  Users, 
  Search, 
  Filter, 
  Download, 
  Eye, 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  X, 
  Building2, 
  MapPin, 
  CreditCard, 
  Briefcase,
  FileText
} from 'lucide-react';
import { Employee, SkillCategory } from '../types';
import { downloadFormAEmployeeRegister } from '../utils/excelExporter';

interface EmployeeMasterViewProps {
  employees: Employee[];
}

export const EmployeeMasterView: React.FC<EmployeeMasterViewProps> = ({ employees }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [stateFilter, setStateFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedEmp, setSelectedEmp] = useState<Employee | null>(null);

  const filteredEmployees = employees.filter(emp => {
    const matchesSearch = 
      emp.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.empCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.client.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.site.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesState = stateFilter === 'ALL' || emp.state === stateFilter;
    const matchesStatus = statusFilter === 'ALL' || emp.status === statusFilter;
    return matchesSearch && matchesState && matchesStatus;
  });

  const uniqueStates = Array.from(new Set(employees.map(e => e.state)));

  return (
    <div className="space-y-6">
      {/* Top Header & Actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-600" />
            <span>Central Employee Master Database</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Unified workforce records populated across Excel uploads, direct ERP sync, and online cloud databases.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => downloadFormAEmployeeRegister(employees)}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-2 shadow-sm"
          >
            <Download className="w-4 h-4 text-slate-600" />
            <span>Export Form A (Excel)</span>
          </button>
        </div>
      </div>

      {/* Filters and Search Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by Employee Code, Name, Client, or Site..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs border border-slate-300 rounded-lg bg-slate-50 focus:bg-white text-slate-800 placeholder-slate-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">State:</span>
            <select
              value={stateFilter}
              onChange={e => setStateFilter(e.target.value)}
              className="bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-800 font-medium"
            >
              <option value="ALL">All States</option>
              {uniqueStates.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">Status:</span>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-slate-800 font-medium"
            >
              <option value="ALL">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="ON_HOLD">On Hold</option>
              <option value="RESIGNED">Resigned</option>
            </select>
          </div>

          <span className="text-slate-400 font-mono text-[11px]">
            Showing {filteredEmployees.length} of {employees.length} records
          </span>
        </div>
      </div>

      {/* Employees Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-3 px-3">Emp Code</th>
                <th className="py-3 px-3">Full Name & Role</th>
                <th className="py-3 px-3">Client & Deployment Site</th>
                <th className="py-3 px-3">State / Branch</th>
                <th className="py-3 px-3">UAN Status</th>
                <th className="py-3 px-3">ESIC IP</th>
                <th className="py-3 px-3 text-right">Gross Wage Rate</th>
                <th className="py-3 px-3">Source Lineage</th>
                <th className="py-3 px-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEmployees.map(emp => (
                <tr key={emp.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-3 font-mono font-bold text-indigo-700">
                    {emp.empCode}
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-semibold text-slate-900">{emp.name}</div>
                    <div className="text-[11px] text-slate-500">{emp.designation} · {emp.skillCategory}</div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-medium text-slate-800">{emp.client}</div>
                    <div className="text-[11px] text-slate-500">{emp.site}</div>
                  </td>
                  <td className="py-3 px-3 text-slate-700">
                    <div>{emp.state}</div>
                    <div className="text-[11px] text-slate-500">{emp.branch}</div>
                  </td>
                  <td className="py-3 px-3">
                    {emp.uan ? (
                      <span className="font-mono text-[11px] text-slate-800 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{emp.uan}</span>
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 font-semibold text-[10px] border border-rose-200 flex items-center gap-1 w-fit">
                        <AlertTriangle className="w-3 h-3" />
                        Missing UAN
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 font-mono text-slate-700">
                    {emp.esicEligible ? (
                      emp.esicIpNumber || <span className="text-amber-700 text-[11px]">Pending IP</span>
                    ) : (
                      <span className="text-slate-400 text-[11px]">Exempt (&gt;21k)</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right font-mono font-medium text-slate-900 tabular-nums">
                    ₹{emp.grossSalaryRate.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-3">
                    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${
                      emp.dataSource === 'EXCEL_UPLOAD' ? 'bg-amber-50 text-amber-800 border border-amber-200' :
                      emp.dataSource === 'ERP_DIRECT' ? 'bg-blue-50 text-blue-800 border border-blue-200' :
                      'bg-purple-50 text-purple-800 border border-purple-200'
                    }`}>
                      {emp.dataSource}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-center">
                    <button
                      onClick={() => setSelectedEmp(emp)}
                      className="p-1.5 text-slate-600 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition-colors"
                      title="View Employee Profile & KYC"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Employee Detail Slideover Drawer */}
      {selectedEmp && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
          <div className="bg-white w-full max-w-lg h-full shadow-2xl flex flex-col justify-between border-l border-slate-200 overflow-y-auto p-6 space-y-6">
            
            <div className="space-y-6">
              {/* Header */}
              <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                <div>
                  <span className="font-mono text-xs font-bold text-indigo-600">{selectedEmp.empCode}</span>
                  <h3 className="text-lg font-bold text-slate-900">{selectedEmp.name}</h3>
                  <p className="text-xs text-slate-500">{selectedEmp.designation} · {selectedEmp.workerCategory}</p>
                </div>
                <button
                  onClick={() => setSelectedEmp(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Deployment Info */}
              <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 space-y-2 text-xs">
                <div className="font-semibold text-slate-700 flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-slate-500" />
                  <span>Deployment & Client Site</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-slate-600 pt-1">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Client:</span>
                    <span className="font-medium text-slate-800">{selectedEmp.client}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Site:</span>
                    <span className="font-medium text-slate-800">{selectedEmp.site}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">State & Branch:</span>
                    <span className="font-medium text-slate-800">{selectedEmp.state} ({selectedEmp.branch})</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Cost Centre:</span>
                    <span className="font-mono text-slate-800">{selectedEmp.costCenter}</span>
                  </div>
                </div>
              </div>

              {/* KYC & Statutory Verification Status */}
              <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 space-y-2.5 text-xs">
                <div className="font-semibold text-slate-700 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-slate-500" />
                  <span>Statutory Identifiers & KYC Verification</span>
                </div>
                
                <div className="space-y-1.5 text-slate-700">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">12-Digit UAN:</span>
                    <span className="font-mono font-medium">
                      {selectedEmp.uan || <span className="text-rose-600">NOT LINKED (COMPLIANCE GAP)</span>}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">ESIC IP Number:</span>
                    <span className="font-mono font-medium">{selectedEmp.esicIpNumber || 'EXEMPT (>21K)'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">PAN Card:</span>
                    <span className="font-mono font-medium">{selectedEmp.panNumber} ({selectedEmp.panVerified ? 'Verified' : 'Unverified'})</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Aadhaar (Masked):</span>
                    <span className="font-mono font-medium">{selectedEmp.aadhaarMasked}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Bank Account & IFSC:</span>
                    <span className="font-mono font-medium">{selectedEmp.bankAccount} ({selectedEmp.bankIfsc})</span>
                  </div>
                </div>
              </div>

              {/* Salary Structure Breakdown */}
              <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 space-y-2 text-xs">
                <div className="font-semibold text-slate-700 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-slate-500" />
                    <span>Approved Monthly Wage Structure</span>
                  </div>
                  <span className="text-[10px] font-mono text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                    Code on Wages 2019
                  </span>
                </div>
                <div className="divide-y divide-slate-200 pt-1">
                  <div className="py-1 flex items-center justify-between">
                    <span className="text-slate-600">Basic Wage Rate:</span>
                    <span className="font-mono tabular-nums font-medium">₹{selectedEmp.basicRate.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="py-1 flex items-center justify-between">
                    <span className="text-slate-600">Variable DA (VDA):</span>
                    <span className="font-mono tabular-nums font-medium">₹{selectedEmp.vdaRate.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="py-1 flex items-center justify-between">
                    <span className="text-slate-600">Retaining Allowance:</span>
                    <span className="font-mono tabular-nums font-medium text-indigo-700">₹{(selectedEmp.retainingAllowance || 0).toLocaleString('en-IN')}</span>
                  </div>
                  <div className="py-1 flex items-center justify-between bg-indigo-50/50 px-2 rounded text-indigo-900 font-semibold">
                    <span>Core Statutory Wage Base:</span>
                    <span className="font-mono tabular-nums">
                      ₹{(selectedEmp.basicRate + selectedEmp.vdaRate + (selectedEmp.retainingAllowance || 0)).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="py-1 flex items-center justify-between">
                    <span className="text-slate-600">House Rent Allowance (HRA):</span>
                    <span className="font-mono tabular-nums font-medium">₹{selectedEmp.hraRate.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="py-1 flex items-center justify-between">
                    <span className="text-slate-600">Uniform Allowance:</span>
                    <span className="font-mono tabular-nums font-medium">₹{selectedEmp.uniformAllowance.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="py-1 flex items-center justify-between font-bold text-slate-900 bg-white px-2 py-1.5 rounded mt-1 border border-slate-200">
                    <span>Gross Monthly Rate:</span>
                    <span className="font-mono tabular-nums text-indigo-700">₹{selectedEmp.grossSalaryRate.toLocaleString('en-IN')}</span>
                  </div>
                </div>
                <p className="text-[10px] text-slate-400 pt-1">
                  * As per Code on Wages 2019 Section 2(y), Core Wages include Basic + DA + Retaining Allowance for EPF (ceiling ₹25,000) &amp; ESIC (ceiling ₹21,000).
                </p>
              </div>

              {/* Data Lineage */}
              <div className="text-[11px] text-slate-500 bg-slate-100 p-2.5 rounded border border-slate-200 space-y-1">
                <div>Source System: <strong className="text-slate-800">{selectedEmp.dataSource}</strong></div>
                <div>Sync Batch ID: <span className="font-mono text-slate-700">{selectedEmp.sourceBatchId}</span></div>
                <div>Last Lineage Timestamp: <span className="font-mono text-slate-700">{selectedEmp.lastUpdated}</span></div>
              </div>
            </div>

            <button
              onClick={() => setSelectedEmp(null)}
              className="w-full py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors border border-slate-300"
            >
              Close Profile
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
