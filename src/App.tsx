import {
  Activity,
  Box,
  ClipboardCheck,
  DatabaseBackup,
  Download,
  LayoutDashboard,
  Menu,
  Moon,
  Network,
  Sun,
  Users,
  X,
} from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import { AssetInventoryView } from './components/AssetInventoryView';
import { BackupComplianceView } from './components/BackupComplianceView';
import { GapExerciseView } from './components/GapExerciseView';
import { IncidentManagementView } from './components/IncidentManagementView';
import { OverviewDashboard } from './components/OverviewDashboard';
import { Sbm3dNavigator } from './components/Sbm3dNavigator';
import { UserAccessView } from './components/UserAccessView';
import { loadMisState, resetMisState, saveMisState } from './data/seedData';
import {
  AccessRequest,
  AuditLogEntry,
  HardwareAsset,
  IncidentStatus,
  IncidentTicket,
  MaintenanceRecord,
  MisModuleId,
  MisState,
  UserAccount,
} from './types/mis';
import { computeMisMetrics } from './utils/auditGapEngine';
import { exportExecutiveAuditCsv } from './utils/exportReport';

const NAV_ITEMS: Array<{
  id: MisModuleId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Central Overview', icon: LayoutDashboard },
  { id: 'access', label: 'User Access', icon: Users },
  { id: 'assets', label: 'IT Assets & Licenses', icon: Box },
  { id: 'backups', label: 'Backup & Recovery', icon: DatabaseBackup },
  { id: 'incidents', label: 'Incident Management', icon: Activity },
  { id: 'exercise', label: 'Audit & Gap Exercise', icon: ClipboardCheck },
  { id: 'topology', label: '3D System Map', icon: Network },
];

function nowStamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function App() {
  const [misState, setMisState] = useState<MisState>(() => loadMisState());
  const [activeModule, setActiveModule] = useState<MisModuleId>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('alderbrook_theme') === 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem('alderbrook_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('alderbrook_theme', 'light');
    }
  }, [isDark]);

  useEffect(() => {
    saveMisState(misState);
  }, [misState]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const metrics = useMemo(() => computeMisMetrics(misState), [misState]);

  const appendAudit = (
    prev: MisState,
    domain: AuditLogEntry['domain'],
    action: string,
    target: string,
    outcome: AuditLogEntry['outcome'] = 'Updated'
  ): AuditLogEntry[] => {
    const entry: AuditLogEntry = {
      id: `LOG-${Math.floor(820 + Math.random() * 900)}`,
      timestamp: nowStamp(),
      actor: 'Priya Nair (MIS Lead)',
      domain,
      action,
      target,
      outcome,
    };
    return [entry, ...prev.auditLogs].slice(0, 40);
  };

  const showToast = (msg: string) => setToast(msg);

  // --- User Access Handlers ---
  const handleAddUser = (user: Omit<UserAccount, 'id'>) => {
    setMisState((prev) => {
      const nextId = `USR-${String(prev.users.length + 1).padStart(3, '0')}`;
      return {
        ...prev,
        users: [{ id: nextId, ...user }, ...prev.users],
        auditLogs: appendAudit(prev, 'User Access', 'Provisioned user account', `${user.employeeName} (${user.department})`, 'Completed'),
      };
    });
    showToast(`Provisioned account for ${user.employeeName}`);
  };

  const handleToggleMfa = (userId: string) => {
    setMisState((prev) => {
      const targetUser = prev.users.find((u) => u.id === userId);
      const nextUsers = prev.users.map((u) =>
        u.id === userId ? { ...u, mfaEnabled: !u.mfaEnabled } : u
      );
      return {
        ...prev,
        users: nextUsers,
        auditLogs: appendAudit(
          prev,
          'User Access',
          targetUser?.mfaEnabled ? 'Disabled MFA enrollment' : 'Enforced MFA enrollment',
          targetUser?.employeeName ?? userId,
          'Updated'
        ),
      };
    });
    showToast('Updated MFA policy status');
  };

  const handleDeactivateUser = (userId: string) => {
    setMisState((prev) => {
      const targetUser = prev.users.find((u) => u.id === userId);
      const nextUsers = prev.users.map((u) =>
        u.id === userId
          ? {
              ...u,
              status: 'Inactive' as const,
              systems: [],
              roleOwner: u.roleOwner === 'Unassigned' ? 'Priya Nair' : u.roleOwner,
            }
          : u
      );
      return {
        ...prev,
        users: nextUsers,
        auditLogs: appendAudit(
          prev,
          'User Access',
          'Deactivated account and revoked all system entitlements',
          targetUser?.employeeName ?? userId,
          'Completed'
        ),
      };
    });
    showToast('Account deactivated and all permissions revoked');
  };

  const handleReactivateUser = (userId: string) => {
    setMisState((prev) => {
      const targetUser = prev.users.find((u) => u.id === userId);
      const nextUsers = prev.users.map((u) =>
        u.id === userId
          ? { ...u, status: 'Active' as const, systems: ['M365', 'Slack'], mfaEnabled: true }
          : u
      );
      return {
        ...prev,
        users: nextUsers,
        auditLogs: appendAudit(
          prev,
          'User Access',
          'Reactivated employee account',
          targetUser?.employeeName ?? userId,
          'Updated'
        ),
      };
    });
    showToast('Account reactivated');
  };

  const handleProcessRequest = (
    requestId: string,
    decision: 'Approved' | 'Completed' | 'Denied'
  ) => {
    setMisState((prev) => {
      const req = prev.accessRequests.find((r) => r.id === requestId);
      return {
        ...prev,
        accessRequests: prev.accessRequests.map((r) =>
          r.id === requestId ? { ...r, status: decision } : r
        ),
        auditLogs: appendAudit(
          prev,
          'User Access',
          `${decision} ${req?.requestType ?? 'request'}`,
          `${req?.employeeName ?? ''} (${req?.targetSystem ?? ''})`,
          'Completed'
        ),
      };
    });
    showToast(`Request ${requestId} marked ${decision}`);
  };

  const handleCreateRequest = (req: Omit<AccessRequest, 'id' | 'requestedAt' | 'status'>) => {
    setMisState((prev) => {
      const nextId = `REQ-${401 + prev.accessRequests.length}`;
      return {
        ...prev,
        accessRequests: [
          {
            id: nextId,
            requestedAt: '2026-12-02',
            status: 'Pending',
            ...req,
          },
          ...prev.accessRequests,
        ],
        auditLogs: appendAudit(
          prev,
          'User Access',
          `Logged ${req.requestType} request`,
          `${req.employeeName} (${req.targetSystem})`,
          'Updated'
        ),
      };
    });
    showToast('Access request logged');
  };

  const handleResolveAlert = (alertId: string) => {
    setMisState((prev) => {
      const alert = prev.securityAlerts.find((a) => a.id === alertId);
      return {
        ...prev,
        securityAlerts: prev.securityAlerts.map((a) =>
          a.id === alertId ? { ...a, resolved: true } : a
        ),
        auditLogs: appendAudit(
          prev,
          'User Access',
          'Verified and closed security alert',
          `${alert?.accountEmail ?? alertId} (${alert?.system ?? ''})`,
          'Completed'
        ),
      };
    });
    showToast(`Security alert ${alertId} closed`);
  };

  // --- IT Assets Handlers ---
  const handleAddAsset = (asset: Omit<HardwareAsset, 'id'>) => {
    setMisState((prev) => {
      const nextId = `AST-${String(prev.assets.length + 1).padStart(3, '0')}`;
      return {
        ...prev,
        assets: [{ id: nextId, ...asset }, ...prev.assets],
        auditLogs: appendAudit(
          prev,
          'IT Assets',
          'Registered new hardware asset',
          `${asset.assetTag} (${asset.model})`,
          'Completed'
        ),
      };
    });
    showToast(`Registered asset ${asset.assetTag}`);
  };

  const handleUpdateAssetRecord = (
    assetId: string,
    patch: Partial<Pick<HardwareAsset, 'serialNumber' | 'assignedToName' | 'assignedToUserId' | 'status' | 'lastAuditDate'>>
  ) => {
    setMisState((prev) => {
      const target = prev.assets.find((a) => a.id === assetId);
      return {
        ...prev,
        assets: prev.assets.map((a) => (a.id === assetId ? { ...a, ...patch } : a)),
        auditLogs: appendAudit(
          prev,
          'IT Assets',
          'Verified hardware serial & custody audit',
          target?.assetTag ?? assetId,
          'Completed'
        ),
      };
    });
    showToast('Asset audit record updated');
  };

  const handleLogMaintenance = (record: Omit<MaintenanceRecord, 'id'>) => {
    setMisState((prev) => {
      const nextId = `MNT-${201 + prev.maintenanceLogs.length}`;
      return {
        ...prev,
        maintenanceLogs: [{ id: nextId, ...record }, ...prev.maintenanceLogs],
        assets: prev.assets.map((a) =>
          a.id === record.assetId
            ? {
                ...a,
                maintenanceSpend: a.maintenanceSpend + record.cost,
                downtimeHours: a.downtimeHours + record.downtimeHours,
              }
            : a
        ),
        auditLogs: appendAudit(
          prev,
          'IT Assets',
          `Logged maintenance repair ($${record.cost})`,
          record.assetTag,
          'Updated'
        ),
      };
    });
    showToast(`Maintenance logged for ${record.assetTag}`);
  };

  const handleUpdateLicenseSeats = (
    licenseId: string,
    seatsPurchased: number,
    seatsAssigned: number
  ) => {
    setMisState((prev) => {
      const lic = prev.licenses.find((l) => l.id === licenseId);
      return {
        ...prev,
        licenses: prev.licenses.map((l) =>
          l.id === licenseId ? { ...l, seatsPurchased, seatsAssigned } : l
        ),
        auditLogs: appendAudit(
          prev,
          'IT Assets',
          `Reconciled software seats (${seatsAssigned}/${seatsPurchased})`,
          lic?.appName ?? licenseId,
          'Completed'
        ),
      };
    });
    showToast('License seat allocation updated');
  };

  // --- Backup & Recovery Handlers ---
  const handleVerifyBackup = (backupId: string) => {
    setMisState((prev) => {
      const job = prev.backups.find((b) => b.id === backupId);
      return {
        ...prev,
        backups: prev.backups.map((b) =>
          b.id === backupId
            ? { ...b, status: 'Verified', lastRunDate: '2026-12-02' }
            : b
        ),
        auditLogs: appendAudit(
          prev,
          'Backup & Recovery',
          'Verified backup integrity & checksum',
          job?.systemName ?? backupId,
          'Completed'
        ),
      };
    });
    showToast('Backup verification completed');
  };

  const handleRecordTestRestore = (backupId: string) => {
    setMisState((prev) => {
      const job = prev.backups.find((b) => b.id === backupId);
      return {
        ...prev,
        backups: prev.backups.map((b) =>
          b.id === backupId
            ? { ...b, lastTestRestoreDate: '2026-12-02', status: b.status === 'Warning' ? 'Verified' : b.status }
            : b
        ),
        auditLogs: appendAudit(
          prev,
          'Backup & Recovery',
          'Documented sandbox test restore',
          job?.systemName ?? backupId,
          'Completed'
        ),
      };
    });
    showToast('Test restore verified and logged');
  };

  const handleAssignBackupOwnerAndSchedule = (
    backupId: string,
    owner: string,
    frequency: string
  ) => {
    setMisState((prev) => {
      const job = prev.backups.find((b) => b.id === backupId);
      return {
        ...prev,
        backups: prev.backups.map((b) =>
          b.id === backupId
            ? { ...b, owner, frequency, lastRunDate: '2026-12-02', status: 'Verified' }
            : b
        ),
        auditLogs: appendAudit(
          prev,
          'Backup & Recovery',
          'Enabled automated backup policy',
          job?.systemName ?? backupId,
          'Completed'
        ),
      };
    });
    showToast('Automated backup schedule enabled');
  };

  // --- Incident Management Handlers ---
  const handleAddIncident = (
    ticket: Omit<IncidentTicket, 'id' | 'openedAt' | 'resolvedAt' | 'resolutionHours' | 'status'>
  ) => {
    setMisState((prev) => {
      const nextId = `INC-${1042 + prev.incidents.length}`;
      return {
        ...prev,
        incidents: [
          {
            id: nextId,
            openedAt: nowStamp(),
            resolvedAt: null,
            resolutionHours: null,
            status: 'Open',
            ...ticket,
          },
          ...prev.incidents,
        ],
        auditLogs: appendAudit(
          prev,
          'Incident Management',
          `Opened ${ticket.severity} ticket`,
          `${nextId}: ${ticket.title}`,
          'Flagged'
        ),
      };
    });
    showToast('Incident ticket created');
  };

  const handleAdvanceIncidentStatus = (ticketId: string, status: IncidentStatus) => {
    setMisState((prev) => ({
      ...prev,
      incidents: prev.incidents.map((t) => (t.id === ticketId ? { ...t, status } : t)),
    }));
    showToast(`Ticket ${ticketId} moved to ${status}`);
  };

  const handleResolveIncident = (
    ticketId: string,
    resolutionHours: number,
    rootCause: string
  ) => {
    setMisState((prev) => {
      const ticket = prev.incidents.find((t) => t.id === ticketId);
      return {
        ...prev,
        incidents: prev.incidents.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                status: 'Resolved',
                resolvedAt: nowStamp(),
                resolutionHours,
                rootCause,
              }
            : t
        ),
        auditLogs: appendAudit(
          prev,
          'Incident Management',
          `Resolved ticket in ${resolutionHours}h`,
          `${ticketId}: ${ticket?.title ?? ''}`,
          'Completed'
        ),
      };
    });
    showToast(`Ticket ${ticketId} resolved`);
  };

  // --- Governance Exercise Handlers ---
  const handleToggleControl = (controlId: string) => {
    setMisState((prev) => {
      const ctl = prev.controls.find((c) => c.id === controlId);
      return {
        ...prev,
        controls: prev.controls.map((c) =>
          c.id === controlId
            ? { ...c, established: !c.established, lastReviewed: '2026-12-02' }
            : c
        ),
        auditLogs: appendAudit(
          prev,
          'Governance',
          ctl?.established ? 'Marked control pending review' : 'Established administrative control policy',
          `${controlId}: ${ctl?.title ?? ''}`,
          'Updated'
        ),
      };
    });
    showToast('Control matrix updated');
  };

  const handleResetBaseline = () => {
    const fresh = resetMisState();
    setMisState(fresh);
    showToast('Exercise baseline restored to initial audit state');
  };

  const currentNavLabel = NAV_ITEMS.find((n) => n.id === activeModule)?.label ?? 'Overview';

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="h-14 px-5 flex items-center border-b border-slate-200 dark:border-slate-800">
          <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
            Alderbrook MIS
          </span>
        </div>

        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-1">
          <div className="font-medium text-slate-800 dark:text-slate-200">Alderbrook Services LLC</div>
          <div>25 Staff · 30 Workstations · 6 Apps</div>
          <div className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
            Readiness {metrics.readinessPct}% · {metrics.openGapCount} gaps
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1" aria-label="MIS Domains">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveModule(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2 text-xs font-medium rounded-lg transition-colors text-left ${
                  active
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setIsDark((d) => !d)}
            className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <span>{isDark ? 'Dark Workspace' : 'Light Workspace'}</span>
            {isDark ? <Sun className="w-3.5 h-3.5" aria-hidden="true" /> : <Moon className="w-3.5 h-3.5" aria-hidden="true" />}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/50" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-64 max-w-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col z-10">
            <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <span className="font-display text-base font-bold">Alderbrook MIS</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveModule(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-medium rounded-lg text-left ${
                      active
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setIsDark((d) => !d)}
                className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700"
              >
                <span>{isDark ? 'Dark Workspace' : 'Light Workspace'}</span>
                {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Strict 3-Zone Top Header Bar */}
        <header className="h-14 px-4 sm:px-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-8 sticky top-0 z-30">
          {/* Zone 1: Brand / Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 rounded-lg border border-slate-200 dark:border-slate-700"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="text-sm font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
              Alderbrook <span className="text-slate-400 mx-1">/</span> {currentNavLabel}
            </span>
          </div>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav className="hidden xl:flex items-center gap-6 text-xs font-medium text-slate-600 dark:text-slate-400">
            <button
              type="button"
              onClick={() => setActiveModule('access')}
              className={`hover:text-slate-900 dark:hover:text-slate-100 hover:underline underline-offset-4 whitespace-nowrap shrink-0 ${
                activeModule === 'access' ? 'text-slate-900 dark:text-slate-100 underline' : ''
              }`}
            >
              User Access
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('assets')}
              className={`hover:text-slate-900 dark:hover:text-slate-100 hover:underline underline-offset-4 whitespace-nowrap shrink-0 ${
                activeModule === 'assets' ? 'text-slate-900 dark:text-slate-100 underline' : ''
              }`}
            >
              IT Assets
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('backups')}
              className={`hover:text-slate-900 dark:hover:text-slate-100 hover:underline underline-offset-4 whitespace-nowrap shrink-0 ${
                activeModule === 'backups' ? 'text-slate-900 dark:text-slate-100 underline' : ''
              }`}
            >
              Backups
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('incidents')}
              className={`hover:text-slate-900 dark:hover:text-slate-100 hover:underline underline-offset-4 whitespace-nowrap shrink-0 ${
                activeModule === 'incidents' ? 'text-slate-900 dark:text-slate-100 underline' : ''
              }`}
            >
              Incidents
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('topology')}
              className={`hover:text-slate-900 dark:hover:text-slate-100 hover:underline underline-offset-4 whitespace-nowrap shrink-0 ${
                activeModule === 'topology' ? 'text-slate-900 dark:text-slate-100 underline' : ''
              }`}
            >
              3D System Map
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                exportExecutiveAuditCsv(misState);
                showToast('Exported executive MIS audit report');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export Report</span>
            </button>
          </div>
        </header>

        {/* Active Module Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {activeModule === 'overview' && (
            <OverviewDashboard
              state={misState}
              metrics={metrics}
              onNavigate={setActiveModule}
            />
          )}

          {activeModule === 'access' && (
            <UserAccessView
              state={misState}
              metrics={metrics}
              onAddUser={handleAddUser}
              onToggleMfa={handleToggleMfa}
              onDeactivateUser={handleDeactivateUser}
              onReactivateUser={handleReactivateUser}
              onProcessRequest={handleProcessRequest}
              onCreateRequest={handleCreateRequest}
              onResolveAlert={handleResolveAlert}
            />
          )}

          {activeModule === 'assets' && (
            <AssetInventoryView
              state={misState}
              metrics={metrics}
              onAddAsset={handleAddAsset}
              onUpdateAssetRecord={handleUpdateAssetRecord}
              onLogMaintenance={handleLogMaintenance}
              onUpdateLicenseSeats={handleUpdateLicenseSeats}
            />
          )}

          {activeModule === 'backups' && (
            <BackupComplianceView
              state={misState}
              metrics={metrics}
              onVerifyBackup={handleVerifyBackup}
              onRecordTestRestore={handleRecordTestRestore}
              onAssignOwnerAndSchedule={handleAssignBackupOwnerAndSchedule}
            />
          )}

          {activeModule === 'incidents' && (
            <IncidentManagementView
              state={misState}
              metrics={metrics}
              onAddIncident={handleAddIncident}
              onResolveIncident={handleResolveIncident}
              onAdvanceStatus={handleAdvanceIncidentStatus}
            />
          )}

          {activeModule === 'exercise' && (
            <GapExerciseView
              state={misState}
              metrics={metrics}
              onToggleControl={handleToggleControl}
              onNavigate={setActiveModule}
              onResetBaseline={handleResetBaseline}
            />
          )}

          {activeModule === 'topology' && (
            <Sbm3dNavigator
              state={misState}
              metrics={metrics}
              isDark={isDark}
              onNavigate={setActiveModule}
            />
          )}
        </main>
      </div>

      {/* Transient Confirmation Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-slate-100 shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
