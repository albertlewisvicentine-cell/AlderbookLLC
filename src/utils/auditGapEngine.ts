import { AuditGapItem, MisState, SbmEdge, SbmGraphPayload, SbmNode } from '../types/mis';

export interface MisMetrics {
  // User Access
  totalAccounts: number;
  activeAccounts: number;
  inactiveOrRiskAccounts: number;
  departedEnabledCount: number;
  mfaMissingCount: number;
  openSecurityAlerts: number;
  pendingAccessRequests: number;
  pendingPasswordResets: number;

  // IT Assets & Licenses
  totalComputers: number;
  totalHardwareCount: number;
  totalEquipmentValue: number;
  totalMaintenanceSpend: number;
  totalDowntimeHours: number;
  upcomingReplacementCost: number;
  assetsNeedingReplacement: number;
  missingSerialCount: number;
  unverifiedAuditCount: number;
  licenseUtilizationPct: number;
  overAllocatedLicenses: number;
  totalAnnualLicenseSpend: number;

  // Backups
  totalBackups: number;
  verifiedBackups: number;
  untestedRestores: number;
  missingOrFailedBackups: number;
  backupCompliancePct: number;

  // Incidents
  totalIncidents: number;
  openIncidents: number;
  criticalOrHighOpen: number;
  recurringIncidents: number;
  avgResolutionHours: number;

  // Overall Governance
  establishedControls: number;
  totalControls: number;
  openGapCount: number;
  readinessPct: number;
}

