import { ArrowRight, Download, ShieldAlert } from 'lucide-react';
import React from 'react';
import { MisModuleId, MisState } from '../types/mis';
import { MisMetrics, deriveAuditGaps } from '../utils/auditGapEngine';
import { exportExecutiveAuditCsv } from '../utils/exportReport';
import { StatusText } from './StatusText';

interface OverviewDashboardProps {
  state: MisState;
  metrics: MisMetrics;
  onNavigate: (module: MisModuleId) => void;
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  state,
  metrics,
  onNavigate,
}) => {
  const gaps = deriveAuditGaps(state);
  const highGaps = gaps.filter((g) => g.severity === 'High');

  const kpis = [
    {
      label: 'Active Staff Accounts',
      value: `${metrics.activeAccounts} / ${metrics.totalAccounts}`,
      detail: `${metrics.departedEnabledCount} departed still enabled · ${metrics.mfaMissingCount} missing MFA`,
      target: 'access' as MisModuleId,
      tone: metrics.departedEnabledCount > 0 ? 'critical' : metrics.mfaMissingCount > 0 ? 'warning' : 'nominal',
    },
    {
      label: 'IT Asset Portfolio',
      value: `$${metrics.totalEquipmentValue.toLocaleString()}`,
      detail: `${metrics.totalComputers} computers · ${metrics.missingSerialCount} missing serials · $${metrics.upcomingReplacementCost.toLocaleString()} due`,
      target: 'assets' as MisModuleId,
      tone: metrics.missingSerialCount > 0 ? 'warning' : 'nominal',
    },
    {
      label: 'Backup Compliance',
      value: `${metrics.backupCompliancePct}%`,
      detail: `${metrics.verifiedBackups} of ${metrics.totalBackups} verified · ${metrics.untestedRestores} untested restores`,
      target: 'backups' as MisModuleId,
      tone: metrics.missingOrFailedBackups > 0 ? 'critical' : metrics.untestedRestores > 0 ? 'warning' : 'nominal',
    },
    {
      label: 'Open IT Incidents',
      value: `${metrics.openIncidents}`,
      detail: `${metrics.criticalOrHighOpen} high/critical · ${metrics.avgResolutionHours}h avg resolution`,
      target: 'incidents' as MisModuleId,
      tone: metrics.criticalOrHighOpen > 0 ? 'critical' : 'nominal',
    },
  ] as const;

  return (
    <div className="space-y-8">
      {/* Executive Header Summary */}
      <section className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {state.companyName} · 25 Employees · {metrics.totalComputers} Computers · {state.licenses.length} Core Applications
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
            Central Administrative Information System
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Unified operational oversight across identity access, hardware lifecycle, data recovery, and service incidents. Resolve missing records below to raise administrative control readiness.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('exercise')}
            className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            Review {metrics.openGapCount} Audit Gaps
          </button>
          <button
            type="button"
            onClick={() => exportExecutiveAuditCsv(state)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download Full CSV</span>
          </button>
        </div>
      </section>

      {/* Primary 4-Column KPI Strip */}
      <section aria-label="Operational KPIs" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={() => onNavigate(kpi.target)}
            className="text-left p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 transition-colors group"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {kpi.label}
              </span>
              <ArrowRight
                className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors"
                aria-hidden="true"
              />
            </div>
            <div className="mt-2 text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
              {kpi.value}
            </div>
            <div className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-snug">
              {kpi.detail}
            </div>
          </button>
        ))}
      </section>

      {/* Main Split: Administrative Gap Priority Queue + Domain Health Matrix */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Missing Information & Control Exceptions
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {gaps.length} live findings detected across 25 staff and {metrics.totalHardwareCount} hardware assets · {highGaps.length} high severity
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('exercise')}
              className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
            >
              Open Gap Exercise
            </button>
          </div>

          {gaps.length === 0 ? (
            <div className="p-8 text-center">
              <StatusText label="All administrative records and controls verified" tone="nominal" />
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                Zero missing serial numbers, dormant accounts, or unverified backup schedules remain.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {gaps.slice(0, 6).map((gap) => (
                <div
                  key={gap.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono text-slate-700 dark:text-slate-300">{gap.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{gap.domain}</span>
                      <span aria-hidden="true">·</span>
                      <StatusText
                        label={gap.severity}
                        tone={gap.severity === 'High' ? 'critical' : gap.severity === 'Medium' ? 'warning' : 'neutral'}
                      />
                    </div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {gap.title}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
                      {gap.missingOrBrokenInfo}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(gap.targetModule)}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
                  >
                    Resolve
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Governance Readiness & 3D Map Entry */}
        <div className="space-y-6">
          <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Administrative Control Readiness
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Combined data completeness & policy coverage
                </p>
              </div>
              <ShieldAlert className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
            </div>

            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                {metrics.readinessPct}%
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {metrics.establishedControls} / {metrics.totalControls} policies active
              </span>
            </div>

            <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all duration-300"
                style={{ width: `${metrics.readinessPct}%` }}
              />
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <div className="flex justify-between">
                <span>Software license utilization</span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-200">
                  {metrics.licenseUtilizationPct}% ({metrics.overAllocatedLicenses} over)
                </span>
              </div>
              <div className="flex justify-between">
                <span>Annual SaaS commitment</span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-200">
                  ${metrics.totalAnnualLicenseSpend.toLocaleString()}/yr
                </span>
              </div>
              <div className="flex justify-between">
                <span>Maintenance & downtime</span>
                <span className="font-mono tabular-nums text-slate-900 dark:text-slate-200">
                  ${metrics.totalMaintenanceSpend.toLocaleString()} · {metrics.totalDowntimeHours}h
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('topology')}
              className="w-full px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Inspect 3D System Dependency Map
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Recent Audit History
              </h2>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {state.auditLogs.slice(0, 5).map((log) => (
                <div key={log.id} className="px-5 py-3 space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{log.domain}</span>
                    <span className="font-mono tabular-nums">{log.timestamp}</span>
                  </div>
                  <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                    {log.action}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {log.target} · {log.actor}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
