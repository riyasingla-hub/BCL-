import React from 'react';
import { 
  FileSpreadsheet, 
  Server, 
  Database, 
  ArrowRight, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  Download, 
  ShieldCheck, 
  Lock, 
  Cpu, 
  SlidersHorizontal,
  ChevronRight,
  HardDrive
} from 'lucide-react';
import { ERPConnectionConfig, OnlineServerConfig, ImportBatch } from '../types';
import { downloadSampleExcelTemplate } from '../utils/excelExporter';

interface DataSourceCenterProps {
  erpConfig: ERPConnectionConfig;
  onlineServerConfig: OnlineServerConfig;
  batches: ImportBatch[];
  onOpenUploadWizard: () => void;
  onOpenERPModal: () => void;
  onOpenServerModal: () => void;
  onTriggerERPSync: () => void;
  onTriggerServerSync: () => void;
  isSyncingERP: boolean;
  isSyncingServer: boolean;
  onLoadSyntheticData: () => void;
}

export const DataSourceCenter: React.FC<DataSourceCenterProps> = ({
  erpConfig,
  onlineServerConfig,
  batches,
  onOpenUploadWizard,
  onOpenERPModal,
  onOpenServerModal,
  onTriggerERPSync,
  onTriggerServerSync,
  isSyncingERP,
  isSyncingServer,
  onLoadSyntheticData
}) => {
  return (
    <div className="space-y-8">
      {/* Editorial Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-3xl space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700 tracking-wide uppercase">
              <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
              Enterprise Data Hub · BCL Secure Premises Pvt. Ltd.
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Data Source Center
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Feed raw employee muster, biometric attendance, payroll registers, ECR statements, and statutory challans through three independent ingestion pipelines into one centralized validation, reconciliation, and compliance engine.
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0">
            <button
              onClick={downloadSampleExcelTemplate}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors flex items-center gap-2 border border-slate-300 shadow-sm"
              title="Download clean .xlsx template with standard columns"
            >
              <Download className="w-4 h-4 text-slate-600" />
              <span>Download Excel Template</span>
            </button>

            <button
              onClick={onLoadSyntheticData}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-2 shadow-sm"
            >
              <RefreshCw className="w-3.5 h-3.5 text-indigo-300" />
              <span>Reset & Reload Sample Data</span>
            </button>
          </div>
        </div>

        {/* Engine Pipeline Bar */}
        <div className="mt-8 pt-6 border-t border-slate-100">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
            Central Pipeline Architecture
          </div>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3 text-xs">
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex flex-col justify-between">
              <span className="font-semibold text-slate-800">1. Raw Ingestion</span>
              <span className="text-slate-500 mt-1">Excel · ERP REST API · PostgreSQL</span>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex flex-col justify-between">
              <span className="font-semibold text-slate-800">2. Normalization</span>
              <span className="text-slate-500 mt-1">Field mapping & conflict resolver</span>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex flex-col justify-between">
              <span className="font-semibold text-slate-800">3. Master Store</span>
              <span className="text-slate-500 mt-1">Unified employee & muster DB</span>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex flex-col justify-between">
              <span className="font-semibold text-slate-800">4. Rule Engine</span>
              <span className="text-slate-500 mt-1">EPF, ESIC, PT, MW & Labour Codes</span>
            </div>
            <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-3 flex flex-col justify-between">
              <span className="font-semibold text-indigo-950">5. Automated Output</span>
              <span className="text-indigo-700 mt-1">Forms A/B/D, Slips, ECR & MIS</span>
            </div>
          </div>
        </div>
      </div>

      {/* THREE INDEPENDENT DATA SOURCE CARDS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* OPTION A: UPLOAD EXCEL / REGISTERS */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col justify-between hover:border-indigo-300 transition-colors">
          <div className="space-y-4">
            <div className="flex items-start justify-between">
              <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded bg-amber-100 text-amber-900 border border-amber-200">
                Option A
              </span>
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900">Upload Excel / Registers</h2>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Direct monthly file ingestion. Auto-detects columns, reporting period, validates UAN/ESIC, and performs dry-run before committing to the database.
              </p>
            </div>

            <div className="bg-slate-50 rounded-lg p-3 border border-slate-200 space-y-2 text-xs">
              <div className="font-medium text-slate-700">Supported Register Types:</div>
              <div className="flex flex-wrap gap-1.5 text-slate-600">
                <span className="bg-white px-2 py-0.5 rounded border border-slate-200">Payroll Register</span>
                <span className="bg-white px-2 py-0.5 rounded border border-slate-200">Employee Master</span>
                <span className="bg-white px-2 py-0.5 rounded border border-slate-200">Muster Roll</span>
                <span className="bg-white px-2 py-0.5 rounded border border-slate-200">ECR Files</span>
                <span className="bg-white px-2 py-0.5 rounded border border-slate-200">ESIC Statement</span>
                <span className="bg-white px-2 py-0.5 rounded border border-slate-200">Rate Cards</span>
              </div>
              <div className="text-[11px] text-slate-500 pt-1">
                Formats: <strong className="text-slate-700">.XLSX, .XLS, .CSV</strong> (Multi-file linking supported)
              </div>
            </div>

            <div className="space-y-1.5 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Automatic column mapping with fuzzy matching</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Dry-run simulation & exception pre-check</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Lineage & batch rollback capabilities</span>
              </div>
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-slate-100 flex items-center gap-2">
            <button
              onClick={onOpenUploadWizard}
              className="flex-1 px-4 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors flex items-center justify-center gap-2 shadow-sm"
            >
              <span>Upload Excel / Register</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* OPTION B: DIRECT ERP CONNECTION */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col justify-between hover:border-indigo-300 transition-colors">
          <div className="space-y-4">
            <div className="flex items-start justify-between">
              <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700">
                <Server className="w-6 h-6" />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold px-2.5 py-1 rounded bg-blue-100 text-blue-900 border border-blue-200">
                  Option B
                </span>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded flex items-center gap-1 ${
                  erpConfig.status === 'CONNECTED' 
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${erpConfig.status === 'CONNECTED' ? 'bg-emerald-600' : 'bg-amber-600'}`}></span>
                  {erpConfig.status}
                </span>
              </div>
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900">Direct ERP Connection</h2>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Seamless synchronization with Darwinbox, SAP, greytHR, ZingHR or custom enterprise APIs. Pulls attendance, leaves, and salary structures automatically.
              </p>
            </div>

            {/* ERP Dashboard Stats */}
            <div className="bg-slate-50 rounded-lg p-3 border border-slate-200 space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-700">
                <span className="text-slate-500">Connected System:</span>
                <span className="font-semibold text-slate-900">{erpConfig.erpName}</span>
              </div>
              <div className="flex items-center justify-between text-slate-700">
                <span className="text-slate-500">Auth Method:</span>
                <span className="font-mono text-[11px] text-slate-800">{erpConfig.authType}</span>
              </div>
              <div className="flex items-center justify-between text-slate-700">
                <span className="text-slate-500">Last Sync:</span>
                <span className="font-mono text-slate-800">{erpConfig.lastSyncTime || 'Pending'}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-200 text-center">
                <div className="bg-white p-1 rounded border border-slate-200">
                  <span className="block text-[10px] text-slate-500">Received</span>
                  <span className="font-bold text-slate-800 tabular-nums">{erpConfig.recordsReceived}</span>
                </div>
                <div className="bg-white p-1 rounded border border-slate-200">
                  <span className="block text-[10px] text-slate-500">Updated</span>
                  <span className="font-bold text-emerald-700 tabular-nums">{erpConfig.recordsUpdated}</span>
                </div>
                <div className="bg-white p-1 rounded border border-slate-200">
                  <span className="block text-[10px] text-slate-500">Rejected</span>
                  <span className="font-bold text-slate-700 tabular-nums">{erpConfig.recordsRejected}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500 bg-slate-50 p-2.5 rounded border border-slate-200">
              <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>Read-only default: Safe testing mode enabled. No ERP data will be overwritten.</span>
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-slate-100 flex items-center gap-2">
            <button
              onClick={onTriggerERPSync}
              disabled={isSyncingERP}
              className="flex-1 px-3 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors flex items-center justify-center gap-2 shadow-sm"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingERP ? 'animate-spin' : ''}`} />
              <span>{isSyncingERP ? 'Syncing ERP...' : 'Sync Now'}</span>
            </button>
            <button
              onClick={onOpenERPModal}
              className="px-3 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors border border-slate-300"
              title="Configure ERP API & field mappings"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* OPTION C: ONLINE SERVER / CLOUD DATABASE */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col justify-between hover:border-indigo-300 transition-colors">
          <div className="space-y-4">
            <div className="flex items-start justify-between">
              <div className="w-12 h-12 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-center text-purple-700">
                <Database className="w-6 h-6" />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold px-2.5 py-1 rounded bg-purple-100 text-purple-900 border border-purple-200">
                  Option C
                </span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                  {onlineServerConfig.status}
                </span>
              </div>
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900">Online Server / Cloud DB</h2>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Connect to company-hosted PostgreSQL, MySQL, SQL Server, SFTP repositories, or private S3 buckets using least-privilege read-only credentials.
              </p>
            </div>

            {/* Server Details */}
            <div className="bg-slate-50 rounded-lg p-3 border border-slate-200 space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-700">
                <span className="text-slate-500">Database Engine:</span>
                <span className="font-semibold text-slate-900">{onlineServerConfig.serverType}</span>
              </div>
              <div className="flex items-center justify-between text-slate-700">
                <span className="text-slate-500">Host Endpoint:</span>
                <span className="font-mono text-[11px] text-slate-800 truncate max-w-[170px]">{onlineServerConfig.host}</span>
              </div>
              <div className="flex items-center justify-between text-slate-700">
                <span className="text-slate-500">SSL Encryption:</span>
                <span className="text-emerald-700 font-medium flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  TLS 1.3 Active
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-700 pt-1 border-t border-slate-200">
                <span className="text-slate-500">Synced Tables:</span>
                <span className="font-medium text-slate-800">{onlineServerConfig.syncedTables.length} tables selected</span>
              </div>
            </div>

            <div className="space-y-1.5 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-purple-600" />
                <span>Parameterized SQL query executor</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-purple-600" />
                <span>Encrypted credential storage in server vault</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-purple-600" />
                <span>Automatic schema table inspector</span>
              </div>
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-slate-100 flex items-center gap-2">
            <button
              onClick={onTriggerServerSync}
              disabled={isSyncingServer}
              className="flex-1 px-3 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors flex items-center justify-center gap-2 shadow-sm"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingServer ? 'animate-spin' : ''}`} />
              <span>{isSyncingServer ? 'Syncing DB...' : 'Sync Database'}</span>
            </button>
            <button
              onClick={onOpenServerModal}
              className="px-3 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors border border-slate-300"
              title="Configure database host & credentials"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

      </div>

      {/* BATCH INGESTION AUDIT TRAIL */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Ingestion Batch History</h3>
            <p className="text-xs text-slate-500">Every ingested file, ERP sync, or server query retains full traceability and lineage.</p>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            {batches.length} Batches Processed
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                <th className="py-2.5 px-3">Batch ID</th>
                <th className="py-2.5 px-3">Source Type</th>
                <th className="py-2.5 px-3">File / Connector</th>
                <th className="py-2.5 px-3">Reporting Period</th>
                <th className="py-2.5 px-3 text-right">Total Rows</th>
                <th className="py-2.5 px-3 text-right">Committed</th>
                <th className="py-2.5 px-3 text-right">Warnings</th>
                <th className="py-2.5 px-3">Timestamp</th>
                <th className="py-2.5 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {batches.map(batch => (
                <tr key={batch.id} className="hover:bg-slate-50/60 transition-colors">
                  <td className="py-2.5 px-3 font-mono text-indigo-700 font-medium">
                    {batch.id}
                  </td>
                  <td className="py-2.5 px-3">
                    <span className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${
                      batch.sourceType === 'EXCEL_UPLOAD'
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : batch.sourceType === 'ERP_DIRECT'
                        ? 'bg-blue-50 text-blue-800 border border-blue-200'
                        : 'bg-purple-50 text-purple-800 border border-purple-200'
                    }`}>
                      {batch.sourceType}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-medium text-slate-800 truncate max-w-[200px]">
                    {batch.fileName || batch.sourceName}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-600">
                    {batch.reportingPeriod}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {batch.totalRows}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700 font-medium">
                    {batch.successRows}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-amber-700">
                    {batch.warningRows}
                  </td>
                  <td className="py-2.5 px-3 text-slate-500 font-mono text-[11px]">
                    {batch.importedAt}
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{batch.status}</span>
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