export function computeMisMetrics(state: MisState): MisMetrics {
  const activeAccounts = state.users.filter((u) => u.status === 'Active').length;
  const departedEnabledCount = state.users.filter((u) => u.status === 'Departed - Still Enabled').length;
  const inactiveOrRiskAccounts = state.users.filter((u) => u.status !== 'Active').length;
  const mfaMissingCount = state.users.filter((u) => u.status === 'Active' && !u.mfaEnabled).length;
  const openSecurityAlerts = state.securityAlerts.filter((a) => !a.resolved).length;
  const pendingAccessRequests = state.accessRequests.filter((r) => r.status === 'Pending').length;
  const pendingPasswordResets = state.accessRequests.filter(
    (r) => r.requestType === 'Password Reset' && r.status === 'Pending'
  ).length;

  const computers = state.assets.filter((a) => a.category === 'Computer');
  const totalEquipmentValue = state.assets.reduce((sum, a) => sum + a.purchaseCost, 0);
  const totalMaintenanceSpend = state.assets.reduce((sum, a) => sum + a.maintenanceSpend, 0);
  const totalDowntimeHours = state.assets.reduce((sum, a) => sum + a.downtimeHours, 0);
  const replacementAssets = state.assets.filter(
    (a) => a.status === 'Needs Replacement' || a.ageMonths >= 48
  );
  const upcomingReplacementCost = replacementAssets.reduce((sum, a) => sum + a.replacementCost, 0);
  const missingSerialCount = state.assets.filter((a) => !a.serialNumber.trim()).length;
  const unverifiedAuditCount = state.assets.filter((a) => !a.lastAuditDate.trim()).length;

  const totalSeatsPurchased = state.licenses.reduce((s, l) => s + l.seatsPurchased, 0);
  const totalSeatsAssigned = state.licenses.reduce((s, l) => s + l.seatsAssigned, 0);
  const licenseUtilizationPct =
    totalSeatsPurchased > 0 ? Math.round((totalSeatsAssigned / totalSeatsPurchased) * 100) : 0;
  const overAllocatedLicenses = state.licenses.filter((l) => l.seatsAssigned > l.seatsPurchased).length;
  const totalAnnualLicenseSpend = state.licenses.reduce((s, l) => s + l.annualCost, 0);

  const totalBackups = state.backups.length;
  const verifiedBackups = state.backups.filter((b) => b.status === 'Verified').length;
  const untestedRestores = state.backups.filter((b) => !b.lastTestRestoreDate.trim()).length;
  const missingOrFailedBackups = state.backups.filter(
    (b) => b.status === 'Failed' || b.status === 'Missing'
  ).length;
  const backupCompliancePct =
    totalBackups > 0 ? Math.round((verifiedBackups / totalBackups) * 100) : 0;

  const openIncidentsList = state.incidents.filter((i) => i.status !== 'Resolved');
  const criticalOrHighOpen = openIncidentsList.filter(
    (i) => i.severity === 'Critical' || i.severity === 'High'
  ).length;
  const recurringIncidents = state.incidents.filter((i) => i.isRecurring).length;
  const resolvedWithHours = state.incidents.filter((i) => i.resolutionHours !== null);
  const avgResolutionHours =
    resolvedWithHours.length > 0
      ? Number(
          (
            resolvedWithHours.reduce((s, i) => s + (i.resolutionHours ?? 0), 0) /
            resolvedWithHours.length
          ).toFixed(1)
        )
      : 0;

  const establishedControls = state.controls.filter((c) => c.established).length;
  const totalControls = state.controls.length;

  const gaps = deriveAuditGaps(state);
  const maxPenalty = 16;
  const dataScore = Math.max(0, 1 - gaps.length / maxPenalty);
  const controlScore = totalControls > 0 ? establishedControls / totalControls : 1;
  const readinessPct = Math.round((dataScore * 0.6 + controlScore * 0.4) * 100);

  return {
    totalAccounts: state.users.length,
    activeAccounts,
    inactiveOrRiskAccounts,
    departedEnabledCount,
    mfaMissingCount,
    openSecurityAlerts,
    pendingAccessRequests,
    pendingPasswordResets,
    totalComputers: computers.length,
    totalHardwareCount: state.assets.length,
    totalEquipmentValue,
    totalMaintenanceSpend,
    totalDowntimeHours,
    upcomingReplacementCost,
    assetsNeedingReplacement: replacementAssets.length,
    missingSerialCount,
    unverifiedAuditCount,
    licenseUtilizationPct,
    overAllocatedLicenses,
    totalAnnualLicenseSpend,
    totalBackups,
    verifiedBackups,
    untestedRestores,
    missingOrFailedBackups,
    backupCompliancePct,
    totalIncidents: state.incidents.length,
    openIncidents: openIncidentsList.length,
    criticalOrHighOpen,
    recurringIncidents,
    avgResolutionHours,
    establishedControls,
    totalControls,
    openGapCount: gaps.length,
    readinessPct,
  };
}

