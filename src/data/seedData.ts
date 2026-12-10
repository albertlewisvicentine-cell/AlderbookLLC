import {
  AccessRequest,
  AuditLogEntry,
  BackupPolicy,
  ControlPolicy,
  Department,
  HardwareAsset,
  IncidentTicket,
  MaintenanceRecord,
  MisState,
  SecurityAlert,
  SoftwareLicense,
  UserAccount,
} from '../types/mis';

const USERS: UserAccount[] = [
  { id: 'USR-001', employeeName: 'Claire Bennett', email: 'c.bennett@alderbrook.io', department: 'Executive', role: 'Managing Director', employmentType: 'Full-Time', status: 'Active', mfaEnabled: true, lastLoginDate: '2026-12-02', systems: ['M365', 'QuickBooks', 'Slack', 'HubSpot', 'Asana'], roleOwner: 'Board / Claire Bennett' },
  { id: 'USR-002', employeeName: 'David Morales', email: 'd.morales@alderbrook.io', department: 'Executive', role: 'VP of Operations', employmentType: 'Full-Time', status: 'Active', mfaEnabled: true, lastLoginDate: '2026-12-02', systems: ['M365', 'Slack', 'HubSpot', 'Asana', 'Tailscale VPN'], roleOwner: 'Claire Bennett' },
  { id: 'USR-003', employeeName: 'Hannah Park', email: 'h.park@alderbrook.io', department: 'Finance & Admin', role: 'Controller', employmentType: 'Full-Time', status: 'Active', mfaEnabled: true, lastLoginDate: '2026-12-02', systems: ['M365', 'QuickBooks', 'Slack', 'Tailscale VPN'], roleOwner: 'Claire Bennett' },
  { id: 'USR-004', employeeName: 'Samuel Okafor', email: 's.okafor@alderbrook.io', department: 'Finance & Admin', role: 'Senior Accountant', employmentType: 'Full-Time', status: 'Active', mfaEnabled: true, lastLoginDate: '2026-12-01', systems: ['M365', 'QuickBooks', 'Slack'], roleOwner: 'Hannah Park' },
  { id: 'USR-005', employeeName: 'Nadia Kowalski', email: 'n.kowalski@alderbrook.io', department: 'Finance & Admin', role: 'Payroll & HR Specialist', employmentType: 'Full-Time', status: 'Active', mfaEnabled: true, lastLoginDate: '2026-12-02', systems: ['M365', 'QuickBooks', 'Slack', 'Asana'], roleOwner: 'Hannah Park' },
  { id: 'USR-006', employeeName: 'Trevor Lin', email: 't.lin@alderbrook.io', department: 'Finance & Admin', role: 'Procurement Coordinator', employmentType: 'Full-Time', status: 'Active', mfaEnabled: false, lastLoginDate: '2026-11-29', systems: ['M365', 'Slack', 'Asana'], roleOwner: 'Hannah Park' },
  { id: 'USR-007', employeeName: 'Priya Nair', email: 'p.nair@alderbrook.io', department: 'IT & Facilities', role: 'MIS & Systems Lead', employmentType: 'Full-Time', status: 'Active', mfaEnabled: true, lastLoginDate: '2026-12-02', systems: ['M365', 'QuickBooks', 'Slack', 'HubSpot', 'Asana', 'Tailscale VPN'], roleOwner: 'David Morales' },
  { id: 'USR-008', employeeName: 'Owen Gallagher', email: 'o.gallagher@alderbrook.io', department: 'IT & Facilities', role: 'IT Support Specialist', employmentType: 'Full-Time', status: 'Active', mfaEnabled: true, lastLoginDate: '2026-12-02', systems: ['M365', 'Slack', 'Asana', 'Tailscale VPN'], roleOwner: 'Priya Nair' },
  { id: 'USR-009', employeeName: 'Maya Alvarez', email: 'm.alvarez@alderbrook.io', department: 'IT & Facilities', role: 'Facilities & Asset Coordinator', employmentType: 'Full-Time', status: 'Active', mfaEnabled: true, lastLoginDate: '2026-12-01', systems: ['M365', 'Slack', 'Asana'], roleOwner: 'Priya Nair' },
  { id: 'USR-010', employeeName: 'Liam Chen', email: 'l.chen@alderbrook.io', department: 'IT & Facilities', role: 'Network Administrator', employmentType: 'Full-Time', status: 'Active', mfaEnabled: true, lastLoginDate: '2026-12-02', systems: ['M365', 'Slack', 'Tailscale VPN'], roleOwner: 'Priya Nair' },
  { id: 'USR-011', employeeName: 'Rachel Foster', email: 'r.foster@alderbrook.io', department: 'Operations', role: 'Operations Manager', employmentType: 'Full-Time', status: 'Active', mfaEnabled: true, lastLoginDate: '2026-12-02', systems: ['M365', 'Slack', 'Asana', 'HubSpot', 'Tailscale VPN'], roleOwner: 'David Morales' },
  { id: 'USR-012', employeeName: 'Jonas Becker', email: 'j.becker@alderbrook.io', department: 'Operations', role: 'Project Lead', employmentType: 'Full-Time', status: 'Active', mfaEnabled: true, lastLoginDate: '2026-12-01', systems: ['M365', 'Slack', 'Asana', 'Tailscale VPN'], roleOwner: 'Rachel Foster' },
  { id: 'USR-013', employeeName: 'Amara Mensah', email: 'a.mensah@alderbrook.io', department: 'Operations', role: 'Client Delivery Analyst', employmentType: 'Full-Time', status: 'Active', mfaEnabled: true, lastLoginDate: '2026-12-02', systems: ['M365', 'Slack', 'Asana', 'HubSpot'], roleOwner: 'Rachel Foster' },
  { id: 'USR-014', employeeName: 'Ethan Brooks', email: 'e.brooks@alderbrook.io', department: 'Operations', role: 'Field Implementation Lead', employmentType: 'Full-Time', status: 'Active', mfaEnabled: true, lastLoginDate: '2026-11-30', systems: ['M365', 'Slack', 'Asana', 'Tailscale VPN'], roleOwner: 'Rachel Foster' },
  { id: 'USR-015', employeeName: 'Sofia Rossi', email: 's.rossi@alderbrook.io', department: 'Operations', role: 'CAD & Technical Specialist', employmentType: 'Full-Time', status: 'Active', mfaEnabled: true, lastLoginDate: '2026-12-02', systems: ['M365', 'Slack', 'Asana', 'Tailscale VPN'], roleOwner: 'Rachel Foster' },
  { id: 'USR-016', employeeName: 'Caleb Wright', email: 'c.wright@alderbrook.io', department: 'Operations', role: 'CAD & Technical Specialist', employmentType: 'Full-Time', status: 'Active', mfaEnabled: true, lastLoginDate: '2026-12-01', systems: ['M365', 'Slack', 'Asana', 'Tailscale VPN'], roleOwner: 'Rachel Foster' },
  { id: 'USR-017', employeeName: 'Zoe Papadopoulos', email: 'z.papadopoulos@alderbrook.io', department: 'Operations', role: 'Quality Assurance Analyst', employmentType: 'Full-Time', status: 'Active', mfaEnabled: true, lastLoginDate: '2026-12-02', systems: ['M365', 'Slack', 'Asana'], roleOwner: 'Rachel Foster' },
  { id: 'USR-018', employeeName: 'Noah Takahashi', email: 'n.takahashi@alderbrook.io', department: 'Operations', role: 'Logistics Planner', employmentType: 'Full-Time', status: 'Active', mfaEnabled: false, lastLoginDate: '2026-11-28', systems: ['M365', 'Slack', 'Asana'], roleOwner: 'Rachel Foster' },
  { id: 'USR-019', employeeName: 'Grace Sullivan', email: 'g.sullivan@alderbrook.io', department: 'Operations', role: 'Client Onboarding Specialist', employmentType: 'Full-Time', status: 'Active', mfaEnabled: true, lastLoginDate: '2026-12-01', systems: ['M365', 'Slack', 'HubSpot', 'Asana'], roleOwner: 'Rachel Foster' },
  { id: 'USR-020', employeeName: 'Victor Silva', email: 'v.silva@alderbrook.io', department: 'Operations', role: 'Service Coordinator', employmentType: 'Full-Time', status: 'Active', mfaEnabled: true, lastLoginDate: '2026-12-02', systems: ['M365', 'Slack', 'Asana'], roleOwner: 'Rachel Foster' },
  { id: 'USR-021', employeeName: 'Lauren Kim', email: 'l.kim@alderbrook.io', department: 'Sales & Marketing', role: 'Sales Director', employmentType: 'Full-Time', status: 'Active', mfaEnabled: true, lastLoginDate: '2026-12-02', systems: ['M365', 'Slack', 'HubSpot', 'Asana'], roleOwner: 'Claire Bennett' },
  { id: 'USR-022', employeeName: 'Benjamin Hughes', email: 'b.hughes@alderbrook.io', department: 'Sales & Marketing', role: 'Account Executive', employmentType: 'Full-Time', status: 'Active', mfaEnabled: true, lastLoginDate: '2026-12-02', systems: ['M365', 'Slack', 'HubSpot'], roleOwner: 'Lauren Kim' },
  { id: 'USR-023', employeeName: 'Tessa Lindqvist', email: 't.lindqvist@alderbrook.io', department: 'Sales & Marketing', role: 'Account Executive', employmentType: 'Full-Time', status: 'Active', mfaEnabled: true, lastLoginDate: '2026-12-01', systems: ['M365', 'Slack', 'HubSpot'], roleOwner: 'Lauren Kim' },
  { id: 'USR-024', employeeName: 'Jordan Mercer', email: 'j.mercer@alderbrook.io', department: 'Sales & Marketing', role: 'Marketing Lead', employmentType: 'Full-Time', status: 'Active', mfaEnabled: true, lastLoginDate: '2026-12-02', systems: ['M365', 'Slack', 'HubSpot', 'Asana'], roleOwner: 'Lauren Kim' },
  { id: 'USR-025', employeeName: 'keiko.sato', email: 'k.sato@alderbrook.io', department: 'Sales & Marketing', role: 'Partnerships Associate', employmentType: 'Full-Time', status: 'Active', mfaEnabled: true, lastLoginDate: '2026-11-27', systems: ['M365', 'Slack', 'HubSpot'], roleOwner: 'Lauren Kim' },
  // Two non-active / departed accounts intentionally kept enabled to model realistic offboarding audit findings
  { id: 'USR-026', employeeName: 'Marcus Vance', email: 'm.vance@alderbrook.io', department: 'Finance & Admin', role: 'Former Staff Accountant (Departed Oct 16)', employmentType: 'Full-Time', status: 'Departed - Still Enabled', mfaEnabled: true, lastLoginDate: '2026-10-16', systems: ['M365', 'QuickBooks', 'Slack'], roleOwner: 'Hannah Park' },
  { id: 'USR-027', employeeName: 'Elena Rostova', email: 'e.rostova@ext-alderbrook.io', department: 'Operations', role: 'External CAD Consultant (Ended Nov 01)', employmentType: 'Contractor', status: 'Inactive', mfaEnabled: false, lastLoginDate: '2026-11-01', systems: ['Tailscale VPN', 'M365'], roleOwner: 'Unassigned' },
];

