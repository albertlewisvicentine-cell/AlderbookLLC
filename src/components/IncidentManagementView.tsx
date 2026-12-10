import { Download, Plus } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { IncidentSeverity, IncidentStatus, IncidentTicket, MisState } from '../types/mis';
import { MisMetrics } from '../utils/auditGapEngine';
import { exportDomainCsv } from '../utils/exportReport';
import { StatusText } from './StatusText';

interface IncidentManagementViewProps {
  state: MisState;
  metrics: MisMetrics;
  onAddIncident: (ticket: Omit<IncidentTicket, 'id' | 'openedAt' | 'resolvedAt' | 'resolutionHours' | 'status'>) => void;
  onResolveIncident: (ticketId: string, resolutionHours: number, rootCause: string) => void;
  onAdvanceStatus: (ticketId: string, status: IncidentStatus) => void;
}

export const IncidentManagementView: React.FC<IncidentManagementViewProps> = ({
  state,
  metrics,
  onAddIncident,
  onResolveIncident,
  onAdvanceStatus,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'recurring'>('all');
  const [showNewModal, setShowNewModal] = useState(false);
  const [resolvingTicket, setResolvingTicket] = useState<IncidentTicket | null>(null);

  // New ticket form
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<IncidentTicket['category']>('Hardware');
  const [severity, setSeverity] = useState<IncidentSeverity>('Medium');
  const [affectedUser, setAffectedUser] = useState(state.users[0]?.employeeName ?? '');
  const [linkedAssetId, setLinkedAssetId] = useState(state.assets[0]?.assetTag ?? 'WS-001');
  const [isRecurring, setIsRecurring] = useState(false);
  const [rootCause, setRootCause] = useState('');

  // Resolve form
  const [resHours, setResHours] = useState('2.0');
  const [resRootCause, setResRootCause] = useState('');

  const filtered = useMemo(() => {
    return state.incidents.filter((t) => {
      if (statusFilter === 'open' && t.status === 'Resolved') return false;
      if (statusFilter === 'recurring' && !t.isRecurring) return false;
      return true;
    });
  }, [state.incidents, statusFilter]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddIncident({
      title: title.trim(),
      category,
      severity,
      affectedUser,
      linkedAssetId,
      isRecurring,
      rootCause: rootCause.trim() || 'Under investigation',
    });
    setTitle('');
    setRootCause('');
    setShowNewModal(false);
  };

  const handleResolveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvingTicket) return;
    onResolveIncident(
      resolvingTicket.id,
      Math.max(0.25, Number(resHours) || 1),
      resRootCause.trim() || resolvingTicket.rootCause
    );
    setResolvingTicket(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            IT Incident & Issue Management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Technical problem triage, mean resolution times, and recurring root-cause tracking
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportDomainCsv('incidents', state)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setShowNewModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Log Incident</span>
          </button>
        </div>
      </div>

      {/* Measurements */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Open Queue</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums">{metrics.openIncidents}</div>
          <div className="mt-1 text-xs text-red-600 dark:text-red-400">
            {metrics.criticalOrHighOpen} critical or high
          </div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Avg Resolution Time</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums">
            {metrics.avgResolutionHours} hrs
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Target SLA &le; 4.0 hrs</div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Recurring Issues</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-amber-700 dark:text-amber-400">
            {metrics.recurringIncidents}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Linked to aging Wi-Fi, PRT-001, WS-003
          </div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Logged (30d)</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums">{metrics.totalIncidents}</div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Across 25 staff &amp; {metrics.totalHardwareCount} assets
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80">
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            statusFilter === 'all'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          All Incidents ({state.incidents.length})
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter('open')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            statusFilter === 'open'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Open &amp; Active ({metrics.openIncidents})
        </button>
        <button
          type="button"
          onClick={() => setStatusFilter('recurring')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            statusFilter === 'recurring'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Recurring Root Causes ({metrics.recurringIncidents})
        </button>
      </div>

      {/* Tickets Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[920px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
              <th className="py-3 px-4">Ticket</th>
              <th className="py-3 px-4">Category & Asset</th>
              <th className="py-3 px-4">Severity</th>
              <th className="py-3 px-4">Affected User</th>
              <th className="py-3 px-4">Root Cause Summary</th>
              <th className="py-3 px-4 text-right">Resolution</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
            {filtered.map((ticket) => (
              <tr key={ticket.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                <td className="py-3 px-4">
                  <div className="font-mono text-slate-500 dark:text-slate-400">
                    {ticket.id} · {ticket.openedAt}
                  </div>
                  <div className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                    {ticket.title}
                  </div>
                </td>
                <td className="py-3 px-4">
                  <div className="text-slate-800 dark:text-slate-200">{ticket.category}</div>
                  <div className="font-mono text-slate-500 dark:text-slate-400">
                    {ticket.linkedAssetId}
                    {ticket.isRecurring ? ' · Recurring' : ''}
                  </div>
                </td>
                <td className="py-3 px-4">
                  <StatusText
                    label={ticket.severity}
                    tone={
                      ticket.severity === 'Critical' || ticket.severity === 'High'
                        ? 'critical'
                        : ticket.severity === 'Medium'
                          ? 'warning'
                          : 'neutral'
                    }
                  />
                </td>
                <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{ticket.affectedUser}</td>
                <td className="py-3 px-4 text-slate-600 dark:text-slate-400 max-w-xs">
                  {ticket.rootCause}
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                  {ticket.resolutionHours !== null ? `${ticket.resolutionHours}h` : '—'}
                </td>
                <td className="py-3 px-4">
                  <StatusText
                    label={ticket.status}
                    tone={
                      ticket.status === 'Resolved'
                        ? 'nominal'
                        : ticket.status === 'In Progress'
                          ? 'warning'
                          : 'critical'
                    }
                  />
                </td>
                <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                  {ticket.status === 'Open' && (
                    <button
                      type="button"
                      onClick={() => onAdvanceStatus(ticket.id, 'In Progress')}
                      className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      Start Work
                    </button>
                  )}
                  {ticket.status !== 'Resolved' ? (
                    <button
                      type="button"
                      onClick={() => {
                        setResolvingTicket(ticket);
                        setResRootCause(ticket.rootCause);
                        setResHours('1.5');
                      }}
                      className="px-2.5 py-1 rounded-md bg-blue-600 text-white hover:bg-blue-700"
                    >
                      Resolve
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

      {/* Modal: Log New Incident */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Log IT Incident Ticket
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Incident Summary</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. QuickBooks sync timeout on WS-004"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as IncidentTicket['category'])}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="Hardware">Hardware</option>
                    <option value="Access">Access</option>
                    <option value="Network">Network</option>
                    <option value="Software">Software</option>
                    <option value="Backup">Backup</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Severity</label>
                  <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value as IncidentSeverity)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Affected User</label>
                  <input
                    type="text"
                    value={affectedUser}
                    onChange={(e) => setAffectedUser(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Linked Asset / App</label>
                  <input
                    type="text"
                    value={linkedAssetId}
                    onChange={(e) => setLinkedAssetId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Initial Observation</label>
                <textarea
                  rows={2}
                  value={rootCause}
                  onChange={(e) => setRootCause(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={isRecurring}
                  onChange={(e) => setIsRecurring(e.target.checked)}
                />
                <span>Flag as recurring issue</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700"
              >
                Create Ticket
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Resolve Incident */}
      {resolvingTicket && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleResolveSubmit}
            className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Resolve {resolvingTicket.id}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">{resolvingTicket.title}</p>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Time to Resolution (Hours)
                </label>
                <input
                  type="number"
                  step="0.25"
                  min="0.25"
                  value={resHours}
                  onChange={(e) => setResHours(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Documented Root Cause & Fix
                </label>
                <textarea
                  rows={3}
                  required
                  value={resRootCause}
                  onChange={(e) => setResRootCause(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setResolvingTicket(null)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700"
              >
                Mark Resolved
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
