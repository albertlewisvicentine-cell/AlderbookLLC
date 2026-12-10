import { Download, Plus, Search, ShieldCheck, UserX } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import {
  AccessRequest,
  Department,
  MisState,
  UserAccount,
} from '../types/mis';
import { MisMetrics } from '../utils/auditGapEngine';
import { exportDomainCsv } from '../utils/exportReport';
import { StatusText } from './StatusText';

interface UserAccessViewProps {
  state: MisState;
  metrics: MisMetrics;
  onAddUser: (user: Omit<UserAccount, 'id'>) => void;
  onToggleMfa: (userId: string) => void;
  onDeactivateUser: (userId: string) => void;
  onReactivateUser: (userId: string) => void;
  onProcessRequest: (requestId: string, decision: 'Approved' | 'Completed' | 'Denied') => void;
  onCreateRequest: (req: Omit<AccessRequest, 'id' | 'requestedAt' | 'status'>) => void;
  onResolveAlert: (alertId: string) => void;
}

const DEPARTMENTS: Department[] = [
  'Executive',
  'Finance & Admin',
  'Operations',
  'Sales & Marketing',
  'IT & Facilities',
];

const ALL_SYSTEMS = ['M365', 'QuickBooks', 'Slack', 'HubSpot', 'Asana', 'Tailscale VPN'];

