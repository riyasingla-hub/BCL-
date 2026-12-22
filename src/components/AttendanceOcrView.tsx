/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef } from 'react';
import {
  Scan,
  FileSpreadsheet,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Search,
  Download,
  Eye,
  X,
  FileText,
  RefreshCw,
  Image as ImageIcon,
  ShieldCheck,
  Lock,
  ArrowRight,
} from 'lucide-react';
import { Employee, AttendanceRecord } from '../types';
import {
  AttendanceOcrDocumentBatch,
  ExtractedAttendanceRow,
  OcrPayrollBatchMeta,
} from '../types/attendanceOcr';
import {
  generateSampleOcrBatches,
  processAttendanceFileWithOcr,
  exportAttendanceOcrTo8SheetExcel,
  exportAttendanceOcrToPdf,
  createPayrollInputsFromOcrBatch,
  normalizeDesignationCode,
  getCellDutyValue,
  formatDisplayAttendanceCode,
  computeDesignationSummary,
} from '../utils/attendanceOcrEngine';

interface AttendanceOcrViewProps {
  employees: Employee[];
  batches?: AttendanceOcrDocumentBatch[];
  onBatchesChange?: React.Dispatch<React.SetStateAction<AttendanceOcrDocumentBatch[]>>;
  selectedBatchId?: string;
  onSelectBatchId?: (id: string) => void;
  onCommitAttendanceToPayroll?: (records: AttendanceRecord[]) => void;
  onProcessBatchToPayroll?: (
    records: AttendanceRecord[],
    newEmployees: Employee[],
    batchMeta: OcrPayrollBatchMeta
  ) => void;
}

