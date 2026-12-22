import React from 'react';
import { 
  Layers, 
  Download, 
  AlertTriangle, 
  CheckCircle2, 
  TrendingUp, 
  TrendingDown, 
  Building2, 
  ShieldAlert,
  ArrowUpRight
} from 'lucide-react';
import { ClientRateCard } from '../types';
import { exportToExcel } from '../utils/excelExporter';

interface ClientRateCostViewProps {
  rateCards: ClientRateCard[];
}

export const ClientRateCostView: React.FC<ClientRateCostViewProps> = ({ rateCards }) => {
  const underRecoveries = rateCards.filter(r => r.recoveryStatus === 'UNDER_RECOVERY');
  const totalBilled = rateCards.reduce((acc, r) => acc + r.totalBillingRate, 0);
  const totalCost = rateCards.reduce((acc, r) => acc + r.actualDirectCost, 0);
  const totalMargin = rateCards.reduce((acc, r) => acc + r.marginAmount, 0);

  const handleExport = () => {
    const formatted = rateCards.map(r => ({
      'Client Name': r.clientName,
      'Site Name': r.siteName,
      'State': r.state,
      'Manpower Role': r.roleCategory,
      'Approved Rate / Month': r.approvedRatePerMonth,
      'Reliever Charge %': `${r.relieverChargePercentage}%`,
      'Uniform Kit Allowance': r.uniformKitAllowance,
      'Service Charge %': `${r.serviceChargePercentage}%`,
      'Total Client Billing Rate': r.totalBillingRate,
      'Actual Deployment Cost': r.actualDirectCost,
      'Gross Margin (₹)': r.marginAmount,
      'Margin %': `${r.marginPercentage}%`,
      'Recovery Status': r.recoveryStatus
    }));

    exportToExcel(formatted, 'Client_Rate_Card_Reconciliation_2026', 'Rate Cards');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Layers className="w-5 h-5 text-cyan-600" />
            <span>Client Rate & Cost Reconciliation Center</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Compare client-approved billing rate cards vs actual wages + statutory employer costs. Detects contract under-recovery after minimum wage hikes.
          </p>
        </div>

        <button
          onClick={handleExport}
          className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-2 shadow-sm"
        >
          <Download className="w-4 h-4 text-slate-600" />
          <span>Export Cost Sheet (Excel)</span>
        </button>
      </div>

      {/* Under-recovery Alert Banner */}
      {underRecoveries.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-900 space-y-1">
            <span className="font-bold text-sm block">
              Contract Under-Recovery Detected: {underRecoveries.length} Site Deployment(s)
            </span>
            <p>
              Following recent State Minimum Wage gazette revisions in Haryana, actual direct cost (₹21,950) exceeds client contract billing rate (₹21,675) at Maruti Suzuki Logistics Yard.
            </p>
            <p className="font-medium text-amber-950">
              Rule Enforcement: Guard statutory wages have NOT been reduced. Management must issue a statutory rate escalation debit note to the client.
            </p>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide block">Total Client Billing Capacity</span>
          <span className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1 block">
            ₹{totalBilled.toLocaleString('en-IN')}
          </span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide block">Actual Direct Deployment Cost</span>
          <span className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1 block">
            ₹{totalCost.toLocaleString('en-IN')}
          </span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide block">Gross Margin Realized</span>
          <span className="text-xl font-bold font-mono tabular-nums text-emerald-700 mt-1 block">
            ₹{totalMargin.toLocaleString('en-IN')} (Avg {((totalMargin / totalBilled) * 100).toFixed(1)}%)
          </span>
        </div>
      </div>

      {/* Rate Cards Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-700">Client-Approved Rate Cards vs Actual Payroll Costs</span>
          <span className="font-mono text-slate-500">{rateCards.length} Approved Contracts</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-2.5 px-3">Client & Deployment Site</th>
                <th className="py-2.5 px-3">Role Category</th>
                <th className="py-2.5 px-3">State</th>
                <th className="py-2.5 px-3 text-right">Base Approved Rate</th>
                <th className="py-2.5 px-3 text-right">Reliever (1/6th)</th>
                <th className="py-2.5 px-3 text-right font-bold text-slate-900">Total Billing</th>
                <th className="py-2.5 px-3 text-right text-slate-800">Actual Direct Cost</th>
                <th className="py-2.5 px-3 text-right font-bold">Gross Margin</th>
                <th className="py-2.5 px-3">Contract Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rateCards.map(rc => (
                <tr key={rc.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-2.5 px-3">
                    <div className="font-semibold text-slate-900">{rc.clientName}</div>
                    <div className="text-[11px] text-slate-500">{rc.siteName}</div>
                  </td>
                  <td className="py-2.5 px-3 font-medium text-slate-700">{rc.roleCategory}</td>
                  <td className="py-2.5 px-3 text-slate-700">{rc.state}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800">
                    ₹{rc.approvedRatePerMonth.toLocaleString('en-IN')}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                    {rc.relieverChargePercentage}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900 bg-slate-50/40">
                    ₹{rc.totalBillingRate.toLocaleString('en-IN')}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800 font-medium">
                    ₹{rc.actualDirectCost.toLocaleString('en-IN')}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold">
                    {rc.marginAmount >= 0 ? (
                      <span className="text-emerald-700">₹{rc.marginAmount.toLocaleString('en-IN')} ({rc.marginPercentage}%)</span>
                    ) : (
                      <span className="text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                        ₹{rc.marginAmount.toLocaleString('en-IN')} ({rc.marginPercentage}%)
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3">
                    {rc.recoveryStatus === 'PROFITABLE' ? (
                      <span className="text-emerald-700 font-medium flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Profitable Margin</span>
                      </span>
                    ) : (
                      <span className="text-rose-700 font-bold flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Under-Recovery Alert</span>
                      </span>
                    )}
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