export const UserAccessView: React.FC<UserAccessViewProps> = ({
  state,
  metrics,
  onAddUser,
  onToggleMfa,
  onDeactivateUser,
  onReactivateUser,
  onProcessRequest,
  onCreateRequest,
  onResolveAlert,
}) => {
  const [subTab, setSubTab] = useState<'accounts' | 'requests' | 'alerts'>('accounts');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'attention'>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showRequestModal, setShowRequestModal] = useState(false);

  // Add account form
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newDept, setNewDept] = useState<Department>('Operations');
  const [newRole, setNewRole] = useState('');
  const [newType, setNewType] = useState<'Full-Time' | 'Contractor'>('Full-Time');
  const [newOwner, setNewOwner] = useState('Rachel Foster');
  const [newSystems, setNewSystems] = useState<string[]>(['M365', 'Slack']);

  // New request form
  const [reqUserId, setReqUserId] = useState(state.users[0]?.id ?? '');
  const [reqType, setReqType] = useState<AccessRequest['requestType']>('New Access');
  const [reqSystem, setReqSystem] = useState('QuickBooks');
  const [reqNotes, setReqNotes] = useState('');

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.users.filter((u) => {
      if (statusFilter === 'active' && u.status !== 'Active') return false;
      if (
        statusFilter === 'attention' &&
        u.status === 'Active' &&
        u.mfaEnabled &&
        u.roleOwner !== 'Unassigned'
      ) {
        return false;
      }
      if (!q) return true;
      return (
        u.employeeName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
      );
    });
  }, [state.users, search, statusFilter]);

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) return;
    onAddUser({
      employeeName: newName.trim(),
      email: newEmail.trim(),
      department: newDept,
      role: newRole.trim() || 'Staff Associate',
      employmentType: newType,
      status: 'Active',
      mfaEnabled: true,
      lastLoginDate: '2026-12-02',
      systems: newSystems,
      roleOwner: newOwner.trim() || 'Department Lead',
    });
    setNewName('');
    setNewEmail('');
    setNewRole('');
    setShowAddModal(false);
  };

  const handleCreateRequest = (e: React.FormEvent) => {
    e.preventDefault();
    const user = state.users.find((u) => u.id === reqUserId);
    if (!user) return;
    onCreateRequest({
      userId: user.id,
      employeeName: user.employeeName,
      requestType: reqType,
      targetSystem: reqSystem,
      notes: reqNotes.trim() || 'Submitted via MIS access desk',
    });
    setReqNotes('');
    setShowRequestModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Header & KPI Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            User Access & Account Management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Employee identities, role authorizations, password resets, and unauthorized attempt log
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportDomainCsv('access', state)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setShowRequestModal(true)}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            Log Access / Reset Request
          </button>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Account</span>
          </button>
        </div>
      </div>

      {/* Measurements Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Active Accounts</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums">{metrics.activeAccounts}</div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">25 full-time staff baseline</div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Inactive / Departed Review</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums">{metrics.inactiveOrRiskAccounts}</div>
          <div className="mt-1 text-xs text-red-600 dark:text-red-400">
            {metrics.departedEnabledCount} departed still enabled
          </div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Unauthorized Attempts</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums">{metrics.openSecurityAlerts}</div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Open authorization alerts</div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Outstanding Requests</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums">{metrics.pendingAccessRequests}</div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {metrics.pendingPasswordResets} password resets pending
          </div>
        </div>
      </div>

      {/* Sub-navigation & Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 self-start">
          <button
            type="button"
            onClick={() => setSubTab('accounts')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              subTab === 'accounts'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Account Directory ({state.users.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('requests')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              subTab === 'requests'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Requests & Resets ({metrics.pendingAccessRequests} open)
          </button>
          <button
            type="button"
            onClick={() => setSubTab('alerts')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              subTab === 'alerts'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Authorization Log ({metrics.openSecurityAlerts} open)
          </button>
        </div>

        {subTab === 'accounts' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter staff, role, department..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 w-56 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'attention')}
              aria-label="Filter account status"
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
            >
              <option value="all">All Accounts</option>
              <option value="active">Active Only</option>
              <option value="attention">Needs Review (MFA / Departed)</option>
            </select>
          </div>
        )}
      </div>

      {/* Tab 1: Accounts Table */}
      {subTab === 'accounts' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[860px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Employee & Role</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Systems</th>
                <th className="py-3 px-4">MFA</th>
                <th className="py-3 px-4">Last Login</th>
                <th className="py-3 px-4">Account Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {filteredUsers.map((user) => {
                const isFlagged = user.status === 'Departed - Still Enabled';
                return (
                  <tr
                    key={user.id}
                    className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors ${
                      isFlagged ? 'bg-red-50/40 dark:bg-red-950/20' : ''
                    }`}
                  >
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {user.employeeName}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">
                        {user.role} · <span className="font-mono">{user.email}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-4 text-slate-700 dark:text-slate-300">
                      <div>{user.department}</div>
                      <div className="text-slate-500 dark:text-slate-400">Owner: {user.roleOwner}</div>
                    </td>
                    <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300 max-w-[200px]">
                      {user.systems.length > 0 ? user.systems.join(' · ') : 'None (Revoked)'}
                    </td>
                    <td className="py-2.5 px-4">
                      <button
                        type="button"
                        onClick={() => onToggleMfa(user.id)}
                        className="hover:underline"
                        title="Toggle MFA enforcement"
                      >
                        <StatusText
                          label={user.mfaEnabled ? 'Enforced' : 'Missing'}
                          tone={user.mfaEnabled ? 'nominal' : 'warning'}
                        />
                      </button>
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {user.lastLoginDate}
                    </td>
                    <td className="py-2.5 px-4">
                      <StatusText
                        label={user.status}
                        tone={
                          user.status === 'Active'
                            ? 'nominal'
                            : user.status === 'Departed - Still Enabled'
                              ? 'critical'
                              : 'neutral'
                        }
                      />
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      {user.status === 'Active' || user.status === 'Departed - Still Enabled' || user.systems.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => onDeactivateUser(user.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-700 dark:hover:text-red-300 transition-colors whitespace-nowrap"
                        >
                          <UserX className="w-3 h-3" aria-hidden="true" />
                          <span>Deactivate & Revoke</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onReactivateUser(user.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                        >
                          <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                          <span>Reactivate</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 2: Access & Password Reset Requests */}
      {subTab === 'requests' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">ID</th>
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Type & System</th>
                <th className="py-3 px-4">Requested</th>
                <th className="py-3 px-4">Notes</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {state.accessRequests.map((req) => (
                <tr key={req.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {req.id}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                    {req.employeeName}
                  </td>
                  <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                    {req.requestType} · {req.targetSystem}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {req.requestedAt}
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-400 max-w-xs">
                    {req.notes}
                  </td>
                  <td className="py-3 px-4">
                    <StatusText
                      label={req.status}
                      tone={
                        req.status === 'Completed' || req.status === 'Approved'
                          ? 'nominal'
                          : req.status === 'Pending'
                            ? 'warning'
                            : 'critical'
                      }
                    />
                  </td>
                  <td className="py-3 px-4 text-right space-x-2">
                    {req.status === 'Pending' ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            onProcessRequest(
                              req.id,
                              req.requestType === 'Password Reset' ? 'Completed' : 'Approved'
                            )
                          }
                          className="px-2.5 py-1 rounded-md bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap"
                        >
                          {req.requestType === 'Password Reset' ? 'Complete Reset' : 'Approve'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onProcessRequest(req.id, 'Denied')}
                          className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                        >
                          Deny
                        </button>
                      </>
                    ) : (
                      <span className="text-slate-400">Processed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 3: Unauthorized Access & Authorization Log */}
      {subTab === 'alerts' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Account & System</th>
                <th className="py-3 px-4">Event Type</th>
                <th className="py-3 px-4">Source IP</th>
                <th className="py-3 px-4">Details</th>
                <th className="py-3 px-4">State</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {state.securityAlerts.map((alert) => (
                <tr key={alert.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {alert.timestamp}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-mono text-slate-900 dark:text-slate-100">{alert.accountEmail}</div>
                    <div className="text-slate-500 dark:text-slate-400">{alert.system}</div>
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-800 dark:text-slate-200">
                    {alert.eventType}
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {alert.sourceIp}
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-400 max-w-xs">
                    {alert.details}
                  </td>
                  <td className="py-3 px-4">
                    <StatusText
                      label={alert.resolved ? 'Resolved' : 'Open Alert'}
                      tone={alert.resolved ? 'nominal' : 'critical'}
                    />
                  </td>
                  <td className="py-3 px-4 text-right">
                    {!alert.resolved ? (
                      <button
                        type="button"
                        onClick={() => onResolveAlert(alert.id)}
                        className="px-2.5 py-1 rounded-md bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap"
                      >
                        Verify & Close
                      </button>
                    ) : (
                      <span className="text-slate-400">Closed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal: Add Account */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateUser}
            className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Provision Employee Account
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Morgan Patel"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Company Email</label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="m.patel@alderbrook.io"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Department</label>
                  <select
                    value={newDept}
                    onChange={(e) => setNewDept(e.target.value as Department)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Type</label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as 'Full-Time' | 'Contractor')}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="Full-Time">Full-Time</option>
                    <option value="Contractor">Contractor</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Role Title</label>
                  <input
                    type="text"
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value)}
                    placeholder="Operations Analyst"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Role Owner</label>
                  <input
                    type="text"
                    value={newOwner}
                    onChange={(e) => setNewOwner(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>
              <div>
                <span className="block font-medium text-slate-700 dark:text-slate-300 mb-1.5">System Entitlements</span>
                <div className="flex flex-wrap gap-2">
                  {ALL_SYSTEMS.map((sys) => {
                    const active = newSystems.includes(sys);
                    return (
                      <button
                        key={sys}
                        type="button"
                        onClick={() =>
                          setNewSystems((prev) =>
                            prev.includes(sys) ? prev.filter((s) => s !== sys) : [...prev, sys]
                          )
                        }
                        className={`px-2.5 py-1 rounded-md border text-xs transition-colors ${
                          active
                            ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                            : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {sys}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700"
              >
                Create Account
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Log Access or Reset Request */}
      {showRequestModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateRequest}
            className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Log Access or Password Reset Request
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Employee</label>
                <select
                  value={reqUserId}
                  onChange={(e) => setReqUserId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {state.users.map((u) => (
                    <option key={u.id} value={u.id}>{u.employeeName} ({u.department})</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Request Type</label>
                  <select
                    value={reqType}
                    onChange={(e) => setReqType(e.target.value as AccessRequest['requestType'])}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="New Access">New Access</option>
                    <option value="Role Change">Role Change</option>
                    <option value="Password Reset">Password Reset</option>
                    <option value="Deactivation">Deactivation</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Target System</label>
                  <select
                    value={reqSystem}
                    onChange={(e) => setReqSystem(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    {ALL_SYSTEMS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Business Justification / Notes</label>
                <textarea
                  rows={3}
                  value={reqNotes}
                  onChange={(e) => setReqNotes(e.target.value)}
                  placeholder="Describe manager approval or reset reason..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowRequestModal(false)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700"
              >
                Submit Request
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