// Normalize Keiko Sato display name cleanly
USERS[24].employeeName = 'Keiko Sato';

const ACCESS_REQUESTS: AccessRequest[] = [
  { id: 'REQ-401', userId: 'USR-019', employeeName: 'Grace Sullivan', requestType: 'Role Change', targetSystem: 'QuickBooks (Read-Only Invoices)', requestedAt: '2026-11-30', status: 'Pending', notes: 'Needs invoice status lookup for client onboarding.' },
  { id: 'REQ-402', userId: 'USR-025', employeeName: 'Keiko Sato', requestType: 'New Access', targetSystem: 'Asana Business', requestedAt: '2026-12-01', status: 'Pending', notes: 'Partner launch tracking board.' },
  { id: 'REQ-403', userId: 'USR-018', employeeName: 'Noah Takahashi', requestType: 'Password Reset', targetSystem: 'M365 SSO', requestedAt: '2026-12-02', status: 'Pending', notes: 'Locked out after travel password expiration.' },
  { id: 'REQ-404', userId: 'USR-022', employeeName: 'Benjamin Hughes', requestType: 'Password Reset', targetSystem: 'HubSpot CRM', requestedAt: '2026-11-28', status: 'Completed', notes: 'Verified via helpdesk callback.' },
  { id: 'REQ-405', userId: 'USR-013', employeeName: 'Amara Mensah', requestType: 'New Access', targetSystem: 'Tailscale VPN', requestedAt: '2026-11-26', status: 'Approved', notes: 'Approved for hybrid remote work.' },
];

