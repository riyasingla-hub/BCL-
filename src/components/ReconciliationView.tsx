import React, { useState } from 'react';
import { 
  ShieldCheck, 
  FileSpreadsheet, 
  AlertTriangle, 
  CheckCircle2, 
  Download, 
  Search, 
  ExternalLink,
  HelpCircle,
  Scale
} from 'lucide-react';
import { PayrollRecord, EcrRecord, EsicContributionRecord, Employee, StatutoryRule } from '../types';
import { VERIFIED_MINIMUM_WAGES } from '../utils/statutoryRules';
import { downloadPfReconciliation, exportToExcel } from '../utils/excelExporter';

interface ReconciliationViewProps {
  payrollRecords: PayrollRecord[];
  ecrRecords: EcrRecord[];
  esicRecords: EsicContributionRecord[];
  employees: Employee[];
}

export const ReconciliationView: React.FC<ReconciliationViewProps> = ({
  payrollRecords,
  ecrRecords,
  esicRecords,
  employees
}) => {
  const [activeTab, setActiveTab] = useState<'EPF_ECR' | 'ESIC' | 'MIN_WAGES'>('EPF_ECR');
  const [searchTerm, setSearchTerm] = useState('');

  // EPF Reconciliation Matching (Capped at revised ₹25,000 ceiling)
  const epfReconciled = payrollRecords.map(p => {
    const emp = employees.find(e => e.empCode === p.empCode);
    const matchedEcr = ecrRecords.find(e => 
      e.memberName.toLowerCase() === p.empName.toLowerCase() || 
      (emp?.uan && e.uan === emp.uan)
    );

    const variance = matchedEcr ? p.epfEmployee - matchedEcr.eeShareRemitted : p.epfEmployee;
    const hasUan = Boolean(emp?.uan);

    return {
      empCode: p.empCode,
      empName: p.empName,
      uan: emp?.uan || '',
      statutoryWageBase: p.statutoryWageBase,
      pfWageBase: p.pfWageBase,
      payrollGross: p.grossEarned,
      payrollEpfDeduction: p.epfEmployee,
      ecrFound: Boolean(matchedEcr),
      ecrRemitted: matchedEcr?.eeShareRemitted || 0,
      ecrEps: matchedEcr?.epsRemitted || 0,
      variance,
      hasUan,
      status: !hasUan 
        ? 'MISSING_UAN' 
        : !matchedEcr 
        ? 'NOT_IN_ECR' 
        : variance !== 0 
        ? 'AMOUNT_MISMATCH' 
        : 'RECONCILED'
    };
  });

  // ESIC Reconciliation Matching (Evaluated against ₹21,000 ceiling on Statutory Wage Base: Basic+DA+Retaining)
  const esicReconciled = payrollRecords.map(p => {
    const emp = employees.find(e => e.empCode === p.empCode);
    const matchedEsic = esicRecords.find(e => 
      e.ipName.toLowerCase() === p.empName.toLowerCase() || 
      (emp?.esicIpNumber && e.ipNumber === emp.esicIpNumber)
    );

    const isExempt = !p.esicWageBase || p.statutoryWageBase > 21000;
    const variance = matchedEsic ? p.esicEmployee - matchedEsic.employeeContribution : (isExempt ? 0 : p.esicEmployee);

    return {
      empCode: p.empCode,
      empName: p.empName,
      ipNumber: emp?.esicIpNumber || '',
      statutoryWageBase: p.statutoryWageBase,
      grossEarned: p.grossEarned,
      esicDeduction: p.esicEmployee,
      esicStatementFound: Boolean(matchedEsic),
      esicRemitted: matchedEsic?.employeeContribution || 0,
      variance,
      isExempt,
      status: isExempt 
        ? 'EXEMPT_OVER_LIMIT' 
        : !emp?.esicIpNumber 
        ? 'MISSING_IP' 
        : !matchedEsic 
        ? 'NOT_IN_STATEMENT' 
        : variance !== 0 
        ? 'VARIANCE' 
        : 'RECONCILED'
    };
  });

  // Minimum Wage Audit (Code on Wages: Basic + VDA + Retaining Allowance vs October 2026 Notified Minimum Wage)
  const minWageAudit = employees.map(emp => {
    const normState = emp.state.toLowerCase();
    const rule = VERIFIED_MINIMUM_WAGES.find(
      r => r.state.toLowerCase() === normState && r.skillCategory === emp.skillCategory
    ) || VERIFIED_MINIMUM_WAGES.find(r => r.state.toLowerCase() === normState);

    const empRate = emp.basicRate + emp.vdaRate + (emp.retainingAllowance || 0);
    const statutoryMin = rule?.totalMinWageMonthly || 0;
    const deficit = Math.max(0, statutoryMin - empRate);

    return {
      empCode: emp.empCode,
      name: emp.name,
      designation: emp.designation,
      state: emp.state,
      skillCategory: emp.skillCategory,
      client: emp.client,
      site: emp.site,
      basic: emp.basicRate,
      vda: emp.vdaRate,
      retainingAllowance: emp.retainingAllowance || 0,
      actualCoreWage: empRate,
      statutoryMinWage: statutoryMin,
      deficit,
      isCompliant: deficit === 0,
      notificationRef: rule?.notificationRef || 'Pending Notification Reference',
      verificationStatus: rule?.verificationStatus || 'LEGAL_VERIFICATION_REQUIRED',
      effectiveDate: rule?.effectiveFrom || '2026-10-01'
    };
  });

  const handleExportCurrent = () => {
    if (activeTab === 'EPF_ECR') {
      downloadPfReconciliation(payrollRecords, ecrRecords);
    } else if (activeTab === 'ESIC') {
      exportToExcel(esicReconciled, 'ESIC_Monthly_Reconciliation_Oct2026', 'ESIC');
    } else {
      exportToExcel(minWageAudit, 'Minimum_Wages_Audit_Register_Oct2026', 'Min Wages');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-teal-600" />
            <span>Statutory & ECR Reconciliation Hub</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Automated three-way matching between Payroll Deductions, EPFO ECR files, ESIC returns, and Legal Rule notifications.
          </p>
        </div>

        <button
          onClick={handleExportCurrent}
          className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-2 shadow-sm"
        >
          <Download className="w-4 h-4 text-slate-600" />
          <span>Export Reconciliation (Excel)</span>
        </button>
      </div>

      {/* Statutory Guidance Banner */}
      <div className="bg-slate-900 text-slate-100 rounded-xl p-4 shadow-sm border border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-indigo-500/30 text-indigo-300 border border-indigo-400/30">
                Statutory Notifications Active: October 2026
              </span>
              <span className="text-xs text-slate-400">Code on Wages 2019 Sec 2(y) &amp; Central Gazette Rules</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              <strong>EPF Wage Ceiling:</strong> ₹25,000/mo (EE 12% max ₹3,000 | EPS 8.33% max ₹2,083 | EDLI 0.5% max ₹125) &bull;{' '}
              <strong>ESIC Wage Ceiling:</strong> ₹21,000/mo (EE 0.75% | ER 3.25%) evaluated on <strong>Core Statutory Wages</strong> (Basic + DA/VDA + Retaining Allowance)
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono text-slate-400 shrink-0">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-400"></span>
            <span>Rules Ver. 2026.10-R3</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-6 text-xs font-semibold text-slate-500">
        <button
          onClick={() => setActiveTab('EPF_ECR')}
          className={`pb-3 transition-colors flex items-center gap-1.5 ${
            activeTab === 'EPF_ECR'
              ? 'text-indigo-600 border-b-2 border-indigo-600 font-bold'
              : 'hover:text-slate-800'
          }`}
        >
          <span>EPF / UAN & ECR Reconciliation</span>
          <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-100 text-slate-700">
            {epfReconciled.filter(e => e.status !== 'RECONCILED').length} Gaps
          </span>
        </button>

        <button
          onClick={() => setActiveTab('ESIC')}
          className={`pb-3 transition-colors flex items-center gap-1.5 ${
            activeTab === 'ESIC'
              ? 'text-indigo-600 border-b-2 border-indigo-600 font-bold'
              : 'hover:text-slate-800'
          }`}
        >
          <span>ESIC Contribution Reconciliation</span>
          <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-100 text-slate-700">
            {esicReconciled.filter(e => e.status === 'VARIANCE' || e.status === 'MISSING_IP').length} Gaps
          </span>
        </button>

        <button
          onClick={() => setActiveTab('MIN_WAGES')}
          className={`pb-3 transition-colors flex items-center gap-1.5 ${
            activeTab === 'MIN_WAGES'
              ? 'text-indigo-600 border-b-2 border-indigo-600 font-bold'
              : 'hover:text-slate-800'
          }`}
        >
          <Scale className="w-3.5 h-3.5" />
          <span>Minimum Wages & Labour Code Rule Master</span>
          <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-100 text-slate-700">
            {minWageAudit.filter(m => !m.isCompliant).length} Deficits
          </span>
        </button>
      </div>

      {/* TAB 1: EPF & ECR RECONCILIATION */}
      {activeTab === 'EPF_ECR' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-700">
              Comparing Payroll Employee PF (12% up to ₹25,000 Wage Base) vs Remitted ECR Electronic Challan Return
            </span>
            <span className="font-mono text-slate-500 bg-white px-2.5 py-1 rounded border border-slate-200">
              ECR Batch: ECR-2026-10-BCL
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-2.5 px-3">Emp Code</th>
                  <th className="py-2.5 px-3">Employee Name</th>
                  <th className="py-2.5 px-3">12-Digit UAN</th>
                  <th className="py-2.5 px-3 text-right">Statutory Base</th>
                  <th className="py-2.5 px-3 text-right">PF Base (Cap ₹25k)</th>
                  <th className="py-2.5 px-3 text-right">Payroll EPF</th>
                  <th className="py-2.5 px-3 text-right">ECR EE Remitted</th>
                  <th className="py-2.5 px-3 text-right">ECR EPS</th>
                  <th className="py-2.5 px-3 text-right font-bold">Variance</th>
                  <th className="py-2.5 px-3">Reconciliation Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {epfReconciled.map((r, i) => (
                  <tr key={i} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-2.5 px-3 font-mono font-bold text-indigo-700">{r.empCode}</td>
                    <td className="py-2.5 px-3 font-medium text-slate-900">{r.empName}</td>
                    <td className="py-2.5 px-3 font-mono">
                      {r.hasUan ? (
                        <span className="text-slate-800">{r.uan}</span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 font-semibold text-[10px] border border-rose-200">
                          MISSING UAN
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      ₹{r.statutoryWageBase.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-indigo-700 font-medium">
                      ₹{r.pfWageBase.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800 font-medium">
                      ₹{r.payrollEpfDeduction.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {r.ecrFound ? `₹${r.ecrRemitted.toLocaleString('en-IN')}` : '-'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {r.ecrFound ? `₹${r.ecrEps.toLocaleString('en-IN')}` : '-'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold">
                      {r.variance === 0 ? (
                        <span className="text-emerald-700">₹0</span>
                      ) : (
                        <span className="text-rose-700">₹{r.variance.toLocaleString('en-IN')}</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      {r.status === 'RECONCILED' ? (
                        <span className="text-emerald-700 font-medium flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Matched</span>
                        </span>
                      ) : r.status === 'MISSING_UAN' ? (
                        <span className="text-rose-700 font-semibold flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>UAN Missing Gap</span>
                        </span>
                      ) : (
                        <span className="text-amber-700 font-medium">
                          {r.status === 'NOT_IN_ECR' ? 'Pending ECR Ingestion' : 'Variance Detected'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: ESIC RECONCILIATION */}
      {activeTab === 'ESIC' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-700">
              Comparing Payroll ESIC Deductions (0.75%) vs ESIC Monthly Contribution Statement
            </span>
            <span className="font-mono text-slate-500 bg-white px-2.5 py-1 rounded border border-slate-200">
              Code on Wages Base: Basic + DA + Retaining (Cap ₹21,000/mo)
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-2.5 px-3">Emp Code</th>
                  <th className="py-2.5 px-3">Employee Name</th>
                  <th className="py-2.5 px-3">10-Digit IP Number</th>
                  <th className="py-2.5 px-3 text-right">Statutory Base (Wage)</th>
                  <th className="py-2.5 px-3 text-right">Gross Earned</th>
                  <th className="py-2.5 px-3 text-right">Payroll ESIC (0.75%)</th>
                  <th className="py-2.5 px-3 text-right">Statement Remitted</th>
                  <th className="py-2.5 px-3 text-right font-bold">Variance</th>
                  <th className="py-2.5 px-3">ESIC Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {esicReconciled.map((r, i) => (
                  <tr key={i} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-2.5 px-3 font-mono font-bold text-indigo-700">{r.empCode}</td>
                    <td className="py-2.5 px-3 font-medium text-slate-900">{r.empName}</td>
                    <td className="py-2.5 px-3 font-mono">
                      {r.isExempt ? (
                        <span className="text-slate-400">Exempt (&gt;21k)</span>
                      ) : r.ipNumber ? (
                        <span className="text-slate-800">{r.ipNumber}</span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 font-semibold text-[10px] border border-amber-200">
                          Missing IP
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-indigo-700 font-medium">
                      ₹{r.statutoryWageBase.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      ₹{r.grossEarned.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800 font-medium">
                      {r.isExempt ? '₹0 (Exempt)' : `₹${r.esicDeduction.toLocaleString('en-IN')}`}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {r.esicStatementFound ? `₹${r.esicRemitted.toLocaleString('en-IN')}` : '-'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold">
                      {r.variance === 0 ? (
                        <span className="text-emerald-700">₹0</span>
                      ) : (
                        <span className="text-rose-700">₹{r.variance.toLocaleString('en-IN')}</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      {r.status === 'RECONCILED' ? (
                        <span className="text-emerald-700 font-medium flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Matched</span>
                        </span>
                      ) : r.status === 'EXEMPT_OVER_LIMIT' ? (
                        <span className="text-slate-500 font-medium">Statutory Exempt (&gt;₹21k)</span>
                      ) : (
                        <span className="text-amber-700 font-medium flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>{r.status}</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: MINIMUM WAGES AUDIT */}
      {activeTab === 'MIN_WAGES' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm space-y-4 p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Verified Legal-Rule Master & Wage Deficit Check</h3>
              <p className="text-slate-500">
                Audits employee Core Wage (Basic + VDA + Retaining Allowance) against official Central and State minimum wage gazette notifications up to October 2026.
              </p>
            </div>
            <span className="text-xs text-slate-500 font-mono bg-slate-50 px-2.5 py-1 rounded border border-slate-200">
              5 State Schedules Active (Oct 2026)
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                  <th className="py-2.5 px-3">Emp Code</th>
                  <th className="py-2.5 px-3">Employee Name</th>
                  <th className="py-2.5 px-3">State / Jurisdiction</th>
                  <th className="py-2.5 px-3">Skill Level</th>
                  <th className="py-2.5 px-3 text-right">Basic</th>
                  <th className="py-2.5 px-3 text-right">VDA</th>
                  <th className="py-2.5 px-3 text-right">Retaining</th>
                  <th className="py-2.5 px-3 text-right">Core Wage</th>
                  <th className="py-2.5 px-3 text-right">Notified Min Wage</th>
                  <th className="py-2.5 px-3 text-right font-bold">Deficit</th>
                  <th className="py-2.5 px-3">Govt Gazette Notification Ref</th>
                  <th className="py-2.5 px-3">Audit Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {minWageAudit.map((m, i) => (
                  <tr key={i} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-2.5 px-3 font-mono font-bold text-indigo-700">{m.empCode}</td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-900">{m.name}</div>
                      <div className="text-[11px] text-slate-500">{m.designation}</div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-800">{m.state}</td>
                    <td className="py-2.5 px-3 font-medium text-slate-700">{m.skillCategory}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      ₹{m.basic.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      ₹{m.vda.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      ₹{m.retainingAllowance.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900 font-bold">
                      ₹{m.actualCoreWage.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      ₹{m.statutoryMinWage.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold">
                      {m.deficit === 0 ? (
                        <span className="text-emerald-700">₹0</span>
                      ) : (
                        <span className="text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                          -₹{m.deficit.toLocaleString('en-IN')}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 truncate max-w-[200px]" title={m.notificationRef}>
                      {m.notificationRef}
                    </td>
                    <td className="py-2.5 px-3">
                      {m.isCompliant ? (
                        <span className="text-emerald-700 font-semibold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Compliant</span>
                        </span>
                      ) : (
                        <span className="text-rose-700 font-bold flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Under Notified Rate</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

