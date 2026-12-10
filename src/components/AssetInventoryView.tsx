import { Download, Plus, Search, Wrench } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import {
  AssetCategory,
  AssetStatus,
  HardwareAsset,
  MaintenanceRecord,
  MisState,
} from '../types/mis';
import { MisMetrics } from '../utils/auditGapEngine';
import { exportDomainCsv } from '../utils/exportReport';
import { StatusText } from './StatusText';

interface AssetInventoryViewProps {
  state: MisState;
  metrics: MisMetrics;
  onAddAsset: (asset: Omit<HardwareAsset, 'id'>) => void;
  onUpdateAssetRecord: (
    assetId: string,
    patch: Partial<Pick<HardwareAsset, 'serialNumber' | 'assignedToName' | 'assignedToUserId' | 'status' | 'lastAuditDate'>>
  ) => void;
  onLogMaintenance: (record: Omit<MaintenanceRecord, 'id'>) => void;
  onUpdateLicenseSeats: (licenseId: string, seatsPurchased: number, seatsAssigned: number) => void;
}

export const AssetInventoryView: React.FC<AssetInventoryViewProps> = ({
  state,
  metrics,
  onAddAsset,
  onUpdateAssetRecord,
  onLogMaintenance,
  onUpdateLicenseSeats,
}) => {
  const [subTab, setSubTab] = useState<'hardware' | 'licenses' | 'maintenance'>('hardware');
  const [categoryFilter, setCategoryFilter] = useState<'All' | AssetCategory>('All');
  const [gapOnly, setGapOnly] = useState(false);
  const [search, setSearch] = useState('');

  // Modals
  const [editingAsset, setEditingAsset] = useState<HardwareAsset | null>(null);
  const [editSerial, setEditSerial] = useState('');
  const [editUserId, setEditUserId] = useState('');
  const [editStatus, setEditStatus] = useState<AssetStatus>('In Use');
  const [markAudited, setMarkAudited] = useState(true);

  const [showAddAsset, setShowAddAsset] = useState(false);
  const [newTag, setNewTag] = useState('');
  const [newName, setNewName] = useState('');
  const [newModel, setNewModel] = useState('');
  const [newCat, setNewCat] = useState<AssetCategory>('Computer');
  const [newSerial, setNewSerial] = useState('');
  const [newCost, setNewCost] = useState('1650');

  const [showMaintModal, setShowMaintModal] = useState(false);
  const [maintAssetId, setMaintAssetId] = useState(state.assets[0]?.id ?? '');
  const [maintDesc, setMaintDesc] = useState('');
  const [maintCost, setMaintCost] = useState('250');
  const [maintDowntime, setMaintDowntime] = useState('1.5');
  const [maintVendor, setMaintVendor] = useState('Internal IT');

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.assets.filter((a) => {
      if (categoryFilter !== 'All' && a.category !== categoryFilter) return false;
      if (gapOnly && a.serialNumber.trim() && a.lastAuditDate.trim() && a.status !== 'Unassigned' && a.status !== 'Needs Replacement') {
        return false;
      }
      if (!q) return true;
      return (
        a.assetTag.toLowerCase().includes(q) ||
        a.model.toLowerCase().includes(q) ||
        a.assignedToName.toLowerCase().includes(q) ||
        a.serialNumber.toLowerCase().includes(q)
      );
    });
  }, [state.assets, categoryFilter, gapOnly, search]);

  const openEditModal = (asset: HardwareAsset) => {
    setEditingAsset(asset);
    setEditSerial(asset.serialNumber);
    setEditUserId(asset.assignedToUserId ?? '');
    setEditStatus(asset.status);
    setMarkAudited(true);
  };

  const handleSaveAssetEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAsset) return;
    const matchedUser = state.users.find((u) => u.id === editUserId);
    onUpdateAssetRecord(editingAsset.id, {
      serialNumber: editSerial.trim(),
      assignedToUserId: matchedUser ? matchedUser.id : null,
      assignedToName: matchedUser
        ? matchedUser.employeeName
        : editStatus === 'Spare'
          ? 'IT Spare Pool'
          : 'Unassigned',
      status: editStatus,
      lastAuditDate: markAudited ? '2026-12-02' : editingAsset.lastAuditDate,
    });
    setEditingAsset(null);
  };

  const handleCreateAsset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTag.trim() || !newModel.trim()) return;
    const cost = Math.max(0, Number(newCost) || 0);
    onAddAsset({
      assetTag: newTag.trim().toUpperCase(),
      name: newName.trim() || `${newCat} Unit`,
      model: newModel.trim(),
      category: newCat,
      serialNumber: newSerial.trim(),
      assignedToUserId: null,
      assignedToName: 'IT Spare Pool',
      department: 'IT Stock',
      purchaseDate: '2026-12-02',
      purchaseCost: cost,
      ageMonths: 0,
      replacementCost: Math.round(cost * 1.05),
      maintenanceSpend: 0,
      downtimeHours: 0,
      status: 'Spare',
      lastAuditDate: '2026-12-02',
    });
    setNewTag('');
    setNewName('');
    setNewModel('');
    setNewSerial('');
    setShowAddAsset(false);
  };

  const handleCreateMaintenance = (e: React.FormEvent) => {
    e.preventDefault();
    const asset = state.assets.find((a) => a.id === maintAssetId);
    if (!asset || !maintDesc.trim()) return;
    onLogMaintenance({
      assetId: asset.id,
      assetTag: asset.assetTag,
      date: '2026-12-02',
      description: maintDesc.trim(),
      cost: Math.max(0, Number(maintCost) || 0),
      downtimeHours: Math.max(0, Number(maintDowntime) || 0),
      vendor: maintVendor.trim() || 'Internal IT',
    });
    setMaintDesc('');
    setShowMaintModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            IT Asset & Inventory Lifecycle
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Hardware serial registry, software seat utilization, repair costs, and replacement forecasting
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportDomainCsv('assets', state)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setShowMaintModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Log Repair</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddAsset(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Register Asset</span>
          </button>
        </div>
      </div>

      {/* Measurements Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Equipment Value</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums">
            ${metrics.totalEquipmentValue.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {metrics.totalComputers} computers · {metrics.totalHardwareCount - metrics.totalComputers} infra units
          </div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Maintenance & Downtime</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums">
            ${metrics.totalMaintenanceSpend.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {metrics.totalDowntimeHours} hrs cumulative downtime
          </div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">License Utilization</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums">
            {metrics.licenseUtilizationPct}%
          </div>
          <div className="mt-1 text-xs text-amber-700 dark:text-amber-400">
            {metrics.overAllocatedLicenses} over-allocated · ${metrics.totalAnnualLicenseSpend.toLocaleString()}/yr
          </div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">Upcoming Replacement Cost</div>
          <div className="mt-1 text-xl font-semibold font-mono tabular-nums">
            ${metrics.upcomingReplacementCost.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {metrics.assetsNeedingReplacement} units &ge; 48 months · {metrics.missingSerialCount} missing serials
          </div>
        </div>
      </div>

      {/* Sub-Tabs & Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 self-start">
          <button
            type="button"
            onClick={() => setSubTab('hardware')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              subTab === 'hardware'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Hardware Registry ({state.assets.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('licenses')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              subTab === 'licenses'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Software Licenses ({state.licenses.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('maintenance')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              subTab === 'maintenance'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Maintenance Log ({state.maintenanceLogs.length})
          </button>
        </div>

        {subTab === 'hardware' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tag, serial, assignee..."
                className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 w-52"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'All' | AssetCategory)}
              aria-label="Filter hardware category"
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
            >
              <option value="All">All Categories</option>
              <option value="Computer">Computers (30)</option>
              <option value="Printer">Printers</option>
              <option value="Server">Servers</option>
              <option value="Networking">Networking</option>
            </select>
            <button
              type="button"
              onClick={() => setGapOnly((v) => !v)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                gapOnly
                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                  : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              {gapOnly ? 'Showing Flagged Only' : 'Filter Flagged / Missing'}
            </button>
          </div>
        )}
      </div>

      {/* Hardware Table */}
      {subTab === 'hardware' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[920px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Asset Tag & Model</th>
                <th className="py-3 px-4">Serial Number</th>
                <th className="py-3 px-4">Assigned To</th>
                <th className="py-3 px-4 text-right">Value</th>
                <th className="py-3 px-4 text-right">Age</th>
                <th className="py-3 px-4">Last Audit</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {filteredAssets.map((asset) => {
                const missingSerial = !asset.serialNumber.trim();
                const missingAudit = !asset.lastAuditDate.trim();
                return (
                  <tr key={asset.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-4">
                      <div className="font-mono font-medium text-slate-900 dark:text-slate-100">
                        {asset.assetTag} · <span className="font-sans font-normal text-slate-600 dark:text-slate-400">{asset.category}</span>
                      </div>
                      <div className="text-slate-600 dark:text-slate-400">{asset.model}</div>
                    </td>
                    <td className="py-2.5 px-4 font-mono">
                      {missingSerial ? (
                        <StatusText label="Missing Serial" tone="critical" />
                      ) : (
                        <span className="text-slate-700 dark:text-slate-300">{asset.serialNumber}</span>
                      )}
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="text-slate-900 dark:text-slate-100">{asset.assignedToName}</div>
                      <div className="text-slate-500 dark:text-slate-400">{asset.department}</div>
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                      ${asset.purchaseCost.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {asset.ageMonths} mo
                    </td>
                    <td className="py-2.5 px-4 font-mono tabular-nums">
                      {missingAudit ? (
                        <StatusText label="Unverified" tone="warning" />
                      ) : (
                        <span className="text-slate-600 dark:text-slate-400">{asset.lastAuditDate}</span>
                      )}
                    </td>
                    <td className="py-2.5 px-4">
                      <StatusText
                        label={asset.status}
                        tone={
                          asset.status === 'In Use' || asset.status === 'Spare'
                            ? 'nominal'
                            : asset.status === 'Needs Replacement' || asset.status === 'Maintenance'
                              ? 'warning'
                              : 'critical'
                        }
                      />
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openEditModal(asset)}
                        className="px-2.5 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        Verify / Edit
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Software Licenses Table */}
      {subTab === 'licenses' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Application</th>
                <th className="py-3 px-4">Owner</th>
                <th className="py-3 px-4 text-right">Purchased Seats</th>
                <th className="py-3 px-4 text-right">Assigned Seats</th>
                <th className="py-3 px-4 text-right">Utilization</th>
                <th className="py-3 px-4 text-right">Annual Cost</th>
                <th className="py-3 px-4">Renewal</th>
                <th className="py-3 px-4 text-right">Reconcile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {state.licenses.map((lic) => {
                const util = Math.round((lic.seatsAssigned / lic.seatsPurchased) * 100);
                const over = lic.seatsAssigned > lic.seatsPurchased;
                return (
                  <tr key={lic.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900 dark:text-slate-100">{lic.appName}</div>
                      <div className="text-slate-500 dark:text-slate-400">{lic.vendor} · {lic.category}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{lic.owner}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{lic.seatsPurchased}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">{lic.seatsAssigned}</td>
                    <td className="py-3 px-4 text-right">
                      <StatusText
                        label={`${util}%${over ? ' (Over)' : ''}`}
                        tone={over ? 'critical' : util < 70 ? 'warning' : 'nominal'}
                      />
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      ${lic.annualCost.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {lic.renewalDate}
                    </td>
                    <td className="py-3 px-4 text-right space-x-1.5">
                      {over && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateLicenseSeats(lic.id, lic.seatsPurchased, lic.seatsPurchased)
                          }
                          className="px-2.5 py-1 rounded-md bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap"
                        >
                          Reclaim Unused
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateLicenseSeats(lic.id, lic.seatsPurchased + 1, lic.seatsAssigned)
                        }
                        className="px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Add 1 purchased seat"
                      >
                        +1 Seat
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Maintenance History Table */}
      {subTab === 'maintenance' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[740px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Asset Tag</th>
                <th className="py-3 px-4">Repair & Maintenance Work</th>
                <th className="py-3 px-4">Vendor</th>
                <th className="py-3 px-4 text-right">Downtime</th>
                <th className="py-3 px-4 text-right">Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {state.maintenanceLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {log.date}
                  </td>
                  <td className="py-3 px-4 font-mono font-medium text-slate-900 dark:text-slate-100">
                    {log.assetTag}
                  </td>
                  <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{log.description}</td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-400">{log.vendor}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                    {log.downtimeHours}h
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    ${log.cost.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal: Verify / Edit Asset */}
      {editingAsset && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveAssetEdit}
            className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Audit & Update {editingAsset.assetTag}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">{editingAsset.model}</p>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Manufacturer Serial Number
                </label>
                <input
                  type="text"
                  value={editSerial}
                  onChange={(e) => setEditSerial(e.target.value)}
                  placeholder="Enter verified serial (e.g. SN-AB2025-9941)"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Assigned Employee
                </label>
                <select
                  value={editUserId}
                  onChange={(e) => setEditUserId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="">Unassigned / IT Spare Pool</option>
                  {state.users
                    .filter((u) => u.status === 'Active')
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.employeeName} ({u.department})
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Asset Lifecycle Status
                </label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as AssetStatus)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  <option value="In Use">In Use</option>
                  <option value="Spare">Spare</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Needs Replacement">Needs Replacement</option>
                  <option value="Unassigned">Unassigned</option>
                </select>
              </div>
              <label className="flex items-center gap-2 pt-1 text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={markAudited}
                  onChange={(e) => setMarkAudited(e.target.checked)}
                />
                <span>Record physical custody audit completed today (2026-12-02)</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingAsset(null)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700"
              >
                Save Asset Audit
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Register New Asset */}
      {showAddAsset && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateAsset}
            className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Register New Hardware Asset
            </h3>
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Asset Tag</label>
                  <input
                    type="text"
                    required
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    placeholder="WS-031"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Category</label>
                  <select
                    value={newCat}
                    onChange={(e) => setNewCat(e.target.value as AssetCategory)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  >
                    <option value="Computer">Computer</option>
                    <option value="Printer">Printer</option>
                    <option value="Server">Server</option>
                    <option value="Networking">Networking</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Model</label>
                <input
                  type="text"
                  required
                  value={newModel}
                  onChange={(e) => setNewModel(e.target.value)}
                  placeholder="Lenovo ThinkPad T14s Gen 5"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Serial Number</label>
                  <input
                    type="text"
                    value={newSerial}
                    onChange={(e) => setNewSerial(e.target.value)}
                    placeholder="SN-AB2026-..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Purchase Cost ($)</label>
                  <input
                    type="number"
                    value={newCost}
                    onChange={(e) => setNewCost(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Friendly Name</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Hot-Swap Reserve Laptop"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddAsset(false)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700"
              >
                Save Asset
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Log Maintenance */}
      {showMaintModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateMaintenance}
            className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Log Hardware Maintenance or Repair
            </h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Asset</label>
                <select
                  value={maintAssetId}
                  onChange={(e) => setMaintAssetId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                >
                  {state.assets.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.assetTag} — {a.model}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Work Performed</label>
                <textarea
                  rows={2}
                  required
                  value={maintDesc}
                  onChange={(e) => setMaintDesc(e.target.value)}
                  placeholder="Describe parts replaced or service work..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Cost ($)</label>
                  <input
                    type="number"
                    value={maintCost}
                    onChange={(e) => setMaintCost(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Downtime (h)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={maintDowntime}
                    onChange={(e) => setMaintDowntime(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Vendor</label>
                  <input
                    type="text"
                    value={maintVendor}
                    onChange={(e) => setMaintVendor(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowMaintModal(false)}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700"
              >
                Record Repair
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
