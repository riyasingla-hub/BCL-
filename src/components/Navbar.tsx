import React, { useState, useEffect, useRef } from 'react';
import {
  Database,
  Users,
  CalendarDays,
  FileSpreadsheet,
  ShieldCheck,
  BarChart3,
  FileText,
  Receipt,
  Layers,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Scan,
  Download,
  Smartphone,
  Laptop,
  FolderArchive,
  ChevronDown,
  ChevronUp,
  LayoutGrid,
  ClipboardList,
  Check,
  RefreshCw,
  Shield,
  LogOut,
} from 'lucide-react';
import { AppUser, ROLE_LABELS } from '../types/auth';

export type NavTab =
  | 'data-sources'
  | 'employees'
  | 'attendance'
  | 'attendance-ocr'
  | 'payroll'
  | 'payroll-audit'
  | 'statutory-registers'
  | 'reconciliation'
  | 'challans'
  | 'client-rates'
  | 'observations'
  | 'dashboard'
  | 'audit-logs'
  | 'admin-users';

type RibbonGroupId =
  | 'data-workforce'
  | 'attendance'
  | 'payroll-audit'
  | 'statutory'
  | 'governance';

interface RibbonItem {
  id: NavTab;
  label: string;
  shortLabel: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  accentText: string;
  accentBg: string;
}

interface RibbonGroup {
  id: RibbonGroupId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  items: RibbonItem[];
}

