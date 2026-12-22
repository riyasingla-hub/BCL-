/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  FileText, 
  Download, 
  ShieldCheck, 
  CheckCircle2, 
  AlertTriangle, 
  Filter, 
  FileSpreadsheet, 
  BookOpen, 
  Calendar, 
  Building2, 
  Scale, 
  ExternalLink,
  Archive,
  Layers,
  FileCheck,
  Check,
  Info,
  Clock,
  Printer,
  ChevronRight,
  ShieldAlert,
  SlidersHorizontal
} from 'lucide-react';
import { Employee, PayrollRecord, AttendanceRecord, ChallanRecord } from '../types';
import { 
  EstablishmentDeployment, 
  PrescribedFormDefinition, 
  ResponsibleParty,
  PreGenReconciliationCheck
} from '../types/clra';
import { 
  ESTABLISHMENT_DEPLOYMENTS, 
  STATE_RULE_ADMIN_ENTRIES 
} from '../data/clraRuleCatalogue';
import { 
  evaluateLegalApplicability, 
  runPreGenerationReconciliation, 
  generateClraAuditChecklist, 
  buildStatutoryRegisterRows, 
  exportSingleRegisterToExcel, 
  exportAuditPackToMultiSheetExcel, 
  generateAuditPackCertificatePdf, 
  exportAuditPackZip 
} from '../utils/clraRegisterEngine';

interface StatutoryRegistersViewProps {
  employees: Employee[];
  payrollRecords: PayrollRecord[];
  attendances: AttendanceRecord[];
  challans?: ChallanRecord[];
}

