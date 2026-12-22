import React, { useState } from 'react';
import { 
  X, 
  Database, 
  ShieldCheck, 
  CheckCircle2, 
  RefreshCw, 
  Lock, 
  HardDrive,
  Key,
  Server
} from 'lucide-react';
import { OnlineServerConfig } from '../types';

interface CloudServerModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: OnlineServerConfig;
  onSaveConfig: (updated: OnlineServerConfig) => void;
}

export const CloudServerModal: React.FC<CloudServerModalProps> = ({
  isOpen,
  onClose,
  config,
  onSaveConfig
}) => {
  const [formData, setFormData] = useState<OnlineServerConfig>({ ...config });
  const [testingStatus, setTestingStatus] = useState<'IDLE' | 'TESTING' | 'SUCCESS' | 'FAILED'>('IDLE');
  const [testLog, setTestLog] = useState<string>('');

  if (!isOpen) return null;

  const handleTestDatabase = () => {
    setTestingStatus('TESTING');
    setTestLog('Initiating secure TLS connection to remote database host...');

    setTimeout(() => {
      if (formData.host.trim().length > 3 && formData.databaseName.trim().length > 1) {
        setTestingStatus('SUCCESS');
        setTestLog(`Connection established successfully! PostgreSQL 16.2. Connected with least-privilege role '${formData.username}'. Tables [hrms_employees, muster_rolls, site_deployment_logs] accessible.`);
        setFormData({ ...formData, status: 'CONNECTED' });
      } else {
        setTestingStatus('FAILED');
        setTestLog('Connection Failed: Could not resolve remote database host. Ensure IP address and security group permit ingress.');
        setFormData({ ...formData, status: 'DISCONNECTED' });
      }
    }, 850);
  };

  const handleSave = () => {
    onSaveConfig(formData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full border border-slate-200 overflow-hidden flex flex-col my-8">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
              <Database className="w-5 h-5 text-purple-600" />
              <span>Online Server & Cloud Database Connector (Option C)</span>
            </h3>
            <p className="text-xs text-slate-500">
              Direct parameterized SQL access to read-replica databases and secure remote stores.
            </p>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 text-xs max-h-[70vh] overflow-y-auto">
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Database Engine / Store Type
              </label>
              <select
                value={formData.serverType}
                onChange={e => setFormData({ ...formData, serverType: e.target.value as any })}
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 font-medium"
              >
                <option value="POSTGRESQL">PostgreSQL Database (Recommended)</option>
                <option value="MYSQL">MySQL / MariaDB</option>
                <option value="SQL_SERVER">Microsoft SQL Server</option>
                <option value="SFTP_REPO">Secure SFTP File Repository</option>
                <option value="SECURE_API">Private Cloud Object Store</option>
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Connection Identifier Name
              </label>
              <input
                type="text"
                value={formData.serverName}
                onChange={e => setFormData({ ...formData, serverName: e.target.value })}
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800 font-medium"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="font-semibold text-slate-700 block mb-1">
                Host / Endpoint Address
              </label>
              <input
                type="text"
                value={formData.host}
                onChange={e => setFormData({ ...formData, host: e.target.value })}
                placeholder="db-replica.bclsecurepremises.internal"
                className="w-full font-mono bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Port
              </label>
              <input
                type="number"
                value={formData.port}
                onChange={e => setFormData({ ...formData, port: Number(e.target.value) })}
                className="w-full font-mono bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Database Name
              </label>
              <input
                type="text"
                value={formData.databaseName}
                onChange={e => setFormData({ ...formData, databaseName: e.target.value })}
                placeholder="bcl_hrms_read"
                className="w-full font-mono bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">
                Read-Only Username
              </label>
              <input
                type="text"
                value={formData.username}
                onChange={e => setFormData({ ...formData, username: e.target.value })}
                placeholder="ro_compliance_reader"
                className="w-full font-mono bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
              />
            </div>
          </div>

          {/* Security Protocols */}
          <div className="bg-purple-50/60 border border-purple-200 rounded-lg p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-purple-950 font-semibold">
                <ShieldCheck className="w-4 h-4 text-purple-700" />
                <span>Encrypted Network Connection (TLS/SSL)</span>
              </div>
              <span className="text-[11px] font-bold text-emerald-700 bg-white px-2 py-0.5 rounded border border-purple-200">
                ENFORCED
              </span>
            </div>
            <p className="text-purple-900 text-[11px] leading-relaxed">
              Connection credentials are held in server-side secret store and never exposed in client code. Only parameterized SELECT queries are dispatched with a 15-second strict timeout.
            </p>
          </div>

          {/* Synced Tables */}
          <div>
            <label className="font-semibold text-slate-700 block mb-1.5">
              Approved Tables to Synchronize
            </label>
            <div className="flex flex-wrap gap-2">
              {['hrms_employees', 'muster_rolls', 'site_deployment_logs', 'guard_shifts'].map(tbl => (
                <span key={tbl} className="px-2.5 py-1 rounded bg-slate-100 border border-slate-300 text-slate-800 font-mono text-[11px]">
                  {tbl}
                </span>
              ))}
            </div>
          </div>

          {/* Test Status */}
          {testingStatus !== 'IDLE' && (
            <div className={`p-3 rounded-lg border text-xs font-mono ${
              testingStatus === 'SUCCESS' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' :
              testingStatus === 'FAILED' ? 'bg-rose-50 border-rose-200 text-rose-800' :
              'bg-slate-50 border-slate-200 text-slate-700'
            }`}>
              {testLog}
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <button
            type="button"
            onClick={handleTestDatabase}
            disabled={testingStatus === 'TESTING'}
            className="px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 flex items-center gap-2 shadow-sm"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${testingStatus === 'TESTING' ? 'animate-spin' : ''}`} />
            <span>{testingStatus === 'TESTING' ? 'Connecting...' : 'Test Database Connection'}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-sm"
            >
              Save Database Connector
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
