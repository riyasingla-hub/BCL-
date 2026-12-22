import React, { useState, useMemo, useRef } from 'react';
import {
  FileSpreadsheet,
  Upload,
  Download,
  CheckCircle2,
  AlertTriangle,
  Send,
  RotateCcw,
  ShieldCheck,
  Database,
  Save,
  X,
  Clock,
  Lock,
  Layers,
  Search,
  RefreshCw,
} from 'lucide-react';
import {
  PAY_REGISTER_COLUMNS,
  PR_COLUMN_GROUPS,
  PR_NUMERIC_COLUMNS,
  PayRegisterBatch,
  PayRegisterBatchStatus,
  PayRegisterColumn,
  PayRegisterRow,
  ReferenceUnitSummary,
} from '../types/payRegister';
import { AppUser } from '../types/auth';
import { AttendanceRecord, Employee, PayrollRecord } from '../types';
import {
  buildPrRowsFromCsvText,
  buildPrRowsFromPayrollRecords,
  exportBankTransferCsv,
  exportPayRegisterCsv,
  num,
  recalculatePrRow,
} from '../utils/payRegisterEngine';

interface PayRegisterWorkflowViewProps {
  mode: 'PAYROLL' | 'ATTENDANCE';
  token: string;
  currentUser: AppUser;
  batches: PayRegisterBatch[];
  onBatchesChange: (batches: PayRegisterBatch[]) => void;
  payrollRecords?: PayrollRecord[];
  employees?: Employee[];
  attendances?: AttendanceRecord[];
  activeWagePeriod?: string;
  onNotify: (message: string, type?: 'success' | 'info' | 'warning') => void;
}

const STATUS_META: Record<
  PayRegisterBatchStatus,
  { label: string; color: string; bg: string }
> = {
  DRAFT_PAYROLL: {
    label: 'Draft — Awaiting Unit Verification (Payroll)',
    color: 'text-amber-800',
    bg: 'bg-amber-50 border-amber-200',
  },
  SENT_TO_ATTENDANCE_VERIFICATION: {
    label: 'Sent to Attendance Punching Officer',
    color: 'text-indigo-800',
    bg: 'bg-indigo-50 border-indigo-200',
  },
  RETURNED_FOR_CORRECTION: {
    label: 'Returned by Attendance Officer for Correction',
    color: 'text-rose-800',
    bg: 'bg-rose-50 border-rose-200',
  },
  ATTENDANCE_VERIFIED: {
    label: 'Attendance Verified — Ready for Final Payroll',
    color: 'text-emerald-800',
    bg: 'bg-emerald-50 border-emerald-200',
  },
  FINAL_PROCESSED: {
    label: 'Final Processed & Ready for Bank Transfer (BT)',
    color: 'text-slate-900',
    bg: 'bg-emerald-100 border-emerald-400',
  },
};