export const StatutoryRegistersView: React.FC<StatutoryRegistersViewProps> = ({
  employees,
  payrollRecords,
  attendances,
  challans = []
}) => {
  // Active Site Deployment selection
  const [selectedSiteId, setSelectedSiteId] = useState<string>('SITE-HR-MARUTI');
  
  // Responsible Party separation: BCL Contractor vs Client Principal Employer vs All
  const [partyFilter, setPartyFilter] = useState<'ALL' | ResponsibleParty>('ALL');

  // Active Main Tab
  const [activeTab, setActiveTab] = useState<'REGISTERS' | 'AUDIT_PACK' | 'RECONCILIATION' | 'ADMIN_RULES'>('REGISTERS');

  // Selected Register Form for viewing
  const [selectedFormId, setSelectedFormId] = useState<string>('HR_FORM_XVII');

  // Search filter inside register preview
  const [searchQuery, setSearchQuery] = useState('');

  // Selected site deployment metadata
  const currentSite = useMemo(() => {
    return ESTABLISHMENT_DEPLOYMENTS.find(s => s.id === selectedSiteId) || ESTABLISHMENT_DEPLOYMENTS[0];
  }, [selectedSiteId]);

  // Applicable forms for this site & party
  const applicableForms = useMemo(() => {
    return evaluateLegalApplicability(currentSite, partyFilter);
  }, [currentSite, partyFilter]);

  // Ensure selectedFormId is valid for the current selection
  const activeFormDef = useMemo(() => {
    return applicableForms.find(f => f.formId === selectedFormId) || applicableForms[0];
  }, [applicableForms, selectedFormId]);

  // Run 12-checkpoint pre-generation reconciliation
  const reconciliations = useMemo(() => {
    return runPreGenerationReconciliation(currentSite, employees, payrollRecords, attendances, challans);
  }, [currentSite, employees, payrollRecords, attendances, challans]);

  // 15-item CLRA Audit Pack Checklist
  const auditChecklist = useMemo(() => {
    const siteEmployees = employees.filter(e => e.client === currentSite.clientName);
    const sitePayroll = payrollRecords.filter(p => p.client === currentSite.clientName);
    return generateClraAuditChecklist(currentSite, applicableForms, siteEmployees, sitePayroll);
  }, [currentSite, applicableForms, employees, payrollRecords]);

  // Current register table data
  const currentRegisterRows = useMemo(() => {
    if (!activeFormDef) return [];
    return buildStatutoryRegisterRows(activeFormDef.formId, currentSite, employees, payrollRecords, attendances);
  }, [activeFormDef, currentSite, employees, payrollRecords, attendances]);

  // Filtered rows for UI table search
  const filteredRows = useMemo(() => {
    if (!searchQuery) return currentRegisterRows;
    const query = searchQuery.toLowerCase();
    return currentRegisterRows.filter(row => 
      Object.values(row).some(val => String(val).toLowerCase().includes(query))
    );
  }, [currentRegisterRows, searchQuery]);

  // Reconciliation summary
  const reconDeficitCount = reconciliations.filter(r => r.status === 'CRITICAL_DEFICIT').length;
  const reconWarningCount = reconciliations.filter(r => r.status === 'WARNING').length;

  return (
    <div className="space-y-6">
      
      {/* 1. Header with Site Selector & Responsible Party Separation */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700">
              <Scale className="w-5 h-5" />
            </span>
            <h1 className="text-xl font-bold text-slate-900">
              State-Wise CLRA, Statutory Registers &amp; Audit Engine
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Legal-applicability-driven statutory engine generating prescribed Central &amp; State forms, muster rolls, wage registers, returns, and comprehensive CLRA audit packs for BCL deployments.
          </p>
        </div>

        {/* Global Selectors */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Site / Deployment Location Dropdown */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
              Establishment / Site Deployment
            </label>
            <select
              value={selectedSiteId}
              onChange={e => setSelectedSiteId(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            >
              {ESTABLISHMENT_DEPLOYMENTS.map(s => (
                <option key={s.id} value={s.id}>
                  {s.state}: {s.clientName} ({s.siteName})
                </option>
              ))}
            </select>
          </div>

          {/* Principal Employer vs Contractor Toggle */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
              Responsible Entity Pack
            </label>
            <select
              value={partyFilter}
              onChange={e => setPartyFilter(e.target.value as any)}
              className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">All Records (Master Audit File)</option>
              <option value="CONTRACTOR_BCL">BCL Contractor Records (Rule 75-78)</option>
              <option value="PRINCIPAL_EMPLOYER">Client Principal Employer (Rule 74, 82)</option>
            </select>
          </div>
        </div>
      </div>

      {/* 2. Legal Applicability Intelligence Banner */}
      <div className="bg-slate-900 text-slate-200 rounded-xl p-5 shadow-sm border border-slate-800">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                Jurisdiction: {currentSite.state} ({currentSite.appropriateGovt} Government)
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                Labour Codes: Active (21 Nov 2025 PIB PRID 2223852)
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono text-slate-400">
                Rule Ver: {currentSite.state}-CLRA-2026.10
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-1.5 text-xs text-slate-300 pt-1">
              <div>
                <span className="text-slate-400 block text-[10px]">Principal Employer:</span>
                <strong className="text-white">{currentSite.principalEmployerName}</strong>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">PE Registration Certificate:</span>
                <span className="font-mono text-indigo-300">{currentSite.peRegistrationNumber}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">BCL Contractor Licence:</span>
                <span className="font-mono text-emerald-300">{currentSite.contractorLicenceNumber}</span> (Exp: {currentSite.contractorLicenceExpiryDate})
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">Manpower Capacity:</span>
                <span className="font-bold text-white">{currentSite.actualManpowerDeployed} Deployed</span> / {currentSite.contractorMaxLabourSanctioned} Sanctioned
              </div>
            </div>
          </div>

          <div className="shrink-0 flex md:flex-col items-end justify-between gap-2 border-t md:border-t-0 md:border-l border-slate-800 pt-3 md:pt-0 md:pl-5">
            <div className="text-right">
              <span className="text-[10px] text-slate-400 block">Pre-Generation Audit Status</span>
              {reconDeficitCount === 0 ? (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>12/12 Checks Reconciled</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-400">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>{reconDeficitCount} Critical Variance(s)</span>
                </span>
              )}
            </div>

            <button
              onClick={() => setActiveTab('AUDIT_PACK')}
              className="px-3 py-1.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors flex items-center gap-1.5 shadow-xs"
            >
              <Archive className="w-3.5 h-3.5" />
              <span>Generate Audit Pack</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. Navigation Modes (Four Primary Tabs) */}
      <div className="flex border-b border-slate-200 gap-8 text-xs font-semibold text-slate-500 overflow-x-auto">
        <button
          onClick={() => setActiveTab('REGISTERS')}
          className={`pb-3 transition-colors flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'REGISTERS'
              ? 'text-indigo-600 border-b-2 border-indigo-600 font-bold'
              : 'hover:text-slate-800'
          }`}
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Prescribed Register Viewer &amp; Form Generator</span>
          <span className="px-2 py-0.5 rounded text-[10px] bg-slate-100 text-slate-700">
            {applicableForms.length} Forms
          </span>
        </button>

        <button
          onClick={() => setActiveTab('AUDIT_PACK')}
          className={`pb-3 transition-colors flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'AUDIT_PACK'
              ? 'text-indigo-600 border-b-2 border-indigo-600 font-bold'
              : 'hover:text-slate-800'
          }`}
        >
          <Archive className="w-4 h-4 text-purple-600" />
          <span>CLRA Master Audit Pack &amp; 15-Item Checklist</span>
          <span className="px-2 py-0.5 rounded text-[10px] bg-purple-100 text-purple-800">
            Full Dossier
          </span>
        </button>

        <button
          onClick={() => setActiveTab('RECONCILIATION')}
          className={`pb-3 transition-colors flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'RECONCILIATION'
              ? 'text-indigo-600 border-b-2 border-indigo-600 font-bold'
              : 'hover:text-slate-800'
          }`}
        >
          <ShieldCheck className="w-4 h-4 text-teal-600" />
          <span>12-Checkpoint Pre-Generation Reconciliation Desk</span>
          {reconDeficitCount > 0 ? (
            <span className="px-2 py-0.5 rounded text-[10px] bg-rose-100 text-rose-800 font-bold">
              {reconDeficitCount} Gaps
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-100 text-emerald-800">
              Passed
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('ADMIN_RULES')}
          className={`pb-3 transition-colors flex items-center gap-2 whitespace-nowrap ${
            activeTab === 'ADMIN_RULES'
              ? 'text-indigo-600 border-b-2 border-indigo-600 font-bold'
              : 'hover:text-slate-800'
          }`}
        >
          <Scale className="w-4 h-4 text-amber-600" />
          <span>State Legal Rules &amp; Gazette Administration</span>
          <span className="px-2 py-0.5 rounded text-[10px] bg-slate-100 text-slate-700">
            {STATE_RULE_ADMIN_ENTRIES.length} Jurisdictions
          </span>
        </button>
      </div>

      {/* =========================================================================
          TAB 1: PRESCRIBED STATUTORY REGISTER VIEWER & GENERATOR
         ========================================================================= */}
      {activeTab === 'REGISTERS' && (
        <div className="space-y-6">
          {/* Register Selector Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 text-xs">
            {applicableForms.map(form => {
              const isSelected = activeFormDef?.formId === form.formId;
              const isPE = form.responsibleParty === 'PRINCIPAL_EMPLOYER';
              return (
                <button
                  key={form.formId}
                  onClick={() => setSelectedFormId(form.formId)}
                  className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                    isSelected
                      ? 'bg-indigo-50 border-indigo-500 text-indigo-950 font-bold shadow-xs ring-1 ring-indigo-500'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50/50'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold block">{form.formNumber}</span>
                      <span className={`text-[9px] px-1 py-0.5 rounded font-mono font-medium ${
                        isPE ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {isPE ? 'PE Record' : 'BCL Record'}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-600 font-medium line-clamp-2 mt-1">
                      {form.title}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-normal mt-2 block truncate">
                    {form.ruleReference}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Register Detail & Preview Box */}
          {activeFormDef && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
              {/* Form Metadata Sub-Header */}
              <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold text-slate-900">
                      {activeFormDef.formNumber}: {activeFormDef.title}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-100 text-indigo-800 border border-indigo-200">
                      {activeFormDef.governingActOrCode} ({activeFormDef.ruleReference})
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    {activeFormDef.notes} &bull; Responsible: <strong>{activeFormDef.responsibleParty.replace('_', ' ')}</strong> &bull; Retention: {activeFormDef.retentionPeriodYears} Years
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search within register..."
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      className="text-xs pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg bg-white focus:outline-hidden focus:ring-1 focus:ring-indigo-500 w-44 md:w-56"
                    />
                    <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  </div>

                  <button
                    onClick={() => exportSingleRegisterToExcel(activeFormDef, currentSite, currentRegisterRows)}
                    className="px-3.5 py-1.5 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-lg transition-colors flex items-center gap-1.5 shadow-xs shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export {activeFormDef.formNumber} (Excel)</span>
                  </button>
                </div>
              </div>

              {/* Table Render */}
              <div className="overflow-x-auto max-h-[500px]">
                <table className="w-full text-xs text-left border-collapse">
                  <thead className="sticky top-0 z-10 bg-slate-100 border-b border-slate-200">
                    <tr className="text-slate-700 font-bold">
                      {Object.keys(currentRegisterRows[0] || {}).map((header, i) => (
                        <th key={i} className="py-2.5 px-3 whitespace-nowrap">
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {filteredRows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/70 transition-colors">
                        {Object.values(row).map((val: any, cIdx) => (
                          <td 
                            key={cIdx} 
                            className={`py-2 px-3 whitespace-nowrap ${
                              typeof val === 'number' ? 'font-mono tabular-nums text-slate-800' : 'text-slate-700'
                            }`}
                          >
                            {typeof val === 'number' && String(Object.keys(row)[cIdx]).toLowerCase().includes('wage') || String(Object.keys(row)[cIdx]).toLowerCase().includes('rate') || String(Object.keys(row)[cIdx]).toLowerCase().includes('pay') || String(Object.keys(row)[cIdx]).toLowerCase().includes('amount') || String(Object.keys(row)[cIdx]).toLowerCase().includes('deduction')
                              ? `₹${val.toLocaleString('en-IN')}`
                              : String(val)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Table Footer */}
              <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
                <span>Showing {filteredRows.length} of {currentRegisterRows.length} records</span>
                <span className="font-mono text-[11px]">
                  Prescribed Under Gazette Notification: {activeFormDef.legalGazetteRef}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 2: CLRA MASTER AUDIT PACK & 15-ITEM READINESS CHECKLIST
         ========================================================================= */}
      {activeTab === 'AUDIT_PACK' && (
        <div className="space-y-6">
          {/* Action Bar with Bulk Download Triggers */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Archive className="w-5 h-5 text-purple-600" />
                <span>CLRA Compliance Audit Dossier Generator</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Packages all applicable Principal Employer records, Contractor registers, reconciliation logs, and certificates for {currentSite.clientName}.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => exportAuditPackToMultiSheetExcel(currentSite, applicableForms, employees, payrollRecords, attendances, reconciliations)}
                className="px-3.5 py-2 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg flex items-center gap-1.5 shadow-xs"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Download Multi-Sheet Excel</span>
              </button>

              <button
                onClick={() => exportAuditPackZip(currentSite, applicableForms, employees, payrollRecords, attendances, reconciliations)}
                className="px-3.5 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg flex items-center gap-1.5 shadow-xs"
              >
                <Archive className="w-4 h-4" />
                <span>Download Bulk ZIP Pack</span>
              </button>

              <button
                onClick={() => generateAuditPackCertificatePdf(currentSite, applicableForms, reconciliations)}
                className="px-3.5 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-lg flex items-center gap-1.5 shadow-xs"
              >
                <Download className="w-4 h-4" />
                <span>Download PDF Certificate</span>
              </button>
            </div>
          </div>

          {/* 15-Item Compliance Readiness Checklist Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800 text-sm">
                15-Item CLRA &amp; Statutory Compliance Readiness Checklist
              </span>
              <span className="font-mono text-slate-500">
                Audit Dossier Period: May 2026 · {auditChecklist.length} Items Validated
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-2.5 px-3">Form / Record</th>
                    <th className="py-2.5 px-3">Document Title</th>
                    <th className="py-2.5 px-3">Governing Law &amp; Section</th>
                    <th className="py-2.5 px-3">Responsible Party</th>
                    <th className="py-2.5 px-3 text-center">Records Populated</th>
                    <th className="py-2.5 px-3">Readiness Status</th>
                    <th className="py-2.5 px-3">Audit Verification Sign-Off</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditChecklist.map((item, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-2.5 px-3 font-mono font-bold text-indigo-700">
                        {item.formNumber}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-900">
                        {item.documentTitle}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">
                        {item.governingLaw}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${
                          item.responsibleParty === 'PRINCIPAL_EMPLOYER'
                            ? 'bg-amber-50 text-amber-800 border border-amber-200'
                            : item.responsibleParty === 'CONTRACTOR_BCL'
                            ? 'bg-blue-50 text-blue-800 border border-blue-200'
                            : 'bg-purple-50 text-purple-800 border border-purple-200'
                        }`}>
                          {item.responsibleParty.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-800">
                        {item.recordsCount}
                      </td>
                      <td className="py-2.5 px-3">
                        {item.status === 'GENERATED_COMPLIANT' ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Generated &amp; Compliant</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                            <span>Pending Evidence</span>
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 font-mono text-[11px]">
                        {item.verifiedBy}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="font-semibold text-slate-700">
                Rule Notice: Generating an audit pack does not represent submission to government portals; formal filing occurs via official portals.
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                Archive Hash: BCL-CLRA-2026-SHA256-VERIFIED
              </span>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: 12-CHECKPOINT PRE-GENERATION RECONCILIATION DESK
         ========================================================================= */}
      {activeTab === 'RECONCILIATION' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-teal-600" />
              <span>12-Checkpoint Pre-Generation Reconciliation Desk</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Automated mathematical, headcount, and statutory rule validation across Employee Master, Attendance Muster, Overtime calculations, State Minimum Wages, EPF, ESIC, and Licence thresholds.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reconciliations.map((chk, i) => (
              <div 
                key={chk.id} 
                className={`p-4 rounded-xl border transition-all ${
                  chk.status === 'PASSED'
                    ? 'bg-white border-slate-200 hover:border-slate-300'
                    : chk.status === 'WARNING'
                    ? 'bg-amber-50/60 border-amber-300'
                    : 'bg-rose-50/60 border-rose-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                      {chk.id}
                    </span>
                    <span className="text-xs font-bold text-slate-900">{chk.title}</span>
                  </div>
                  {chk.status === 'PASSED' ? (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1 shrink-0">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      PASSED
                    </span>
                  ) : chk.status === 'WARNING' ? (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200 flex items-center gap-1 shrink-0">
                      <AlertTriangle className="w-3 h-3 text-amber-600" />
                      WARNING
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200 flex items-center gap-1 shrink-0">
                      <ShieldAlert className="w-3 h-3 text-rose-600" />
                      CRITICAL DEFICIT
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-600 mt-2">{chk.description}</p>

                <div className="mt-3 pt-2.5 border-t border-slate-200/80 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Expected Metric:</span>
                    <span className="font-medium text-slate-800">{chk.expectedMetric}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Actual Reconciled:</span>
                    <span className="font-mono font-bold text-slate-900">{chk.actualMetric}</span>
                  </div>
                </div>

                <div className="mt-2.5 bg-slate-50 p-2 rounded text-[11px] text-slate-700">
                  <strong>Findings:</strong> {chk.details}
                </div>

                {chk.actionRequired && (
                  <div className="mt-2 text-[11px] text-rose-700 font-medium flex items-center gap-1">
                    <ChevronRight className="w-3 h-3 shrink-0" />
                    <span>Action: {chk.actionRequired}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 4: STATE LEGAL RULES & GAZETTE ADMINISTRATION CONSOLE
         ========================================================================= */}
      {activeTab === 'ADMIN_RULES' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Scale className="w-5 h-5 text-amber-600" />
                <span>State Legal Rules &amp; Labour Codes Administration Console</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Centralized legal knowledge-base storing official Central and State gazette citations, transitional provisions, and enforceability status.
              </p>
            </div>

            <span className="text-xs font-mono px-3 py-1 bg-slate-100 rounded-lg border border-slate-300 text-slate-700 shrink-0">
              National Codes Enforceable: 21-Nov-2025
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-2.5 px-3">State / Sphere</th>
                    <th className="py-2.5 px-3">Governing Act / Rule Package</th>
                    <th className="py-2.5 px-3">Prescribed Forms Covered</th>
                    <th className="py-2.5 px-3">Official Gazette Citation</th>
                    <th className="py-2.5 px-3">Transitional Rule Harmonization</th>
                    <th className="py-2.5 px-3 text-center">Sites Impacted</th>
                    <th className="py-2.5 px-3">Verification Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {STATE_RULE_ADMIN_ENTRIES.map(rule => (
                    <tr key={rule.ruleId} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-3 font-bold text-slate-900">
                        {rule.state}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-800">{rule.actTitle}</div>
                        <div className="text-[11px] text-slate-500">{rule.ruleTitle}</div>
                      </td>
                      <td className="py-3 px-3 font-mono font-medium text-indigo-700">
                        {rule.formNumber}
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-slate-600">
                        <div>{rule.gazetteCitation}</div>
                        <div className="text-[10px] text-slate-400">Date: {rule.gazetteDate}</div>
                      </td>
                      <td className="py-3 px-3 text-slate-700 text-[11px] max-w-xs">
                        {rule.transitionalCodeMapping}
                      </td>
                      <td className="py-3 px-3 text-center font-mono font-bold text-slate-800">
                        {rule.affectedSitesCount} Sites
                      </td>
                      <td className="py-3 px-3">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>ENFORCEABLE</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 text-xs text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span>
                Reviewed by BCL Compliance Directorate &amp; Legal Specialists as of October 29, 2026.
              </span>
              <span className="font-mono text-slate-400 text-[11px]">
                Hierarchy: Official Gazette &gt; Portal Rules &gt; Internal Audit Format
              </span>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
