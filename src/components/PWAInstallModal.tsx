import React, { useState } from 'react';
import {
  Smartphone,
  Laptop,
  Download,
  CheckCircle2,
  Share2,
  ExternalLink,
  ShieldCheck,
  Zap,
  WifiOff,
  ChevronRight,
  X,
  Layers,
  Copy,
  Check,
  Eye,
  Maximize2,
  Code,
  Terminal,
  FolderArchive,
  GitBranch
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  onToggleDeviceSimulator?: (device: 'windows' | 'android' | 'none') => void;
  activeSimulator?: 'windows' | 'android' | 'none';
}

export const PWAInstallModal: React.FC<PWAInstallModalProps> = ({
  isOpen,
  onClose,
  onToggleDeviceSimulator,
  activeSimulator = 'none',
}) => {
  const { isInstallable, isInstalled, platform, installApp, hasNativePrompt } = usePWAInstall();
  const [activeTab, setActiveTab] = useState<'windows' | 'android' | 'guide' | 'code'>('windows');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedZipLink, setCopiedZipLink] = useState(false);
  const [installStatus, setInstallStatus] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleInstallClick = async () => {
    setInstallStatus('Prompting system installer...');
    const result = await installApp();
    if (result === 'accepted') {
      setInstallStatus('Installed successfully! You can now launch BCL HRMS from your app menu.');
    } else if (result === 'dismissed') {
      setInstallStatus('Installation was dismissed.');
    } else {
      setInstallStatus('Please use your browser menu (Install / Add to Home screen) to finish setup.');
    }
  };

  const copyAppUrl = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.origin);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const copyZipDownloadLink = () => {
    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}/bcl-hrms-source-code.zip`;
      navigator.clipboard.writeText(url);
      setCopiedZipLink(true);
      setTimeout(() => setCopiedZipLink(false), 2500);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/90 sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-indigo-600 flex items-center justify-center text-white shadow-lg">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                BCL HR & Compliance 360°
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-semibold border border-emerald-500/30">
                  Android & Windows
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Install as a native standalone application for Windows Desktop and Android Mobile
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-slate-800 bg-slate-950/50 px-6 pt-3 gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('windows')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-colors border-b-2 whitespace-nowrap ${
              activeTab === 'windows'
                ? 'border-indigo-500 text-indigo-400 bg-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Laptop className="w-4 h-4" />
            Windows Desktop App
          </button>
          <button
            onClick={() => setActiveTab('android')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-colors border-b-2 whitespace-nowrap ${
              activeTab === 'android'
                ? 'border-emerald-500 text-emerald-400 bg-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            Android Mobile App
          </button>
          <button
            onClick={() => setActiveTab('guide')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-colors border-b-2 whitespace-nowrap ${
              activeTab === 'guide'
                ? 'border-amber-500 text-amber-400 bg-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Eye className="w-4 h-4" />
            Live Device Preview Mode
          </button>
          <button
            onClick={() => setActiveTab('code')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-colors border-b-2 whitespace-nowrap ${
              activeTab === 'code'
                ? 'border-indigo-500 text-indigo-400 bg-slate-900'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <FolderArchive className="w-4 h-4 text-indigo-400" />
            Share Code &amp; ZIP
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-slate-300 text-sm">
          {/* Status banner */}
          {isInstalled && (
            <div className="flex items-center gap-3 p-3 bg-emerald-950/60 border border-emerald-700/40 rounded-xl text-emerald-300 text-xs">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <div>
                <p className="font-semibold">Application is running in standalone mode!</p>
                <p className="text-slate-400">
                  You are viewing BCL HRMS with full offline service worker caching and native window controls.
                </p>
              </div>
            </div>
          )}

          {/* TAB 1: WINDOWS DESKTOP */}
          {activeTab === 'windows' && (
            <div className="space-y-5">
              <div className="bg-gradient-to-r from-indigo-950/40 via-slate-900 to-indigo-950/20 border border-indigo-900/40 rounded-xl p-5 flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Laptop className="w-5 h-5 text-indigo-400" />
                    <h3 className="text-base font-bold text-white">Windows 10 / 11 Desktop Application</h3>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed max-w-lg">
                    Runs in an independent borderless window, pins to the Windows Taskbar and Start Menu, supports multiple monitors, and operates smoothly with Excel/PDF audits.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
                  {hasNativePrompt ? (
                    <button
                      onClick={handleInstallClick}
                      className="flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-indigo-600/30 transition-all cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      Install on Windows Now
                    </button>
                  ) : (
                    <button
                      onClick={handleInstallClick}
                      className="flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-indigo-600/30 transition-all cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      Trigger Windows Install
                    </button>
                  )}
                </div>
              </div>

              {installStatus && (
                <div className="p-3 bg-slate-800/80 rounded-lg text-xs text-indigo-300 border border-indigo-500/30">
                  {installStatus}
                </div>
              )}

              {/* Step-by-Step for Windows */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  How to Install on Windows (Microsoft Edge or Google Chrome)
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="p-3.5 bg-slate-800/50 border border-slate-800 rounded-xl space-y-1.5">
                    <span className="w-6 h-6 rounded-full bg-indigo-500/20 text-indigo-400 text-xs font-bold flex items-center justify-center">
                      1
                    </span>
                    <p className="font-semibold text-white text-xs">Look at Browser Address Bar</p>
                    <p className="text-xs text-slate-400">
                      In Chrome or Edge, click the <strong className="text-slate-200">"Install BCL HRMS" icon</strong> (monitor with down arrow) on the right side of the address bar.
                    </p>
                  </div>

                  <div className="p-3.5 bg-slate-800/50 border border-slate-800 rounded-xl space-y-1.5">
                    <span className="w-6 h-6 rounded-full bg-indigo-500/20 text-indigo-400 text-xs font-bold flex items-center justify-center">
                      2
                    </span>
                    <p className="font-semibold text-white text-xs">Confirm "Install"</p>
                    <p className="text-xs text-slate-400">
                      Click <strong className="text-slate-200">"Install"</strong> in the popup dialog. Windows creates a desktop shortcut and registers the app in the Start Menu.
                    </p>
                  </div>

                  <div className="p-3.5 bg-slate-800/50 border border-slate-800 rounded-xl space-y-1.5">
                    <span className="w-6 h-6 rounded-full bg-indigo-500/20 text-indigo-400 text-xs font-bold flex items-center justify-center">
                      3
                    </span>
                    <p className="font-semibold text-white text-xs">Pin to Taskbar</p>
                    <p className="text-xs text-slate-400">
                      Check <strong className="text-slate-200">"Pin to taskbar"</strong> and <strong className="text-slate-200">"Pin to Start"</strong> for instant 1-click access anytime without opening a browser tab.
                    </p>
                  </div>
                </div>
              </div>

              {/* Windows Capabilities */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="flex items-start gap-3 p-3 bg-slate-800/30 rounded-xl border border-slate-800">
                  <Zap className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-white">Full Keyboard & Large Display Support</p>
                    <p className="text-xs text-slate-400">
                      Audit thousands of payroll rows, multi-sheet Excel reconciliations, and state forms on high-res monitors.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 bg-slate-800/30 rounded-xl border border-slate-800">
                  <WifiOff className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-white">Offline Service Worker Architecture</p>
                    <p className="text-xs text-slate-400">
                      Static assets, statutory forms, and data engines are cached locally for resilient execution even when intranet/internet drops.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ANDROID MOBILE */}
          {activeTab === 'android' && (
            <div className="space-y-5">
              <div className="bg-gradient-to-r from-emerald-950/40 via-slate-900 to-emerald-950/20 border border-emerald-900/40 rounded-xl p-5 flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Smartphone className="w-5 h-5 text-emerald-400" />
                    <h3 className="text-base font-bold text-white">Android Mobile Application (WebAPK)</h3>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed max-w-lg">
                    Installs as a native mobile app with home screen icon, splash screen, touch-first responsive layout, and mobile camera access for attendance muster roll scanning.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
                  <button
                    onClick={handleInstallClick}
                    className="flex items-center justify-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs shadow-lg shadow-emerald-600/30 transition-all cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Install on Android
                  </button>
                </div>
              </div>

              {/* Android Steps */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  How to Install on Android Phone or Tablet
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="p-3.5 bg-slate-800/50 border border-slate-800 rounded-xl space-y-1.5">
                    <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold flex items-center justify-center">
                      1
                    </span>
                    <p className="font-semibold text-white text-xs">Open in Chrome or Edge</p>
                    <p className="text-xs text-slate-400">
                      Open this URL in Google Chrome, Microsoft Edge, or Samsung Internet on your Android device.
                    </p>
                  </div>

                  <div className="p-3.5 bg-slate-800/50 border border-slate-800 rounded-xl space-y-1.5">
                    <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold flex items-center justify-center">
                      2
                    </span>
                    <p className="font-semibold text-white text-xs">Tap "Install" or Menu</p>
                    <p className="text-xs text-slate-400">
                      A prompt <strong className="text-slate-200">"Add BCL HRMS to Home screen"</strong> will show automatically. If not, tap the <strong className="text-slate-200">3 vertical dots (&vellip;)</strong> in the top-right corner.
                    </p>
                  </div>

                  <div className="p-3.5 bg-slate-800/50 border border-slate-800 rounded-xl space-y-1.5">
                    <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-bold flex items-center justify-center">
                      3
                    </span>
                    <p className="font-semibold text-white text-xs">Select "Install App"</p>
                    <p className="text-xs text-slate-400">
                      Tap <strong className="text-slate-200">"Install app"</strong> or <strong className="text-slate-200">"Add to Home screen"</strong>. Android will build a native WebAPK in your app drawer.
                    </p>
                  </div>
                </div>
              </div>

              {/* Share URL & QR Code to phone */}
              <div className="p-4 bg-slate-800/60 rounded-xl border border-emerald-900/40 space-y-4">
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <div className="p-2 bg-white rounded-xl shrink-0 shadow-md flex items-center justify-center">
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=140x140&margin=4&data=${encodeURIComponent(
                        typeof window !== 'undefined' ? window.location.origin : 'https://ais-pre-2cbb3twdhr4angjo6w3qyz-810176399865.asia-northeast1.run.app'
                      )}`}
                      alt="Scan to open on Android"
                      className="w-28 h-28 object-contain"
                    />
                  </div>
                  <div className="space-y-2 flex-1 text-center sm:text-left">
                    <div>
                      <p className="text-xs font-bold text-white flex items-center justify-center sm:justify-start gap-1.5">
                        <Share2 className="w-4 h-4 text-emerald-400" />
                        Scan with your Android Camera to Install
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        Point your mobile camera at this QR code to instantly open and install the app on your Android device.
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <div className="flex-1 bg-slate-900/80 border border-slate-700/60 rounded-lg px-3 py-2 text-xs font-mono text-emerald-300 truncate select-all">
                        {typeof window !== 'undefined' ? window.location.origin : 'https://ais-pre-2cbb3twdhr4angjo6w3qyz-810176399865.asia-northeast1.run.app'}
                      </div>
                      <button
                        onClick={copyAppUrl}
                        className="flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold transition-colors shrink-0 cursor-pointer shadow-sm"
                      >
                        {copiedLink ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-white" />
                            Copied!
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Copy Link
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Mobile Features */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="flex items-start gap-3 p-3 bg-slate-800/30 rounded-xl border border-slate-800">
                  <Smartphone className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-white">Camera Muster Roll Capture</p>
                    <p className="text-xs text-slate-400">
                      Site field officers can snap physical register sheets directly via mobile camera into the AI OCR digitizer.
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 bg-slate-800/30 rounded-xl border border-slate-800">
                  <Layers className="w-4 h-4 text-indigo-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-white">Mobile Touch Navigation</p>
                    <p className="text-xs text-slate-400">
                      Bottom quick actions, touch-scrollable audit findings, and responsive collapsible panels designed for one-handed operation.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: LIVE DEVICE PREVIEW MODE */}
          {activeTab === 'guide' && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-800/40 rounded-xl border border-slate-800 space-y-2">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Eye className="w-4 h-4 text-amber-400" />
                  Test Android & Windows UI Directly in Browser
                </h3>
                <p className="text-xs text-slate-400">
                  You can preview how BCL HRMS adapts its layout, attendance scanner, and audit views on an Android smartphone screen vs full Windows desktop display right now.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Android Phone Simulation */}
                <div
                  onClick={() => {
                    onToggleDeviceSimulator?.(activeSimulator === 'android' ? 'none' : 'android');
                    onClose();
                  }}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${
                    activeSimulator === 'android'
                      ? 'bg-emerald-950/40 border-emerald-500 shadow-lg shadow-emerald-950/50'
                      : 'bg-slate-800/50 border-slate-700/60 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-10 h-10 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                      <Smartphone className="w-5 h-5" />
                    </div>
                    {activeSimulator === 'android' && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold">
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <h4 className="text-sm font-bold text-white">Android Mobile Simulation</h4>
                  <p className="text-xs text-slate-400 mt-1">
                    Sizes the viewport to 390 &times; 844 px inside an Android frame with bottom navigation, touch targets, and mobile OCR view.
                  </p>
                  <button className="mt-4 w-full py-2 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 font-semibold text-xs rounded-lg border border-emerald-500/30">
                    {activeSimulator === 'android' ? 'Exit Mobile Simulation' : 'Launch Android View (390px)'}
                  </button>
                </div>

                {/* Windows Desktop View */}
                <div
                  onClick={() => {
                    onToggleDeviceSimulator?.('none');
                    onClose();
                  }}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${
                    activeSimulator === 'none'
                      ? 'bg-indigo-950/40 border-indigo-500 shadow-lg shadow-indigo-950/50'
                      : 'bg-slate-800/50 border-slate-700/60 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-10 h-10 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
                      <Laptop className="w-5 h-5" />
                    </div>
                    {activeSimulator === 'none' && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-bold">
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <h4 className="text-sm font-bold text-white">Standard Windows Desktop View</h4>
                  <p className="text-xs text-slate-400 mt-1">
                    Full widescreen layout optimized for high-volume payroll audits, state compliance registers, and multi-file processing.
                  </p>
                  <button className="mt-4 w-full py-2 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 font-semibold text-xs rounded-lg border border-indigo-500/30">
                    {activeSimulator === 'none' ? 'Currently Active' : 'Switch to Windows Full View'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: DEVELOPER SOURCE CODE & ZIP */}
          {activeTab === 'code' && (
            <div className="space-y-5 animate-in fade-in duration-150">
              {/* Main Download Card */}
              <div className="bg-gradient-to-r from-indigo-950/50 via-slate-900 to-indigo-950/30 border border-indigo-500/40 rounded-xl p-5 flex flex-col md:flex-row items-center justify-between gap-4 shadow-lg">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <FolderArchive className="w-5 h-5 text-indigo-400" />
                    <h3 className="text-base font-bold text-white">Complete Source Code Archive (.ZIP)</h3>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-xs font-semibold border border-emerald-500/30">
                      273 KB &bull; Clean Build
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed max-w-xl">
                    Contains all TypeScript, React 19 components, payroll calculation engines, OCR scanners, state statutory register rules, Vite configs, server.js, and developer documentation. Excludes <code className="bg-slate-800 px-1 py-0.5 rounded text-amber-300">node_modules</code> and build caches for fast download.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto shrink-0">
                  <a
                    href="/bcl-hrms-source-code.zip"
                    download="bcl-hrms-source-code.zip"
                    className="flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg transition-all cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-4 h-4" />
                    Download ZIP Now
                  </a>
                  <button
                    onClick={copyZipDownloadLink}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl border border-slate-700 text-xs transition-colors cursor-pointer whitespace-nowrap"
                    title="Copy direct download link to share with developer team"
                  >
                    {copiedZipLink ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedZipLink ? 'Link Copied!' : 'Copy Direct Link'}</span>
                  </button>
                </div>
              </div>

              {/* Sharing Methods */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Method 1: Send ZIP or Link */}
                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-white font-semibold text-xs">
                    <Share2 className="w-4 h-4 text-emerald-400" />
                    <span>Option 1: Direct File / Link Sharing</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    Send the downloaded <code className="text-emerald-300">bcl-hrms-source-code.zip</code> or share the direct link via email, WhatsApp, or Google Drive with your software team:
                  </p>
                  <div className="flex items-center gap-2 p-2 bg-slate-900 border border-slate-800 rounded-lg text-xs font-mono text-slate-300">
                    <span className="truncate flex-1">/bcl-hrms-source-code.zip</span>
                    <button
                      onClick={copyZipDownloadLink}
                      className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded text-[11px] font-sans font-medium"
                    >
                      {copiedZipLink ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>

                {/* Method 2: AI Studio GitHub Sync */}
                <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-white font-semibold text-xs">
                    <GitBranch className="w-4 h-4 text-sky-400" />
                    <span>Option 2: Export to GitHub Repository</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    In the Google AI Studio top-right toolbar, click the menu button and select <strong>&quot;Export to GitHub&quot;</strong>. This automatically commits the entire project into a new or existing GitHub repository for your dev team.
                  </p>
                  <div className="text-[11px] text-sky-400 font-medium">
                    &bull; Enables team pull requests, branching &amp; CI/CD pipelines
                  </div>
                </div>
              </div>

              {/* Developer Setup Instructions */}
              <div className="bg-slate-950/80 border border-slate-800/80 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2 text-white font-semibold text-xs">
                  <Terminal className="w-4 h-4 text-amber-400" />
                  <span>Developer Local Machine Instructions</span>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-lg p-3 font-mono text-xs text-slate-300 space-y-1.5 overflow-x-auto">
                  <div className="text-slate-500"># 1. Unzip the downloaded file and enter the folder</div>
                  <div className="text-emerald-400">unzip bcl-hrms-source-code.zip -d bcl-hrms && cd bcl-hrms</div>
                  <div className="text-slate-500 mt-2"># 2. Install all dependencies (Node 18+ or 20+)</div>
                  <div className="text-emerald-400">npm install</div>
                  <div className="text-slate-500 mt-2"># 3. Start local development server</div>
                  <div className="text-emerald-400">npm run dev</div>
                  <div className="text-slate-500 mt-2"># 4. Production build & run standalone server</div>
                  <div className="text-emerald-400">npm run build &amp;&amp; npm start</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Platform detected: <strong className="text-slate-200 capitalize">{platform}</strong></span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-xs rounded-lg transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
