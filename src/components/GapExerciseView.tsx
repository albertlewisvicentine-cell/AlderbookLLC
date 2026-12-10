import { ArrowRight, CheckSquare, Download, FileSpreadsheet, RotateCcw, Square } from 'lucide-react';
import React from 'react';
import { MisModuleId, MisState } from '../types/mis';
import { MisMetrics, deriveAuditGaps } from '../utils/auditGapEngine';
import {
  exportDomainCsv,
  exportExecutiveAuditCsv,
  exportSbmTopologyJson,
} from '../utils/exportReport';
import { StatusText } from './StatusText';

interface GapExerciseViewProps {
  state: MisState;
  metrics: MisMetrics;
  onToggleControl: (controlId: string) => void;
  onNavigate: (module: MisModuleId) => void;
  onResetBaseline: () => void;
}

export const GapExerciseView: React.FC<GapExerciseViewProps> = ({
  state,
  metrics,
  onToggleControl,
  onNavigate,
  onResetBaseline,
}) => {
  const gaps = deriveAuditGaps(state);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Practical MIS Assignment · 25 Employees · 30 Computers · 6 Business Applications
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Administrative Controls &amp; Gap Analysis Exercise
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Establish governance controls, resolve missing inventory and access records across operational modules, and export management reports for executive review.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onResetBaseline}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Exercise Baseline</span>
          </button>
          <button
            type="button"
            onClick={() => exportExecutiveAuditCsv(state)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export Executive Report</span>
          </button>
        </div>
      </div>

      {/* Progress Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Overall Control Readiness</div>
          <div className="mt-1 text-2xl font-semibold font-mono tabular-nums">{metrics.readinessPct}%</div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Updates live as records and controls are remediated
          </div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Missing Information &amp; Data Gaps</div>
          <div className="mt-1 text-2xl font-semibold font-mono tabular-nums">{gaps.length}</div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Derived automatically from live MIS records
          </div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Policies Established</div>
          <div className="mt-1 text-2xl font-semibold font-mono tabular-nums">
            {metrics.establishedControls} / {metrics.totalControls}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Across Access, Assets, Backups, Incidents
          </div>
        </div>
      </div>

      {/* Part 1: Live Missing Information Register */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            01. Identified Missing Information &amp; Control Findings
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Each finding shows what administrative data is missing, the business risk, and the module where it can be corrected.
          </p>
        </div>

        {gaps.length === 0 ? (
          <div className="p-8 text-center">
            <StatusText label="Zero open audit gaps detected" tone="nominal" />
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              All employee access records, hardware serials, backup test restores, and critical tickets are verified.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[880px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">Finding</th>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">Missing / Broken Information</th>
                  <th className="py-3 px-4">Business Risk</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {gaps.map((g) => (
                  <tr key={g.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 align-top">
                    <td className="py-3 px-4">
                      <div className="font-mono text-slate-500 dark:text-slate-400">
                        {g.id} · {g.domain}
                      </div>
                      <div className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                        {g.title}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <StatusText
                        label={g.severity}
                        tone={g.severity === 'High' ? 'critical' : g.severity === 'Medium' ? 'warning' : 'neutral'}
                      />
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300 max-w-xs">
                      {g.missingOrBrokenInfo}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400 max-w-xs">
                      {g.businessRisk}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onNavigate(g.targetModule)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        <span>Fix in Module</span>
                        <ArrowRight className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Part 2: Administrative Control Matrix */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            02. Administrative Control Matrix &amp; Ownership
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Standard operating controls defining accountability, review cadence, and measurable KPIs.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Established</th>
                <th className="py-3 px-4">Control Policy</th>
                <th className="py-3 px-4">Domain</th>
                <th className="py-3 px-4">Owner Role</th>
                <th className="py-3 px-4">Cadence</th>
                <th className="py-3 px-4">Measurement KPI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {state.controls.map((ctl) => (
                <tr key={ctl.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => onToggleControl(ctl.id)}
                      className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-200 hover:text-blue-600"
                      aria-label={`Toggle control ${ctl.id}`}
                    >
                      {ctl.established ? (
                        <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400" />
                      )}
                      <span className="font-mono">{ctl.id}</span>
                    </button>
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                    {ctl.title}
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{ctl.domain}</td>
                  <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{ctl.ownerRole}</td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{ctl.cadence}</td>
                  <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{ctl.measurementKpi}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Part 3: Reporting System Exports */}
      <section className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            03. Management Reporting &amp; Excel-Compatible Exports
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Download structured CSV workbooks for spreadsheet auditing or export the live system topology for 3D visualization.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <button
            type="button"
            onClick={() => exportExecutiveAuditCsv(state)}
            className="flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
            <span>Full Audit CSV</span>
          </button>
          <button
            type="button"
            onClick={() => exportDomainCsv('access', state)}
            className="flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
            <span>User Access CSV</span>
          </button>
          <button
            type="button"
            onClick={() => exportDomainCsv('assets', state)}
            className="flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
            <span>IT Assets CSV</span>
          </button>
          <button
            type="button"
            onClick={() => exportDomainCsv('backups', state)}
            className="flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Backups CSV</span>
          </button>
          <button
            type="button"
            onClick={() => exportSbmTopologyJson(state)}
            className="flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>SBM 3D JSON</span>
          </button>
        </div>
      </section>
    </div>
  );
};