const SECURITY_ALERTS: SecurityAlert[] = [
  { id: 'SEC-901', timestamp: '2026-12-02 07:42', accountEmail: 'm.vance@alderbrook.io', system: 'QuickBooks Online', eventType: 'Dormant Login', sourceIp: '198.51.100.44', resolved: false, details: 'Login attempt against departed employee account 47 days post-exit.' },
  { id: 'SEC-902', timestamp: '2026-12-01 21:15', accountEmail: 'h.park@alderbrook.io', system: 'M365 Exchange', eventType: 'Unauthorized Attempt', sourceIp: '185.220.101.19', resolved: false, details: '5 failed password sprays blocked by conditional policy; MFA challenged.' },
  { id: 'SEC-903', timestamp: '2026-11-24 14:10', accountEmail: 'o.gallagher@alderbrook.io', system: 'Tailscale VPN', eventType: 'Privilege Anomaly', sourceIp: '10.42.0.18', resolved: true, details: 'Temporary admin elevation verified during switch maintenance.' },
];

// Generate exactly 30 Computers (WS-001 through WS-030) + 9 Infrastructure Assets
const workstationModels = [
  { model: 'Lenovo ThinkPad T14s Gen 5', cost: 1650, repl: 1750, age: 11 },
  { model: 'Apple MacBook Pro 14 M3', cost: 2150, repl: 2200, age: 14 },
  { model: 'Dell OptiPlex 7010 Tower', cost: 1180, repl: 1350, age: 52 },
  { model: 'Lenovo ThinkPad X1 Carbon', cost: 1890, repl: 1950, age: 28 },
  { model: 'Dell Precision 3660 CAD', cost: 2650, repl: 2800, age: 18 },
];

