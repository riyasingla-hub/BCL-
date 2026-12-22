/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  ShieldAlert, 
  FileSpreadsheet, 
  FileText, 
  Download, 
  Upload, 
  Play, 
  Filter, 
  AlertTriangle, 
  CheckCircle2, 
  Search, 
  Building2, 
  Scale, 
  Layers, 
  ChevronRight, 
  X, 
  ArrowUpRight,
  TrendingUp,
  FileCheck,
  Check,
  Info
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { 
  AuditObservation, 
  PayrollAuditReport, 
  ObservationCategory, 
  AuditSeverity,
  UniversalPayrollFieldMapping 
} from '../types/payrollAudit';
import { 
  autoMapPayrollHeaders, 
  runUniversalPayrollAudit, 
  generateReferenceSeptember2026AuditReport 
} from '../utils/payrollAuditEngine';
import { 
  exportPayrollAuditToExcel, 
  exportPayrollAuditToWord, 
  exportPayrollAuditToPdf 
} from '../utils/auditReportExporters';

interface PayrollAuditIntelligenceViewProps {
  onCommitCorrections?: () => void;
}

export const PayrollAuditIntelligenceView: React.FC<PayrollAuditIntelligenceViewProps> = () => {
  // Active Report state - initialized with the September 2026 reference benchmark
  const [currentReport, setCurrentReport] = useState<PayrollAuditReport>(() => generateReferenceSeptember2026AuditReport());

  // Upload & File Mapping Modal State
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [rawRows, setRawRows] = useState<any[]>([]);
  const [detectedHeaders, setDetectedHeaders] = useState<string[]>([]);
  const [columnMappings, setColumnMappings] = useState<UniversalPayrollFieldMapping>(() => autoMapPayrollHeaders([]));
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadPeriod, setUploadPeriod] = useState('September 2026');

  // Filter States
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | ObservationCategory>('ALL');
  const [selectedSeverity, setSelectedSeverity] = useState<'ALL' | AuditSeverity>('ALL');
  const [selectedState, setSelectedState] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected Observation for Deep-Dive Drawer
  const [activeObs, setActiveObs] = useState<AuditObservation | null>(null);

  // Available unique states
  const uniqueStates = useMemo(() => {
    const states = new Set(currentReport.observations.map(o => o.state));
    return ['ALL', ...Array.from(states)];
  }, [currentReport]);

  // Filtered observations list
  const filteredObservations = useMemo(() => {
    return currentReport.observations.filter(obs => {
      const matchCat = selectedCategory === 'ALL' || obs.category === selectedCategory;
      const matchSev = selectedSeverity === 'ALL' || obs.severity === selectedSeverity;
      const matchState = selectedState === 'ALL' || obs.state === selectedState;
      const matchQuery = 
        !searchQuery || 
        obs.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        obs.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (obs.empCode && obs.empCode.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (obs.empName && obs.empName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        obs.legalAct.toLowerCase().includes(searchQuery.toLowerCase());

      return matchCat && matchSev && matchState && matchQuery;
    });
  }, [currentReport, selectedCategory, selectedSeverity, selectedState, searchQuery]);

  // Handle local Excel file upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadedFile(file);
    setIsProcessing(true);

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array' });
      const firstSheet = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheet];
      const json: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

      if (json.length > 0) {
        setRawRows(json);
        const headers = Object.keys(json[0]);
        setDetectedHeaders(headers);
        const autoMapped = autoMapPayrollHeaders(headers);
        setColumnMappings(autoMapped);
      }
    } catch (err) {
      console.error('Error reading payroll file:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  // Run audit on uploaded file
  const handleExecuteAuditOnUploadedFile = () => {
    if (rawRows.length === 0) return;
    setIsProcessing(true);

    setTimeout(() => {
      const auditResult = runUniversalPayrollAudit(
        rawRows, 
        columnMappings, 
        uploadedFile?.name || 'Custom_Payroll_Upload.xlsx',
        uploadPeriod
      );
      setCurrentReport(auditResult);
      setIsUploadModalOpen(false);
      setIsProcessing(false);
    }, 600);
  };

  // Reload the benchmark reference
  const handleReloadBenchmark = () => {
    const refReport = generateReferenceSeptember2026AuditReport();
    setCurrentReport(refReport);
  };

  return (
    <div className="space-y-6">
      
      {/* 1. Header with Executive Action Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700">
              <ShieldAlert className="w-5 h-5" />
            </span>
            <h1 className="text-xl font-bold text-slate-900">
              AI Payroll Audit &amp; Legal Risk Intelligence
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Independent audit engine analysing multi-state payroll workbooks against mathematical integrity, State Minimum Wages, Code on Wages Section 2(y), EPF ₹25,000 ceiling, and 50% deduction caps.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleReloadBenchmark}
            className="px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-lg flex items-center gap-1.5 shadow-xs"
            title="Load reference workbook findings (Payroll Observations Sheet Sep 2026.xlsx)"
          >
            <Layers className="w-4 h-4 text-slate-600" />
            <span>Load Sep 2026 Reference</span>
          </button>

          <button
            onClick={() => setIsUploadModalOpen(true)}
            className="px-3.5 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg flex items-center gap-1.5 shadow-xs"
          >
            <Upload className="w-4 h-4" />
            <span>Upload Payroll File</span>
          </button>

          <button
            onClick={() => exportPayrollAuditToExcel(currentReport)}
            className="px-3 py-2 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg flex items-center gap-1.5 shadow-xs"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Excel Report</span>
          </button>

          <button
            onClick={() => exportPayrollAuditToWord(currentReport)}
            className="px-3 py-2 text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white rounded-lg flex items-center gap-1.5 shadow-xs"
          >
            <FileText className="w-4 h-4" />
            <span>Word Report</span>
          </button>

          <button
            onClick={() => exportPayrollAuditToPdf(currentReport)}
            className="px-3 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-lg flex items-center gap-1.5 shadow-xs"
          >
            <Download className="w-4 h-4" />
            <span>PDF Report</span>
          </button>
        </div>
      </div>

      {/* 2. Management Decision & Rationale Banner */}
      <div className={`rounded-xl p-5 shadow-sm border ${
        currentReport.financialSummary.managementConclusion === 'READY_FOR_APPROVAL'
          ? 'bg-emerald-950 text-emerald-100 border-emerald-800'
          : 'bg-slate-900 text-slate-100 border-slate-800'
      }`}>
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                currentReport.financialSummary.managementConclusion === 'READY_FOR_APPROVAL'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
              }`}>
                Management Status: {currentReport.financialSummary.managementConclusion.replace(/_/g, ' ')}
              </span>
              <span className="text-xs text-slate-400">
                Source File: <strong>{currentReport.sourceFileName}</strong> ({currentReport.reportingPeriod})
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed max-w-4xl">
              <strong>Executive Rationale:</strong> {currentReport.financialSummary.conclusionRationale}
            </p>
          </div>

          <div className="shrink-0 text-right">
            <span className="text-[10px] text-slate-400 uppercase tracking-wide block">Total Financial Risk Exposure</span>
            <span className="text-xl font-bold font-mono text-rose-400 tabular-nums">
              ₹{currentReport.financialSummary.totalEstimatedExposure.toLocaleString('en-IN')}
            </span>
            <span className="text-[10px] text-slate-400 block mt-0.5">
              Net Exposure (Zero Double Counting)
            </span>
          </div>
        </div>
      </div>

      {/* 3. Executive Financial Metrics Cards (5-Tier Breakdown) */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Workforce Audited</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {currentReport.financialSummary.totalHeadcount.toLocaleString('en-IN')}
            </span>
            <span className="text-xs text-slate-500 font-medium">Guards</span>
          </div>
          <span className="text-[10px] text-slate-400 mt-1">Full Row Integrity Check</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-rose-200 bg-rose-50/20 shadow-sm flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-rose-700 uppercase tracking-wide">Wage Arrears (Min Wage + OT)</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono tabular-nums text-rose-700">
              ₹{currentReport.financialSummary.wageShortfallArrears.toLocaleString('en-IN')}
            </span>
          </div>
          <span className="text-[10px] text-rose-600 mt-1">Direct Worker Liability</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-amber-200 bg-amber-50/20 shadow-sm flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-amber-800 uppercase tracking-wide">Statutory Shortfall (PF/ESI)</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono tabular-nums text-amber-800">
              ₹{currentReport.financialSummary.statutoryContributionShortfall.toLocaleString('en-IN')}
            </span>
          </div>
          <span className="text-[10px] text-amber-700 mt-1">Authority Assessment Risk</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-purple-200 bg-purple-50/20 shadow-sm flex flex-col justify-between">
          <span className="text-[11px] font-semibold text-purple-800 uppercase tracking-wide">Refundable Deductions</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono tabular-nums text-purple-800">
              ₹{currentReport.financialSummary.unauthorisedDeductionsRecoverable.toLocaleString('en-IN')}
            </span>
          </div>
          <span className="text-[10px] text-purple-700 mt-1">&gt;50% Cap &amp; Facilitation Fees</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between col-span-2 lg:col-span-1">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Critical Issues</span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold font-mono tabular-nums text-rose-600">
              {currentReport.financialSummary.criticalCount}
            </span>
            <span className="text-xs text-amber-700 font-semibold">{currentReport.financialSummary.highCount} High</span>
          </div>
          <span className="text-[10px] text-slate-400 mt-1">Enforcing Immediate Containment</span>
        </div>
      </div>

      {/* 4. Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          {/* Category Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-semibold">Category:</span>
            <select
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value as any)}
              className="bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 font-medium"
            >
              <option value="ALL">All Categories ({currentReport.observations.length})</option>
              <option value="MINIMUM_WAGE">Minimum Wage &amp; VDA</option>
              <option value="PF_UAN">EPF / UAN</option>
              <option value="OVERTIME">Overtime (2x Rate)</option>
              <option value="DEDUCTIONS">Deductions &amp; 50% Cap</option>
              <option value="MATHEMATICAL_INTEGRITY">Formula &amp; Arithmetic</option>
              <option value="BANKING_KYC">Banking &amp; Salary Hold</option>
            </select>
          </div>

          {/* Severity Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-semibold">Severity:</span>
            <select
              value={selectedSeverity}
              onChange={e => setSelectedSeverity(e.target.value as any)}
              className="bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 font-medium"
            >
              <option value="ALL">All Severities</option>
              <option value="CRITICAL">Critical Only</option>
              <option value="HIGH">High Priority</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
          </div>

          {/* State Filter */}
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-semibold">Jurisdiction:</span>
            <select
              value={selectedState}
              onChange={e => setSelectedState(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 font-medium"
            >
              {uniqueStates.map(st => (
                <option key={st} value={st}>{st === 'ALL' ? 'All States' : st}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <input
            type="text"
            placeholder="Search by Emp Code, Title, Act..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-indigo-500 w-52 md:w-64"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
        </div>
      </div>

      {/* 5. Observations Register Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
          <span className="font-bold text-slate-800 text-sm">
            Audited Observations &amp; Statutory Risk Register
          </span>
          <span className="font-mono text-slate-500">
            Displaying {filteredObservations.length} of {currentReport.observations.length} Findings
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-2.5 px-3">Severity</th>
                <th className="py-2.5 px-3">Observation ID</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Title &amp; Statutory Violation</th>
                <th className="py-2.5 px-3">State / Unit</th>
                <th className="py-2.5 px-3 text-right">Exposure (₹)</th>
                <th className="py-2.5 px-3 text-center">Workers</th>
                <th className="py-2.5 px-3">Governing Law</th>
                <th className="py-2.5 px-3">Action Owner</th>
                <th className="py-2.5 px-3 text-center">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredObservations.map((obs) => (
                <tr 
                  key={obs.id} 
                  className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                  onClick={() => setActiveObs(obs)}
                >
                  <td className="py-2.5 px-3">
                    <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                      obs.severity === 'CRITICAL' ? 'bg-rose-100 text-rose-800 border border-rose-200' :
                      obs.severity === 'HIGH' ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                      'bg-blue-100 text-blue-800 border border-blue-200'
                    }`}>
                      {obs.severity}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-mono font-bold text-indigo-700 whitespace-nowrap">
                    {obs.id}
                  </td>
                  <td className="py-2.5 px-3 font-medium text-slate-700 whitespace-nowrap">
                    {obs.category.replace(/_/g, ' ')}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-slate-900">{obs.title}</div>
                    <div className="text-[11px] text-slate-500 line-clamp-1">{obs.description}</div>
                  </td>
                  <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                    {obs.state} ({obs.unitCode || 'All'})
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                    ₹{obs.amountAtRisk.toLocaleString('en-IN')}
                  </td>
                  <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-800">
                    {obs.affectedEmployeesCount}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 truncate max-w-xs" title={obs.legalAct}>
                    {obs.legalAct}
                  </td>
                  <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap text-[11px]">
                    {obs.responsibleOwner}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveObs(obs);
                      }}
                      className="p-1 rounded hover:bg-slate-200 text-indigo-600 transition-colors"
                      title="Inspect Observation Deep Dive"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 6. Observation Deep-Dive Slide-Over Drawer */}
      {activeObs && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white w-full max-w-xl h-full shadow-2xl flex flex-col justify-between border-l border-slate-200 overflow-y-auto p-6 space-y-6">
            <div className="space-y-6">
              
              {/* Drawer Header */}
              <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      activeObs.severity === 'CRITICAL' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {activeObs.severity}
                    </span>
                    <span className="font-mono text-xs font-bold text-slate-500">{activeObs.id}</span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 mt-1">{activeObs.title}</h3>
                  <p className="text-xs text-slate-500">{activeObs.category.replace(/_/g, ' ')} &bull; {activeObs.state}</p>
                </div>
                <button
                  onClick={() => setActiveObs(null)}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Observed vs Statutory Expected Grid */}
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold uppercase">Observed Finding</span>
                  <span className="text-sm font-mono font-bold text-rose-700 mt-0.5 block">{activeObs.observedValue}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-semibold uppercase">Statutory Expected</span>
                  <span className="text-sm font-mono font-bold text-emerald-700 mt-0.5 block">{activeObs.expectedValue}</span>
                </div>
                <div className="col-span-2 pt-2 border-t border-slate-200 flex items-center justify-between">
                  <span className="text-slate-500">Financial Exposure at Risk:</span>
                  <span className="text-base font-mono font-bold text-slate-900">₹{activeObs.amountAtRisk.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Legal Reference & Penalty Intelligence */}
              <div className="bg-indigo-50/50 p-4 rounded-xl border border-indigo-200/80 space-y-2 text-xs">
                <span className="font-bold text-indigo-950 block text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <Scale className="w-4 h-4 text-indigo-700" />
                  <span>Statutory Authority &amp; Legal Framework</span>
                </span>
                <div className="space-y-1 text-indigo-900">
                  <div><strong>Act &amp; Section:</strong> {activeObs.legalAct} ({activeObs.legalSection})</div>
                  <div><strong>Official Gazette Ref:</strong> {activeObs.officialGazetteRef}</div>
                  <div><strong>Effective Date:</strong> {activeObs.effectiveDate}</div>
                  <div className="pt-1.5 border-t border-indigo-200/60 text-slate-700">
                    <strong>Penalty Safeguard Intelligence:</strong> {activeObs.penaltyExposureNote}
                  </div>
                </div>
              </div>

              {/* Root Cause & Corrective Action Matrix */}
              <div className="space-y-3 text-xs">
                <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                  <span className="font-bold text-slate-800 block mb-1">Root Cause Analysis</span>
                  <p className="text-slate-600">{activeObs.rootCause}</p>
                </div>

                <div className="bg-rose-50/50 p-3.5 rounded-lg border border-rose-200">
                  <span className="font-bold text-rose-900 block mb-1">Immediate Containment</span>
                  <p className="text-rose-800">{activeObs.immediateContainment}</p>
                </div>

                <div className="bg-emerald-50/50 p-3.5 rounded-lg border border-emerald-200">
                  <span className="font-bold text-emerald-900 block mb-1">Systemic Corrective Action</span>
                  <p className="text-emerald-800">{activeObs.correctiveAction}</p>
                </div>

                <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200">
                  <span className="font-bold text-slate-800 block mb-1">Preventive System Control</span>
                  <p className="text-slate-600">{activeObs.preventiveControl}</p>
                </div>
              </div>

              {/* Accountability & Due Date */}
              <div className="bg-slate-100 p-3 rounded-lg border border-slate-200 text-xs grid grid-cols-2 gap-2 text-slate-700">
                <div>
                  <span className="text-[10px] text-slate-400 block">Responsible Owner:</span>
                  <strong>{activeObs.responsibleOwner}</strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Target SLA Date:</span>
                  <strong className="text-indigo-700">{activeObs.targetDueDate}</strong>
                </div>
              </div>

            </div>

            <button
              onClick={() => setActiveObs(null)}
              className="w-full py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors border border-slate-300"
            >
              Close Observation Deep Dive
            </button>
          </div>
        </div>
      )}

      {/* 7. Upload & Universal Column Mapping Modal */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full border border-slate-200 overflow-hidden flex flex-col my-8">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                  <Upload className="w-4 h-4 text-indigo-600" />
                  <span>Upload &amp; Map Payroll Excel File</span>
                </h3>
                <p className="text-xs text-slate-500">Universal payroll field mapping supporting XLSX, XLS and multi-unit datasets.</p>
              </div>
              <button 
                onClick={() => setIsUploadModalOpen(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto text-xs">
              {/* File Drop Area */}
              <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:border-indigo-500 transition-colors bg-slate-50/50">
                <input
                  type="file"
                  accept=".xlsx, .xls, .csv"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="payroll-audit-file-upload"
                />
                <label htmlFor="payroll-audit-file-upload" className="cursor-pointer space-y-2 block">
                  <FileSpreadsheet className="w-8 h-8 text-indigo-600 mx-auto" />
                  <span className="font-bold text-slate-800 text-sm block">
                    {uploadedFile ? uploadedFile.name : 'Select or Drag & Drop Payroll Workbook'}
                  </span>
                  <span className="text-slate-500 text-xs block">
                    Supports XLSX, XLS files with any column naming convention.
                  </span>
                </label>
              </div>

              {/* Mapping Section if file loaded */}
              {detectedHeaders.length > 0 && (
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 text-sm">
                      Detected {rawRows.length} Rows &amp; {detectedHeaders.length} Columns
                    </span>
                    <span className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Auto-Mapped with High Confidence
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 max-h-60 overflow-y-auto p-1 border border-slate-200 rounded-lg bg-slate-50">
                    {[
                      { key: 'empCode', label: 'Employee Code*' },
                      { key: 'empName', label: 'Employee Name*' },
                      { key: 'grossWages', label: 'Gross Wages*' },
                      { key: 'basicWage', label: 'Basic Wage Rate*' },
                      { key: 'vda', label: 'Variable DA (VDA)' },
                      { key: 'retainingAllowance', label: 'Retaining Allowance' },
                      { key: 'overtimeWages', label: 'Overtime Wages' },
                      { key: 'pfEmployee', label: 'EPF Deduction (12%)' },
                      { key: 'esicEmployee', label: 'ESIC Deduction (0.75%)' },
                      { key: 'facilitationCharges', label: 'Facilitation / Kit Charges' },
                      { key: 'totalDeductions', label: 'Total Deductions' },
                      { key: 'netPay', label: 'Net Pay Disbursed*' }
                    ].map(field => (
                      <div key={field.key} className="bg-white p-2 rounded border border-slate-200">
                        <span className="font-semibold text-slate-700 block text-[11px] mb-1">{field.label}</span>
                        <select
                          value={(columnMappings as any)[field.key] || ''}
                          onChange={e => setColumnMappings({ ...columnMappings, [field.key]: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-300 rounded px-2 py-1 text-slate-800 text-[11px]"
                        >
                          <option value="">-- Not in File --</option>
                          {detectedHeaders.map(h => (
                            <option key={h} value={h}>{h}</option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <button
                onClick={() => setIsUploadModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100"
              >
                Cancel
              </button>

              <button
                onClick={handleExecuteAuditOnUploadedFile}
                disabled={rawRows.length === 0 || isProcessing}
                className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50 flex items-center gap-1.5 shadow-xs"
              >
                <Play className="w-4 h-4" />
                <span>{isProcessing ? 'Auditing File...' : 'Execute Comprehensive AI Audit'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
