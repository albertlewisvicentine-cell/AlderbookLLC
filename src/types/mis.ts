export type MisModuleId =
  | 'overview'
  | 'access'
  | 'assets'
  | 'backups'
  | 'incidents'
  | 'exercise'
  | 'topology';

export type Department =
  | 'Executive'
  | 'Finance & Admin'
  | 'Operations'
  | 'Sales & Marketing'
  | 'IT & Facilities';

export type AccountStatus =
  | 'Active'
  | 'Inactive'
  | 'Departed - Still Enabled';

export interface UserAccount {
  id: string;
  employeeName: string;
  email: string;
  department: Department;
  role: string;
  employmentType: 'Full-Time' | 'Contractor';
  status: AccountStatus;
  mfaEnabled: boolean;
  lastLoginDate: string;
  systems: string[];
  roleOwner: string;
}

export interface AccessRequest {
  id: string;
  userId: string;
  employeeName: string;
  requestType: 'New Access' | 'Role Change' | 'Password Reset' | 'Deactivation';
  targetSystem: string;
  requestedAt: string;
  status: 'Pending' | 'Approved' | 'Completed' | 'Denied';
  notes: string;
}

export interface SecurityAlert {
  id: string;
  timestamp: string;
  accountEmail: string;
  system: string;
  eventType: 'Unauthorized Attempt' | 'Dormant Login' | 'Privilege Anomaly';
  sourceIp: string;
  resolved: boolean;
  details: string;
}

export type AssetCategory = 'Computer' | 'Printer' | 'Server' | 'Networking';

export type AssetStatus =
  | 'In Use'
  | 'Spare'
  | 'Maintenance'
  | 'Needs Replacement'
  | 'Unassigned';

export interface HardwareAsset {
  id: string;
  assetTag: string;
  name: string;
  model: string;
  category: AssetCategory;
  serialNumber: string; // Empty string indicates missing administrative data
  assignedToUserId: string | null;
  assignedToName: string;
  department: Department | 'Shared Infrastructure' | 'IT Stock';
  purchaseDate: string;
  purchaseCost: number;
  ageMonths: number;
  replacementCost: number;
  maintenanceSpend: number;
  downtimeHours: number;
  status: AssetStatus;
  lastAuditDate: string; // Empty string indicates unverified physical inventory
}

export interface MaintenanceRecord {
  id: string;
  assetId: string;
  assetTag: string;
  date: string;
  description: string;
  cost: number;
  downtimeHours: number;
  vendor: string;
}

export interface SoftwareLicense {
  id: string;
  appName: string;
  vendor: string;
  category: string;
  seatsPurchased: number;
  seatsAssigned: number;
  annualCost: number;
  renewalDate: string;
  owner: string;
}

export type BackupStatus = 'Verified' | 'Warning' | 'Failed' | 'Missing';

export interface BackupPolicy {
  id: string;
  systemName: string;
  scope: string;
  frequency: string;
  rpoTarget: string;
  rtoTarget: string;
  lastRunDate: string;
  lastTestRestoreDate: string; // Empty indicates untested restore
  status: BackupStatus;
  owner: string;
  recoverySteps: string;
}

export type IncidentSeverity = 'Critical' | 'High' | 'Medium' | 'Low';
export type IncidentStatus = 'Open' | 'In Progress' | 'Resolved';

export interface IncidentTicket {
  id: string;
  title: string;
  category: 'Access' | 'Hardware' | 'Network' | 'Software' | 'Backup';
  severity: IncidentSeverity;
  affectedUser: string;
  linkedAssetId: string;
  openedAt: string;
  resolvedAt: string | null;
  resolutionHours: number | null;
  status: IncidentStatus;
  isRecurring: boolean;
  rootCause: string;
}

export interface ControlPolicy {
  id: string;
  domain: 'User Access' | 'IT Assets' | 'Backup & Recovery' | 'Incident Management';
  title: string;
  ownerRole: string;
  cadence: string;
  measurementKpi: string;
  established: boolean;
  lastReviewed: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  domain: 'User Access' | 'IT Assets' | 'Backup & Recovery' | 'Incident Management' | 'Governance';
  action: string;
  target: string;
  outcome: 'Completed' | 'Flagged' | 'Updated';
}

export interface MisState {
  companyName: string;
  users: UserAccount[];
  accessRequests: AccessRequest[];
  securityAlerts: SecurityAlert[];
  assets: HardwareAsset[];
  maintenanceLogs: MaintenanceRecord[];
  licenses: SoftwareLicense[];
  backups: BackupPolicy[];
  incidents: IncidentTicket[];
  controls: ControlPolicy[];
  auditLogs: AuditLogEntry[];
}

export interface AuditGapItem {
  id: string;
  domain: 'User Access' | 'IT Assets' | 'Backup & Recovery' | 'Incident Management';
  severity: 'High' | 'Medium' | 'Low';
  title: string;
  missingOrBrokenInfo: string;
  businessRisk: string;
  remediationAction: string;
  targetModule: MisModuleId;
}

export interface SbmNode {
  id: string;
  label: string;
  x: number;
  y: number;
  tier: number;
  score: number;
  domain?: MisModuleId;
  summary?: string;
}

export interface SbmEdge {
  source: string;
  target: string;
  s_ab: number;
}

export interface SbmGraphPayload {
  nodes: SbmNode[];
  edges: SbmEdge[];
}
