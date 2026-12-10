import { MisState } from '../types/mis';
import { computeMisMetrics, deriveAuditGaps, buildMisSbmGraph } from './auditGapEngine';

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function csvCell(value: unknown): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportExecutiveAuditCsv(state: MisState): void {
  const metrics = computeMisMetrics(state);
  const gaps = deriveAuditGaps(state);
  const lines: string[] = [];

  lines.push('ALDERBROOK SERVICES LLC - MIS EXECUTIVE AUDIT & CONTROL REPORT');
  lines.push(`Generated,${new Date().toISOString()}`);
  lines.push(`Control Readiness,${metrics.readinessPct}%`);
  lines.push(`Open Audit Gaps,${metrics.openGapCount}`);
  lines.push('');

  lines.push('SECTION 1: KEY PERFORMANCE INDICATORS');
  lines.push('Domain,Metric,Value');
  lines.push(`User Access,Active Accounts,${metrics.activeAccounts}`);
  lines.push(`User Access,Inactive / Risk Accounts,${metrics.inactiveOrRiskAccounts}`);
  lines.push(`User Access,Open Security Alerts,${metrics.openSecurityAlerts}`);
  lines.push(`User Access,Pending Access Requests,${metrics.pendingAccessRequests}`);
  lines.push(`IT Assets,Total Computers,${metrics.totalComputers}`);
  lines.push(`IT Assets,Total Equipment Value,$${metrics.totalEquipmentValue}`);
  lines.push(`IT Assets,Maintenance Spend,$${metrics.totalMaintenanceSpend}`);
  lines.push(`IT Assets,Equipment Downtime Hours,${metrics.totalDowntimeHours}`);
  lines.push(`IT Assets,Software License Utilization,${metrics.licenseUtilizationPct}%`);
  lines.push(`IT Assets,Upcoming Replacement Cost,$${metrics.upcomingReplacementCost}`);
  lines.push(`Backups,Verified Backups,${metrics.verifiedBackups}/${metrics.totalBackups}`);
  lines.push(`Incidents,Open Incidents,${metrics.openIncidents}`);
  lines.push(`Incidents,Average Resolution Time (hrs),${metrics.avgResolutionHours}`);
  lines.push('');

  lines.push('SECTION 2: IDENTIFIED ADMINISTRATIVE & DATA GAPS');
  lines.push('Gap ID,Domain,Severity,Finding,Missing/Broken Info,Business Risk,Recommended Action');
  for (const g of gaps) {
    lines.push(
      [g.id, g.domain, g.severity, g.title, g.missingOrBrokenInfo, g.businessRisk, g.remediationAction]
        .map(csvCell)
        .join(',')
    );
  }
  lines.push('');

  lines.push('SECTION 3: USER ACCESS REGISTER');
  lines.push('ID,Employee,Email,Department,Role,Status,MFA,Last Login,Systems,Role Owner');
  for (const u of state.users) {
    lines.push(
      [
        u.id,
        u.employeeName,
        u.email,
        u.department,
        u.role,
        u.status,
        u.mfaEnabled ? 'Yes' : 'No',
        u.lastLoginDate,
        u.systems.join('; '),
        u.roleOwner,
      ]
        .map(csvCell)
        .join(',')
    );
  }
  lines.push('');

  lines.push('SECTION 4: IT HARDWARE & ASSET INVENTORY');
  lines.push('Asset Tag,Name,Category,Model,Serial Number,Assigned To,Status,Purchase Cost,Age (Months),Replacement Cost,Last Audit');
  for (const a of state.assets) {
    lines.push(
      [
        a.assetTag,
        a.name,
        a.category,
        a.model,
        a.serialNumber || 'MISSING',
        a.assignedToName,
        a.status,
        a.purchaseCost,
        a.ageMonths,
        a.replacementCost,
        a.lastAuditDate || 'UNVERIFIED',
      ]
        .map(csvCell)
        .join(',')
    );
  }

  triggerDownload('alderbrook-mis-audit-report.csv', lines.join('\n'), 'text/csv;charset=utf-8;');
}

export function exportDomainCsv(
  domain: 'access' | 'assets' | 'backups' | 'incidents',
  state: MisState
): void {
  const lines: string[] = [];
  if (domain === 'access') {
    lines.push('ID,Employee,Email,Department,Role,Type,Status,MFA,Last Login,Systems,Owner');
    state.users.forEach((u) =>
      lines.push(
        [
          u.id,
          u.employeeName,
          u.email,
          u.department,
          u.role,
          u.employmentType,
          u.status,
          u.mfaEnabled ? 'Enabled' : 'Disabled',
          u.lastLoginDate,
          u.systems.join('; '),
          u.roleOwner,
        ]
          .map(csvCell)
          .join(',')
      )
    );
    triggerDownload('alderbrook-user-access.csv', lines.join('\n'), 'text/csv;charset=utf-8;');
  } else if (domain === 'assets') {
    lines.push('Tag,Name,Category,Model,Serial Number,Assigned To,Department,Status,Value,Maintenance,Downtime Hrs,Age Months,Last Audit');
    state.assets.forEach((a) =>
      lines.push(
        [
          a.assetTag,
          a.name,
          a.category,
          a.model,
          a.serialNumber || 'MISSING',
          a.assignedToName,
          a.department,
          a.status,
          a.purchaseCost,
          a.maintenanceSpend,
          a.downtimeHours,
          a.ageMonths,
          a.lastAuditDate || 'UNVERIFIED',
        ]
          .map(csvCell)
          .join(',')
      )
    );
    triggerDownload('alderbrook-it-assets.csv', lines.join('\n'), 'text/csv;charset=utf-8;');
  } else if (domain === 'backups') {
    lines.push('ID,System,Scope,Frequency,RPO,RTO,Last Run,Last Test Restore,Status,Owner');
    state.backups.forEach((b) =>
      lines.push(
        [
          b.id,
          b.systemName,
          b.scope,
          b.frequency,
          b.rpoTarget,
          b.rtoTarget,
          b.lastRunDate || 'NEVER',
          b.lastTestRestoreDate || 'UNTESTED',
          b.status,
          b.owner,
        ]
          .map(csvCell)
          .join(',')
      )
    );
    triggerDownload('alderbrook-backup-compliance.csv', lines.join('\n'), 'text/csv;charset=utf-8;');
  } else {
    lines.push('Ticket ID,Title,Category,Severity,Affected User,Asset,Opened,Resolved,Resolution Hrs,Status,Recurring,Root Cause');
    state.incidents.forEach((i) =>
      lines.push(
        [
          i.id,
          i.title,
          i.category,
          i.severity,
          i.affectedUser,
          i.linkedAssetId,
          i.openedAt,
          i.resolvedAt || '',
          i.resolutionHours ?? '',
          i.status,
          i.isRecurring ? 'Yes' : 'No',
          i.rootCause,
        ]
          .map(csvCell)
          .join(',')
      )
    );
    triggerDownload('alderbrook-incidents.csv', lines.join('\n'), 'text/csv;charset=utf-8;');
  }
}

export function exportSbmTopologyJson(state: MisState): void {
  const metrics = computeMisMetrics(state);
  const payload = buildMisSbmGraph(state, metrics);
  const cleanPayload = {
    nodes: payload.nodes.map(({ id, label, x, y, tier, score }) => ({
      id,
      label,
      x,
      y,
      tier,
      score,
    })),
    edges: payload.edges,
  };
  triggerDownload(
    'alderbrook-mis-sbm-topology.json',
    JSON.stringify(cleanPayload, null, 2),
    'application/json;charset=utf-8;'
  );
}
