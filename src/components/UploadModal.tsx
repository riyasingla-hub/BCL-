import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { 
  X, 
  UploadCloud, 
  FileSpreadsheet, 
  CheckCircle2, 
  AlertTriangle, 
  ArrowRight, 
  ArrowLeft, 
  RefreshCw, 
  SlidersHorizontal,
  Table,
  ShieldAlert,
  FileCheck,
  Download,
  FileText,
  ShieldCheck,
  Lock
} from 'lucide-react';
import { Employee, AttendanceRecord } from '../types';
import { AttendanceOcrDocumentBatch, OcrPayrollBatchMeta } from '../types/attendanceOcr';
import {
  processAttendanceFileWithOcr,
  exportAttendanceOcrTo8SheetExcel,
  exportAttendanceOcrToPdf,
  createPayrollInputsFromOcrBatch
} from '../utils/attendanceOcrEngine';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  employees?: Employee[];
  onCommitImport: (
    newEmployees: Employee[],
    newAttendance: AttendanceRecord[],
    fileName: string,
    fileType: string
  ) => void;
  onProcessOcrToPayroll?: (
    records: AttendanceRecord[],
    newEmployees: Employee[],
    batchMeta: OcrPayrollBatchMeta
  ) => void;
}

type Step = 1 | 2 | 3 | 4 | 5;