const COMPUTERS: HardwareAsset[] = Array.from({ length: 30 }, (_, idx) => {
  const num = idx + 1;
  const tag = `WS-${String(num).padStart(3, '0')}`;
  const spec = workstationModels[idx % workstationModels.length];
  const assignedUser = idx < 25 ? USERS[idx] : null;
  const isSpare = idx >= 25 && idx < 28;
  const isUnassigned = idx >= 28;
  const ageMonths = num === 3 || num === 8 || num === 13 || num === 23 ? 54 : spec.age;
  const needsReplacement = ageMonths >= 48;
  const missingSerial = num === 6 || num === 18 || num === 29;
  const unverifiedAudit = num === 6 || num === 14 || num === 29 || num === 30;
  const dept: Department | 'IT Stock' = assignedUser ? assignedUser.department : 'IT Stock';

  return {
    id: `AST-${String(num).padStart(3, '0')}`,
    assetTag: tag,
    name: assignedUser ? `${assignedUser.employeeName.split(' ')[0]}'s Workstation` : isSpare ? `Hot-Swap Spare #${num - 25}` : `Unclaimed Desktop #${num - 27}`,
    model: spec.model,
    category: 'Computer',
    serialNumber: missingSerial ? '' : `SN-AB${2022 + (idx % 4)}-${String(4100 + num * 17)}`,
    assignedToUserId: assignedUser ? assignedUser.id : null,
    assignedToName: assignedUser ? assignedUser.employeeName : isSpare ? 'IT Spare Pool' : 'Unassigned',
    department: dept,
    purchaseDate: needsReplacement ? '2022-05-14' : '2024-09-10',
    purchaseCost: spec.cost,
    ageMonths,
    replacementCost: spec.repl,
    maintenanceSpend: num === 3 ? 420 : num === 13 ? 310 : num === 15 ? 195 : 0,
    downtimeHours: num === 3 ? 6.5 : num === 13 ? 4.0 : 0,
    status: needsReplacement
      ? 'Needs Replacement'
      : isSpare
        ? 'Spare'
        : isUnassigned
          ? 'Unassigned'
          : 'In Use',
    lastAuditDate: unverifiedAudit ? '' : '2026-10-15',
  };
});

const INFRA_ASSETS: HardwareAsset[] = [
  { id: 'AST-031', assetTag: 'PRT-001', name: 'Main Office Multifunction', model: 'Ricoh IM C3010', category: 'Printer', serialNumber: 'SN-RC-88210', assignedToUserId: null, assignedToName: '2nd Floor Print Bay', department: 'Shared Infrastructure', purchaseDate: '2023-03-10', purchaseCost: 3400, ageMonths: 45, replacementCost: 3600, maintenanceSpend: 680, downtimeHours: 5.5, status: 'Maintenance', lastAuditDate: '2026-10-15' },
  { id: 'AST-032', assetTag: 'PRT-002', name: 'Finance Secure Laser', model: 'HP LaserJet Enterprise M507', category: 'Printer', serialNumber: 'SN-HP-55102', assignedToUserId: 'USR-003', assignedToName: 'Hannah Park (Finance)', department: 'Finance & Admin', purchaseDate: '2024-01-18', purchaseCost: 920, ageMonths: 35, replacementCost: 950, maintenanceSpend: 110, downtimeHours: 0, status: 'In Use', lastAuditDate: '2026-10-15' },
  { id: 'AST-033', assetTag: 'PRT-003', name: 'Operations Shipping Labeler', model: 'Zebra ZT411 Industrial', category: 'Printer', serialNumber: 'SN-ZB-19044', assignedToUserId: 'USR-018', assignedToName: 'Noah Takahashi', department: 'Operations', purchaseDate: '2024-06-05', purchaseCost: 1450, ageMonths: 30, replacementCost: 1550, maintenanceSpend: 0, downtimeHours: 0, status: 'In Use', lastAuditDate: '2026-10-15' },
  { id: 'AST-034', assetTag: 'PRT-004', name: 'CAD Large-Format Plotter', model: 'Canon imagePROGRAF TM-240', category: 'Printer', serialNumber: '', assignedToUserId: 'USR-015', assignedToName: 'Sofia Rossi', department: 'Operations', purchaseDate: '2023-11-22', purchaseCost: 2600, ageMonths: 37, replacementCost: 2750, maintenanceSpend: 240, downtimeHours: 1.5, status: 'In Use', lastAuditDate: '' },
  { id: 'AST-035', assetTag: 'SRV-FILE-01', name: 'Primary File & CAD Server', model: 'Dell PowerEdge T550', category: 'Server', serialNumber: 'SN-PE-99201', assignedToUserId: 'USR-007', assignedToName: 'Priya Nair', department: 'Shared Infrastructure', purchaseDate: '2023-07-01', purchaseCost: 6800, ageMonths: 41, replacementCost: 7500, maintenanceSpend: 450, downtimeHours: 1.0, status: 'In Use', lastAuditDate: '2026-11-01' },
  { id: 'AST-036', assetTag: 'SRV-APP-02', name: 'Local Backup & AD Replica', model: 'Synology RackStation RS1221+', category: 'Server', serialNumber: 'SN-SY-74012', assignedToUserId: 'USR-010', assignedToName: 'Liam Chen', department: 'Shared Infrastructure', purchaseDate: '2024-04-12', purchaseCost: 3900, ageMonths: 32, replacementCost: 4200, maintenanceSpend: 0, downtimeHours: 0, status: 'In Use', lastAuditDate: '2026-11-01' },
  { id: 'AST-037', assetTag: 'FW-PA-01', name: 'Perimeter Firewall', model: 'Fortinet FortiGate 60F', category: 'Networking', serialNumber: 'SN-FG-60F119', assignedToUserId: 'USR-010', assignedToName: 'Liam Chen', department: 'Shared Infrastructure', purchaseDate: '2024-02-20', purchaseCost: 1150, ageMonths: 34, replacementCost: 1300, maintenanceSpend: 0, downtimeHours: 0, status: 'In Use', lastAuditDate: '2026-11-01' },
  { id: 'AST-038', assetTag: 'SW-CORE-01', name: 'Core 48-Port PoE Switch', model: 'Ubiquiti UniFi Pro 48 PoE', category: 'Networking', serialNumber: 'SN-UI-48102', assignedToUserId: 'USR-010', assignedToName: 'Liam Chen', department: 'Shared Infrastructure', purchaseDate: '2023-08-19', purchaseCost: 1099, ageMonths: 40, replacementCost: 1200, maintenanceSpend: 0, downtimeHours: 0, status: 'In Use', lastAuditDate: '2026-11-01' },
  { id: 'AST-039', assetTag: 'AP-MESH-01', name: 'Office Wi-Fi Access Points (x3)', model: 'Ubiquiti U6 Pro Cluster', category: 'Networking', serialNumber: 'SN-UI-60033', assignedToUserId: 'USR-010', assignedToName: 'Liam Chen', department: 'Shared Infrastructure', purchaseDate: '2022-04-02', purchaseCost: 540, ageMonths: 56, replacementCost: 660, maintenanceSpend: 180, downtimeHours: 3.5, status: 'Needs Replacement', lastAuditDate: '2026-10-15' },
];