export const AttendanceOcrView: React.FC<AttendanceOcrViewProps> = ({
  employees,
  batches: controlledBatches,
  onBatchesChange,
  selectedBatchId: controlledSelectedBatchId,
  onSelectBatchId,
  onCommitAttendanceToPayroll,
  onProcessBatchToPayroll,
}) => {
  const initialBatches = useMemo(() => generateSampleOcrBatches(employees), [employees]);
  const [localBatches, setLocalBatches] = useState<AttendanceOcrDocumentBatch[]>(initialBatches);
  const [localSelectedBatchId, setLocalSelectedBatchId] = useState<string>(initialBatches[0]?.id || '');

  const batches = controlledBatches ?? localBatches;
  const setBatches = onBatchesChange ?? setLocalBatches;
  const selectedBatchId = controlledSelectedBatchId ?? localSelectedBatchId;
  const setSelectedBatchId = onSelectBatchId ?? setLocalSelectedBatchId;

  const currentBatch = useMemo(() => {
    return batches.find((b) => b.id === selectedBatchId) || batches[0];
  }, [batches, selectedBatchId]);

  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectingRow, setInspectingRow] = useState<ExtractedAttendanceRow | null>(null);
  const [showSourceImage, setShowSourceImage] = useState(true);

  // Upload & OCR conversion state
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [ocrError, setOcrError] = useState<string | null>(null);
  const [justConvertedBatchId, setJustConvertedBatchId] = useState<string | null>(null);
  const inlineFileInputRef = useRef<HTMLInputElement>(null);

  const daysCount = useMemo(() => {
    if (!currentBatch) return 30;
    const hasDay31 = currentBatch.extractedRows.some(
      (r) => r.dailyAttendance[31] && r.dailyAttendance[31].normalizedCode !== 'NA'
    );
    return Math.max(currentBatch.daysInMonth || 30, hasDay31 ? 31 : 30);
  }, [currentBatch]);

  const filteredRows = useMemo(() => {
    if (!currentBatch) return [];
    return currentBatch.extractedRows.filter((r) => {
      const matchFilter =
        filterStatus === 'ALL' ||
        (filterStatus === 'EXACT_MATCH' && r.matchStatus === 'EXACT_CODE_UNIT_MATCH') ||
        (filterStatus === 'EXCEPTIONS' &&
          (r.validationIssues.length > 0 ||
            r.hasTotalMismatch ||
            r.matchStatus === 'UNMATCHED_MISSING_CODE')) ||
        (filterStatus === 'UNMATCHED' && r.matchStatus === 'UNMATCHED_MISSING_CODE');

      const matchSearch =
        !searchQuery ||
        r.employeeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (r.rawEmpCode && r.rawEmpCode.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (r.matchedEmpCode && r.matchedEmpCode.toLowerCase().includes(searchQuery.toLowerCase()));

      return matchFilter && matchSearch;
    });
  }, [currentBatch, filterStatus, searchQuery]);

  // Real AI OCR File Processing
  const runOcrConversion = async (file: File) => {
    setUploadedFileName(file.name);
    setOcrError(null);
    setIsProcessing(true);

    try {
      const newBatch = await processAttendanceFileWithOcr(file, employees);
      setBatches((prev) => [newBatch, ...prev]);
      setSelectedBatchId(newBatch.id);
      setJustConvertedBatchId(newBatch.id);
      setShowSourceImage(Boolean(newBatch.sourcePreviewUrl));
      setIsUploadModalOpen(false);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Failed to convert attendance sheet. Please verify the file and try again.';
      setOcrError(message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void runOcrConversion(file);
    }
    e.target.value = '';
  };

  const handleInlineDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void runOcrConversion(file);
    }
  };

  // Manual cell override (supports P -> P/P double duty -> A -> WO)
  const handleQuickMarkOverride = (
    rowId: string,
    day: number,
    newCode: 'P' | 'PP' | 'A' | 'WO' | 'HD'
  ) => {
    if (!currentBatch) return;

    setBatches((prev) =>
      prev.map((b) => {
        if (b.id !== currentBatch.id) return b;
        return {
          ...b,
          isVerifiedForPayroll: false,
          verifiedBy: undefined,
          verifiedAt: undefined,
          processingStatus: 'REVIEW_REQUIRED',
          extractedRows: b.extractedRows.map((r) => {
            if (r.rowId !== rowId) return r;
            const updatedDaily = { ...r.dailyAttendance };
            updatedDaily[day] = {
              day,
              rawMark: newCode === 'PP' ? 'P/P' : newCode,
              normalizedCode: newCode,
              dutyValue: getCellDutyValue(newCode),
              confidence: 100,
              isLowConfidence: false,
              isManuallyCorrected: true,
            };

            const cells = Object.values(updatedDaily);
            const newPresent = cells.reduce((sum, c) => sum + getCellDutyValue(c.normalizedCode), 0);
            const newAbsent = cells.filter((c) => c.normalizedCode === 'A').length;
            const newWo = cells.filter((c) => c.normalizedCode === 'WO').length;

            return {
              ...r,
              dailyAttendance: updatedDaily,
              calculatedPresent: newPresent,
              totalLossOfPay: newAbsent,
              totalWeeklyOffs: newWo,
              hasTotalMismatch: r.sourceTotalPresent >= 0 && Math.abs(r.sourceTotalPresent - newPresent) > 0.01,
              validationIssues: r.validationIssues.filter((i) => !i.includes(`Day ${day}`)),
            };
          }),
        };
      })
    );
  };

  // Manual designation cycle (SG -> LG -> S/Sup -> SO -> ASO -> SSO -> SG)
  const handleDesignationCycle = (rowId: string) => {
    if (!currentBatch) return;
    const cycleOrder = ['SG', 'LG', 'S/Sup', 'SO', 'ASO', 'SSO'];
    setBatches((prev) =>
      prev.map((b) => {
        if (b.id !== currentBatch.id) return b;
        return {
          ...b,
          isVerifiedForPayroll: false,
          extractedRows: b.extractedRows.map((r) => {
            if (r.rowId !== rowId) return r;
            const cur = normalizeDesignationCode(r.designation);
            const idx = cycleOrder.indexOf(cur);
            const next = cycleOrder[(idx + 1) % cycleOrder.length];
            return { ...r, designation: next };
          }),
        };
      })
    );
  };

  // Step 1: Verify Attendance Batch (unlocks Process in Payroll)
  const handleVerifyAttendance = () => {
    if (!currentBatch) return;
    const verifiedAt = new Date().toISOString().replace('T', ' ').substring(0, 19);

    setBatches((prev) =>
      prev.map((b) => {
        if (b.id !== currentBatch.id) return b;
        return {
          ...b,
          isVerifiedForPayroll: true,
          verifiedBy: 'Attendance Officer',
          verifiedAt,
          processingStatus: 'VERIFIED',
          extractedRows: b.extractedRows.map((r) => ({
            ...r,
            isApprovedForPayroll: true,
          })),
        };
      })
    );
  };

  // Step 2: Process Verified Attendance in Payroll -> Opens Payroll Team Login & Salary Sheet
  const handleProcessInPayroll = () => {
    if (!currentBatch || !currentBatch.isVerifiedForPayroll) return;

    const { employeesToMerge, attendanceRecords } = createPayrollInputsFromOcrBatch(
      currentBatch,
      employees
    );

    const totalPayableDays = attendanceRecords.reduce((sum, a) => sum + a.payableDays, 0);
    const batchMeta: OcrPayrollBatchMeta = {
      batchId: currentBatch.id,
      fileName: currentBatch.fileName,
      clientName: currentBatch.clientName,
      unitCode: currentBatch.unitCode,
      siteName: currentBatch.siteName,
      state: currentBatch.state,
      reportingPeriod: currentBatch.reportingPeriod,
      totalPayableDays,
      empCodes: attendanceRecords.map((a) => a.empCode),
      verifiedBy: currentBatch.verifiedBy || 'Attendance Officer',
      verifiedAt:
        currentBatch.verifiedAt || new Date().toISOString().replace('T', ' ').substring(0, 19),
    };

    setBatches((prev) =>
      prev.map((b) =>
        b.id === currentBatch.id ? { ...b, processingStatus: 'COMMITTED_TO_PAYROLL' } : b
      )
    );

    if (onProcessBatchToPayroll) {
      onProcessBatchToPayroll(attendanceRecords, employeesToMerge, batchMeta);
    } else if (onCommitAttendanceToPayroll) {
      onCommitAttendanceToPayroll(attendanceRecords);
    }
  };

  const grandTotalPresent = useMemo(
    () => filteredRows.reduce((s, r) => s + r.calculatedPresent, 0),
    [filteredRows]
  );
  const grandTotalAbsent = useMemo(
    () => filteredRows.reduce((s, r) => s + r.totalLossOfPay, 0),
    [filteredRows]
  );
  const grandTotalSheetPayable = useMemo(
    () => filteredRows.reduce((s, r) => s + r.sourceTotalPresent, 0),
    [filteredRows]
  );
  const designationSummary = useMemo(
    () => (currentBatch ? computeDesignationSummary(currentBatch.extractedRows) : []),
    [currentBatch]
  );

  return (
    <div className="space-y-5">
      {/* 1. Header & Direct Export Actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-lg bg-teal-50 border border-teal-200 text-teal-700">
              <Scan className="w-5 h-5" />
            </span>
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                Attendance PDF / Photo to Excel &amp; PDF Converter
              </h1>
              <p className="text-xs text-slate-500">
                Upload any scanned muster roll photo or PDF to extract employee IDs, daily attendance marks (P / X / A / WO), and export directly to Excel or PDF.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-2.5 shrink-0">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
              Active Batch
            </label>
            <select
              value={selectedBatchId}
              onChange={(e) => setSelectedBatchId(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-800 max-w-[230px]"
            >
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.fileName}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              setOcrError(null);
              setIsUploadModalOpen(true);
            }}
            className="px-3.5 py-2 text-xs font-semibold bg-teal-600 hover:bg-teal-700 text-white rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            <span>Upload Attendance Photo / PDF</span>
          </button>

          {currentBatch && (
            <>
              <button
                type="button"
                onClick={() => exportAttendanceOcrTo8SheetExcel(currentBatch)}
                className="px-3.5 py-2 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer whitespace-nowrap"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Download Excel (.xlsx)</span>
              </button>

              <button
                type="button"
                onClick={() => exportAttendanceOcrToPdf(currentBatch)}
                className="px-3.5 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-lg flex items-center gap-1.5 shadow-xs cursor-pointer whitespace-nowrap"
              >
                <FileText className="w-4 h-4" />
                <span>Download PDF (.pdf)</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* 2. Quick Drag & Drop Conversion Strip */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleInlineDrop}
        className="bg-white border-2 border-dashed border-teal-300 hover:border-teal-500 rounded-xl p-4 transition-colors flex flex-col sm:flex-row items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700 shrink-0">
            {isProcessing ? (
              <RefreshCw className="w-5 h-5 animate-spin" />
            ) : (
              <Upload className="w-5 h-5" />
            )}
          </div>
          <div>
            <p className="text-xs font-bold text-slate-900">
              {isProcessing
                ? `Digitizing "${uploadedFileName}" with AI OCR...`
                : 'Drop your Attendance Sheet Photo (JPG / PNG) or PDF here for instant conversion'}
            </p>
            <p className="text-[11px] text-slate-500">
              Reads Unit Code, Site Name, Emp IDs, handwritten P / X / A / WO marks, and generates ready-to-download Excel &amp; PDF files.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <input
            ref={inlineFileInputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.webp"
            onChange={handleFileInputChange}
            className="hidden"
          />
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => inlineFileInputRef.current?.click()}
            className="px-4 py-2 text-xs font-semibold bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-300 rounded-lg disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {isProcessing ? 'Converting...' : 'Choose File & Convert'}
          </button>
        </div>
      </div>

      {/* OCR Error Alert */}
      {ocrError && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-start justify-between gap-3 text-xs text-rose-900">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Attendance OCR Conversion Failed</p>
              <p className="text-rose-700 mt-0.5">{ocrError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOcrError(null)}
            className="text-rose-500 hover:text-rose-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Instant Export & Verify-to-Payroll Banner after Conversion */}
      {currentBatch && justConvertedBatchId === currentBatch.id && (
        <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-4 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-emerald-950">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <p className="font-bold">
                  Converted &ldquo;{currentBatch.fileName}&rdquo; &mdash; {currentBatch.extractedRows.length} Employee(s),{' '}
                  {grandTotalPresent} Present Days Detected
                </p>
                <p className="text-emerald-800">
                  Unit {currentBatch.unitCode || 'N/A'} &bull; {currentBatch.clientName} ({currentBatch.reportingPeriod})
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => exportAttendanceOcrTo8SheetExcel(currentBatch)}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Excel (.xlsx)</span>
              </button>
              <button
                type="button"
                onClick={() => exportAttendanceOcrToPdf(currentBatch)}
                className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export PDF (.pdf)</span>
              </button>

              <button
                type="button"
                onClick={handleVerifyAttendance}
                disabled={Boolean(currentBatch.isVerifiedForPayroll)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  currentBatch.isVerifiedForPayroll
                    ? 'bg-emerald-100 text-emerald-900 border border-emerald-400 cursor-default'
                    : 'bg-amber-600 hover:bg-amber-700 text-white shadow-xs'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {currentBatch.isVerifiedForPayroll ? '1. Verified' : '1. Verify Attendance'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleProcessInPayroll}
                disabled={!currentBatch.isVerifiedForPayroll}
                title={
                  currentBatch.isVerifiedForPayroll
                    ? 'Send verified attendance to Payroll Team Login for salary generation'
                    : 'Verify attendance first to unlock Process in Payroll'
                }
                className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  currentBatch.isVerifiedForPayroll
                    ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm cursor-pointer'
                    : 'bg-slate-200 text-slate-500 border border-slate-300 cursor-not-allowed'
                }`}
              >
                {currentBatch.isVerifiedForPayroll ? (
                  <ArrowRight className="w-4 h-4" />
                ) : (
                  <Lock className="w-3.5 h-3.5" />
                )}
                <span>2. Process in Payroll</span>
              </button>
            </div>
          </div>
          {!currentBatch.isVerifiedForPayroll && (
            <div className="text-[11px] font-medium text-amber-900 bg-amber-100/80 border border-amber-300 rounded-lg px-3 py-1.5 flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              <span>
                Step 1 Required: Review the digitized attendance below and click <strong>&ldquo;1. Verify Attendance&rdquo;</strong> to unlock <strong>&ldquo;2. Process in Payroll&rdquo;</strong>.
              </span>
            </div>
          )}
        </div>
      )}

      {/* 3. Document Inspection & Verify -> Process in Payroll Bar */}
      {currentBatch && (
        <div className="bg-slate-900 text-slate-200 rounded-xl p-5 shadow-sm border border-slate-800 space-y-4">
          <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-4">
            <div className="space-y-2 flex-1">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="font-bold text-teal-300 uppercase tracking-wider">
                  {currentBatch.documentType.replace(/_/g, ' ')}
                </span>
                <span className="text-slate-600">&bull;</span>
                <span className="font-semibold text-indigo-300">
                  Period: {currentBatch.reportingPeriod}
                </span>
                {currentBatch.unitCode && (
                  <>
                    <span className="text-slate-600">&bull;</span>
                    <span className="font-mono text-amber-300 font-semibold">
                      Unit Code: {currentBatch.unitCode}
                    </span>
                  </>
                )}
                <span className="text-slate-600">&bull;</span>
                <span className="font-mono text-slate-300">
                  OCR Confidence: {currentBatch.averageConfidence}%
                </span>
                <span className="text-slate-600">&bull;</span>
                <span
                  className={`font-semibold ${
                    currentBatch.isVerifiedForPayroll ? 'text-emerald-400' : 'text-amber-300'
                  }`}
                >
                  {currentBatch.processingStatus === 'COMMITTED_TO_PAYROLL'
                    ? 'Sent to Payroll Team'
                    : currentBatch.isVerifiedForPayroll
                      ? `Verified (${currentBatch.verifiedAt || 'Ready'})`
                      : 'Verification Pending'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-2 text-xs text-slate-300 pt-1">
                <div>
                  <span className="text-slate-400 block text-[10px]">Client / Establishment:</span>
                  <strong className="text-white">{currentBatch.clientName}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Site / Location:</span>
                  <span className="text-slate-200">
                    {currentBatch.siteName} ({currentBatch.state})
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Field Officer / Summary:</span>
                  <span className="text-slate-200">
                    {currentBatch.fieldOfficerName
                      ? `${currentBatch.fieldOfficerName}${currentBatch.fieldOfficerMobile ? ` (${currentBatch.fieldOfficerMobile})` : ''}`
                      : `${currentBatch.totalPages} Page(s)`}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Detected Workforce &amp; Duties:</span>
                  <span className="font-bold text-emerald-400 tabular-nums">
                    {currentBatch.extractedRows.length} Workers &bull; {grandTotalPresent} Duties
                    {currentBatch.sheetSummaryTotalDuty
                      ? ` / Sheet ${currentBatch.sheetSummaryTotalDuty}`
                      : ''}
                  </span>
                </div>
              </div>

              {designationSummary.length > 0 && (
                <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-800/80 text-[11px]">
                  <span className="text-slate-400 font-semibold uppercase tracking-wider">
                    Designation Breakdown:
                  </span>
                  {designationSummary.map((d) => (
                    <span
                      key={d.designation}
                      className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-slate-100"
                    >
                      <strong className="text-indigo-300">{d.designation}</strong>: {d.headcount} emp &bull;{' '}
                      <strong className="text-emerald-300">{d.totalDuty}</strong> duty
                    </span>
                  ))}
                  {currentBatch.sheetSummaryTotalDuty && (
                    <span
                      className={`font-semibold ${
                        Math.abs(grandTotalPresent - currentBatch.sheetSummaryTotalDuty) < 0.01
                          ? 'text-emerald-400'
                          : 'text-amber-300'
                      }`}
                    >
                      {Math.abs(grandTotalPresent - currentBatch.sheetSummaryTotalDuty) < 0.01
                        ? 'Matches Sheet Summary!'
                        : `Diff vs Summary: ${grandTotalPresent - currentBatch.sheetSummaryTotalDuty}`}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="shrink-0 flex flex-col items-stretch sm:items-end gap-2 border-t xl:border-t-0 xl:border-l border-slate-800 pt-3 xl:pt-0 xl:pl-5">
              <div className="flex flex-wrap items-center gap-2">
                {currentBatch.sourcePreviewUrl && (
                  <button
                    type="button"
                    onClick={() => setShowSourceImage((prev) => !prev)}
                    className="px-3 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-teal-400" />
                    <span>{showSourceImage ? 'Hide Photo' : 'Show Photo'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleVerifyAttendance}
                  disabled={Boolean(currentBatch.isVerifiedForPayroll)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                    currentBatch.isVerifiedForPayroll
                      ? 'bg-emerald-950 text-emerald-300 border border-emerald-700 cursor-default'
                      : 'bg-amber-600 hover:bg-amber-500 text-white shadow-xs cursor-pointer'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {currentBatch.isVerifiedForPayroll ? '1. Verified' : '1. Verify Attendance'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleProcessInPayroll}
                  disabled={!currentBatch.isVerifiedForPayroll}
                  title={
                    currentBatch.isVerifiedForPayroll
                      ? 'Open Payroll Team Login & generate salary sheet'
                      : 'Verify attendance first to unlock Process in Payroll'
                  }
                  className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                    currentBatch.isVerifiedForPayroll
                      ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs cursor-pointer'
                      : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                  }`}
                >
                  {currentBatch.isVerifiedForPayroll ? (
                    <ArrowRight className="w-4 h-4" />
                  ) : (
                    <Lock className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {currentBatch.processingStatus === 'COMMITTED_TO_PAYROLL'
                      ? '2. Open in Payroll'
                      : '2. Process in Payroll'}
                  </span>
                </button>
              </div>
              {!currentBatch.isVerifiedForPayroll && (
                <span className="text-[11px] text-amber-300/90">
                  Locked until attendance sheet is verified (any cell edit resets verification)
                </span>
              )}
            </div>
          </div>

          {/* Original Image Preview when uploaded */}
          {currentBatch.sourcePreviewUrl && showSourceImage && (
            <div className="pt-3 border-t border-slate-800">
              <div className="text-[11px] font-semibold text-slate-400 mb-2">
                Uploaded Source Document Preview ({currentBatch.fileName})
              </div>
              <div className="bg-slate-950 border border-slate-800 rounded-lg p-2 max-h-64 overflow-auto flex justify-center">
                <img
                  src={currentBatch.sourcePreviewUrl}
                  alt={currentBatch.fileName}
                  className="max-h-56 object-contain rounded"
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-slate-500 font-semibold">Filter Records:</span>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 font-medium"
          >
            <option value="ALL">
              All Extracted Personnel ({currentBatch?.extractedRows.length || 0})
            </option>
            <option value="EXACT_MATCH">Exact Master Code Matches</option>
            <option value="EXCEPTIONS">Discrepancies &amp; Low-Confidence</option>
            <option value="UNMATCHED">Missing Codes</option>
          </select>
        </div>

        <div className="relative">
          <input
            type="text"
            placeholder="Search by Emp Code or Name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 pr-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-teal-500 w-56 md:w-64"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
        </div>
      </div>

      {/* 5. Interactive Digitized Muster Grid */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-slate-800 text-sm">
            Digitized Muster Roll Grid (Days 1 to {daysCount})
          </span>
          <span className="font-mono text-slate-500">
            <span className="text-emerald-700 font-bold">P</span> = 1 &bull;{' '}
            <span className="text-indigo-700 font-bold">P/P</span> = 2 (Double) &bull;{' '}
            <span className="text-rose-700 font-bold">A</span> = Absent (incl. - &amp; blank) &bull;{' '}
            Click Desig or day cell to edit
          </span>
        </div>

        <div className="overflow-x-auto max-h-[540px]">
          <table className="w-full text-[11px] text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-100 border-b border-slate-200">
              <tr className="text-slate-700 font-bold">
                <th className="py-2 px-2">Sr</th>
                <th className="py-2 px-2">Emp Code</th>
                <th className="py-2 px-2">Employee Name</th>
                <th className="py-2 px-2 text-center">Desig</th>
                {Array.from({ length: daysCount }).map((_, i) => (
                  <th key={i} className="py-2 px-1 text-center font-mono w-6">
                    {i + 1}
                  </th>
                ))}
                <th className="py-2 px-2 text-right text-emerald-700">Duty</th>
                <th className="py-2 px-2 text-right text-rose-700">Abs</th>
                <th className="py-2 px-2 text-right text-indigo-700">Sheet Tot</th>
                <th className="py-2 px-2 text-center">Status</th>
                <th className="py-2 px-2 text-center">Edit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredRows.map((row, idx) => {
                const desigCode = normalizeDesignationCode(row.designation);
                return (
                <tr key={row.rowId} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-2 px-2 font-mono text-slate-500 tabular-nums">
                    {String(row.srNo || idx + 1).padStart(2, '0')}
                  </td>
                  <td className="py-2 px-2 font-mono font-bold text-indigo-700 whitespace-nowrap">
                    {row.matchedEmpCode || row.rawEmpCode || 'MISSING'}
                  </td>
                  <td className="py-2 px-2 font-semibold text-slate-900 whitespace-nowrap">
                    {row.employeeName}
                  </td>
                  <td
                    className="py-2 px-2 text-center cursor-pointer whitespace-nowrap"
                    title="Click to cycle designation: SG / LG / S/Sup / SO / ASO / SSO"
                    onClick={() => handleDesignationCycle(row.rowId)}
                  >
                    <span
                      className={`px-1.5 py-0.5 rounded font-bold text-[10px] ${
                        desigCode === 'SSO'
                          ? 'bg-teal-50 text-teal-700'
                          : desigCode === 'ASO'
                            ? 'bg-sky-50 text-sky-700'
                            : desigCode === 'SO'
                              ? 'bg-blue-50 text-blue-700'
                              : desigCode === 'S/Sup'
                                ? 'bg-indigo-50 text-indigo-700'
                                : desigCode === 'LG'
                                  ? 'bg-purple-50 text-purple-700'
                                  : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {desigCode}
                    </span>
                  </td>

                  {Array.from({ length: daysCount }).map((_, dIdx) => {
                    const day = dIdx + 1;
                    const cell = row.dailyAttendance[day];
                    const code = cell?.normalizedCode || 'A';
                    const isUnclear = cell?.isLowConfidence || code === 'UNCLEAR';
                    const isAbsent = code === 'A';
                    const isDouble = code === 'PP' || code === 'PPP';
                    const isWo = code === 'WO';
                    const isNa = code === 'NA';
                    const displayCode = formatDisplayAttendanceCode(code);

                    return (
                      <td
                        key={dIdx}
                        className={`py-1.5 px-0.5 text-center font-mono text-[10px] cursor-pointer select-none ${
                          isUnclear
                            ? 'bg-amber-100 text-amber-900 font-bold'
                            : isDouble
                              ? 'bg-indigo-50 text-indigo-800 font-bold'
                              : isAbsent
                                ? 'bg-rose-50 text-rose-700 font-bold'
                                : isWo
                                  ? 'bg-slate-100 text-slate-500'
                                  : isNa
                                    ? 'text-slate-300'
                                    : 'text-slate-800'
                        }`}
                        title={`Day ${day}: ${cell?.rawMark || 'A'} (${cell?.confidence ?? 100}%). Click to cycle P / P/P / A / WO.`}
                        onClick={() => {
                          if (isNa) return;
                          const nextCode =
                            code === 'P' ? 'PP' : code === 'PP' ? 'A' : code === 'A' ? 'WO' : 'P';
                          handleQuickMarkOverride(row.rowId, day, nextCode);
                        }}
                      >
                        {displayCode}
                      </td>
                    );
                  })}

                  <td className="py-2 px-2 text-right font-mono font-bold tabular-nums text-emerald-700">
                    {row.calculatedPresent}
                  </td>
                  <td className="py-2 px-2 text-right font-mono tabular-nums text-rose-700">
                    {row.totalLossOfPay}
                  </td>
                  <td
                    className={`py-2 px-2 text-right font-mono font-bold tabular-nums ${
                      row.hasTotalMismatch ? 'text-rose-700' : 'text-indigo-700'
                    }`}
                  >
                    {row.sourceTotalPresent}
                  </td>
                  <td className="py-2 px-2 text-center whitespace-nowrap">
                    {row.validationIssues.length === 0 ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold text-[10px]">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>Verified</span>
                      </span>
                    ) : (
                      <span
                        className="inline-flex items-center gap-1 text-amber-700 font-semibold text-[10px]"
                        title={row.validationIssues.join('; ')}
                      >
                        <AlertTriangle className="w-3 h-3 text-amber-600" />
                        <span>Review</span>
                      </span>
                    )}
                  </td>
                  <td className="py-2 px-2 text-center">
                    <button
                      type="button"
                      onClick={() => setInspectingRow(row)}
                      className="p-1 text-slate-600 hover:text-teal-700 hover:bg-slate-100 rounded transition-colors cursor-pointer"
                      title="Inspect Row Details"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              );
              })}
            </tbody>
            {filteredRows.length > 0 && (
              <tfoot className="bg-indigo-50/70 border-t-2 border-indigo-200 font-bold text-xs text-slate-900">
                <tr>
                  <td colSpan={4 + daysCount} className="py-2.5 px-3 text-right uppercase tracking-wider text-[11px] text-indigo-950">
                    Grand Total ({filteredRows.length} Personnel):
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-emerald-700">
                    {grandTotalPresent}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-rose-700">
                    {grandTotalAbsent}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums text-indigo-700">
                    {grandTotalSheetPayable}
                  </td>
                  <td colSpan={2}></td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* 6. Row Inspector Modal */}
      {inspectingRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">
                  Attendance Row Inspector &amp; Verification
                </h3>
                <p className="text-xs text-slate-500">
                  Emp Code: {inspectingRow.matchedEmpCode || inspectingRow.rawEmpCode || 'N/A'} &bull;{' '}
                  {inspectingRow.employeeName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectingRow(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs overflow-y-auto">
              {currentBatch?.sourcePreviewUrl && (
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                  <img
                    src={currentBatch.sourcePreviewUrl}
                    alt="Uploaded attendance sheet"
                    className="max-h-56 mx-auto object-contain rounded"
                  />
                </div>
              )}

              <div className="grid grid-cols-3 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div>
                  <span className="text-slate-500 block text-[10px]">Counted Present</span>
                  <strong className="font-mono text-sm text-emerald-700">
                    {inspectingRow.calculatedPresent}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">Absent (A / X)</span>
                  <strong className="font-mono text-sm text-rose-700">
                    {inspectingRow.totalLossOfPay}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-[10px]">Sheet Total Payable</span>
                  <strong className="font-mono text-sm text-indigo-700">
                    {inspectingRow.sourceTotalPresent}
                  </strong>
                </div>
              </div>

              {inspectingRow.validationIssues.length > 0 && (
                <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg text-amber-900 space-y-1">
                  <span className="font-bold block">Validation Notes:</span>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {inspectingRow.validationIssues.map((issue, idx) => (
                      <li key={idx}>{issue}</li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="text-slate-500">
                Tip: Click any day cell directly in the grid table to cycle between <strong className="text-slate-800">P</strong>, <strong className="text-rose-700">A</strong>, and <strong className="text-slate-600">WO</strong>.
              </p>
            </div>

            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => setInspectingRow(null)}
                className="px-4 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. Upload Modal */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full border border-slate-200 overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Upload className="w-4 h-4 text-teal-600" />
                  <span>Upload Attendance Photo or PDF</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Converts scanned PDFs, JPG, PNG, and mobile photos into Excel &amp; PDF.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsUploadModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-center">
              <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 hover:border-teal-500 transition-colors bg-slate-50/50">
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,.webp"
                  onChange={handleFileInputChange}
                  disabled={isProcessing}
                  className="hidden"
                  id="attendance-ocr-upload-input"
                />
                <label
                  htmlFor="attendance-ocr-upload-input"
                  className="cursor-pointer space-y-2 block"
                >
                  <Scan className="w-10 h-10 text-teal-600 mx-auto" />
                  <span className="font-bold text-slate-800 text-sm block">
                    {isProcessing
                      ? `Converting ${uploadedFileName}...`
                      : 'Select Attendance PDF or Scanned Photo'}
                  </span>
                  <span className="text-slate-500 text-xs block">
                    Supports handwritten muster rolls, biometric printouts, JPG, PNG, and PDF files.
                  </span>
                </label>
              </div>

              {isProcessing && (
                <div className="text-xs text-teal-700 font-semibold flex items-center justify-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Reading attendance grid &amp; extracting employee records...</span>
                </div>
              )}

              {ocrError && (
                <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3 text-left">
                  {ocrError}
                </div>
              )}
            </div>

            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => setIsUploadModalOpen(false)}
                className="px-4 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
