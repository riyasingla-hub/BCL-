import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Navbar, NavTab } from './components/Navbar';
import { DataSourceCenter } from './components/DataSourceCenter';
import { UploadModal } from './components/UploadModal';
import { ERPConnectorModal } from './components/ERPConnectorModal';
import { CloudServerModal } from './components/CloudServerModal';
import { EmployeeMasterView } from './components/EmployeeMasterView';
import { AttendanceMusterView } from './components/AttendanceMusterView';
import { PayrollProcessingView, PayrollTeamSession } from './components/PayrollProcessingView';
import { ReconciliationView } from './components/ReconciliationView';
import { StatutoryRegistersView } from './components/StatutoryRegistersView';
import { ChallanManagementView } from './components/ChallanManagementView';
import { ClientRateCostView } from './components/ClientRateCostView';
import { ObservationsView } from './components/ObservationsView';
import { MISDashboardView } from './components/MISDashboardView';
import { AuditLogView } from './components/AuditLogView';
import { PayrollAuditIntelligenceView } from './components/PayrollAuditIntelligenceView';
import { AttendanceOcrView } from './components/AttendanceOcrView';
import { PWAInstallModal } from './components/PWAInstallModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { AuthLoginPortal } from './components/AuthLoginPortal';
import { AdminUserManagementView } from './components/AdminUserManagementView';
import { Smartphone, Laptop, Maximize2, Sparkles } from 'lucide-react';

import {
  INITIAL_EMPLOYEES,
  INITIAL_ATTENDANCE,
  generatePayrollFromRecords,
  INITIAL_ECR_RECORDS,
  INITIAL_ESIC_RECORDS,
  INITIAL_CHALLANS,
  INITIAL_RATE_CARDS,
  INITIAL_OBSERVATIONS,
  INITIAL_ERP_CONFIG,
  INITIAL_ONLINE_SERVER_CONFIG,
  INITIAL_IMPORT_BATCHES,
  INITIAL_AUDIT_LOGS
} from './data/mockData';

import {
  Employee,
  AttendanceRecord,
  PayrollRecord,
  ERPConnectionConfig,
  OnlineServerConfig,
  ImportBatch,
  ChallanRecord,
  ComplianceObservation,
  AuditLogEntry
} from './types';
import { AttendanceOcrDocumentBatch, OcrPayrollBatchMeta } from './types/attendanceOcr';
import { generateSampleOcrBatches } from './utils/attendanceOcrEngine';
import { AuthSession } from './types/auth';
import { PayRegisterBatch } from './types/payRegister';
import { buildPrRowsFromPayrollRecords } from './utils/payRegisterEngine';