const MAINTENANCE_LOGS: MaintenanceRecord[] = [
  { id: 'MNT-201', assetId: 'AST-031', assetTag: 'PRT-001', date: '2026-11-28', description: 'Fuser assembly replacement and paper feed roller kit', cost: 680, downtimeHours: 5.5, vendor: 'Metro Print Systems' },
  { id: 'MNT-202', assetId: 'AST-003', assetTag: 'WS-003', date: '2026-11-19', description: 'NVMe SSD failure & OS re-image (recommended for replacement)', cost: 420, downtimeHours: 6.5, vendor: 'Internal IT / CDW' },
  { id: 'MNT-203', assetId: 'AST-013', assetTag: 'WS-013', date: '2026-11-05', description: 'Power supply replacement & thermal cleaning', cost: 310, downtimeHours: 4.0, vendor: 'Internal IT' },
  { id: 'MNT-204', assetId: 'AST-035', assetTag: 'SRV-FILE-01', date: '2026-10-22', description: 'RAID hot-spare drive swap and firmware patch', cost: 450, downtimeHours: 1.0, vendor: 'Dell ProSupport' },
  { id: 'MNT-205', assetId: 'AST-034', assetTag: 'PRT-004', date: '2026-10-12', description: 'Printhead alignment and cutter blade calibration', cost: 240, downtimeHours: 1.5, vendor: 'Canon Direct' },
];

const LICENSES: SoftwareLicense[] = [
  { id: 'LIC-01', appName: 'Microsoft 365 Business Premium', vendor: 'Microsoft', category: 'Productivity & Identity', seatsPurchased: 30, seatsAssigned: 27, annualCost: 7920, renewalDate: '2027-03-15', owner: 'Priya Nair' },
  { id: 'LIC-02', appName: 'QuickBooks Online Plus', vendor: 'Intuit', category: 'Accounting & Ledger', seatsPurchased: 5, seatsAssigned: 5, annualCost: 1188, renewalDate: '2027-01-10', owner: 'Hannah Park' },
  { id: 'LIC-03', appName: 'Slack Pro', vendor: 'Salesforce', category: 'Team Messaging', seatsPurchased: 25, seatsAssigned: 26, annualCost: 2625, renewalDate: '2027-02-01', owner: 'Priya Nair' },
  { id: 'LIC-04', appName: 'HubSpot Sales & Marketing Starter', vendor: 'HubSpot', category: 'CRM & Pipeline', seatsPurchased: 15, seatsAssigned: 10, annualCost: 5400, renewalDate: '2027-04-20', owner: 'Lauren Kim' },
  { id: 'LIC-05', appName: 'Asana Business', vendor: 'Asana', category: 'Project Delivery', seatsPurchased: 25, seatsAssigned: 21, annualCost: 6000, renewalDate: '2027-01-25', owner: 'Rachel Foster' },
  { id: 'LIC-06', appName: 'Tailscale Business', vendor: 'Tailscale', category: 'Zero-Trust VPN', seatsPurchased: 20, seatsAssigned: 13, annualCost: 1440, renewalDate: '2027-06-01', owner: 'Liam Chen' },
];