interface NavbarProps {
  currentTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  openIssuesCount: number;
  payrollStatus: string;
  onOpenInstallModal?: () => void;
  activeSimulator?: 'windows' | 'android' | 'none';
  onToggleDeviceSimulator?: (device: 'windows' | 'android' | 'none') => void;
  currentUser?: AppUser | null;
  onLogout?: () => void;
  pendingAttendancePrCount?: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  onTabChange,
  openIssuesCount,
  payrollStatus,
  onOpenInstallModal,
  activeSimulator = 'none',
  onToggleDeviceSimulator,
  currentUser = null,
  onLogout,
  pendingAttendancePrCount = 0,
}) => {
  const isAndroidSim = activeSimulator === 'android';

  const ribbonGroups: RibbonGroup[] = [
    {
      id: 'data-workforce',
      label: 'Data & Workforce',
      shortLabel: 'Data & Staff',
      icon: Database,
      items: [
        {
          id: 'data-sources',
          label: 'Data Source Center',
          shortLabel: 'Data Sources',
          subtitle: 'Excel, ERP & Cloud DB',
          icon: Database,
          accentText: 'text-indigo-600',
          accentBg: 'bg-indigo-600',
        },
        {
          id: 'employees',
          label: 'Employee Master',
          shortLabel: 'Employees',
          subtitle: 'Profiles, UAN & ESIC',
          icon: Users,
          accentText: 'text-sky-600',
          accentBg: 'bg-sky-600',
        },
      ],
    },
    {
      id: 'attendance',
      label: 'Attendance & Muster',
      shortLabel: 'Attendance',
      icon: CalendarDays,
      items: [
        {
          id: 'attendance',
          label:
            pendingAttendancePrCount > 0
              ? `Muster & PR Inbox (${pendingAttendancePrCount})`
              : 'Muster Roll & PR',
          shortLabel:
            pendingAttendancePrCount > 0
              ? `Muster (${pendingAttendancePrCount})`
              : 'Muster Roll',
          subtitle:
            pendingAttendancePrCount > 0
              ? `${pendingAttendancePrCount} register waiting verification`
              : 'Daily duty & PR verify',
          icon: CalendarDays,
          accentText: 'text-emerald-600',
          accentBg: 'bg-emerald-600',
        },
        {
          id: 'attendance-ocr',
          label: 'Attendance OCR',
          shortLabel: 'OCR Scan',
          subtitle: 'PDF & photo to Excel',
          icon: Scan,
          accentText: 'text-teal-600',
          accentBg: 'bg-teal-600',
        },
      ],
    },
    {
      id: 'payroll-audit',
      label: 'Payroll & Audit',
      shortLabel: 'Payroll',
      icon: FileSpreadsheet,
      items: [
        {
          id: 'payroll',
          label: 'Payroll Processing',
          shortLabel: 'Payroll',
          subtitle: 'Wages, slips & register',
          icon: FileSpreadsheet,
          accentText: 'text-amber-600',
          accentBg: 'bg-amber-600',
        },
        {
          id: 'payroll-audit',
          label: 'Audit Intelligence',
          shortLabel: 'AI Audit',
          subtitle: 'Automated risk checks',
          icon: ShieldAlert,
          accentText: 'text-rose-600',
          accentBg: 'bg-rose-600',
        },
      ],
    },
    {
      id: 'statutory',
      label: 'Statutory & Registers',
      shortLabel: 'Statutory',
      icon: ShieldCheck,
      items: [
        {
          id: 'reconciliation',
          label: 'Statutory & ECR',
          shortLabel: 'Statutory/ECR',
          subtitle: 'PF, ESIC & wage code',
          icon: ShieldCheck,
          accentText: 'text-teal-600',
          accentBg: 'bg-teal-600',
        },
        {
          id: 'statutory-registers',
          label: 'CLRA & Statutory Registers',
          shortLabel: 'CLRA Registers',
          subtitle: 'State-wise prescribed forms',
          icon: FileText,
          accentText: 'text-purple-600',
          accentBg: 'bg-purple-600',
        },
        {
          id: 'challans',
          label: 'Challan Manager',
          shortLabel: 'Challans',
          subtitle: 'Remittance & CRN logs',
          icon: Receipt,
          accentText: 'text-rose-600',
          accentBg: 'bg-rose-600',
        },
      ],
    },
    {
      id: 'governance',
      label: 'MIS & Governance',
      shortLabel: 'MIS & Audit',
      icon: BarChart3,
      items: [
        {
          id: 'client-rates',
          label: 'Client Rates',
          shortLabel: 'Client Rates',
          subtitle: 'Billing vs payroll cost',
          icon: Layers,
          accentText: 'text-cyan-600',
          accentBg: 'bg-cyan-600',
        },
        {
          id: 'dashboard',
          label: 'MIS Dashboard',
          shortLabel: 'MIS',
          subtitle: 'Executive analytics',
          icon: BarChart3,
          accentText: 'text-blue-600',
          accentBg: 'bg-blue-600',
        },
        {
          id: 'observations',
          label: 'Compliance Issues',
          shortLabel: `Issues (${openIssuesCount})`,
          subtitle:
            openIssuesCount > 0
              ? `${openIssuesCount} open action${openIssuesCount === 1 ? '' : 's'}`
              : 'All issues resolved',
          icon: AlertTriangle,
          accentText: 'text-amber-600',
          accentBg: 'bg-amber-600',
        },
        {
          id: 'audit-logs',
          label: 'Audit Logs',
          shortLabel: 'Audit Logs',
          subtitle: 'Activity & security trail',
          icon: ClipboardList,
          accentText: 'text-slate-700',
          accentBg: 'bg-slate-800',
        },
        {
          id: 'admin-users',
          label: 'Admin & Users',
          shortLabel: 'Admin Users',
          subtitle: 'Create logins & roles',
          icon: Shield,
          accentText: 'text-indigo-600',
          accentBg: 'bg-indigo-600',
        },
      ],
    },
  ];

  const allowedSet =
    currentUser && currentUser.role !== 'MASTER_ADMIN'
      ? new Set<NavTab>(currentUser.allowedModules)
      : null;

  const visibleRibbonGroups = ribbonGroups
    .map((group) => ({
      ...group,
      items: allowedSet
        ? group.items.filter((item) => allowedSet.has(item.id))
        : group.items,
    }))
    .filter((group) => group.items.length > 0);

  const visibleModuleCount = visibleRibbonGroups.reduce(
    (acc, g) => acc + g.items.length,
    0
  );

  const findGroupForTab = (tab: NavTab): RibbonGroupId => {
    const match = visibleRibbonGroups.find((group) =>
      group.items.some((item) => item.id === tab)
    );
    return match ? match.id : visibleRibbonGroups[0]?.id || 'data-workforce';
  };

  const [selectedGroup, setSelectedGroup] = useState<RibbonGroupId>(() =>
    findGroupForTab(currentTab)
  );
  const [isRibbonExpanded, setIsRibbonExpanded] = useState(true);
  const [isAllModulesOpen, setIsAllModulesOpen] = useState(false);
  const allModulesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelectedGroup(findGroupForTab(currentTab));
  }, [currentTab]);

  useEffect(() => {
    if (!isAllModulesOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        allModulesRef.current &&
        !allModulesRef.current.contains(event.target as Node)
      ) {
        setIsAllModulesOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsAllModulesOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isAllModulesOpen]);

  const activeGroupObj =
    visibleRibbonGroups.find((g) => g.id === selectedGroup) ||
    visibleRibbonGroups[0] ||
    ribbonGroups[0];

  const activeItemObj =
    visibleRibbonGroups
      .flatMap((g) => g.items)
      .find((item) => item.id === currentTab) || activeGroupObj.items[0];

  const handleSelectRibbonGroup = (group: RibbonGroup) => {
    setSelectedGroup(group.id);
    setIsRibbonExpanded(true);
    setIsAllModulesOpen(false);
    const groupContainsCurrent = group.items.some((i) => i.id === currentTab);
    if (!groupContainsCurrent && group.items.length > 0) {
      onTabChange(group.items[0].id);
    }
  };

  const handleSelectModule = (tab: NavTab) => {
    onTabChange(tab);
    setIsAllModulesOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 no-print">
      {/* ===================================================================== */}
      {/* WINDOW / DESKTOP MODE: TITLE BAR + SELECTION-STYLE TWO-TIER RIBBON    */}
      {/* ===================================================================== */}
      {!isAndroidSim && (
        <div className="hidden md:block">
          {/* Tier 0: Slim Application Title & Utility Bar */}
          <div className="bg-slate-900 text-white border-b border-slate-800">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-12 flex items-center justify-between gap-4">
              {/* Brand & Active Period Context */}
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => onTabChange('data-sources')}
                  className="flex items-center gap-2.5 text-left cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 rounded-md"
                >
                  <div className="w-7 h-7 rounded-md bg-indigo-600 flex items-center justify-center text-white font-bold text-xs tracking-wider shadow-xs">
                    BCL
                  </div>
                  <span className="font-bold tracking-tight text-white text-sm whitespace-nowrap">
                    BCL HR &amp; Compliance 360°
                  </span>
                </button>

                <span className="text-slate-700 select-none hidden lg:inline">|</span>

                <div className="hidden lg:flex items-center gap-2 text-xs text-slate-300 whitespace-nowrap">
                  <span className="font-medium text-slate-200">May 2026</span>
                  <span className="text-slate-600">&bull;</span>
                  <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{payrollStatus}</span>
                  </span>
                </div>
              </div>

              {/* Window Controls & Global Utilities */}
              <div className="flex items-center gap-2 shrink-0">
                {/* Device Preview Switcher */}
                <div
                  className="flex items-center bg-slate-800 rounded-md border border-slate-700/80 p-0.5 text-xs"
                  role="group"
                  aria-label="Viewport Mode"
                >
                  <button
                    type="button"
                    onClick={() => onToggleDeviceSimulator?.('none')}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-indigo-600 text-white font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                    title="Full Windows Desktop View"
                  >
                    <Laptop className="w-3.5 h-3.5" />
                    <span>Windows</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleDeviceSimulator?.('android')}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded text-slate-300 hover:text-white transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                    title="Simulate Android Mobile View (390px)"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Android</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onOpenInstallModal}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 bg-emerald-950/70 hover:bg-emerald-900/80 border border-emerald-700/50 rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                  title="Install native Windows or Android application"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Install App</span>
                </button>

                <a
                  href="/bcl-hrms-source-code.zip"
                  download="bcl-hrms-source-code.zip"
                  className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                  title="Download Full Project Source Code (.ZIP)"
                >
                  <FolderArchive className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Code .ZIP</span>
                </a>

                {currentUser && (
                  <div className="hidden xl:flex items-center gap-2 pl-2 border-l border-slate-700 text-[11px] whitespace-nowrap shrink-0">
                    <div className="text-right leading-tight">
                      <div className="font-semibold text-white max-w-[140px] truncate">
                        {currentUser.name}
                      </div>
                      <div className="text-indigo-300 text-[10px]">
                        {ROLE_LABELS[currentUser.role]}
                      </div>
                    </div>
                  </div>
                )}

                {onLogout && (
                  <button
                    type="button"
                    onClick={onLogout}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-rose-200 bg-rose-950/60 hover:bg-rose-900/70 border border-rose-700/50 rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                    title="Sign out of current officer account"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Tier 1: Ribbon Category Selection Tabs */}
          <div className="bg-slate-900 border-b border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-1.5 flex items-end justify-between gap-4">
              {/* Category Selection Tabs */}
              <nav
                className="flex items-end gap-1 overflow-x-auto"
                role="tablist"
                aria-label="Workspace Ribbon Categories"
              >
                {visibleRibbonGroups.map((group) => {
                  const GroupIcon = group.icon;
                  const isSelectedGroup = selectedGroup === group.id;
                  const hasIssuesCounter =
                    group.id === 'governance' && openIssuesCount > 0;
                  const hasPrCounter =
                    group.id === 'attendance' && pendingAttendancePrCount > 0;

                  return (
                    <button
                      key={group.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelectedGroup}
                      onClick={() => handleSelectRibbonGroup(group)}
                      className={`group flex items-center gap-2 px-3.5 py-2 text-xs rounded-t-lg border-t-2 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
                        isSelectedGroup
                          ? 'bg-white text-slate-900 font-semibold border-indigo-600 shadow-xs'
                          : 'bg-slate-800/40 text-slate-300 hover:text-white hover:bg-slate-800 border-transparent font-medium'
                      }`}
                    >
                      <GroupIcon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isSelectedGroup ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-200'
                        }`}
                      />
                      <span>{group.label}</span>
                      {hasPrCounter && (
                        <span
                          className={`text-[11px] font-semibold tabular-nums ${
                            isSelectedGroup ? 'text-emerald-700' : 'text-emerald-400'
                          }`}
                        >
                          ({pendingAttendancePrCount})
                        </span>
                      )}
                      {hasIssuesCounter && (
                        <span
                          className={`text-[11px] font-semibold tabular-nums ${
                            isSelectedGroup ? 'text-amber-700' : 'text-amber-400'
                          }`}
                        >
                          ({openIssuesCount})
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

              {/* Right Ribbon Utilities: All Modules Quick Jump & Collapse Toggle */}
              <div className="flex items-center gap-1.5 pb-1.5 shrink-0">
                <div className="relative" ref={allModulesRef}>
                  <button
                    type="button"
                    onClick={() => setIsAllModulesOpen((prev) => !prev)}
                    aria-expanded={isAllModulesOpen}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                      isAllModulesOpen
                        ? 'bg-indigo-600 text-white border-indigo-500'
                        : 'bg-slate-800 text-slate-200 hover:bg-slate-700 border-slate-700'
                    }`}
                    title="Browse and select any module directly"
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>All Modules</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-150 ${
                        isAllModulesOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {/* Grouped Selection Popover for Direct Jump */}
                  {isAllModulesOpen && (
                    <div className="absolute right-0 mt-2 w-[680px] max-w-[90vw] bg-white text-slate-900 rounded-xl shadow-2xl border border-slate-200 p-4 z-50">
                      <div className="flex items-center justify-between pb-2.5 mb-3 border-b border-slate-200">
                        <div>
                          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                            Module Selector
                          </h3>
                          <p className="text-[11px] text-slate-500">
                            Currently selected:{' '}
                            <span className="font-semibold text-indigo-600">
                              {activeItemObj.label}
                            </span>
                          </p>
                        </div>
                        <span className="text-[11px] font-mono text-slate-500">
                          {visibleModuleCount} Modules
                        </span>
                      </div>

                      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                        {visibleRibbonGroups.map((group) => (
                          <div
                            key={group.id}
                            className="bg-slate-50 rounded-lg border border-slate-200/80 p-2.5 space-y-1.5"
                          >
                            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 px-1.5">
                              {group.label}
                            </div>
                            <div className="space-y-1">
                              {group.items.map((item) => {
                                const ItemIcon = item.icon;
                                const isActive = currentTab === item.id;
                                return (
                                  <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => handleSelectModule(item.id)}
                                    className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-md text-left text-xs transition-colors duration-150 cursor-pointer ${
                                      isActive
                                        ? 'bg-indigo-600 text-white font-semibold'
                                        : 'text-slate-700 hover:bg-white hover:text-slate-900'
                                    }`}
                                  >
                                    <span className="flex items-center gap-2 min-w-0">
                                      <ItemIcon
                                        className={`w-3.5 h-3.5 shrink-0 ${
                                          isActive ? 'text-white' : item.accentText
                                        }`}
                                      />
                                      <span className="truncate">{item.label}</span>
                                    </span>
                                    {isActive && (
                                      <Check className="w-3.5 h-3.5 shrink-0" />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setIsRibbonExpanded((prev) => !prev)}
                  className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors duration-150 cursor-pointer"
                  title={isRibbonExpanded ? 'Collapse ribbon options' : 'Expand ribbon options'}
                  aria-label={isRibbonExpanded ? 'Collapse ribbon options' : 'Expand ribbon options'}
                >
                  {isRibbonExpanded ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Tier 2: Selection-Style Ribbon Command Surface */}
          {isRibbonExpanded && (
            <div className="bg-white border-b border-slate-200 shadow-xs">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-4">
                <div
                  className="flex items-stretch gap-2.5 overflow-x-auto py-0.5"
                  role="radiogroup"
                  aria-label={`${activeGroupObj.label} modules`}
                >
                  {activeGroupObj.items.map((item) => {
                    const ItemIcon = item.icon;
                    const isSelected = currentTab === item.id;

                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => handleSelectModule(item.id)}
                        className={`group flex items-center gap-3 px-3.5 py-2 rounded-lg border text-left transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                          isSelected
                            ? 'bg-indigo-50/80 border-indigo-600 text-slate-900 ring-1 ring-indigo-600/15'
                            : 'bg-slate-50/60 hover:bg-slate-100/90 border-slate-200 hover:border-slate-300 text-slate-700'
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 transition-colors duration-150 ${
                            isSelected
                              ? `${item.accentBg} text-white shadow-xs`
                              : 'bg-white border border-slate-200'
                          }`}
                        >
                          <ItemIcon
                            className={`w-4 h-4 ${
                              isSelected ? 'text-white' : item.accentText
                            }`}
                          />
                        </div>

                        <div className="min-w-0 pr-1">
                          <div
                            className={`text-xs leading-tight ${
                              isSelected
                                ? 'font-bold text-indigo-950'
                                : 'font-semibold text-slate-800'
                            }`}
                          >
                            {item.label}
                          </div>
                          <div
                            className={`text-[11px] leading-tight mt-0.5 ${
                              isSelected ? 'text-indigo-700' : 'text-slate-500'
                            }`}
                          >
                            {item.subtitle}
                          </div>
                        </div>

                        {/* Selection Radio/Check Indicator */}
                        <div
                          className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ml-1 transition-colors duration-150 ${
                            isSelected
                              ? 'bg-indigo-600 text-white'
                              : 'border border-slate-300 bg-white group-hover:border-slate-400'
                          }`}
                        >
                          {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Right Context Readout in Ribbon Strip */}
                <div className="hidden xl:flex items-center gap-2 text-xs text-slate-500 pl-4 border-l border-slate-200 shrink-0 whitespace-nowrap">
                  <span className="text-slate-400">Workspace:</span>
                  <span className="font-semibold text-slate-800">
                    {activeGroupObj.label}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* COMPACT / ANDROID SIMULATOR & SMALL VIEWPORT NAVIGATION               */}
      {/* ===================================================================== */}
      <div className={isAndroidSim ? 'block' : 'md:hidden'}>
        {/* Compact Dark Header */}
        <div className="bg-slate-900 text-white px-3 py-2.5 flex items-center justify-between gap-2 border-b border-slate-800">
          <button
            type="button"
            onClick={() => onTabChange('data-sources')}
            className="flex items-center gap-2 min-w-0 cursor-pointer"
          >
            <div className="w-7 h-7 rounded-md bg-indigo-600 flex items-center justify-center text-white font-bold text-xs shrink-0">
              BCL
            </div>
            <span className="font-bold text-xs tracking-tight text-white truncate">
              BCL HRMS 360°
            </span>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenInstallModal}
              className="flex items-center gap-1 px-2 py-1 rounded bg-emerald-950/80 text-emerald-300 border border-emerald-700/50 text-[11px] font-semibold whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3 h-3" />
              <span>Install</span>
            </button>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="flex items-center gap-1 px-2 py-1 rounded bg-rose-950/80 text-rose-200 border border-rose-700/50 text-[11px] font-semibold whitespace-nowrap cursor-pointer"
              >
                <LogOut className="w-3 h-3" />
                <span>Exit</span>
              </button>
            )}
          </div>
        </div>

        {/* Compact Ribbon Category Tabs */}
        <div className="bg-slate-900 px-3 pt-1.5 flex items-end gap-1 overflow-x-auto border-b border-slate-200">
          {visibleRibbonGroups.map((group) => {
            const isSelectedGroup = selectedGroup === group.id;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => handleSelectRibbonGroup(group)}
                className={`px-2.5 py-1.5 rounded-t-md text-[11px] whitespace-nowrap shrink-0 border-t-2 transition-colors duration-150 cursor-pointer ${
                  isSelectedGroup
                    ? 'bg-white text-slate-900 font-semibold border-indigo-600'
                    : 'text-slate-300 hover:text-white border-transparent font-medium'
                }`}
              >
                {group.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Compact Selection-Style Module Strip */}
        <div className="bg-white border-b border-slate-200 px-3 py-2 flex items-center gap-2 overflow-x-auto">
          {activeGroupObj.items.map((item) => {
            const ItemIcon = item.icon;
            const isSelected = currentTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectModule(item.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                  isSelected
                    ? 'bg-indigo-50 border-indigo-600 text-indigo-950 font-semibold'
                    : 'bg-slate-50 border-slate-200 text-slate-700 font-medium'
                }`}
              >
                <ItemIcon
                  className={`w-3.5 h-3.5 ${
                    isSelected ? 'text-indigo-600' : item.accentText
                  }`}
                />
                <span>{item.shortLabel}</span>
                {isSelected && (
                  <Check className="w-3 h-3 text-indigo-600 stroke-[2.5]" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};