export function deriveAuditGaps(state: MisState): AuditGapItem[] {
  const gaps: AuditGapItem[] = [];

  const departedEnabled = state.users.filter((u) => u.status === 'Departed - Still Enabled');
  if (departedEnabled.length > 0) {
    gaps.push({
      id: 'GAP-USR-01',
      domain: 'User Access',
      severity: 'High',
      title: `${departedEnabled.length} departed employee account(s) still active`,
      missingOrBrokenInfo: departedEnabled.map((u) => `${u.employeeName} (${u.systems.join(', ')})`).join('; '),
      businessRisk: 'Former staff retain live financial and email access, creating unauthorized disclosure risk.',
      remediationAction: 'Revoke all system sessions and deactivate departed account(s) in User Access.',
      targetModule: 'access',
    });
  }

  const dormantContractors = state.users.filter(
    (u) => u.status === 'Inactive' && (u.systems.length > 0 || u.roleOwner === 'Unassigned')
  );
  if (dormantContractors.length > 0) {
    gaps.push({
      id: 'GAP-USR-02',
      domain: 'User Access',
      severity: 'Medium',
      title: `${dormantContractors.length} inactive contractor account(s) with unrevoked permissions`,
      missingOrBrokenInfo: dormantContractors.map((u) => `${u.employeeName} — Owner: ${u.roleOwner}`).join('; '),
      businessRisk: 'Unowned contractor credentials bypass periodic department manager access reviews.',
      remediationAction: 'Assign a role owner or strip VPN/M365 entitlements in User Access.',
      targetModule: 'access',
    });
  }

  const noMfaUsers = state.users.filter((u) => u.status === 'Active' && !u.mfaEnabled);
  if (noMfaUsers.length > 0) {
    gaps.push({
      id: 'GAP-USR-03',
      domain: 'User Access',
      severity: 'High',
      title: `${noMfaUsers.length} active employee(s) missing Multi-Factor Authentication`,
      missingOrBrokenInfo: noMfaUsers.map((u) => u.employeeName).join(', '),
      businessRisk: 'Single-factor credentials expose M365 and operational systems to credential stuffing.',
      remediationAction: 'Enforce MFA enrollment for listed active employees.',
      targetModule: 'access',
    });
  }

  const openSecAlerts = state.securityAlerts.filter((a) => !a.resolved);
  if (openSecAlerts.length > 0) {
    gaps.push({
      id: 'GAP-USR-04',
      domain: 'User Access',
      severity: 'High',
      title: `${openSecAlerts.length} unresolved unauthorized access / anomalous login alert(s)`,
      missingOrBrokenInfo: openSecAlerts.map((a) => `${a.accountEmail} on ${a.system}`).join('; '),
      businessRisk: 'Uninvestigated login anomalies may indicate active credential compromise.',
      remediationAction: 'Investigate source IP, force password rotation, and mark alert resolved.',
      targetModule: 'access',
    });
  }

  const missingSerials = state.assets.filter((a) => !a.serialNumber.trim());
  if (missingSerials.length > 0) {
    gaps.push({
      id: 'GAP-AST-01',
      domain: 'IT Assets',
      severity: 'Medium',
      title: `${missingSerials.length} hardware asset(s) missing manufacturer serial numbers`,
      missingOrBrokenInfo: missingSerials.map((a) => `${a.assetTag} (${a.model})`).join(', '),
      businessRisk: 'Impossible to file warranty claims, insurance recovery, or verify physical custody.',
      remediationAction: 'Record serial numbers and verify custody in IT Assets & Licenses.',
      targetModule: 'assets',
    });
  }

  const unverifiedAssets = state.assets.filter((a) => !a.lastAuditDate.trim() || a.status === 'Unassigned');
  if (unverifiedAssets.length > 0) {
    gaps.push({
      id: 'GAP-AST-02',
      domain: 'IT Assets',
      severity: 'Low',
      title: `${unverifiedAssets.length} asset(s) missing physical audit date or employee assignment`,
      missingOrBrokenInfo: unverifiedAssets.map((a) => `${a.assetTag} (${a.status})`).join(', '),
      businessRisk: 'Unclaimed hardware creates ghost inventory and inaccurate depreciation schedules.',
      remediationAction: 'Confirm physical location and assign custody or move to Spare pool.',
      targetModule: 'assets',
    });
  }

  const overSeats = state.licenses.filter((l) => l.seatsAssigned > l.seatsPurchased);
  if (overSeats.length > 0) {
    gaps.push({
      id: 'GAP-AST-03',
      domain: 'IT Assets',
      severity: 'Medium',
      title: `${overSeats.length} software application(s) over-allocated beyond purchased seats`,
      missingOrBrokenInfo: overSeats.map((l) => `${l.appName}: ${l.seatsAssigned}/${l.seatsPurchased} seats`).join('; '),
      businessRisk: 'License compliance exposure and unplanned true-up charges on renewal.',
      remediationAction: 'Reclaim inactive user seats or purchase additional seats in Software Licenses.',
      targetModule: 'assets',
    });
  }

  const missingBackups = state.backups.filter((b) => b.status === 'Missing' || b.status === 'Failed');
  if (missingBackups.length > 0) {
    gaps.push({
      id: 'GAP-BKP-01',
      domain: 'Backup & Recovery',
      severity: 'High',
      title: `${missingBackups.length} critical backup job(s) failed or unscheduled`,
      missingOrBrokenInfo: missingBackups.map((b) => `${b.systemName} (${b.status})`).join('; '),
      businessRisk: 'Data loss exposure exceeding company RPO/RTO targets for finance and CAD engineering.',
      remediationAction: 'Assign owner, enable automated schedule, and run manual verification.',
      targetModule: 'backups',
    });
  }

  const untestedBackups = state.backups.filter((b) => !b.lastTestRestoreDate.trim());
  if (untestedBackups.length > 0) {
    gaps.push({
      id: 'GAP-BKP-02',
      domain: 'Backup & Recovery',
      severity: 'Medium',
      title: `${untestedBackups.length} backup polic(ies) have no documented test restore`,
      missingOrBrokenInfo: untestedBackups.map((b) => b.systemName).join(', '),
      businessRisk: 'Unverified backups frequently fail during real emergency recovery.',
      remediationAction: 'Execute a sandbox test restore and record verification date in Backup Compliance.',
      targetModule: 'backups',
    });
  }

  const openCriticalIncidents = state.incidents.filter(
    (i) => i.status !== 'Resolved' && (i.severity === 'Critical' || i.severity === 'High')
  );
  if (openCriticalIncidents.length > 0) {
    gaps.push({
      id: 'GAP-INC-01',
      domain: 'Incident Management',
      severity: 'High',
      title: `${openCriticalIncidents.length} Critical/High severity incident(s) remain unresolved`,
      missingOrBrokenInfo: openCriticalIncidents.map((i) => `${i.id}: ${i.title}`).join('; '),
      businessRisk: 'Active operational disruption impacting finance security and shared office productivity.',
      remediationAction: 'Triage root cause and document resolution in Incident Management.',
      targetModule: 'incidents',
    });
  }

  return gaps;
}