const BACKUPS: BackupPolicy[] = [
  { id: 'BKP-01', systemName: 'SRV-FILE-01 Company File Share', scope: '1.8 TB Client & Operational Docs', frequency: 'Daily Incremental + Weekly Full', rpoTarget: '24 hrs', rtoTarget: '4 hrs', lastRunDate: '2026-12-02', lastTestRestoreDate: '2026-11-15', status: 'Verified', owner: 'Liam Chen', recoverySteps: 'Mount immutable snapshot from SRV-APP-02 -> verify SHA-256 manifest -> restore SMB shares.' },
  { id: 'BKP-02', systemName: 'QuickBooks Ledger & Payroll Export', scope: 'General Ledger, AP/AR, Tax Records', frequency: 'Daily Encrypted Cloud Snapshot', rpoTarget: '12 hrs', rtoTarget: '2 hrs', lastRunDate: '2026-12-02', lastTestRestoreDate: '2026-10-30', status: 'Verified', owner: 'Hannah Park', recoverySteps: 'Download latest .QBB encrypted bundle from Finance vault -> restore into staging company file -> reconcile trial balance.' },
  { id: 'BKP-03', systemName: 'M365 Exchange, OneDrive & SharePoint', scope: '27 Mailboxes + Executive Drives', frequency: 'Every 6 Hours (SaaS Backup)', rpoTarget: '6 hrs', rtoTarget: '3 hrs', lastRunDate: '2026-12-02', lastTestRestoreDate: '', status: 'Warning', owner: 'Priya Nair', recoverySteps: 'Trigger point-in-time mailbox restore in SaaS backup console -> verify folder ACLs.' },
  { id: 'BKP-04', systemName: 'Finance Shared Drive & Contracts', scope: '140 GB Sensitive Financial PDFs', frequency: 'Daily Nightly Sync', rpoTarget: '24 hrs', rtoTarget: '4 hrs', lastRunDate: '2026-11-28', lastTestRestoreDate: '2026-09-12', status: 'Failed', owner: 'Hannah Park', recoverySteps: 'Check locked file handle on SRV-FILE-01 -> rerun VSS shadow copy -> verify hash checksum.' },
  { id: 'BKP-05', systemName: 'HubSpot CRM & Deal Export', scope: 'Customer Contacts, Deals, Notes', frequency: 'Weekly CSV + API Snapshot', rpoTarget: '7 days', rtoTarget: '6 hrs', lastRunDate: '2026-11-29', lastTestRestoreDate: '', status: 'Warning', owner: 'Lauren Kim', recoverySteps: 'Import CSV snapshot via HubSpot Admin import wizard with Record ID deduplication.' },
  { id: 'BKP-06', systemName: 'Engineering CAD Workstations (WS-015, WS-016)', scope: 'Local 3D Assemblies & Drafting Cache', frequency: 'Unscheduled (Manual Only)', rpoTarget: '24 hrs', rtoTarget: '4 hrs', lastRunDate: '', lastTestRestoreDate: '', status: 'Missing', owner: 'Unassigned', recoverySteps: 'Install endpoint backup agent on WS-015 and WS-016 -> point daily sync to SRV-APP-02.' },
  { id: 'BKP-07', systemName: 'HR & Personnel Archive', scope: 'Employee Contracts & Reviews', frequency: 'Daily Encrypted Offsite', rpoTarget: '24 hrs', rtoTarget: '4 hrs', lastRunDate: '2026-12-02', lastTestRestoreDate: '2026-11-20', status: 'Verified', owner: 'Nadia Kowalski', recoverySteps: 'Decrypt archive using hardware YubiKey -> restore to restricted HR SharePoint site.' },
  { id: 'BKP-08', systemName: 'FortiGate & Core Switch Configs', scope: 'VLANs, Firewall Rules, VPN Keys', frequency: 'Weekly + Pre-Change', rpoTarget: '7 days', rtoTarget: '1 hr', lastRunDate: '2026-12-01', lastTestRestoreDate: '2026-11-10', status: 'Verified', owner: 'Liam Chen', recoverySteps: 'Upload signed .conf file via FortiGate serial console -> verify WAN & VPN tunnels.' },
];