export default function App() {
  // Auth session token kept strictly in React memory (never persisted to localStorage)
  const [authSession, setAuthSession] = useState<AuthSession | null>(null);
  const [payRegisterBatches, setPayRegisterBatches] = useState<PayRegisterBatch[]>([]);
  const [currentTab, setCurrentTab] = useState<NavTab>('data-sources');

  // Core Data Stores
  const [employees, setEmployees] = useState<Employee[]>(INITIAL_EMPLOYEES);
  const [attendances, setAttendances] = useState<AttendanceRecord[]>(INITIAL_ATTENDANCE);
  const [challans, setChallans] = useState<ChallanRecord[]>(INITIAL_CHALLANS);
  const [observations, setObservations] = useState<ComplianceObservation[]>(INITIAL_OBSERVATIONS);
  const [batches, setBatches] = useState<ImportBatch[]>(INITIAL_IMPORT_BATCHES);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);

  // Connection Configurations
  const [erpConfig, setErpConfig] = useState<ERPConnectionConfig>(INITIAL_ERP_CONFIG);
  const [onlineServerConfig, setOnlineServerConfig] = useState<OnlineServerConfig>(INITIAL_ONLINE_SERVER_CONFIG);

  // Workflow Status
  const [payrollStatus, setPayrollStatus] = useState<'DRAFT' | 'MAKER_CHECKED' | 'APPROVED' | 'RELEASED'>('MAKER_CHECKED');
  const [payrollTeamSession, setPayrollTeamSession] = useState<PayrollTeamSession | null>(null);
  const [activeWagePeriod, setActiveWagePeriod] = useState<string>('May 2026');
  const [activeOcrPayrollBatch, setActiveOcrPayrollBatch] = useState<OcrPayrollBatchMeta | null>(null);
  const [ocrBatches, setOcrBatches] = useState<AttendanceOcrDocumentBatch[]>(() =>
    generateSampleOcrBatches(INITIAL_EMPLOYEES)
  );
  const [selectedOcrBatchId, setSelectedOcrBatchId] = useState<string>(
    () => generateSampleOcrBatches(INITIAL_EMPLOYEES)[0]?.id || ''
  );
  const [isSyncingERP, setIsSyncingERP] = useState(false);
  const [isSyncingServer, setIsSyncingServer] = useState(false);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' | 'warning' } | null>(null);

  // Modals & PWA
  const [isUploadWizardOpen, setIsUploadWizardOpen] = useState(false);
  const [isERPModalOpen, setIsERPModalOpen] = useState(false);
  const [isServerModalOpen, setIsServerModalOpen] = useState(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [deviceSimulator, setDeviceSimulator] = useState<'windows' | 'android' | 'none'>('none');

  // Re-generate payroll calculations dynamically whenever employees, attendance, or period update
  const payrollRecords = useMemo<PayrollRecord[]>(() => {
    return generatePayrollFromRecords(employees, attendances, activeWagePeriod);
  }, [employees, attendances, activeWagePeriod]);

  const showToast = (message: string, type: 'success' | 'info' | 'warning' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification(null);
    }, 4500);
  };

  const fetchPayRegisterBatches = useCallback(async (token: string) => {
    try {
      const res = await fetch('/api/pay-register/batches', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.batches)) {
        setPayRegisterBatches(data.batches);
      }
    } catch {
      // Ignore silent background sync error
    }
  }, []);

  useEffect(() => {
    if (!authSession) {
      setPayRegisterBatches([]);
      return;
    }
    fetchPayRegisterBatches(authSession.token);

    const user = authSession.user;
    if (user.role === 'MASTER_ADMIN') {
      setCurrentTab('admin-users');
    } else if (user.role === 'PAYROLL_OFFICER' && user.allowedModules.includes('payroll')) {
      setCurrentTab('payroll');
    } else if (
      user.role === 'ATTENDANCE_OFFICER' &&
      user.allowedModules.includes('attendance')
    ) {
      setCurrentTab('attendance');
    } else if (user.allowedModules.length > 0) {
      setCurrentTab(user.allowedModules[0]);
    }
  }, [authSession, fetchPayRegisterBatches]);

  const handleAuthenticated = (session: AuthSession) => {
    setAuthSession(session);
    const loginLog: AuditLogEntry = {
      id: `AUD-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      user: `${session.user.email} (${session.user.role})`,
      action: 'OFFICER_SIGNED_IN',
      module: 'PAYROLL',
      details: `${session.user.name} signed in via server-verified authentication.`,
      ipAddress: 'server-verified',
      status: 'SUCCESS',
    };
    setAuditLogs((prev) => [loginLog, ...prev]);
    showToast(`Welcome, ${session.user.name}!`, 'success');
  };

  const handleLogout = () => {
    setAuthSession(null);
    setPayrollTeamSession(null);
    setPayRegisterBatches([]);
    showToast('Signed out safely.', 'info');
  };

  // Option A Commit from Excel Wizard
  const handleCommitImport = (
    newEmployees: Employee[],
    newAttendance: AttendanceRecord[],
    fileName: string,
    fileType: string
  ) => {
    // Merge or update employees by empCode
    const existingCodes = new Set(employees.map(e => e.empCode));
    const mergedEmployees = [...employees];
    
    newEmployees.forEach(newEmp => {
      const idx = mergedEmployees.findIndex(e => e.empCode === newEmp.empCode);
      if (idx >= 0) {
        mergedEmployees[idx] = newEmp; // Update existing
      } else {
        mergedEmployees.push(newEmp); // Append new
      }
    });

    const mergedAttendance = [...attendances];
    newAttendance.forEach(newAtt => {
      const idx = mergedAttendance.findIndex(a => a.empCode === newAtt.empCode);
      if (idx >= 0) {
        mergedAttendance[idx] = newAtt;
      } else {
        mergedAttendance.push(newAtt);
      }
    });

    setEmployees(mergedEmployees);
    setAttendances(mergedAttendance);

    const batchId = `BATCH-EXCEL-${Date.now().toString().slice(-4)}`;
    const newBatch: ImportBatch = {
      id: batchId,
      sourceType: 'EXCEL_UPLOAD',
      sourceName: fileName,
      fileName,
      importedAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
      reportingPeriod: '2026-05',
      totalRows: newEmployees.length,
      successRows: newEmployees.length,
      errorRows: 0,
      warningRows: newEmployees.filter(e => !e.uan).length,
      status: 'COMPLETED'
    };
    setBatches([newBatch, ...batches]);

    const newLog: AuditLogEntry = {
      id: `AUD-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      user: 'operator@bclpremises.com',
      action: 'EXCEL_REGISTER_COMMITTED',
      module: 'DATA_SOURCE',
      details: `Committed ${newEmployees.length} rows from ${fileName}. Central employee master and Form A/B updated.`,
      ipAddress: '192.168.1.115',
      status: 'SUCCESS'
    };
    setAuditLogs([newLog, ...auditLogs]);

    // Check if new employees have UAN gaps and trigger observations
    newEmployees.forEach(emp => {
      if (!emp.uan) {
        const newObs: ComplianceObservation = {
          id: `OBS-2026-${Date.now().toString().slice(-4)}`,
          category: 'UAN_EPF',
          severity: 'CRITICAL',
          empCode: emp.empCode,
          empName: emp.name,
          branch: emp.branch,
          client: emp.client,
          monthYear: '2026-05',
          title: `Missing UAN for ${emp.name}`,
          description: `Imported employee ${emp.empCode} is missing 12-digit UAN number. ECR submission will fail.`,
          financialImpact: 1800,
          complianceRisk: 'Non-remittance penalty under EPF Section 14B.',
          recommendedAction: 'Generate UAN via EPFO Unified portal within 7-day SLA.',
          assignedTeam: 'PF/UAN',
          targetDate: '2026-05-12',
          status: 'OPEN',
          createdDate: new Date().toISOString().slice(0, 10)
        };
        setObservations(prev => [newObs, ...prev]);
      }
    });

    showToast(`Successfully ingested ${newEmployees.length} records from ${fileName}! Central engine recalculated.`, 'success');
  };

  // Commit OCR verified attendance records into central payroll engine
  const handleCommitAttendanceFromOcr = (verifiedAttendance: AttendanceRecord[]) => {
    const mergedAttendance = [...attendances];
    verifiedAttendance.forEach(newAtt => {
      const idx = mergedAttendance.findIndex(a => a.empCode === newAtt.empCode);
      if (idx >= 0) {
        mergedAttendance[idx] = newAtt;
      } else {
        mergedAttendance.push(newAtt);
      }
    });

    setAttendances(mergedAttendance);

    const logEntry: AuditLogEntry = {
      id: `AUD-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      user: 'ocr_validator@bclpremises.com',
      action: 'OCR_ATTENDANCE_COMMITTED',
      module: 'DATA_SOURCE',
      details: `Committed ${verifiedAttendance.length} verified muster roll records into central payroll engine with audit trail.`,
      ipAddress: '192.168.1.115',
      status: 'SUCCESS'
    };
    setAuditLogs(prev => [logEntry, ...prev]);

    showToast(`Committed ${verifiedAttendance.length} OCR attendance records to central engine! Payroll updated.`, 'success');
  };

  // Process Verified OCR Attendance Batch -> Merge personnel/attendance & jump into Payroll Team Login
  const handleProcessOcrToPayroll = (
    verifiedAttendance: AttendanceRecord[],
    newEmployees: Employee[],
    batchMeta: OcrPayrollBatchMeta
  ) => {
    const mergedEmployees = [...employees];
    newEmployees.forEach((emp) => {
      const idx = mergedEmployees.findIndex(
        (e) => e.empCode.toUpperCase() === emp.empCode.toUpperCase()
      );
      if (idx >= 0) {
        mergedEmployees[idx] = emp;
      } else {
        mergedEmployees.push(emp);
      }
    });

    const mergedAttendance = [...attendances];
    verifiedAttendance.forEach((newAtt) => {
      const idx = mergedAttendance.findIndex(
        (a) => a.empCode.toUpperCase() === newAtt.empCode.toUpperCase()
      );
      if (idx >= 0) {
        mergedAttendance[idx] = newAtt;
      } else {
        mergedAttendance.push(newAtt);
      }
    });

    setEmployees(mergedEmployees);
    setAttendances(mergedAttendance);
    setActiveWagePeriod(batchMeta.reportingPeriod || 'Current Period');
    setActiveOcrPayrollBatch(batchMeta);
    setPayrollStatus('MAKER_CHECKED');

    const newBatch: ImportBatch = {
      id: batchMeta.batchId,
      sourceType: 'EXCEL_UPLOAD',
      sourceName: batchMeta.fileName,
      fileName: batchMeta.fileName,
      importedAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
      reportingPeriod: batchMeta.reportingPeriod,
      totalRows: verifiedAttendance.length,
      successRows: verifiedAttendance.length,
      errorRows: 0,
      warningRows: 0,
      status: 'COMPLETED'
    };
    setBatches((prev) => [newBatch, ...prev]);

    const logEntry: AuditLogEntry = {
      id: `AUD-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      user: batchMeta.verifiedBy,
      action: 'OCR_VERIFIED_SENT_TO_PAYROLL',
      module: 'PAYROLL',
      details: `Verified attendance batch "${batchMeta.fileName}" (${verifiedAttendance.length} employees, ${batchMeta.totalPayableDays} payable days) routed to Payroll Team Login for salary generation.`,
      ipAddress: '192.168.1.115',
      status: 'SUCCESS'
    };
    setAuditLogs((prev) => [logEntry, ...prev]);

    // Auto-create 110-column Pay Register batch on server for the Payroll Officer workflow
    if (authSession) {
      const codeSet = new Set(verifiedAttendance.map((a) => a.empCode.toUpperCase()));
      const generatedPayroll = generatePayrollFromRecords(
        mergedEmployees,
        mergedAttendance,
        batchMeta.reportingPeriod || 'Nov-26'
      ).filter((r) => codeSet.has(r.empCode.toUpperCase()));

      if (generatedPayroll.length > 0) {
        const prRows = buildPrRowsFromPayrollRecords(
          generatedPayroll,
          mergedEmployees,
          mergedAttendance,
          batchMeta.reportingPeriod || 'Nov-26',
          { unitCode: batchMeta.unitCode, clientName: batchMeta.clientName }
        );
        fetch('/api/pay-register/batches', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authSession.token}`,
          },
          body: JSON.stringify({
            title: `${batchMeta.clientName} (${batchMeta.unitCode || 'OCR'}) - ${batchMeta.reportingPeriod}`,
            salMonth: batchMeta.reportingPeriod || 'Nov-26',
            sourceFileName: batchMeta.fileName,
            rows: prRows,
          }),
        })
          .then((res) => res.json())
          .then((data) => {
            if (data?.batch) {
              setPayRegisterBatches((prev) => [data.batch, ...prev]);
            }
          })
          .catch(() => {});
      }
    }

    if (
      !authSession ||
      authSession.user.role === 'MASTER_ADMIN' ||
      authSession.user.allowedModules.includes('payroll')
    ) {
      setCurrentTab('payroll');
      showToast(
        `Attendance verified! 110-column Pay Register ready in Payroll for ${batchMeta.clientName}.`,
        'success'
      );
    } else {
      showToast(
        `Attendance verified & sent to Payroll Officer's 110-column Pay Register queue.`,
        'success'
      );
    }
  };

  // Option B: Trigger ERP Sync
  const handleTriggerERPSync = () => {
    setIsSyncingERP(true);
    setTimeout(() => {
      setIsSyncingERP(false);
      const syncTime = new Date().toISOString().replace('T', ' ').slice(0, 19);
      setErpConfig(prev => ({
        ...prev,
        lastSyncTime: syncTime,
        status: 'CONNECTED',
        recordsReceived: prev.recordsReceived + 2,
        recordsUpdated: prev.recordsUpdated + 2
      }));

      const newLog: AuditLogEntry = {
        id: `AUD-${Date.now()}`,
        timestamp: syncTime,
        user: 'system_daemon',
        action: 'ERP_DIRECT_SYNC_PULL',
        module: 'DATA_SOURCE',
        details: `Darwinbox API synchronization executed. Verified biometric muster rolls and updated salary structures for 8 active guards.`,
        ipAddress: '10.0.8.22',
        status: 'SUCCESS'
      };
      setAuditLogs(prev => [newLog, ...prev]);

      showToast('Darwinbox ERP Direct Sync Complete: 8 records updated in central engine.', 'success');
    }, 1200);
  };

  // Option C: Trigger Online Server Sync
  const handleTriggerServerSync = () => {
    setIsSyncingServer(true);
    setTimeout(() => {
      setIsSyncingServer(false);
      const syncTime = new Date().toISOString().replace('T', ' ').slice(0, 19);
      setOnlineServerConfig(prev => ({
        ...prev,
        lastSyncTime: syncTime,
        status: 'CONNECTED'
      }));

      const newLog: AuditLogEntry = {
        id: `AUD-${Date.now()}`,
        timestamp: syncTime,
        user: 'db_replicator',
        action: 'ONLINE_SERVER_REPLICA_SYNC',
        module: 'DATA_SOURCE',
        details: `PostgreSQL Read-Replica query completed. Pulled latest duty allocation logs from table 'site_deployment_logs'.`,
        ipAddress: '10.0.12.89',
        status: 'SUCCESS'
      };
      setAuditLogs(prev => [newLog, ...prev]);

      showToast('PostgreSQL Read Replica Synchronized: Ingested latest site deployment records.', 'success');
    }, 1100);
  };

  // Resolve compliance observation
  const handleResolveObservation = (obsId: string, closureNotes: string) => {
    setObservations(prev => prev.map(obs => {
      if (obs.id === obsId) {
        return {
          ...obs,
          status: 'RESOLVED',
          closureNotes
        };
      }
      return obs;
    }));

    const newLog: AuditLogEntry = {
      id: `AUD-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      user: 'compliance_officer@bclpremises.com',
      action: 'OBSERVATION_RESOLVED',
      module: 'COMPLIANCE',
      details: `Resolved observation ${obsId}: ${closureNotes}`,
      ipAddress: '192.168.1.112',
      status: 'SUCCESS'
    };
    setAuditLogs(prev => [newLog, ...prev]);

    showToast(`Compliance task ${obsId} resolved and recorded in audit log.`, 'success');
  };

  // Mark challan paid
  const handleMarkChallanPaid = (challanId: string, ref: string, date: string) => {
    setChallans(prev => prev.map(c => {
      if (c.id === challanId) {
        return {
          ...c,
          paidAmount: c.challanAmount,
          outstandingAmount: 0,
          paymentStatus: 'PAID',
          paymentReference: ref,
          paymentDate: date
        };
      }
      return c;
    }));

    const newLog: AuditLogEntry = {
      id: `AUD-${Date.now()}`,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      user: 'accounts@bclpremises.com',
      action: 'CHALLAN_REMITTED',
      module: 'CHALLAN',
      details: `Marked Challan ${challanId} as PAID. Bank CRN Reference: ${ref}. Payment Date: ${date}.`,
      ipAddress: '192.168.1.108',
      status: 'SUCCESS'
    };
    setAuditLogs(prev => [newLog, ...prev]);

    showToast(`Challan remitted and reconciled successfully!`, 'success');
  };

  const handleAddChallan = (newChallan: ChallanRecord) => {
    setChallans([newChallan, ...challans]);
    showToast(`New ${newChallan.statutoryType} challan liability recorded.`, 'info');
  };

  const handleResetSampleData = () => {
    setEmployees(INITIAL_EMPLOYEES);
    setAttendances(INITIAL_ATTENDANCE);
    setChallans(INITIAL_CHALLANS);
    setObservations(INITIAL_OBSERVATIONS);
    setBatches(INITIAL_IMPORT_BATCHES);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setErpConfig(INITIAL_ERP_CONFIG);
    setOnlineServerConfig(INITIAL_ONLINE_SERVER_CONFIG);
    setPayrollStatus('MAKER_CHECKED');
    showToast('Synthetic Enterprise Dataset successfully reset and loaded.', 'info');
  };

  const openIssuesCount = observations.filter(o => o.status === 'OPEN').length;
  const pendingAttendancePrCount = payRegisterBatches.filter(
    (b) => b.status === 'SENT_TO_ATTENDANCE_VERIFICATION'
  ).length;

  const canAccessTab = (tab: NavTab): boolean => {
    if (!authSession) return false;
    if (authSession.user.role === 'MASTER_ADMIN') return true;
    return authSession.user.allowedModules.includes(tab);
  };

  if (!authSession) {
    return <AuthLoginPortal onAuthenticated={handleAuthenticated} />;
  }

  return (
    <div className={deviceSimulator === 'android' ? "min-h-screen bg-slate-950 py-4 px-2 sm:px-4 flex flex-col items-center" : "min-h-screen flex flex-col bg-slate-50 text-slate-900"}>
      {/* Offline Status Badge */}
      <OfflineIndicator />

      {/* Simulator Mode Control Header */}
      {deviceSimulator === 'android' && (
        <div className="w-full max-w-xl mb-4 bg-emerald-950/90 border border-emerald-700/60 text-emerald-200 px-4 py-2.5 rounded-xl flex items-center justify-between text-xs shadow-lg backdrop-blur-md">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-emerald-400" />
            <span className="font-bold">Android Phone Simulation Active</span>
            <span className="hidden sm:inline text-emerald-400/80">(390 &times; 844 px)</span>
          </div>
          <button
            onClick={() => setDeviceSimulator('none')}
            className="flex items-center gap-1.5 px-3 py-1 bg-emerald-700 hover:bg-emerald-600 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>Exit to Desktop View</span>
          </button>
        </div>
      )}

      {/* Container wrapper for simulator or native viewport */}
      <div className={deviceSimulator === 'android' ? "w-full max-w-[430px] bg-slate-50 rounded-[44px] shadow-2xl border-[10px] border-slate-800 overflow-hidden flex flex-col min-h-[880px] ring-1 ring-slate-700/50" : "flex-1 flex flex-col"}>
        
        {/* Android Phone Status Bar */}
        {deviceSimulator === 'android' && (
          <div className="bg-slate-900 px-6 py-2.5 flex items-center justify-between text-[11px] text-slate-300 font-semibold select-none border-b border-slate-800/80">
            <span>09:41</span>
            <div className="w-20 h-4 bg-slate-800 rounded-full flex items-center justify-center">
              <div className="w-2.5 h-2.5 bg-black rounded-full"></div>
            </div>
            <div className="flex items-center gap-1.5 text-[10px]">
              <span>5G</span>
              <span>100%</span>
            </div>
          </div>
        )}

        {/* Toast Notification */}
        {notification && (
          <div className="fixed bottom-6 right-6 z-50 max-w-md bg-slate-900 text-white px-4 py-3 rounded-lg shadow-xl border border-slate-700 flex items-center justify-between gap-3 text-xs animate-in fade-in slide-in-from-bottom-4">
            <span>{notification.message}</span>
            <button onClick={() => setNotification(null)} className="text-slate-400 hover:text-white font-bold">
              ×
            </button>
          </div>
        )}

        {/* Top Bar adhering to 3-zone contract */}
        <Navbar
          currentTab={currentTab}
          onTabChange={(tab) => {
            if (canAccessTab(tab)) setCurrentTab(tab);
          }}
          openIssuesCount={openIssuesCount}
          payrollStatus={payrollStatus}
          onOpenInstallModal={() => setIsInstallModalOpen(true)}
          activeSimulator={deviceSimulator}
          onToggleDeviceSimulator={(mode) => setDeviceSimulator(mode)}
          currentUser={authSession.user}
          onLogout={handleLogout}
          pendingAttendancePrCount={pendingAttendancePrCount}
        />

        {/* Main Content Workspace Canvas */}
        <main className={`flex-1 w-full mx-auto ${deviceSimulator === 'android' ? 'px-3 py-4 text-xs' : 'max-w-7xl px-4 sm:px-6 lg:px-8 py-6'}`}>
          {currentTab === 'data-sources' && (
            <DataSourceCenter
              erpConfig={erpConfig}
              onlineServerConfig={onlineServerConfig}
              batches={batches}
              onOpenUploadWizard={() => setIsUploadWizardOpen(true)}
              onOpenERPModal={() => setIsERPModalOpen(true)}
            onOpenServerModal={() => setIsServerModalOpen(true)}
            onTriggerERPSync={handleTriggerERPSync}
            onTriggerServerSync={handleTriggerServerSync}
            isSyncingERP={isSyncingERP}
            isSyncingServer={isSyncingServer}
            onLoadSyntheticData={handleResetSampleData}
          />
        )}

        {currentTab === 'employees' && (
          <EmployeeMasterView employees={employees} />
        )}

        {currentTab === 'attendance' && (
          <AttendanceMusterView
            attendances={attendances}
            employees={employees}
            token={authSession.token}
            currentUser={authSession.user}
            payRegisterBatches={payRegisterBatches}
            onPayRegisterBatchesChange={setPayRegisterBatches}
            onNotify={showToast}
          />
        )}

        {currentTab === 'attendance-ocr' && (
          <AttendanceOcrView 
            employees={employees}
            batches={ocrBatches}
            onBatchesChange={setOcrBatches}
            selectedBatchId={selectedOcrBatchId}
            onSelectBatchId={setSelectedOcrBatchId}
            onCommitAttendanceToPayroll={handleCommitAttendanceFromOcr}
            onProcessBatchToPayroll={handleProcessOcrToPayroll}
          />
        )}

        {currentTab === 'payroll' && (
          <PayrollProcessingView
            payrollRecords={payrollRecords}
            employees={employees}
            attendances={attendances}
            payrollStatus={payrollStatus}
            onUpdatePayrollStatus={(st) => {
              setPayrollStatus(st);
              showToast(`Payroll release status updated to ${st}`, 'info');
            }}
            payrollTeamSession={payrollTeamSession}
            onPayrollLogout={handleLogout}
            activeWagePeriod={activeWagePeriod}
            incomingOcrBatch={activeOcrPayrollBatch}
            token={authSession.token}
            currentUser={authSession.user}
            payRegisterBatches={payRegisterBatches}
            onPayRegisterBatchesChange={setPayRegisterBatches}
            onNotify={showToast}
          />
        )}

        {currentTab === 'payroll-audit' && (
          <PayrollAuditIntelligenceView />
        )}

        {currentTab === 'reconciliation' && (
          <ReconciliationView
            payrollRecords={payrollRecords}
            ecrRecords={INITIAL_ECR_RECORDS}
            esicRecords={INITIAL_ESIC_RECORDS}
            employees={employees}
          />
        )}

        {currentTab === 'statutory-registers' && (
          <StatutoryRegistersView
            employees={employees}
            payrollRecords={payrollRecords}
            attendances={attendances}
            challans={challans}
          />
        )}

        {currentTab === 'challans' && (
          <ChallanManagementView
            challans={challans}
            onAddChallan={handleAddChallan}
            onMarkPaid={handleMarkChallanPaid}
          />
        )}

        {currentTab === 'client-rates' && (
          <ClientRateCostView rateCards={INITIAL_RATE_CARDS} />
        )}

        {currentTab === 'observations' && (
          <ObservationsView
            observations={observations}
            onResolveObservation={handleResolveObservation}
          />
        )}

        {currentTab === 'dashboard' && (
          <MISDashboardView
            employees={employees}
            payrollRecords={payrollRecords}
            attendances={attendances}
            challans={challans}
            observations={observations}
            onNavigateToTab={setCurrentTab}
          />
        )}

        {currentTab === 'audit-logs' && (
          <AuditLogView logs={auditLogs} />
        )}

        {currentTab === 'admin-users' && (
          <AdminUserManagementView
            token={authSession.token}
            currentUser={authSession.user}
            onNotify={showToast}
          />
        )}
      </main>

      {/* Global Modals for Three Data Input Options */}
        {/* Quiet Corporate Footer */}
        <footer className="border-t border-slate-200 bg-white py-4 text-xs text-slate-500">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
            <div>
              © {new Date().getFullYear()} BCL Secure Premises Pvt. Ltd. · Enterprise HRMS & Statutory Compliance Platform
            </div>
            <div className="flex items-center gap-4 text-[11px]">
              <button onClick={() => setCurrentTab('data-sources')} className="hover:text-slate-800">Data Sources</button>
              <span>·</span>
              <button onClick={() => setCurrentTab('statutory-registers')} className="hover:text-slate-800">Statutory Registers</button>
              <span>·</span>
              <button onClick={() => setCurrentTab('audit-logs')} className="hover:text-slate-800">Security Audit</button>
            </div>
          </div>
        </footer>

        {/* Android Virtual Gesture Home Indicator */}
        {deviceSimulator === 'android' && (
          <div className="bg-slate-900 py-2.5 flex justify-center border-t border-slate-800">
            <div className="w-28 h-1 bg-slate-500/70 rounded-full"></div>
          </div>
        )}
      </div>

      {/* Global Modals */}
      <UploadModal
        isOpen={isUploadWizardOpen}
        onClose={() => setIsUploadWizardOpen(false)}
        employees={employees}
        onCommitImport={handleCommitImport}
        onProcessOcrToPayroll={handleProcessOcrToPayroll}
      />

      <ERPConnectorModal
        isOpen={isERPModalOpen}
        onClose={() => setIsERPModalOpen(false)}
        config={erpConfig}
        onSaveConfig={(updated) => {
          setErpConfig(updated);
          showToast('ERP connector settings saved.', 'success');
        }}
      />

      <CloudServerModal
        isOpen={isServerModalOpen}
        onClose={() => setIsServerModalOpen(false)}
        config={onlineServerConfig}
        onSaveConfig={(updated) => {
          setOnlineServerConfig(updated);
          showToast('Cloud database connector settings saved.', 'success');
        }}
      />

      {/* Cross-Platform Windows & Android Install Hub */}
      <PWAInstallModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
        activeSimulator={deviceSimulator}
        onToggleDeviceSimulator={(mode) => setDeviceSimulator(mode)}
      />
    </div>
  );
}