/**
 * Generates an SBM 3D Navigator graph directly from live MIS health metrics.
 * Higher score (0..1) places nodes closer to the foreground within their tier:
 * z = tier * 100 + 100 * (1 - score)
 */
export function buildMisSbmGraph(state: MisState, metrics: MisMetrics): SbmGraphPayload {
  const clampScore = (v: number) => Number(Math.max(0.15, Math.min(1, v)).toFixed(2));

  const accessScore = clampScore(
    1 - (metrics.departedEnabledCount * 0.22 + metrics.mfaMissingCount * 0.1 + metrics.openSecurityAlerts * 0.15)
  );
  const assetScore = clampScore(
    1 - (metrics.missingSerialCount * 0.08 + metrics.unverifiedAuditCount * 0.05 + metrics.overAllocatedLicenses * 0.15)
  );
  const backupScore = clampScore(metrics.backupCompliancePct / 100);
  const incidentScore = clampScore(1 - metrics.openIncidents * 0.12 - metrics.criticalOrHighOpen * 0.1);

  const nodes: SbmNode[] = [
    {
      id: 'MIS-CORE',
      label: 'Central MIS Hub',
      x: 0,
      y: 0,
      tier: 0,
      score: clampScore(metrics.readinessPct / 100),
      domain: 'overview',
      summary: `Control Readiness ${metrics.readinessPct}% · ${metrics.openGapCount} active audit gaps`,
    },
    // Tier 1: Four Primary MIS Pillars
    {
      id: 'DOM-USR',
      label: 'User Access',
      x: -185,
      y: 125,
      tier: 1,
      score: accessScore,
      domain: 'access',
      summary: `${metrics.activeAccounts} active · ${metrics.departedEnabledCount} departed-open · ${metrics.pendingAccessRequests} requests`,
    },
    {
      id: 'DOM-AST',
      label: 'IT Assets',
      x: 185,
      y: 125,
      tier: 1,
      score: assetScore,
      domain: 'assets',
      summary: `${metrics.totalComputers} computers · ${metrics.missingSerialCount} missing serials · $${metrics.totalEquipmentValue.toLocaleString()}`,
    },
    {
      id: 'DOM-BKP',
      label: 'Backup & Recovery',
      x: -175,
      y: -135,
      tier: 1,
      score: backupScore,
      domain: 'backups',
      summary: `${metrics.verifiedBackups}/${metrics.totalBackups} verified · ${metrics.untestedRestores} untested restores`,
    },
    {
      id: 'DOM-INC',
      label: 'Incidents',
      x: 175,
      y: -135,
      tier: 1,
      score: incidentScore,
      domain: 'incidents',
      summary: `${metrics.openIncidents} open · MTTR ${metrics.avgResolutionHours}h · ${metrics.recurringIncidents} recurring`,
    },

    // Tier 2: Core Business Systems & Infrastructure
    {
      id: 'SYS-M365',
      label: 'Microsoft 365',
      x: -310,
      y: 230,
      tier: 2,
      score: clampScore(1 - metrics.mfaMissingCount * 0.14),
      domain: 'access',
      summary: `Identity & Mail · ${metrics.mfaMissingCount} users missing MFA`,
    },
    {
      id: 'SYS-QBO',
      label: 'QuickBooks Online',
      x: -110,
      y: 265,
      tier: 2,
      score: clampScore(1 - metrics.departedEnabledCount * 0.35),
      domain: 'access',
      summary: `Finance Ledger · ${metrics.departedEnabledCount > 0 ? 'Departed access flag' : 'Controls verified'}`,
    },
    {
      id: 'SYS-WRK',
      label: '30 Workstations',
      x: 120,
      y: 265,
      tier: 2,
      score: clampScore(1 - (metrics.missingSerialCount + metrics.assetsNeedingReplacement) * 0.08),
      domain: 'assets',
      summary: `${metrics.assetsNeedingReplacement} units >= 48 mo · $${metrics.upcomingReplacementCost.toLocaleString()} replacement`,
    },
    {
      id: 'SYS-SAAS',
      label: 'SaaS Licenses (6)',
      x: 325,
      y: 220,
      tier: 2,
      score: clampScore(1 - metrics.overAllocatedLicenses * 0.25),
      domain: 'assets',
      summary: `${metrics.licenseUtilizationPct}% seat utilization · $${metrics.totalAnnualLicenseSpend.toLocaleString()}/yr`,
    },
    {
      id: 'SYS-FILE',
      label: 'SRV-FILE-01',
      x: -315,
      y: -225,
      tier: 2,
      score: clampScore(state.backups.find((b) => b.id === 'BKP-04')?.status === 'Verified' ? 0.94 : 0.62),
      domain: 'backups',
      summary: 'Company File Server & Finance Share',
    },
    {
      id: 'SYS-CAD',
      label: 'CAD Endpoints',
      x: -120,
      y: -275,
      tier: 2,
      score: clampScore(state.backups.find((b) => b.id === 'BKP-06')?.status === 'Verified' ? 0.92 : 0.45),
      domain: 'backups',
      summary: 'WS-015 & WS-016 Engineering Drafting',
    },
    {
      id: 'SYS-NET',
      label: 'Network & Wi-Fi',
      x: 125,
      y: -275,
      tier: 2,
      score: clampScore(state.assets.find((a) => a.assetTag === 'AP-MESH-01')?.status === 'In Use' ? 0.9 : 0.68),
      domain: 'incidents',
      summary: 'FortiGate FW-PA-01 · Core Switch · AP-MESH-01',
    },
    {
      id: 'SYS-PRT',
      label: 'Print Fleet (4)',
      x: 320,
      y: -220,
      tier: 2,
      score: clampScore(state.assets.find((a) => a.assetTag === 'PRT-001')?.status === 'In Use' ? 0.9 : 0.64),
      domain: 'incidents',
      summary: 'PRT-001 Maintenance & Plotter Registry',
    },

    // Tier 3: Governance Audit Controls & Active Risk Nodes
    {
      id: 'GAP-OFF',
      label: 'Offboarding Gap',
      x: -235,
      y: 365,
      tier: 3,
      score: departedEnabledScore(metrics.departedEnabledCount),
      domain: 'exercise',
      summary: `${metrics.departedEnabledCount} departed account(s) still enabled`,
    },
    {
      id: 'GAP-SER',
      label: 'Serial Registry',
      x: 245,
      y: 360,
      tier: 3,
      score: clampScore(1 - metrics.missingSerialCount * 0.2),
      domain: 'exercise',
      summary: `${metrics.missingSerialCount} assets missing serial numbers`,
    },
    {
      id: 'GAP-RST',
      label: 'Test Restores',
      x: -245,
      y: -365,
      tier: 3,
      score: clampScore(1 - metrics.untestedRestores * 0.2),
      domain: 'exercise',
      summary: `${metrics.untestedRestores} backup policies awaiting test restore`,
    },
    {
      id: 'GAP-REC',
      label: 'Recurring Faults',
      x: 245,
      y: -365,
      tier: 3,
      score: clampScore(1 - metrics.recurringIncidents * 0.12),
      domain: 'exercise',
      summary: `${metrics.recurringIncidents} recurring hardware/network incidents`,
    },
  ];

  const edges: SbmEdge[] = [
    { source: 'MIS-CORE', target: 'DOM-USR', s_ab: 0.97 },
    { source: 'MIS-CORE', target: 'DOM-AST', s_ab: 0.96 },
    { source: 'MIS-CORE', target: 'DOM-BKP', s_ab: 0.94 },
    { source: 'MIS-CORE', target: 'DOM-INC', s_ab: 0.95 },

    { source: 'DOM-USR', target: 'SYS-M365', s_ab: 0.93 },
    { source: 'DOM-USR', target: 'SYS-QBO', s_ab: 0.88 },
    { source: 'DOM-USR', target: 'SYS-SAAS', s_ab: 0.84 },
    { source: 'SYS-QBO', target: 'GAP-OFF', s_ab: 0.86 },
    { source: 'SYS-M365', target: 'GAP-OFF', s_ab: 0.83 },

    { source: 'DOM-AST', target: 'SYS-WRK', s_ab: 0.94 },
    { source: 'DOM-AST', target: 'SYS-SAAS', s_ab: 0.91 },
    { source: 'SYS-WRK', target: 'GAP-SER', s_ab: 0.85 },

    { source: 'DOM-BKP', target: 'SYS-FILE', s_ab: 0.92 },
    { source: 'DOM-BKP', target: 'SYS-CAD', s_ab: 0.83 },
    { source: 'SYS-FILE', target: 'GAP-RST', s_ab: 0.84 },
    { source: 'SYS-CAD', target: 'GAP-RST', s_ab: 0.81 },

    { source: 'DOM-INC', target: 'SYS-NET', s_ab: 0.89 },
    { source: 'DOM-INC', target: 'SYS-PRT', s_ab: 0.87 },
    { source: 'SYS-NET', target: 'GAP-REC', s_ab: 0.84 },
    { source: 'SYS-PRT', target: 'GAP-REC', s_ab: 0.82 },

    // Cross-domain operational dependencies
    { source: 'SYS-WRK', target: 'SYS-CAD', s_ab: 0.78 },
    { source: 'SYS-QBO', target: 'SYS-FILE', s_ab: 0.76 },
    { source: 'DOM-USR', target: 'DOM-INC', s_ab: 0.81 },
    { source: 'DOM-AST', target: 'DOM-INC', s_ab: 0.83 },
  ];

  return { nodes, edges };
}

function departedEnabledScore(count: number): number {
  if (count === 0) return 0.96;
  return Number(Math.max(0.25, 0.85 - count * 0.25).toFixed(2));
}