const INCIDENTS: IncidentTicket[] = [
  { id: 'INC-1041', title: 'Departed staff account accessed QuickBooks', category: 'Access', severity: 'Critical', affectedUser: 'Marcus Vance', linkedAssetId: 'LIC-02', openedAt: '2026-12-02 07:50', resolvedAt: null, resolutionHours: null, status: 'Open', isRecurring: false, rootCause: 'Offboarding checklist was not completed when employee exited on Oct 16.' },
  { id: 'INC-1040', title: '2nd Floor Ricoh printer offline / fuser fault', category: 'Hardware', severity: 'High', affectedUser: 'Operations Team', linkedAssetId: 'PRT-001', openedAt: '2026-12-01 09:15', resolvedAt: null, resolutionHours: null, status: 'In Progress', isRecurring: true, rootCause: 'Heavy print volume exceeding maintenance cycle; replacement parts ordered.' },
  { id: 'INC-1039', title: 'Finance Shared Drive nightly backup verification failed', category: 'Backup', severity: 'High', affectedUser: 'Hannah Park', linkedAssetId: 'SRV-FILE-01', openedAt: '2026-11-29 06:30', resolvedAt: null, resolutionHours: null, status: 'Open', isRecurring: false, rootCause: 'Open spreadsheet lock held by remote session prevented VSS snapshot.' },
  { id: 'INC-1038', title: 'Office Wi-Fi drops in East Conference Room', category: 'Network', severity: 'Medium', affectedUser: 'Sales Team', linkedAssetId: 'AP-MESH-01', openedAt: '2026-11-27 14:20', resolvedAt: '2026-11-27 16:50', resolutionHours: 2.5, status: 'Resolved', isRecurring: true, rootCause: 'Aging U6 Pro cluster dropping 5GHz clients under load; flagged for replacement.' },
  { id: 'INC-1037', title: 'Outlook profile corruption on OptiPlex desktop', category: 'Software', severity: 'Medium', affectedUser: 'Hannah Park', linkedAssetId: 'WS-003', openedAt: '2026-11-22 10:05', resolvedAt: '2026-11-22 12:35', resolutionHours: 2.5, status: 'Resolved', isRecurring: true, rootCause: 'Aging SSD bad sectors causing OST cache corruption.' },
  { id: 'INC-1036', title: 'Slack Pro seat limit exceeded during onboarding', category: 'Software', severity: 'Low', affectedUser: 'Keiko Sato', linkedAssetId: 'LIC-03', openedAt: '2026-11-20 11:00', resolvedAt: '2026-11-20 12:15', resolutionHours: 1.25, status: 'Resolved', isRecurring: false, rootCause: 'Departed user seats not reclaimed prior to new hire provisioning.' },
  { id: 'INC-1035', title: 'Tailscale VPN DNS resolution timeout', category: 'Network', severity: 'Medium', affectedUser: 'Ethan Brooks', linkedAssetId: 'FW-PA-01', openedAt: '2026-11-18 08:40', resolvedAt: '2026-11-18 10:10', resolutionHours: 1.5, status: 'Resolved', isRecurring: true, rootCause: 'Split-DNS forwarder cache needed TTL tuning.' },
  { id: 'INC-1034', title: 'Workstation WS-003 NVMe boot failure', category: 'Hardware', severity: 'High', affectedUser: 'Hannah Park', linkedAssetId: 'WS-003', openedAt: '2026-11-19 08:10', resolvedAt: '2026-11-19 14:40', resolutionHours: 6.5, status: 'Resolved', isRecurring: false, rootCause: '4.5-year-old SSD hardware failure; scheduled for Q1 workstation refresh.' },
  { id: 'INC-1033', title: 'Power supply surge shutdown on WS-013', category: 'Hardware', severity: 'Medium', affectedUser: 'Amara Mensah', linkedAssetId: 'WS-013', openedAt: '2026-11-05 13:00', resolvedAt: '2026-11-05 17:00', resolutionHours: 4.0, status: 'Resolved', isRecurring: false, rootCause: 'PSU capacitor failure on 54-month-old tower.' },
  { id: 'INC-1032', title: 'M365 MFA token lock after device replacement', category: 'Access', severity: 'Low', affectedUser: 'Benjamin Hughes', linkedAssetId: 'WS-022', openedAt: '2026-11-02 09:30', resolvedAt: '2026-11-02 10:15', resolutionHours: 0.75, status: 'Resolved', isRecurring: false, rootCause: 'User swapped phone without exporting authenticator backup.' },
];

