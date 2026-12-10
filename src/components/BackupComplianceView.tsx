import { Download, Play, RotateCcw } from 'lucide-react';
import React, { useState } from 'react';
import { BackupPolicy, MisState } from '../types/mis';
import { MisMetrics } from '../utils/auditGapEngine';
import { exportDomainCsv } from '../utils/exportReport';
import { StatusText } from './StatusText';

interface BackupComplianceViewProps {
  state: MisState;
  metrics: MisMetrics;
  onVerifyBackup: (backupId: string) => void;
  onRecordTestRestore: (backupId: string) => void;
  onAssignOwnerAndSchedule: (backupId: string, owner: string, frequency: string) => void;
}

export const BackupComplianceView: React.FC<BackupComplianceViewProps> = ({
  state,
  metrics,
  onVerifyBackup,
  onRecordTestRestore,
  onAssignOwnerAndSchedule,
}) => {
  const [selectedRunbook, setSelectedRunbook] = useState<BackupPolicy | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            Data Backup & Recovery Compliance
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Backup schedules, RPO/RTO recovery targets, verification status, and documented test restores
          </p>
        </div>
        <button
          type="button"
          onClick={() => exportDomainCsv('backups', state)}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 self-start"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Export Backup CSV</span>
        </button>
      </div>

      {/* Measurements */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Backup Compliance</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums">
            {metrics.backupCompliancePct}%
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {metrics.verifiedBackups} of {metrics.totalBackups} jobs verified
          </div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Failed or Unscheduled</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-red-600 dark:text-red-400">
            {metrics.missingOrFailedBackups}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Immediate data-loss exposure
          </div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Untested Restores</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums text-amber-700 dark:text-amber-400">
            {metrics.untestedRestores}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Require 90-day sandbox validation
          </div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Standard Recovery Window</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums">1–6 hrs</div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            RTO target range across tiers
          </div>
        </div>
      </div>

      {/* Backup Schedule Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[940px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
              <th className="py-3 px-4">System & Scope</th>
              <th className="py-3 px-4">Schedule</th>
              <th className="py-3 px-4">RPO / RTO</th>
              <th className="py-3 px-4">Last Backup</th>
              <th className="py-3 px-4">Test Restore</th>
              <th className="py-3 px-4">Owner</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Controls</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
            {state.backups.map((job) => (
              <tr key={job.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                <td className="py-3 px-4">
                  <div className="font-medium text-slate-900 dark:text-slate-100">{job.systemName}</div>
                  <div className="text-slate-500 dark:text-slate-400">{job.scope}</div>
                </td>
                <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{job.frequency}</td>
                <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                  {job.rpoTarget} / {job.rtoTarget}
                </td>
                <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                  {job.lastRunDate || 'Never'}
                </td>
                <td className="py-3 px-4 font-mono tabular-nums">
                  {job.lastTestRestoreDate ? (
                    <span className="text-slate-700 dark:text-slate-300">{job.lastTestRestoreDate}</span>
                  ) : (
                    <StatusText label="Untested" tone="warning" />
                  )}
                </td>
                <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{job.owner}</td>
                <td className="py-3 px-4">
                  <StatusText
                    label={job.status}
                    tone={
                      job.status === 'Verified'
                        ? 'nominal'
                        : job.status === 'Warning'
                          ? 'warning'
                          : 'critical'
                    }
                  />
                </td>
                <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                  {job.status === 'Missing' ? (
                    <button
                      type="button"
                      onClick={() =>
                        onAssignOwnerAndSchedule(job.id, 'Liam Chen', 'Daily Automated Sync (02:00)')
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-blue-600 text-white hover:bg-blue-700"
                    >
                      Enable Policy
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onVerifyBackup(job.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Play className="w-3 h-3" aria-hidden="true" />
                      <span>Verify Run</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onRecordTestRestore(job.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    <span>Log Test Restore</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedRunbook(job)}
                    className="px-2 py-1 text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    Runbook
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Recovery Procedure Runbook Drawer/Panel */}
      {selectedRunbook && (
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Recovery Procedure: {selectedRunbook.systemName}
            </h3>
            <button
              type="button"
              onClick={() => setSelectedRunbook(null)}
              className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
            >
              Close
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Owner: {selectedRunbook.owner} · Target RPO: {selectedRunbook.rpoTarget} · Target RTO: {selectedRunbook.rtoTarget}
          </p>
          <p className="text-sm text-slate-800 dark:text-slate-200 font-mono bg-slate-50 dark:bg-slate-950 p-3 rounded-lg border border-slate-200 dark:border-slate-800">
            {selectedRunbook.recoverySteps}
          </p>
        </div>
      )}
    </div>
  );
};
