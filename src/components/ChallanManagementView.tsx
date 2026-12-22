import React, { useState } from 'react';
import { 
  Receipt, 
  Download, 
  Plus, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  Search, 
  X,
  FileCheck,
  ShieldCheck
} from 'lucide-react';
import { ChallanRecord } from '../types';
import { exportToExcel } from '../utils/excelExporter';

interface ChallanManagementViewProps {
  challans: ChallanRecord[];
  onAddChallan: (newChallan: ChallanRecord) => void;
  onMarkPaid: (challanId: string, ref: string, date: string) => void;
}

export const ChallanManagementView: React.FC<ChallanManagementViewProps> = ({
  challans,
  onAddChallan,
  onMarkPaid
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Payment recording state
  const [payingChallan, setPayingChallan] = useState<ChallanRecord | null>(null);
  const [paymentRef, setPaymentRef] = useState('');
  const [paymentDate, setPaymentDate] = useState('2026-05-15');

  // New challan form
  const [formData, setFormData] = useState({
    statutoryType: 'EPF_ECR' as const,
    challanNumber: `CH-PF-${Date.now().toString().slice(-6)}`,
    trrnNumber: '3192605' + Math.floor(100000 + Math.random() * 900000),
    establishmentName: 'BCL Secure Premises Pvt Ltd - Central',
    branch: 'Delhi NCR Hub',
    monthYear: '2026-05',
    dueDate: '2026-06-15',
    challanAmount: 195000,
    responsibleOwner: 'Sanjay Sharma (Compliance Head)'
  });

  const filteredChallans = challans.filter(c => 
    c.challanNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (c.trrnNumber && c.trrnNumber.includes(searchTerm)) ||
    c.branch.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalLiability = challans.reduce((acc, c) => acc + c.challanAmount, 0);
  const totalPaid = challans.reduce((acc, c) => acc + c.paidAmount, 0);
  const totalOutstanding = challans.reduce((acc, c) => acc + c.outstandingAmount, 0);

  const handleCreateChallan = (e: React.FormEvent) => {
    e.preventDefault();
    const newRecord: ChallanRecord = {
      id: `CHAL-${Date.now()}`,
      challanNumber: formData.challanNumber,
      trrnNumber: formData.trrnNumber,
      statutoryType: formData.statutoryType,
      monthYear: formData.monthYear,
      establishmentId: 'DLCPM0098271000',
      establishmentName: formData.establishmentName,
      branch: formData.branch,
      dueDate: formData.dueDate,
      challanAmount: Number(formData.challanAmount),
      paidAmount: 0,
      outstandingAmount: Number(formData.challanAmount),
      paymentStatus: 'PENDING',
      reconciledWithPayroll: true,
      varianceAmount: 0,
      responsibleOwner: formData.responsibleOwner
    };
    onAddChallan(newRecord);
    setIsModalOpen(false);
  };

  const handleConfirmPayment = () => {
    if (payingChallan) {
      onMarkPaid(payingChallan.id, paymentRef || 'CRN-BANK-REF-9182', paymentDate);
      setPayingChallan(null);
      setPaymentRef('');
    }
  };

  const handleExport = () => {
    const formatted = challans.map(c => ({
      'Challan ID': c.challanNumber,
      'Statutory Type': c.statutoryType,
      'TRRN / Receipt No': c.trrnNumber || 'N/A',
      'Wage Month': c.monthYear,
      'Establishment': c.establishmentName,
      'Branch': c.branch,
      'Due Date': c.dueDate,
      'Challan Amount': c.challanAmount,
      'Paid Amount': c.paidAmount,
      'Outstanding': c.outstandingAmount,
      'Status': c.paymentStatus,
      'Payment Date': c.paymentDate || 'Pending',
      'Bank Ref': c.paymentReference || '-',
      'Responsible Owner': c.responsibleOwner
    }));
    exportToExcel(formatted, 'Central_Challan_Register_2026', 'Challans');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Receipt className="w-5 h-5 text-rose-600" />
            <span>Central Statutory Challan Register</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Reconciles EPF ECR TRRN receipts, ESIC payment challans, Professional Tax, and Labour Welfare Fund dues.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg flex items-center gap-2 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Record New Challan</span>
          </button>
          <button
            onClick={handleExport}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-2 shadow-sm"
          >
            <Download className="w-4 h-4 text-slate-600" />
            <span>Export Challans (Excel)</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide block">Total Statutory Liabilities</span>
          <span className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1 block">
            ₹{totalLiability.toLocaleString('en-IN')}
          </span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide block">Total Remitted & Reconciled</span>
          <span className="text-xl font-bold font-mono tabular-nums text-emerald-700 mt-1 block">
            ₹{totalPaid.toLocaleString('en-IN')}
          </span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wide block">Outstanding / Pending Payment</span>
          <span className="text-xl font-bold font-mono tabular-nums text-rose-700 mt-1 block">
            ₹{totalOutstanding.toLocaleString('en-IN')}
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-700">
            Active Challans & EPFO/ESIC Electronic Payment Records
          </span>
          <span className="font-mono text-slate-500">{filteredChallans.length} Challan Records</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-200 text-slate-600 font-semibold">
                <th className="py-2.5 px-3">Challan Ref</th>
                <th className="py-2.5 px-3">Statutory Category</th>
                <th className="py-2.5 px-3">TRRN / Receipt</th>
                <th className="py-2.5 px-3">Establishment & Branch</th>
                <th className="py-2.5 px-3">Wage Month</th>
                <th className="py-2.5 px-3">Due Date</th>
                <th className="py-2.5 px-3 text-right">Challan Amount</th>
                <th className="py-2.5 px-3 text-right">Outstanding</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredChallans.map(c => (
                <tr key={c.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-2.5 px-3 font-mono font-bold text-indigo-700">{c.challanNumber}</td>
                  <td className="py-2.5 px-3">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                      {c.statutoryType}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-800">
                    {c.trrnNumber || '-'}
                  </td>
                  <td className="py-2.5 px-3 text-slate-700">
                    <div className="font-medium">{c.branch}</div>
                    <div className="text-[10px] text-slate-500 truncate max-w-[150px]">{c.establishmentName}</div>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-600">{c.monthYear}</td>
                  <td className="py-2.5 px-3 font-mono text-slate-700">{c.dueDate}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900 font-medium">
                    ₹{c.challanAmount.toLocaleString('en-IN')}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold">
                    {c.outstandingAmount === 0 ? (
                      <span className="text-emerald-700">₹0</span>
                    ) : (
                      <span className="text-rose-700">₹{c.outstandingAmount.toLocaleString('en-IN')}</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3">
                    {c.paymentStatus === 'PAID' ? (
                      <span className="text-emerald-700 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Paid & Verified</span>
                      </span>
                    ) : (
                      <span className="text-rose-700 font-bold flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Pending Payment</span>
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    {c.paymentStatus !== 'PAID' ? (
                      <button
                        onClick={() => {
                          setPayingChallan(c);
                          setPaymentRef(`CRN-${Math.floor(1000000 + Math.random() * 9000000)}`);
                        }}
                        className="px-2.5 py-1 text-[11px] font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded transition-colors shadow-xs"
                      >
                        Record Payment
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400 font-mono">
                        {c.paymentReference || 'Reconciled'}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Record Payment Modal */}
      {payingChallan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full border border-slate-200 overflow-hidden p-6 space-y-4">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Record Challan Remittance</h3>
                <p className="text-xs text-slate-500">{payingChallan.challanNumber} · ₹{payingChallan.challanAmount.toLocaleString('en-IN')}</p>
              </div>
              <button onClick={() => setPayingChallan(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Bank Payment Reference / CRN</label>
                <input
                  type="text"
                  value={paymentRef}
                  onChange={e => setPaymentRef(e.target.value)}
                  className="w-full font-mono bg-white border border-slate-300 rounded px-3 py-2 text-slate-800"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Remittance Date</label>
                <input
                  type="date"
                  value={paymentDate}
                  onChange={e => setPaymentDate(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-slate-800"
                />
              </div>

              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded text-emerald-800 text-[11px]">
                Upon recording, the challan will be stamped as PAID and reconciled against the general ledger.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                onClick={() => setPayingChallan(null)}
                className="px-3.5 py-1.5 text-xs text-slate-600 hover:text-slate-900"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmPayment}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded shadow-sm"
              >
                Confirm Payment & Reconcile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Challan Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm">
          <form onSubmit={handleCreateChallan} className="bg-white rounded-xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden p-6 space-y-4">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Add New Statutory Challan</h3>
                <p className="text-xs text-slate-500">Generate or record statutory challan liability</p>
              </div>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Statutory Type</label>
                  <select
                    value={formData.statutoryType}
                    onChange={e => setFormData({ ...formData, statutoryType: e.target.value as any })}
                    className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5"
                  >
                    <option value="EPF_ECR">EPF ECR Challan</option>
                    <option value="ESIC">ESIC Challan</option>
                    <option value="PROFESSIONAL_TAX">Professional Tax (PT)</option>
                    <option value="LWF">Labour Welfare Fund (LWF)</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Wage Month</label>
                  <input
                    type="month"
                    value={formData.monthYear}
                    onChange={e => setFormData({ ...formData, monthYear: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Challan Ref / Number</label>
                  <input
                    type="text"
                    value={formData.challanNumber}
                    onChange={e => setFormData({ ...formData, challanNumber: e.target.value })}
                    className="w-full font-mono bg-white border border-slate-300 rounded px-2.5 py-1.5"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">TRRN Number (EPFO)</label>
                  <input
                    type="text"
                    value={formData.trrnNumber}
                    onChange={e => setFormData({ ...formData, trrnNumber: e.target.value })}
                    className="w-full font-mono bg-white border border-slate-300 rounded px-2.5 py-1.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Due Date</label>
                  <input
                    type="date"
                    value={formData.dueDate}
                    onChange={e => setFormData({ ...formData, dueDate: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5"
                  />
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Challan Amount (₹)</label>
                  <input
                    type="number"
                    value={formData.challanAmount}
                    onChange={e => setFormData({ ...formData, challanAmount: Number(e.target.value) })}
                    className="w-full font-mono bg-white border border-slate-300 rounded px-2.5 py-1.5"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-3.5 py-1.5 text-xs text-slate-600 hover:text-slate-900"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded shadow-sm"
              >
                Save Challan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