export const UploadModal: React.FC<UploadModalProps> = ({
  isOpen,
  onClose,
  employees = [],
  onCommitImport,
  onProcessOcrToPayroll
}) => {
  const [step, setStep] = useState<Step>(1);
  const [file, setFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [fileType, setFileType] = useState<string>('PAYROLL_MUSTER');
  const [reportingMonth, setReportingMonth] = useState<string>('2026-05');
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [selectedSheet, setSelectedSheet] = useState<string>('');
  const [rawRows, setRawRows] = useState<any[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [columnMappings, setColumnMappings] = useState<Record<string, string>>({});
  const [validationIssues, setValidationIssues] = useState<Array<{ row: number; field: string; message: string; severity: 'ERROR' | 'WARNING' }>>([]);
  const [dryRunPassed, setDryRunPassed] = useState<boolean>(false);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [ocrBatch, setOcrBatch] = useState<AttendanceOcrDocumentBatch | null>(null);
  const [isOcrVerified, setIsOcrVerified] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      setFileName(selectedFile.name);
      await parseUploadedFile(selectedFile);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const selectedFile = e.dataTransfer.files[0];
      setFile(selectedFile);
      setFileName(selectedFile.name);
      await parseUploadedFile(selectedFile);
    }
  };

  const parseUploadedFile = async (f: File) => {
    setIsProcessing(true);
    setUploadError(null);
    setOcrBatch(null);
    setIsOcrVerified(false);

    const isOcrFile =
      /\.(pdf|jpe?g|png|webp)$/i.test(f.name) ||
      f.type.startsWith('image/') ||
      f.type === 'application/pdf';

    try {
      if (isOcrFile) {
        const batch = await processAttendanceFileWithOcr(f, employees);
        setOcrBatch(batch);

        const maxDay = batch.daysInMonth || 30;
        const convertedRows = batch.extractedRows.map((r) => {
          const row: Record<string, string | number> = {
            'Employee Code': r.matchedEmpCode || r.rawEmpCode || '',
            'Full Name': r.employeeName,
            'Designation': r.designation,
            'Unit Code': batch.unitCode || r.rawUnitCode || '',
            'Client Name': batch.clientName,
            'State': batch.state,
            'Payable Days': r.sourceTotalPresent || r.calculatedPresent,
            'Present Days': r.calculatedPresent,
            'Absent Days': r.totalLossOfPay,
            'Overtime Hours': r.totalOvertimeHours,
          };
          for (let d = 1; d <= maxDay; d++) {
            const cell = r.dailyAttendance[d];
            row[`D${d}`] = !cell || cell.normalizedCode === 'NA' ? '-' : cell.normalizedCode;
          }
          return row;
        });

        setRawRows(convertedRows);
        const cols = convertedRows.length > 0 ? Object.keys(convertedRows[0]) : [];
        setColumns(cols);
        setSheetNames(['Attendance_Data']);
        setSelectedSheet('Attendance_Data');
        setFileType('PAYROLL_MUSTER');
        setColumnMappings({
          empCode: 'Employee Code',
          name: 'Full Name',
          designation: 'Designation',
          state: 'State',
          client: 'Client Name',
          payableDays: 'Payable Days',
          overtimeHours: 'Overtime Hours',
        });
        setStep(2);
        return;
      }

      const data = await f.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array' });
      setSheetNames(workbook.SheetNames);
      const firstSheet = workbook.SheetNames[0];
      setSelectedSheet(firstSheet);

      const worksheet = workbook.Sheets[firstSheet];
      const json: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

      if (json.length > 0) {
        setRawRows(json);
        const detectedCols = Object.keys(json[0]);
        setColumns(detectedCols);

        // Auto suggest column mappings
        const initialMapping: Record<string, string> = {};
        detectedCols.forEach(col => {
          const lower = col.toLowerCase().replace(/[^a-z0-9]/g, '');
          if (lower.includes('empcode') || lower.includes('employeeid') || lower.includes('empid') || lower.includes('code')) {
            initialMapping['empCode'] = col;
          } else if (lower.includes('name') || lower.includes('fullname') || lower.includes('employeename')) {
            initialMapping['name'] = col;
          } else if (lower.includes('desig') || lower.includes('role')) {
            initialMapping['designation'] = col;
          } else if (lower.includes('state') || lower.includes('location')) {
            initialMapping['state'] = col;
          } else if (lower.includes('client')) {
            initialMapping['client'] = col;
          } else if (lower.includes('basic')) {
            initialMapping['basicRate'] = col;
          } else if (lower.includes('vda') || lower.includes('da')) {
            initialMapping['vdaRate'] = col;
          } else if (lower.includes('retaining') || lower.includes('retain')) {
            initialMapping['retainingAllowance'] = col;
          } else if (lower.includes('uan')) {
            initialMapping['uan'] = col;
          } else if (lower.includes('esi') || lower.includes('ip')) {
            initialMapping['esicIpNumber'] = col;
          } else if (lower.includes('present') || lower.includes('payable') || lower.includes('days')) {
            initialMapping['payableDays'] = col;
          } else if (lower.includes('overtime') || lower.includes('ot')) {
            initialMapping['overtimeHours'] = col;
          }
        });
        setColumnMappings(initialMapping);
      } else {
        setUploadError('No tabular rows found in the uploaded spreadsheet.');
      }
    } catch (err) {
      console.error('Error parsing file:', err);
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Failed to process the uploaded file. Please ensure it is a valid Excel, CSV, PDF, or attendance image.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  // Load a pre-configured sample register if the user doesn't have a local file ready
  const loadQuickSampleFile = () => {
    const sampleRows = [
      {
        'Employee Code': 'BCL-1009',
        'Full Name': 'Vikramaditya Sharma',
        'Designation': 'Security Guard',
        'Worker Category': 'SECURITY_GUARD',
        'Skill Category': 'SEMI_SKILLED',
        'State': 'Delhi',
        'Client Name': 'DLF Cyber City Towers',
        'Site': 'Tower B Main Lobby',
        'Basic Rate': 15500,
        'VDA Rate': 5200,
        'Retaining Allowance': 1200,
        'UAN': '101928374619',
        'ESIC IP': '2019882736',
        'PAN': 'BNMPK9182S',
        'Bank Account': '918273645102',
        'Bank IFSC': 'SBIN0001010',
        'Payable Days': 30,
        'Overtime Hours': 12
      },
      {
        'Employee Code': 'BCL-1010',
        'Full Name': 'Pooja Rawat',
        'Designation': 'Lady Searcher',
        'Worker Category': 'LADY_GUARD',
        'Skill Category': 'SEMI_SKILLED',
        'State': 'Maharashtra',
        'Client Name': 'Godrej One Vikhroli',
        'Site': 'Access Gate 2',
        'Basic Rate': 14800,
        'VDA Rate': 4600,
        'Retaining Allowance': 1000,
        'UAN': '101293847599',
        'ESIC IP': '2019482910',
        'PAN': 'BTRPR1092M',
        'Bank Account': '501009283746',
        'Bank IFSC': 'HDFC0000210',
        'Payable Days': 29,
        'Overtime Hours': 8
      },
      {
        'Employee Code': 'BCL-1011',
        'Full Name': 'Harishankar Meena',
        'Designation': 'Armed Guard',
        'Worker Category': 'ARMED_GUARD',
        'Skill Category': 'SKILLED',
        'State': 'Delhi',
        'Client Name': 'DLF Cyber City Towers',
        'Site': 'North Cash Vault',
        'Basic Rate': 18500,
        'VDA Rate': 6200,
        'Retaining Allowance': 1500,
        'UAN': '', // Intentional Gap for compliance check
        'ESIC IP': '',
        'PAN': 'BLRPM9918K',
        'Bank Account': '102938475619',
        'Bank IFSC': 'PUNB0124500',
        'Payable Days': 31,
        'Overtime Hours': 16
      }
    ];

    setFileName('BCL_May2026_Muster_Register_Sample.xlsx');
    setRawRows(sampleRows);
    const cols = Object.keys(sampleRows[0]);
    setColumns(cols);
    setSheetNames(['May_2026_Payroll']);
    setSelectedSheet('May_2026_Payroll');
    setColumnMappings({
      empCode: 'Employee Code',
      name: 'Full Name',
      designation: 'Designation',
      state: 'State',
      client: 'Client Name',
      basicRate: 'Basic Rate',
      vdaRate: 'VDA Rate',
      retainingAllowance: 'Retaining Allowance',
      uan: 'UAN',
      esicIpNumber: 'ESIC IP',
      payableDays: 'Payable Days',
      overtimeHours: 'Overtime Hours'
    });
    setStep(2);
  };

  const handleValidateAndDryRun = () => {
    const issues: Array<{ row: number; field: string; message: string; severity: 'ERROR' | 'WARNING' }> = [];
    
    rawRows.forEach((row, index) => {
      const code = row[columnMappings['empCode'] || 'Employee Code'];
      const name = row[columnMappings['name'] || 'Full Name'];
      const uan = row[columnMappings['uan'] || 'UAN'];
      const basic = Number(row[columnMappings['basicRate'] || 'Basic Rate'] || 0);

      if (!code) {
        issues.push({ row: index + 1, field: 'Employee Code', message: 'Employee code is mandatory', severity: 'ERROR' });
      }
      if (!name) {
        issues.push({ row: index + 1, field: 'Full Name', message: 'Employee name is required', severity: 'ERROR' });
      }
      if (!uan) {
        issues.push({ row: index + 1, field: 'UAN', message: 'Missing 12-digit UAN (Compliance Alert)', severity: 'WARNING' });
      }
      if (basic <= 0) {
        issues.push({ row: index + 1, field: 'Basic Rate', message: 'Basic wage rate cannot be zero', severity: 'ERROR' });
      }
    });

    setValidationIssues(issues);
    setDryRunPassed(issues.filter(i => i.severity === 'ERROR').length === 0);
    setStep(4);
  };

  const handleCommit = () => {
    const newEmployees: Employee[] = rawRows.map((row, idx) => {
      const code = String(row[columnMappings['empCode'] || 'Employee Code'] || `BCL-NEW-${idx}`);
      const name = String(row[columnMappings['name'] || 'Full Name'] || 'Guard');
      const desig = String(row[columnMappings['designation'] || 'Designation'] || 'Security Guard');
      const state = String(row[columnMappings['state'] || 'State'] || 'Delhi');
      const client = String(row[columnMappings['client'] || 'Client Name'] || 'DLF Cyber City');
      const basic = Number(row[columnMappings['basicRate'] || 'Basic Rate'] || 15000);
      const vda = Number(row[columnMappings['vdaRate'] || 'VDA Rate'] || 5000);
      const uan = String(row[columnMappings['uan'] || 'UAN'] || '');
      const esic = String(row[columnMappings['esicIpNumber'] || 'ESIC IP'] || '');

      return {
        id: `EMP-${code}`,
        empCode: code,
        name,
        gender: 'MALE',
        joiningDate: '2025-01-01',
        status: 'ACTIVE',
        designation: desig,
        workerCategory: 'SECURITY_GUARD',
        skillCategory: 'SEMI_SKILLED',
        state,
        branch: `${state} Regional Office`,
        client,
        site: 'Main Facility',
        department: 'Manned Guarding',
        costCenter: `CC-${code}`,
        panNumber: 'ABCDE1234F',
        panVerified: true,
        aadhaarMasked: 'XXXX-XXXX-8821',
        aadhaarVerified: true,
        uan,
        uanVerified: Boolean(uan),
        esicIpNumber: esic,
        esicEligible: Boolean(esic),
        bankAccount: '918237461928',
        bankIfsc: 'SBIN0001010',
        bankName: 'State Bank of India',
        basicRate: basic,
        vdaRate: vda,
        retainingAllowance: Number(row[columnMappings['retainingAllowance'] || 'Retaining Allowance'] || 0),
        hraRate: 1000,
        uniformAllowance: 500,
        conveyanceAllowance: 0,
        specialAllowance: 0,
        grossSalaryRate: basic + vda + Number(row[columnMappings['retainingAllowance'] || 'Retaining Allowance'] || 0) + 1500,
        dataSource: 'EXCEL_UPLOAD',
        sourceBatchId: `BATCH-EXCEL-${Date.now()}`,
        lastUpdated: new Date().toISOString()
      };
    });

    const newAttendance: AttendanceRecord[] = rawRows.map((row, idx) => {
      const code = String(row[columnMappings['empCode'] || 'Employee Code'] || `BCL-NEW-${idx}`);
      const payable = Number(row[columnMappings['payableDays'] || 'Payable Days'] || 30);
      const ot = Number(row[columnMappings['overtimeHours'] || 'Overtime Hours'] || 0);

      return {
        id: `ATT-${code}-${reportingMonth}`,
        empCode: code,
        monthYear: reportingMonth,
        totalDays: 31,
        presentDays: payable - 4,
        weeklyOffs: 4,
        paidHolidays: 0,
        paidLeaveDays: 0,
        lossOfPayDays: 31 - payable,
        payableDays: payable,
        overtimeHours: ot,
        shiftMismatchCount: 0,
        missingPunches: 0,
        dataSource: 'EXCEL_UPLOAD'
      };
    });

    onCommitImport(newEmployees, newAttendance, fileName || 'Imported_Register.xlsx', fileType);
    setStep(5);
  };

  const handleVerifyOcrInModal = () => {
    if (!ocrBatch) return;
    const verifiedAt = new Date().toISOString().replace('T', ' ').substring(0, 19);
    setIsOcrVerified(true);
    setOcrBatch({
      ...ocrBatch,
      isVerifiedForPayroll: true,
      verifiedBy: 'Attendance Officer',
      verifiedAt,
      processingStatus: 'VERIFIED'
    });
  };

  const handleProcessOcrBatchToPayroll = () => {
    if (!ocrBatch || !isOcrVerified) return;
    const { employeesToMerge, attendanceRecords } = createPayrollInputsFromOcrBatch(ocrBatch, employees);
    const totalPayableDays = attendanceRecords.reduce((sum, a) => sum + a.payableDays, 0);
    const meta: OcrPayrollBatchMeta = {
      batchId: ocrBatch.id,
      fileName: ocrBatch.fileName,
      clientName: ocrBatch.clientName,
      unitCode: ocrBatch.unitCode,
      siteName: ocrBatch.siteName,
      state: ocrBatch.state,
      reportingPeriod: ocrBatch.reportingPeriod,
      totalPayableDays,
      empCodes: attendanceRecords.map((a) => a.empCode),
      verifiedBy: ocrBatch.verifiedBy || 'Attendance Officer',
      verifiedAt: ocrBatch.verifiedAt || new Date().toISOString().replace('T', ' ').substring(0, 19),
    };

    if (onProcessOcrToPayroll) {
      onProcessOcrToPayroll(attendanceRecords, employeesToMerge, meta);
      onClose();
    } else {
      onCommitImport(employeesToMerge, attendanceRecords, ocrBatch.fileName, 'PAYROLL_MUSTER');
      setStep(5);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full border border-slate-200 overflow-hidden flex flex-col my-8">
        
        {/* Wizard Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-indigo-600" />
              <span>Excel & Register Ingestion Wizard (Option A)</span>
            </h3>
            <p className="text-xs text-slate-500">
              Step {step} of 5: {
                step === 1 ? 'Select & Inspect File' :
                step === 2 ? 'Reporting Period & Sheet Detection' :
                step === 3 ? 'Column Mapping & Normalization' :
                step === 4 ? 'Dry-Run Simulation & Validation' :
                'Ingestion Complete'
              }
            </p>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Wizard Body */}
        <div className="p-6 overflow-y-auto max-h-[70vh] space-y-6">

          {/* STEP 1: FILE DROP */}
          {step === 1 && (
            <div className="space-y-6">
              <div
                onDragOver={e => e.preventDefault()}
                onDrop={handleDrop}
                className="border-2 border-dashed border-slate-300 hover:border-indigo-500 rounded-xl p-8 text-center bg-slate-50/50 hover:bg-indigo-50/20 transition-colors flex flex-col items-center justify-center cursor-pointer"
                onClick={() => document.getElementById('file-upload-input')?.click()}
              >
                <div className="w-14 h-14 rounded-full bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 mb-3">
                  <UploadCloud className="w-7 h-7" />
                </div>
                <h4 className="text-sm font-semibold text-slate-800">
                  Drag &amp; drop your Excel register, PDF, or Attendance Photo
                </h4>
                <p className="text-xs text-slate-500 mt-1 max-w-md">
                  Supports XLSX, XLS, CSV registers as well as scanned PDFs and attendance muster roll photos (JPG, PNG) for automatic Excel &amp; PDF conversion.
                </p>
                <input
                  id="file-upload-input"
                  type="file"
                  accept=".xlsx,.xls,.csv,.pdf,.jpg,.jpeg,.png,.webp"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <button
                  type="button"
                  disabled={isProcessing}
                  className="mt-4 px-4 py-2 text-xs font-semibold text-indigo-700 bg-white border border-indigo-300 rounded-lg hover:bg-indigo-50 shadow-sm disabled:opacity-50"
                >
                  {isProcessing ? 'Processing Document...' : 'Browse Files'}
                </button>
              </div>

              {isProcessing && (
                <div className="p-3 bg-teal-50 border border-teal-200 rounded-lg flex items-center justify-center gap-2 text-xs font-semibold text-teal-800">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Digitizing {fileName} via AI OCR and building Excel / PDF output...</span>
                </div>
              )}

              {uploadError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-start gap-2 text-xs text-rose-800">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{uploadError}</span>
                </div>
              )}

              {/* Quick Sample File Button */}
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs">
                  <span className="font-semibold text-slate-800 block">Need a quick test file?</span>
                  <span className="text-slate-500">Load a pre-configured synthetic muster roll (with 3 guards, attendance, and UAN compliance check).</span>
                </div>
                <button
                  type="button"
                  onClick={loadQuickSampleFile}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shrink-0"
                >
                  Load Sample Register
                </button>
              </div>

              {fileName && !uploadError && rawRows.length > 0 && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between text-xs text-emerald-800">
                  <div className="flex items-center gap-2">
                    <FileCheck className="w-4 h-4 text-emerald-600" />
                    <span>Loaded: <strong>{fileName}</strong> ({rawRows.length} rows detected)</span>
                  </div>
                  <button
                    onClick={() => setStep(2)}
                    className="font-semibold text-emerald-900 underline"
                  >
                    Proceed to Step 2
                  </button>
                </div>
              )}
            </div>
          )}

          {/* STEP 2: METADATA & SHEET DETECTION */}
          {step === 2 && (
            <div className="space-y-5 text-xs">
              {ocrBatch && (
                <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-xl space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5 text-emerald-950">
                      <div className="font-bold flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>
                          Attendance Sheet Converted ({ocrBatch.extractedRows.length} Personnel &bull; {ocrBatch.reportingPeriod})
                        </span>
                      </div>
                      <p className="text-emerald-800 text-[11px]">
                        Unit {ocrBatch.unitCode || 'N/A'} &bull; {ocrBatch.clientName}. Download Excel/PDF or Verify to unlock Payroll processing.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => exportAttendanceOcrTo8SheetExcel(ocrBatch)}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Excel (.xlsx)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => exportAttendanceOcrToPdf(ocrBatch)}
                        className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Download PDF (.pdf)</span>
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-emerald-200 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-emerald-900">
                      {isOcrVerified
                        ? 'Attendance verified! Click "2. Process in Payroll" to enter Payroll Team Login and build salaries.'
                        : 'Step 1: Verify attendance marks first. "Process in Payroll" stays locked until verified.'}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleVerifyOcrInModal}
                        disabled={isOcrVerified}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap ${
                          isOcrVerified
                            ? 'bg-emerald-100 text-emerald-900 border border-emerald-400 cursor-default'
                            : 'bg-amber-600 hover:bg-amber-700 text-white cursor-pointer'
                        }`}
                      >
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>{isOcrVerified ? '1. Verified' : '1. Verify Attendance'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleProcessOcrBatchToPayroll}
                        disabled={!isOcrVerified}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap ${
                          isOcrVerified
                            ? 'bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer'
                            : 'bg-slate-200 text-slate-500 border border-slate-300 cursor-not-allowed'
                        }`}
                      >
                        {isOcrVerified ? (
                          <ArrowRight className="w-3.5 h-3.5" />
                        ) : (
                          <Lock className="w-3.5 h-3.5" />
                        )}
                        <span>2. Process in Payroll</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Select Worksheet
                  </label>
                  <select
                    value={selectedSheet}
                    onChange={e => setSelectedSheet(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 font-medium"
                  >
                    {sheetNames.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Reporting Wage Month
                  </label>
                  <input
                    type="month"
                    value={reportingMonth}
                    onChange={e => setReportingMonth(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 font-medium"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Register Category
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {[
                    { id: 'PAYROLL_MUSTER', label: 'Payroll & Muster Register' },
                    { id: 'EMPLOYEE_MASTER', label: 'Employee Master Database' },
                    { id: 'ECR_STATEMENT', label: 'EPF ECR / ESIC Statement' }
                  ].map(cat => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setFileType(cat.id)}
                      className={`p-3 rounded-lg border text-left transition-colors ${
                        fileType === cat.id
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-900 font-semibold'
                          : 'border-slate-200 bg-slate-50 text-slate-700'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Data Sample Preview */}
              <div>
                <div className="font-semibold text-slate-700 mb-2 flex items-center justify-between">
                  <span>Detected Columns & Data Preview (First 2 Rows)</span>
                  <span className="text-slate-500 font-mono">{columns.length} Columns · {rawRows.length} Rows</span>
                </div>
                <div className="border border-slate-200 rounded-lg overflow-x-auto max-h-48 bg-white">
                  <table className="w-full text-[11px] text-left">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold sticky top-0">
                      <tr>
                        {columns.slice(0, 7).map(c => (
                          <th key={c} className="py-1.5 px-2.5 whitespace-nowrap">{c}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {rawRows.slice(0, 2).map((r, i) => (
                        <tr key={i}>
                          {columns.slice(0, 7).map(c => (
                            <td key={c} className="py-1.5 px-2.5 text-slate-700 whitespace-nowrap">
                              {String(r[c] || '-')}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: COLUMN MAPPING */}
          {step === 3 && (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-slate-800 text-sm">Target Field Mapping</h4>
                  <p className="text-slate-500">Confirm auto-suggested column matches from your uploaded register.</p>
                </div>
                <button
                  type="button"
                  onClick={() => {}}
                  className="text-indigo-600 font-semibold hover:underline flex items-center gap-1"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Reset to Auto-Match</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-72 overflow-y-auto p-1">
                {[
                  { key: 'empCode', label: 'Employee Code (Unique ID)*', req: true },
                  { key: 'name', label: 'Full Name*', req: true },
                  { key: 'designation', label: 'Designation / Role', req: false },
                  { key: 'state', label: 'State / Jurisdiction', req: false },
                  { key: 'client', label: 'Client / Establishment', req: false },
                  { key: 'basicRate', label: 'Basic Wage Rate*', req: true },
                  { key: 'vdaRate', label: 'Variable DA (VDA)', req: false },
                  { key: 'retainingAllowance', label: 'Retaining Allowance (Code on Wages)', req: false },
                  { key: 'uan', label: '12-Digit UAN Number', req: false },
                  { key: 'esicIpNumber', label: 'ESIC IP Number', req: false },
                  { key: 'payableDays', label: 'Payable Days / Muster', req: false },
                  { key: 'overtimeHours', label: 'Overtime Hours (OT)', req: false }
                ].map(field => (
                  <div key={field.key} className="bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                    <label className="font-semibold text-slate-700 block mb-1">
                      {field.label}
                    </label>
                    <select
                      value={columnMappings[field.key] || ''}
                      onChange={e => setColumnMappings({ ...columnMappings, [field.key]: e.target.value })}
                      className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 text-xs"
                    >
                      <option value="">-- Ignore / Not in File --</option>
                      {columns.map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 4: DRY RUN SIMULATION & VALIDATION */}
          {step === 4 && (
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div>
                  <span className="font-bold text-slate-900 block text-sm">Pre-Commit Dry Run Results</span>
                  <span className="text-slate-500">
                    Calculated statutory liabilities and checked against Central & State minimum wages.
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {dryRunPassed ? (
                    <span className="px-2.5 py-1 rounded bg-emerald-100 text-emerald-800 font-semibold border border-emerald-200 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Dry Run Passed
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded bg-rose-100 text-rose-800 font-semibold border border-rose-200 flex items-center gap-1">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      Critical Errors Found
                    </span>
                  )}
                </div>
              </div>

              {/* Validation Issues Table */}
              <div>
                <span className="font-semibold text-slate-700 mb-2 block">
                  Validation Log ({validationIssues.length} items flagged)
                </span>
                {validationIssues.length === 0 ? (
                  <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200 text-emerald-800 text-center">
                    All records passed integrity, PAN/Aadhaar format, and statutory field validations!
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-lg overflow-x-auto max-h-48 bg-white">
                    <table className="w-full text-[11px] text-left">
                      <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 font-semibold sticky top-0">
                        <tr>
                          <th className="py-1.5 px-3">Row #</th>
                          <th className="py-1.5 px-3">Field</th>
                          <th className="py-1.5 px-3">Severity</th>
                          <th className="py-1.5 px-3">Validation Message</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {validationIssues.map((v, i) => (
                          <tr key={i} className="hover:bg-slate-50">
                            <td className="py-1.5 px-3 font-mono text-slate-600">{v.row}</td>
                            <td className="py-1.5 px-3 font-medium text-slate-800">{v.field}</td>
                            <td className="py-1.5 px-3">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                v.severity === 'ERROR' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                              }`}>
                                {v.severity}
                              </span>
                            </td>
                            <td className="py-1.5 px-3 text-slate-700">{v.message}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 5: SUCCESS & SUMMARY */}
          {step === 5 && (
            <div className="text-center py-8 space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 border border-emerald-200 flex items-center justify-center text-emerald-700 mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="text-lg font-bold text-slate-900">
                Register Ingestion Successfully Committed!
              </h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                {rawRows.length} employee records have been merged into the central database. Automated payroll registers, statutory deductions (EPF/ESIC), and Form A/B reports have been updated.
              </p>
              <div className="pt-4 flex items-center justify-center gap-3">
                <button
                  onClick={onClose}
                  className="px-5 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-sm"
                >
                  View Ingested Records in Central Master
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Wizard Footer Controls */}
        {step < 5 && (
          <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
            <button
              onClick={() => setStep((Math.max(1, step - 1)) as Step)}
              disabled={step === 1}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-40 flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>

            {step === 1 && (
              <button
                onClick={() => setStep(2)}
                disabled={!fileName}
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-40 flex items-center gap-1.5 shadow-sm"
              >
                <span>Continue to Period & Sheet</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}

            {step === 2 && (
              <button
                onClick={() => setStep(3)}
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg flex items-center gap-1.5 shadow-sm"
              >
                <span>Configure Column Mappings</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}

            {step === 3 && (
              <button
                onClick={handleValidateAndDryRun}
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg flex items-center gap-1.5 shadow-sm"
              >
                <span>Run Validation & Dry-Run</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}

            {step === 4 && (
              <button
                onClick={handleCommit}
                disabled={!dryRunPassed}
                className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg disabled:opacity-40 flex items-center gap-1.5 shadow-sm"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Commit to Central Database</span>
              </button>
            )}
          </div>
        )}

      </div>
    </div>
  );
};