const CONTROLS: ControlPolicy[] = [
  { id: 'CTL-01', domain: 'User Access', title: 'Same-Day Employee Offboarding & Account Revocation', ownerRole: 'HR & MIS Lead', cadence: 'Per Termination Event', measurementKpi: '0 active accounts for departed personnel', established: false, lastReviewed: '2026-11-01' },
  { id: 'CTL-02', domain: 'User Access', title: 'Mandatory Multi-Factor Authentication (MFA) Enforcement', ownerRole: 'MIS & Systems Lead', cadence: 'Weekly Audit', measurementKpi: '100% active user MFA enrollment', established: false, lastReviewed: '2026-11-15' },
  { id: 'CTL-03', domain: 'User Access', title: 'Quarterly Role & Permission Authorization Review', ownerRole: 'Department Managers', cadence: 'Quarterly', measurementKpi: '100% role owners documented', established: true, lastReviewed: '2026-10-15' },
  { id: 'CTL-04', domain: 'IT Assets', title: 'Hardware Serial Number & Custody Sign-Off Registry', ownerRole: 'Facilities & Asset Coordinator', cadence: 'Upon Receipt / Monthly', measurementKpi: '100% assets tagged with serial & owner', established: false, lastReviewed: '2026-10-15' },
  { id: 'CTL-05', domain: 'IT Assets', title: '48-Month Workstation Lifecycle & Replacement Budgeting', ownerRole: 'Controller & MIS Lead', cadence: 'Semi-Annual', measurementKpi: 'Replacement budget reserved 6 months ahead', established: true, lastReviewed: '2026-11-10' },
  { id: 'CTL-06', domain: 'IT Assets', title: 'Software License Seat Reconciliation & True-Up', ownerRole: 'MIS & Procurement', cadence: 'Monthly', measurementKpi: '0 over-allocated SaaS subscriptions', established: false, lastReviewed: '2026-11-01' },
  { id: 'CTL-07', domain: 'Backup & Recovery', title: 'Automated Endpoint & Server Backup Coverage', ownerRole: 'Network Administrator', cadence: 'Daily Automated', measurementKpi: '100% critical systems & CAD endpoints covered', established: false, lastReviewed: '2026-11-20' },
  { id: 'CTL-08', domain: 'Backup & Recovery', title: '90-Day Documented Test Restore Verification', ownerRole: 'MIS & Systems Lead', cadence: 'Quarterly', measurementKpi: '100% backup policies test-restored <= 90 days', established: false, lastReviewed: '2026-10-01' },
  { id: 'CTL-09', domain: 'Incident Management', title: 'Incident SLA Triage & Root Cause Documentation', ownerRole: 'IT Support Specialist', cadence: 'Continuous / Weekly', measurementKpi: 'MTTR <= 4 hrs for High/Critical incidents', established: true, lastReviewed: '2026-11-28' },
  { id: 'CTL-10', domain: 'Incident Management', title: 'Recurring Failure Escalation to Asset Replacement', ownerRole: 'MIS Lead & VP Ops', cadence: 'Monthly Review', measurementKpi: 'Hardware with >= 2 incidents flagged for refresh', established: true, lastReviewed: '2026-11-28' },
];

const AUDIT_LOGS: AuditLogEntry[] = [
  { id: 'LOG-812', timestamp: '2026-12-02 07:50', actor: 'Security Monitor', domain: 'User Access', action: 'Flagged dormant login attempt on departed account', target: 'Marcus Vance (QuickBooks)', outcome: 'Flagged' },
  { id: 'LOG-811', timestamp: '2026-12-01 16:30', actor: 'Priya Nair', domain: 'IT Assets', action: 'Logged maintenance repair on multifunction printer', target: 'PRT-001 ($680)', outcome: 'Updated' },
  { id: 'LOG-810', timestamp: '2026-11-29 06:35', actor: 'Backup Scheduler', domain: 'Backup & Recovery', action: 'Verification failed due to locked file handle', target: 'BKP-04 Finance Shared Drive', outcome: 'Flagged' },
  { id: 'LOG-809', timestamp: '2026-11-28 11:20', actor: 'Owen Gallagher', domain: 'User Access', action: 'Completed password reset request', target: 'Benjamin Hughes (HubSpot)', outcome: 'Completed' },
  { id: 'LOG-808', timestamp: '2026-11-27 16:50', actor: 'Liam Chen', domain: 'Incident Management', action: 'Resolved Wi-Fi drop incident INC-1038', target: 'AP-MESH-01 (2.5h)', outcome: 'Completed' },
];

export const INITIAL_MIS_STATE: MisState = {
  companyName: 'Alderbrook Services LLC',
  users: USERS,
  accessRequests: ACCESS_REQUESTS,
  securityAlerts: SECURITY_ALERTS,
  assets: [...COMPUTERS, ...INFRA_ASSETS],
  maintenanceLogs: MAINTENANCE_LOGS,
  licenses: LICENSES,
  backups: BACKUPS,
  incidents: INCIDENTS,
  controls: CONTROLS,
  auditLogs: AUDIT_LOGS,
};

const STORAGE_KEY = 'alderbrook_mis_state_v1';

export function loadMisState(): MisState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(INITIAL_MIS_STATE);
    const parsed = JSON.parse(raw) as MisState;
    if (!parsed.users || !parsed.assets || !parsed.backups || !parsed.incidents) {
      return structuredClone(INITIAL_MIS_STATE);
    }
    return parsed;
  } catch {
    return structuredClone(INITIAL_MIS_STATE);
  }
}

export function saveMisState(state: MisState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export function resetMisState(): MisState {
  const fresh = structuredClone(INITIAL_MIS_STATE);
  saveMisState(fresh);
  return fresh;
}