export const PayRegisterWorkflowView: React.FC<PayRegisterWorkflowViewProps> = ({
  mode,
  token,
  currentUser,
  batches,
  onBatchesChange,
  payrollRecords = [],
  employees = [],
  attendances = [],
  activeWagePeriod = 'Nov-26',
  onNotify,
}) => {
  const isPayrollActor =
    mode === 'PAYROLL' &&
    (currentUser.role === 'PAYROLL_OFFICER' || currentUser.role === 'MASTER_ADMIN');
  const isAttendanceActor =
    mode === 'ATTENDANCE' &&
    (currentUser.role === 'ATTENDANCE_OFFICER' || currentUser.role === 'MASTER_ADMIN');

  const prioritizedBatches = useMemo(() => {
    if (mode === 'ATTENDANCE') {
      return [...batches].sort((a, b) => {
        const score = (st: PayRegisterBatchStatus) =>
          st === 'SENT_TO_ATTENDANCE_VERIFICATION' ? 0 : st === 'ATTENDANCE_VERIFIED' ? 1 : 2;
        return score(a.status) - score(b.status);
      });
    }
    return batches;
  }, [batches, mode]);

  const [selectedBatchId, setSelectedBatchId] = useState<string>('');
  const activeBatch = useMemo(
    () =>
      prioritizedBatches.find((b) => b.id === selectedBatchId) ||
      prioritizedBatches[0] ||
      null,
    [prioritizedBatches, selectedBatchId]
  );

  const [activeGroupId, setActiveGroupId] = useState<string>('earned');
  const [unitFilter, setUnitFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [draftRows, setDraftRows] = useState<PayRegisterRow[] | null>(null);
  const [remarks, setRemarks] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Reference CSV Unit Loader Modal
  const [isRefModalOpen, setIsRefModalOpen] = useState(false);
  const [refUnits, setRefUnits] = useState<ReferenceUnitSummary[]>([]);
  const [refLoading, setRefLoading] = useState(false);
  const [refSearch, setRefSearch] = useState('');
  const [selectedRefCodes, setSelectedRefCodes] = useState<string[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const displayedRows = useMemo(() => {
    const base = draftRows ?? activeBatch?.rows ?? [];
    return base.filter((row) => {
      if (unitFilter !== 'ALL' && (row.fields.UNITCODE || '') !== unitFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          (row.fields.EMPCODE || '').toLowerCase().includes(q) ||
          (row.fields.EMPNAME || '').toLowerCase().includes(q) ||
          (row.fields.UNITNAME || '').toLowerCase().includes(q) ||
          (row.fields.UNITCODE || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [draftRows, activeBatch, unitFilter, searchQuery]);

  const visibleColumns: readonly PayRegisterColumn[] = useMemo(() => {
    if (activeGroupId === 'ALL') return PAY_REGISTER_COLUMNS;
    const grp = PR_COLUMN_GROUPS.find((g) => g.id === activeGroupId);
    return grp ? grp.columns : PAY_REGISTER_COLUMNS;
  }, [activeGroupId]);

  const unitList = useMemo(
    () => (activeBatch ? Object.values(activeBatch.unitVerifications) : []),
    [activeBatch]
  );

  const allPayrollUnitsVerified =
    unitList.length > 0 && unitList.every((u) => u.payrollVerified);
  const allAttendanceUnitsVerified =
    unitList.length > 0 && unitList.every((u) => u.attendanceVerified);

  const summary = useMemo(() => {
    const rows = draftRows ?? activeBatch?.rows ?? [];
    let totalGross = 0;
    let totalDed = 0;
    let totalNet = 0;
    let totalOt = 0;
    let totalDays = 0;
    rows.forEach((r) => {
      totalGross += num(r.fields.Gross1);
      totalDed += num(r.fields.TotDed);
      totalNet += num(r.fields['Net Pay']);
      totalOt += num(r.fields.OTPay);
      totalDays += num(r.fields['Total Payable Days']);
    });
    return { totalGross, totalDed, totalNet, totalOt, totalDays, count: rows.length };
  }, [draftRows, activeBatch]);

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  });

  const refreshBatches = async () => {
    setBusy(true);
    try {
      const res = await fetch('/api/pay-register/batches', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.batches)) {
        onBatchesChange(data.batches);
        setDraftRows(null);
      }
    } catch {
      setError('Failed to refresh Pay Register batches.');
    } finally {
      setBusy(false);
    }
  };

  const replaceBatchInState = (updated: PayRegisterBatch) => {
    const exists = batches.some((b) => b.id === updated.id);
    onBatchesChange(
      exists
        ? batches.map((b) => (b.id === updated.id ? updated : b))
        : [updated, ...batches]
    );
    setSelectedBatchId(updated.id);
  };

  const callBatchAction = async (
    payload: Record<string, unknown>,
    successMsg: string
  ) => {
    if (!activeBatch) return;
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/pay-register/batches/${activeBatch.id}`, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Action failed.');
        return;
      }
      replaceBatchInState(data.batch);
      setDraftRows(null);
      onNotify(successMsg, 'success');
    } catch {
      setError('Network error while updating Pay Register workflow.');
    } finally {
      setBusy(false);
    }
  };

  const handleCellEdit = (rowId: string, col: PayRegisterColumn, value: string) => {
    if (!activeBatch) return;
    const source = draftRows ?? activeBatch.rows;
    const updated = source.map((r) => {
      if (r.rowId !== rowId) return r;
      const nextRow: PayRegisterRow = {
        ...r,
        fields: { ...r.fields, [col]: value },
      };
      return PR_NUMERIC_COLUMNS.has(col) ? recalculatePrRow(nextRow) : nextRow;
    });
    setDraftRows(updated);
  };

  const handleSaveDraftEdits = () => {
    if (!draftRows) return;
    callBatchAction(
      {
        action: 'UPDATE_ROWS',
        rows: draftRows,
        note: 'Payroll Officer edited 110-column Pay Register components and saved recalculated totals.',
      },
      'Saved component edits. Please re-verify affected unit(s) before sending.'
    );
  };

  const handleGenerateFromCurrentPayroll = async () => {
    if (payrollRecords.length === 0) {
      setError('No payroll records available to build a Pay Register.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const rows = buildPrRowsFromPayrollRecords(
        payrollRecords,
        employees,
        attendances,
        activeWagePeriod
      );
      const res = await fetch('/api/pay-register/batches', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          title: `Generated Pay Register (${activeWagePeriod})`,
          salMonth: activeWagePeriod,
          sourceFileName: 'Payroll_Engine_110_Col.csv',
          rows,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Could not generate Pay Register batch.');
        return;
      }
      replaceBatchInState(data.batch);
      setDraftRows(null);
      setUnitFilter('ALL');
      onNotify(`Generated 110-column Pay Register (${rows.length} employees).`, 'success');
    } catch {
      setError('Network error while generating Pay Register.');
    } finally {
      setBusy(false);
    }
  };

  const handleUploadPrCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setError(null);
    setBusy(true);
    try {
      const text = await file.text();
      const rows = buildPrRowsFromCsvText(text, 250);
      if (rows.length === 0) {
        setError('Could not read valid Pay Register rows from that CSV file.');
        return;
      }
      const res = await fetch('/api/pay-register/batches', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          title: `Uploaded PR: ${file.name.replace(/\.csv$/i, '')}`,
          salMonth: rows[0].fields.SalMonth || activeWagePeriod,
          sourceFileName: file.name,
          rows,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Failed to upload Pay Register CSV.');
        return;
      }
      replaceBatchInState(data.batch);
      setDraftRows(null);
      setUnitFilter('ALL');
      onNotify(`Imported ${rows.length} rows (all 110 columns) from ${file.name}.`, 'success');
    } catch {
      setError('Error reading uploaded CSV file.');
    } finally {
      setBusy(false);
    }
  };

  const openReferenceModal = async () => {
    setIsRefModalOpen(true);
    setRefLoading(true);
    setSelectedRefCodes([]);
    setError(null);
    try {
      const res = await fetch('/api/pay-register/reference-units', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Failed to scan reference Pay Register CSV.');
        return;
      }
      setRefUnits(Array.isArray(data.units) ? data.units : []);
    } catch {
      setError('Network error while loading reference units.');
    } finally {
      setRefLoading(false);
    }
  };

  const handleLoadReferenceUnits = async () => {
    if (selectedRefCodes.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/pay-register/load-reference-unit', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          unitCodes: selectedRefCodes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Could not load selected units.');
        return;
      }
      replaceBatchInState(data.batch);
      setIsRefModalOpen(false);
      setDraftRows(null);
      setUnitFilter('ALL');
      onNotify(
        `Loaded ${data.batch.rows.length} rows across ${Object.keys(data.batch.unitVerifications).length} unit(s) from Reference PR CSV.`,
        'success'
      );
    } catch {
      setError('Network error while loading reference unit rows.');
    } finally {
      setBusy(false);
    }
  };

  const filteredRefUnits = refUnits.filter((u) => {
    if (!refSearch.trim()) return true;
    const q = refSearch.toLowerCase();
    return (
      u.unitCode.toLowerCase().includes(q) ||
      u.unitName.toLowerCase().includes(q) ||
      u.stateName.toLowerCase().includes(q)
    );
  });

  const pendingAttendanceCount = batches.filter(
    (b) => b.status === 'SENT_TO_ATTENDANCE_VERIFICATION'
  ).length;

  return (
    <div className="space-y-5">
      {/* Top Action Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide text-indigo-700">
            <FileSpreadsheet className="w-4 h-4" />
            <span>
              {mode === 'PAYROLL'
                ? '110-Column Pay Register & Dual Verification Loop'
                : `Pay Register Verification Inbox (${pendingAttendanceCount} Pending)`}
            </span>
          </div>
          <h2 className="text-lg font-bold text-slate-900 mt-1">
            {mode === 'PAYROLL'
              ? 'Unit-Wise Wage Component Verification & Bank Transfer Export'
              : 'Attendance Punching Officer — Wage Register Cross-Verification'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {mode === 'PAYROLL'
              ? 'Verify all 110 components for every unit, send back to the Attendance Officer, and unlock Final Processing + BT CSV after verification returns.'
              : 'Cross-check attendance days, earned wages, and employee deductions for each unit before approving the wage register back to Payroll.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={refreshBatches}
            className="px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          {isPayrollActor && (
            <>
              <button
                type="button"
                onClick={openReferenceModal}
                className="px-3 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Database className="w-3.5 h-3.5" />
                <span>Load Reference PR Unit</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload PR CSV</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleUploadPrCsv}
                className="hidden"
              />

              <button
                type="button"
                onClick={handleGenerateFromCurrentPayroll}
                disabled={busy}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Build From Current Payroll</span>
              </button>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-800 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => setError(null)} className="text-rose-500 hover:text-rose-800 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Batch Selector Bar */}
      {prioritizedBatches.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <FileSpreadsheet className="w-10 h-10 text-slate-300 mx-auto" />
          <div className="text-sm font-bold text-slate-800">
            {mode === 'PAYROLL'
              ? 'No Pay Register batches yet'
              : 'No Pay Register batches awaiting Attendance verification'}
          </div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {mode === 'PAYROLL'
              ? 'Load a unit from your uploaded 12,310-row Reference Pay Register CSV, upload a CSV, build from current payroll, or verify an Attendance OCR batch.'
              : 'When the Payroll Officer finishes verifying all unit components and sends a Pay Register back, it will appear right here automatically.'}
          </p>
        </div>
      ) : (
        <>
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-xs font-semibold text-slate-600">
                Active Batch:
              </label>
              <select
                value={activeBatch?.id || ''}
                onChange={(e) => {
                  setSelectedBatchId(e.target.value);
                  setDraftRows(null);
                  setUnitFilter('ALL');
                }}
                className="px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-slate-50 text-slate-900"
              >
                {prioritizedBatches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title} ({b.rows.length} rows) — {b.status.replace(/_/g, ' ')}
                  </option>
                ))}
              </select>
            </div>

            {activeBatch && (
              <div
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 ${
                  STATUS_META[activeBatch.status].bg
                } ${STATUS_META[activeBatch.status].color}`}
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                <span>{STATUS_META[activeBatch.status].label}</span>
              </div>
            )}
          </div>

          {activeBatch && (
            <>
              {/* Reconciliation Summary KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                  <span className="text-[11px] font-medium text-slate-500 block">Employees / Payable Days</span>
                  <span className="text-base font-bold font-mono tabular-nums text-slate-900 mt-0.5 block">
                    {summary.count} &bull; {Math.round(summary.totalDays * 100) / 100}d
                  </span>
                </div>
                <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                  <span className="text-[11px] font-medium text-slate-500 block">Earned Gross (Gross1)</span>
                  <span className="text-base font-bold font-mono tabular-nums text-slate-900 mt-0.5 block">
                    ₹{Math.round(summary.totalGross).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                  <span className="text-[11px] font-medium text-slate-500 block">Total Deductions (TotDed)</span>
                  <span className="text-base font-bold font-mono tabular-nums text-rose-700 mt-0.5 block">
                    ₹{Math.round(summary.totalDed).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                  <span className="text-[11px] font-medium text-slate-500 block">Net Pay (Wages)</span>
                  <span className="text-base font-bold font-mono tabular-nums text-indigo-700 mt-0.5 block">
                    ₹{Math.round(summary.totalNet).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                  <span className="text-[11px] font-medium text-slate-500 block">Overtime Payable (OTPay)</span>
                  <span className="text-base font-bold font-mono tabular-nums text-emerald-700 mt-0.5 block">
                    ₹{Math.round(summary.totalOt).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {/* Unit-Wise Dual-Verification Checklist */}
              <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs font-bold text-slate-900 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                    <span>
                      Unit-Wise Verification ({unitList.length} Unit{unitList.length === 1 ? '' : 's'})
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-slate-600">
                    <span>
                      Payroll Verified:{' '}
                      <strong>
                        {unitList.filter((u) => u.payrollVerified).length}/{unitList.length}
                      </strong>
                    </span>
                    <span>&bull;</span>
                    <span>
                      Attendance Verified:{' '}
                      <strong>
                        {unitList.filter((u) => u.attendanceVerified).length}/{unitList.length}
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {unitList.map((u) => (
                    <div
                      key={u.unitCode}
                      className={`p-3 rounded-lg border text-xs flex flex-col justify-between gap-2.5 ${
                        unitFilter === u.unitCode
                          ? 'bg-indigo-50/70 border-indigo-400'
                          : 'bg-slate-50/70 border-slate-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setUnitFilter((prev) =>
                              prev === u.unitCode ? 'ALL' : u.unitCode
                            )
                          }
                          className="text-left cursor-pointer min-w-0"
                        >
                          <div className="font-bold text-slate-900 truncate">
                            Unit {u.unitCode} — {u.unitName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {u.employeeCount} employee{u.employeeCount === 1 ? '' : 's'} (click to filter grid)
                          </div>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80">
                        {isPayrollActor &&
                        activeBatch.status !== 'FINAL_PROCESSED' &&
                        activeBatch.status !== 'SENT_TO_ATTENDANCE_VERIFICATION' ? (
                          <button
                            type="button"
                            disabled={busy || Boolean(draftRows)}
                            onClick={() =>
                              callBatchAction(
                                {
                                  action: 'TOGGLE_PAYROLL_UNIT_VERIFY',
                                  unitCode: u.unitCode,
                                  verified: !u.payrollVerified,
                                },
                                `Unit ${u.unitCode} payroll components ${
                                  !u.payrollVerified ? 'verified' : 're-opened'
                                }.`
                              )
                            }
                            className={`px-2.5 py-1 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap disabled:opacity-50 ${
                              u.payrollVerified
                                ? 'bg-emerald-600 text-white'
                                : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>
                              {u.payrollVerified ? 'Payroll Verified' : 'Verify Unit Components'}
                            </span>
                          </button>
                        ) : (
                          <span
                            className={`text-[11px] font-semibold ${
                              u.payrollVerified ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            Payroll: {u.payrollVerified ? 'Verified' : 'Pending'}
                          </span>
                        )}

                        {isAttendanceActor &&
                        activeBatch.status === 'SENT_TO_ATTENDANCE_VERIFICATION' ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              callBatchAction(
                                {
                                  action: 'TOGGLE_ATTENDANCE_UNIT_VERIFY',
                                  unitCode: u.unitCode,
                                  verified: !u.attendanceVerified,
                                },
                                `Unit ${u.unitCode} attendance & deductions ${
                                  !u.attendanceVerified ? 'verified' : 're-opened'
                                }.`
                              )
                            }
                            className={`px-2.5 py-1 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                              u.attendanceVerified
                                ? 'bg-emerald-600 text-white'
                                : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>
                              {u.attendanceVerified ? 'Attendance Verified' : 'Verify Unit Register'}
                            </span>
                          </button>
                        ) : (
                          <span
                            className={`text-[11px] font-semibold ${
                              u.attendanceVerified ? 'text-emerald-700' : 'text-slate-500'
                            }`}
                          >
                            Attendance: {u.attendanceVerified ? 'Verified' : 'Pending'}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Role-Gated Action Bar */}
                <div className="px-5 py-3.5 bg-slate-900 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
                  {mode === 'PAYROLL' ? (
                    <>
                      <div className="flex flex-wrap items-center gap-2">
                        {draftRows && (
                          <button
                            type="button"
                            onClick={handleSaveDraftEdits}
                            disabled={busy}
                            className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span>Save Component Edits</span>
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={
                            !isPayrollActor ||
                            busy ||
                            Boolean(draftRows) ||
                            !allPayrollUnitsVerified ||
                            activeBatch.status === 'SENT_TO_ATTENDANCE_VERIFICATION' ||
                            activeBatch.status === 'ATTENDANCE_VERIFIED' ||
                            activeBatch.status === 'FINAL_PROCESSED'
                          }
                          onClick={() =>
                            callBatchAction(
                              {
                                action: 'SEND_TO_ATTENDANCE',
                                note: remarks.trim() || undefined,
                              },
                              'Sent Pay Register back to Attendance Punching Officer for verification.'
                            )
                          }
                          className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 disabled:text-slate-400 text-white font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          {!allPayrollUnitsVerified ? (
                            <Lock className="w-3.5 h-3.5" />
                          ) : (
                            <Send className="w-3.5 h-3.5" />
                          )}
                          <span>Send Back to Attendance Officer for Verification</span>
                        </button>

                        <button
                          type="button"
                          disabled={
                            !isPayrollActor ||
                            busy ||
                            activeBatch.status !== 'ATTENDANCE_VERIFIED'
                          }
                          onClick={() =>
                            callBatchAction(
                              { action: 'FINAL_PROCESS' },
                              'Final Pay Register processed! Exact PR CSV & BT CSV are ready.'
                            )
                          }
                          className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-400 text-white font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          {activeBatch.status !== 'ATTENDANCE_VERIFIED' ? (
                            <Lock className="w-3.5 h-3.5" />
                          ) : (
                            <ShieldCheck className="w-3.5 h-3.5" />
                          )}
                          <span>Finalize &amp; Process Payroll</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => exportPayRegisterCsv(activeBatch)}
                          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5 text-indigo-400" />
                          <span>Export PR CSV (110 Col)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => exportBankTransferCsv(activeBatch)}
                          disabled={
                            activeBatch.status !== 'ATTENDANCE_VERIFIED' &&
                            activeBatch.status !== 'FINAL_PROCESSED'
                          }
                          className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-600 disabled:bg-slate-800 disabled:text-slate-500 text-white rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Export BT CSV (18 Col)</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex-1 flex flex-col sm:flex-row sm:items-center gap-2">
                        <input
                          type="text"
                          value={remarks}
                          onChange={(e) => setRemarks(e.target.value)}
                          placeholder="Verification note or discrepancy remarks..."
                          className="flex-1 px-3 py-1.5 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-400 text-xs"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={
                            !isAttendanceActor ||
                            busy ||
                            activeBatch.status !== 'SENT_TO_ATTENDANCE_VERIFICATION'
                          }
                          onClick={() =>
                            callBatchAction(
                              {
                                action: 'ATTENDANCE_RETURN',
                                note: remarks.trim() || 'Mismatch noticed against attendance/deductions.',
                              },
                              'Returned Pay Register to Payroll Officer for correction.'
                            )
                          }
                          className="px-3.5 py-2 bg-rose-600 hover:bg-rose-500 disabled:bg-slate-700 disabled:text-slate-400 text-white font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Return for Correction</span>
                        </button>

                        <button
                          type="button"
                          disabled={
                            !isAttendanceActor ||
                            busy ||
                            activeBatch.status !== 'SENT_TO_ATTENDANCE_VERIFICATION'
                          }
                          onClick={() =>
                            callBatchAction(
                              {
                                action: 'ATTENDANCE_APPROVE',
                                note:
                                  remarks.trim() ||
                                  'Verified attendance days, earned wages, and employee deductions.',
                              },
                              'Wage Register verified! Final register reflected back in Payroll Officer login.'
                            )
                          }
                          className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-400 text-white font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {allAttendanceUnitsVerified
                              ? 'Verify Wage Register (Send to Payroll)'
                              : 'Approve All & Verify Wage Register'}
                          </span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* 110-Column Group Tabs + Search */}
              <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                <div className="p-3 bg-slate-50 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
                    {PR_COLUMN_GROUPS.map((grp) => (
                      <button
                        key={grp.id}
                        type="button"
                        onClick={() => setActiveGroupId(grp.id)}
                        className={`px-3 py-1.5 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                          activeGroupId === grp.id
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {grp.label} ({grp.columns.length})
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setActiveGroupId('ALL')}
                      className={`px-3 py-1.5 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                        activeGroupId === 'ALL'
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      All 110 Columns
                    </button>
                  </div>

                  <div className="relative w-full lg:w-64 shrink-0">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter Emp Code, Name, Unit..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto max-h-[480px]">
                  <table className="w-full text-[11px] text-left border-collapse">
                    <thead className="sticky top-0 z-10 bg-slate-100 border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-2.5 font-bold text-slate-700 sticky left-0 bg-slate-100 border-r border-slate-200 whitespace-nowrap z-20">
                          Emp / Unit
                        </th>
                        {visibleColumns.map((col) => (
                          <th
                            key={col}
                            className={`py-2.5 px-2.5 font-semibold text-slate-700 whitespace-nowrap border-r border-slate-200/60 ${
                              PR_NUMERIC_COLUMNS.has(col) ? 'text-right' : ''
                            }`}
                          >
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {displayedRows.map((row) => {
                        const canEdit =
                          isPayrollActor &&
                          activeBatch.status !== 'FINAL_PROCESSED' &&
                          activeBatch.status !== 'SENT_TO_ATTENDANCE_VERIFICATION';
                        return (
                          <tr key={row.rowId} className="hover:bg-indigo-50/30">
                            <td className="py-2 px-2.5 sticky left-0 bg-white border-r border-slate-200 whitespace-nowrap z-10">
                              <div className="font-mono font-bold text-indigo-700">
                                {row.fields.EMPCODE}
                              </div>
                              <div className="text-[10px] text-slate-500 max-w-[140px] truncate">
                                {row.fields.EMPNAME} ({row.fields.UNITCODE})
                              </div>
                            </td>
                            {visibleColumns.map((col) => {
                              const isNumeric = PR_NUMERIC_COLUMNS.has(col);
                              const val = row.fields[col] ?? '';
                              const isComputed =
                                col === 'GROSS' ||
                                col === 'Gross1' ||
                                col === 'TotDed' ||
                                col === 'GrossEarnAfterDed' ||
                                col === 'Net Pay' ||
                                col === 'TotOT' ||
                                col === 'OTPay';

                              return (
                                <td
                                  key={col}
                                  className={`py-1.5 px-2 border-r border-slate-100 whitespace-nowrap ${
                                    isComputed ? 'bg-slate-50 font-bold text-slate-900' : ''
                                  } ${isNumeric ? 'text-right font-mono tabular-nums' : 'text-slate-700'}`}
                                >
                                  {canEdit && !isComputed ? (
                                    <input
                                      type="text"
                                      value={val}
                                      onChange={(e) =>
                                        handleCellEdit(row.rowId, col, e.target.value)
                                      }
                                      className={`w-24 px-1.5 py-0.5 border border-transparent hover:border-slate-300 focus:border-indigo-500 focus:bg-white rounded bg-transparent text-[11px] ${
                                        isNumeric ? 'text-right font-mono' : ''
                                      }`}
                                    />
                                  ) : (
                                    <span>{val || '-'}</span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Workflow History Audit Timeline */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
                <div className="text-xs font-bold text-slate-800 flex items-center gap-2 mb-3">
                  <Clock className="w-4 h-4 text-slate-500" />
                  <span>Verification Audit Trail ({activeBatch.history.length})</span>
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto text-xs">
                  {activeBatch.history.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 p-2.5 bg-slate-50 rounded-lg border border-slate-100"
                    >
                      <div>
                        <span className="font-bold text-slate-900">
                          {entry.action.replace(/_/g, ' ')}
                        </span>
                        <span className="text-slate-500"> &bull; {entry.actorName} ({entry.actorRole})</span>
                        {entry.note && (
                          <p className="text-[11px] text-slate-600 mt-0.5">{entry.note}</p>
                        )}
                      </div>
                      <span className="font-mono text-[11px] text-slate-500 shrink-0">
                        {entry.timestamp}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </>
      )}

      {/* Load Reference Pay Register Unit Modal */}
      {isRefModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full border border-slate-200 overflow-hidden flex flex-col max-h-[85vh]">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm">Load Units from Reference Pay Register CSV</h3>
                <p className="text-[11px] text-slate-400">
                  Streams matching rows safely from the 12,310-row server CSV (up to 250 rows per batch).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsRefModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-200 bg-slate-50">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={refSearch}
                  onChange={(e) => setRefSearch(e.target.value)}
                  placeholder="Search unit code, unit name, or state..."
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2 text-xs">
              {refLoading ? (
                <div className="py-10 text-center text-slate-500">
                  Scanning reference Pay Register units...
                </div>
              ) : filteredRefUnits.length === 0 ? (
                <div className="py-10 text-center text-slate-500">
                  No matching units found in reference CSV.
                </div>
              ) : (
                filteredRefUnits.map((u) => {
                  const checked = selectedRefCodes.includes(u.unitCode);
                  return (
                    <label
                      key={u.unitCode}
                      className={`flex items-center justify-between gap-3 p-3 rounded-lg border cursor-pointer ${
                        checked
                          ? 'bg-indigo-50 border-indigo-400'
                          : 'bg-white border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedRefCodes((prev) =>
                              prev.includes(u.unitCode)
                                ? prev.filter((c) => c !== u.unitCode)
                                : [...prev, u.unitCode]
                            )
                          }
                          className="rounded border-slate-300 text-indigo-600"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 truncate">
                            Unit {u.unitCode} — {u.unitName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {u.stateName} &bull; {u.salMonth}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0 font-mono">
                        <div className="font-bold text-slate-900">
                          {u.employeeCount} emp
                        </div>
                        <div className="text-[11px] text-emerald-700">
                          ₹{u.totalNetPay.toLocaleString('en-IN')}
                        </div>
                      </div>
                    </label>
                  );
                })
              )}
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <span className="text-xs text-slate-600">
                Selected: <strong>{selectedRefCodes.length}</strong> unit(s)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsRefModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={selectedRefCodes.length === 0 || busy}
                  onClick={handleLoadReferenceUnits}
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 rounded-lg cursor-pointer whitespace-nowrap"
                >
                  {busy ? 'Loading...' : 'Load Selected Units into Workflow'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
