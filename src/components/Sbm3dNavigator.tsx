import { ArrowRight, Download, Pause, Play, RotateCcw, Upload, ZoomIn, ZoomOut } from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MisModuleId, MisState, SbmGraphPayload, SbmNode } from '../types/mis';
import { MisMetrics, buildMisSbmGraph } from '../utils/auditGapEngine';
import { exportSbmTopologyJson } from '../utils/exportReport';

interface Sbm3dNavigatorProps {
  state: MisState;
  metrics: MisMetrics;
  isDark: boolean;
  onNavigate: (module: MisModuleId) => void;
}

interface InternalNode extends SbmNode {
  z: number;
}

interface ProjectedNode {
  n: InternalNode;
  rz: number;
  sc: number;
  sx: number;
  sy: number;
  r: number;
  op: number;
  bl: number;
  inC: boolean;
}

const TIER_COLORS = ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444'];
const TIER_LABELS = [
  'Tier 0 · Central MIS Core',
  'Tier 1 · Management Pillars',
  'Tier 2 · Business Systems',
  'Tier 3 · Audit Risk Nodes',
];

const F = 500;
const CONE = 60;
const OM = 6;
const ZE = 1.15;
const STAND = 150;

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export const Sbm3dNavigator: React.FC<Sbm3dNavigatorProps> = ({
  state,
  metrics,
  isDark,
  onNavigate,
}) => {
  const liveGraph = useMemo(() => buildMisSbmGraph(state, metrics), [state, metrics]);
  const [customGraph, setCustomGraph] = useState<SbmGraphPayload | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [threshold, setThreshold] = useState(0.8);
  const [paused, setPaused] = useState(false);
  const [touring, setTouring] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('MIS-CORE');
  const [cameraZDisplay, setCameraZDisplay] = useState(-100);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const activePayload = customGraph ?? liveGraph;

  const nodes: InternalNode[] = useMemo(
    () =>
      activePayload.nodes.map((n) => ({
        ...n,
        z: n.tier * 100 + 100 * (1 - n.score),
      })),
    [activePayload]
  );

  const edges = activePayload.edges;

  const nodesRef = useRef<InternalNode[]>(nodes);
  const edgesRef = useRef(edges);
  const thresholdRef = useRef(threshold);
  const pausedRef = useRef(paused);
  const isDarkRef = useRef(isDark);
  const selectedIdRef = useRef(selectedNodeId);

  nodesRef.current = nodes;
  edgesRef.current = edges;
  thresholdRef.current = threshold;
  pausedRef.current = paused;
  isDarkRef.current = isDark;
  selectedIdRef.current = selectedNodeId;

  const camRef = useRef({ x: 0, y: 0, z: -100, vx: 0, vy: 0, vz: 0 });
  const tgRef = useRef({ x: 0, y: 0, z: -100 });
  const hitsRef = useRef<ProjectedNode[]>([]);
  const tourTimerRef = useRef<number | null>(null);
  const viewSizeRef = useRef({ W: 800, H: 520, K: 1 });
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const movedRef = useRef(0);
  const pinchDistRef = useRef(0);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? nodes[0],
    [nodes, selectedNodeId]
  );

  const connectedEdges = useMemo(() => {
    if (!selectedNode) return [];
    return edges
      .filter((e) => e.source === selectedNode.id || e.target === selectedNode.id)
      .map((e) => {
        const peerId = e.source === selectedNode.id ? e.target : e.source;
        const peer = nodes.find((n) => n.id === peerId);
        return { peerId, peerLabel: peer?.label ?? peerId, strength: e.s_ab };
      });
  }, [edges, nodes, selectedNode]);

  const stopTour = useCallback(() => {
    if (tourTimerRef.current !== null) {
      window.clearTimeout(tourTimerRef.current);
      tourTimerRef.current = null;
    }
    setTouring(false);
  }, []);

  const flyToNode = useCallback((node: InternalNode) => {
    setSelectedNodeId(node.id);
    tgRef.current.x = node.x;
    tgRef.current.y = node.y;
    tgRef.current.z = node.z - STAND;
  }, []);

  const resetView = useCallback(() => {
    stopTour();
    const first = nodesRef.current[0];
    if (first) {
      setSelectedNodeId(first.id);
      tgRef.current.x = first.x;
      tgRef.current.y = first.y;
      tgRef.current.z = -100;
    }
  }, [stopTour]);

  const panCamera = useCallback(
    (dx: number, dy: number, dz: number) => {
      stopTour();
      tgRef.current.x += dx;
      tgRef.current.y += dy;
      tgRef.current.z += dz;
    },
    [stopTour]
  );

  const toggleTour = useCallback(() => {
    if (tourTimerRef.current !== null) {
      stopTour();
      return;
    }
    const currentNodes = nodesRef.current;
    if (currentNodes.length === 0) return;
    setTouring(true);
    let idx = 0;
    const stepNext = () => {
      const list = nodesRef.current;
      const targetNode = list[idx % list.length];
      if (targetNode) {
        flyToNode(targetNode);
      }
      idx++;
      tourTimerRef.current = window.setTimeout(stepNext, 2200);
    };
    stepNext();
  }, [flyToNode, stopTour]);

  const cycleNode = useCallback(
    (delta: number) => {
      stopTour();
      const list = nodesRef.current;
      if (!list.length) return;
      const curIdx = Math.max(
        0,
        list.findIndex((n) => n.id === selectedIdRef.current)
      );
      const next = list[(curIdx + delta + list.length) % list.length];
      if (next) flyToNode(next);
    },
    [flyToNode, stopTour]
  );

  const handleSearchGo = useCallback(
    (query: string) => {
      const q = query.trim().toLowerCase();
      if (!q) return;
      const match =
        nodesRef.current.find((n) => n.id.toLowerCase() === q) ??
        nodesRef.current.find((n) => n.label.toLowerCase().includes(q));
      if (match) {
        stopTour();
        flyToNode(match);
      }
    },
    [flyToNode, stopTour]
  );

  // Cleanup tour timer on unmount
  useEffect(() => {
    return () => {
      if (tourTimerRef.current !== null) {
        window.clearTimeout(tourTimerRef.current);
      }
    };
  }, []);

  // Main Canvas Physics & Render Loop (ported cleanly from SBM_3D_Navigator_1892d6bc.html)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const W = Math.max(200, rect.width);
      const H = Math.max(200, rect.height);
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      viewSizeRef.current = { W, H, K: Math.min(W, H) / 700 };
    };

    resize();
    window.addEventListener('resize', resize);

    let animId = 0;
    let last = performance.now();
    let frameCounter = 0;

    const proj = (n: InternalNode): ProjectedNode | null => {
      const cam = camRef.current;
      const { W, H, K } = viewSizeRef.current;
      const rz = n.z - cam.z;
      if (rz <= -F + 1) return null;
      const sc = F / (F + rz);
      const dx = n.x - cam.x;
      const dy = n.y - cam.y;
      const ang = (Math.atan2(Math.hypot(dx, dy), rz) * 180) / Math.PI;
      const inC = rz > 0 && ang <= CONE;
      return {
        n,
        rz,
        sc,
        sx: W / 2 + dx * K * sc,
        sy: H / 2 - dy * K * sc,
        r: 26 * K * sc,
        op: inC ? clamp(1 - rz / 1000, 0.08, 1) : 0.16,
        bl: inC ? Math.max(0, rz - 50) * 0.02 : 8,
        inC,
      };
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (!pausedRef.current) {
        const cam = camRef.current;
        const tg = tgRef.current;
        for (const axis of ['x', 'y', 'z'] as const) {
          const velKey = `v${axis}` as 'vx' | 'vy' | 'vz';
          const acc = OM * OM * (tg[axis] - cam[axis]) - 2 * ZE * OM * cam[velKey];
          cam[velKey] += acc * dt;
          cam[axis] += cam[velKey] * dt;
        }
      }

      const { W, H } = viewSizeRef.current;
      const fg = isDarkRef.current ? '#e2e8f0' : '#0f172a';
      const ln = isDarkRef.current ? '#64748b' : '#64748b';

      ctx.clearRect(0, 0, W, H);

      const projectedMap: Record<string, ProjectedNode | null> = {};
      for (const n of nodesRef.current) {
        projectedMap[n.id] = proj(n);
      }

      // Draw edges >= threshold
      for (const e of edgesRef.current) {
        if (e.s_ab < thresholdRef.current) continue;
        const p = projectedMap[e.source];
        const q = projectedMap[e.target];
        if (!p || !q) continue;
        ctx.globalAlpha = Math.min(p.op, q.op) * 0.75;
        ctx.strokeStyle = ln;
        ctx.lineWidth = Math.max(0.8, 1 + (e.s_ab - 0.8) * 8);
        ctx.beginPath();
        ctx.moveTo(p.sx, p.sy);
        ctx.lineTo(q.sx, q.sy);
        ctx.stroke();
      }

      // Draw nodes far-to-near
      const layers = Object.values(projectedMap)
        .filter((x): x is ProjectedNode => Boolean(x))
        .sort((a, b) => b.rz - a.rz);
      hitsRef.current = layers;

      for (const p of layers) {
        const color = TIER_COLORS[p.n.tier % 4];
        const soft = clamp(p.bl / 10, 0, 0.9);
        const grad = ctx.createRadialGradient(
          p.sx,
          p.sy,
          Math.max(0.1, p.r * (1 - soft) * 0.9),
          p.sx,
          p.sy,
          Math.max(1, p.r * (1 + soft))
        );
        grad.addColorStop(0, color);
        grad.addColorStop(1, `${color}00`);

        ctx.globalAlpha = p.op;
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, p.r * (1 + soft), 0, Math.PI * 2);
        ctx.fill();

        if (p.n.id === selectedIdRef.current) {
          ctx.globalAlpha = 1;
          ctx.strokeStyle = fg;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(p.sx, p.sy, p.r * 1.25, 0, Math.PI * 2);
          ctx.stroke();
        }

        if (p.inC && p.sc > 0.38) {
          ctx.globalAlpha = p.op;
          ctx.fillStyle = fg;
          ctx.font = `${Math.max(10, Math.round(13 * p.sc))}px 'Plus Jakarta Sans', system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(p.n.label, p.sx, p.sy + p.r * 1.25 + 14);
        }
      }

      ctx.globalAlpha = 1;
      frameCounter++;
      if (frameCounter % 8 === 0) {
        setCameraZDisplay(Math.round(camRef.current.z));
      }

      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  // Keyboard Navigation scoped cleanly when canvas/container is focused or not typing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName.toLowerCase();
      if (document.activeElement === searchInputRef.current) {
        if (e.key === 'Enter') {
          handleSearchGo(searchQuery);
          searchInputRef.current?.blur();
        } else if (e.key === 'Escape') {
          searchInputRef.current?.blur();
        }
        return;
      }
      if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') return;

      const k = e.key;
      let handled = true;
      if (k === 'ArrowLeft' || k === 'a') panCamera(-25, 0, 0);
      else if (k === 'ArrowRight' || k === 'd') panCamera(25, 0, 0);
      else if (k === 'ArrowUp' || k === 'w') panCamera(0, 25, 0);
      else if (k === 'ArrowDown' || k === 's') panCamera(0, -25, 0);
      else if (k === 'PageUp') panCamera(0, 0, -50);
      else if (k === 'PageDown') panCamera(0, 0, 50);
      else if (k === '+' || k === '=') panCamera(0, 0, -15);
      else if (k === '-') panCamera(0, 0, 15);
      else if (k === 'Tab') cycleNode(e.shiftKey ? -1 : 1);
      else if (/^[0-3]$/.test(k)) {
        const match = nodesRef.current.find((n) => n.tier === Number(k));
        if (match) {
          stopTour();
          flyToNode(match);
        }
      } else if (k === 'Home') resetView();
      else if (k === 't' || k === 'T') toggleTour();
      else if (k === ' ') setPaused((p) => !p);
      else if (k === '/') searchInputRef.current?.focus();
      else handled = false;

      if (handled) e.preventDefault();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cycleNode, flyToNode, handleSearchGo, panCamera, resetView, searchQuery, stopTour, toggleTour]);

  const handleLoadJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLoadError(null);
    try {
      const parsed = JSON.parse(await file.text()) as {
        nodes?: Array<{ id: unknown; label: unknown; x: unknown; y: unknown; tier: unknown; score: unknown }>;
        edges?: Array<{ source: unknown; target: unknown; s_ab: unknown }>;
      };
      if (!parsed.nodes || !parsed.nodes.length || !parsed.edges) {
        throw new Error('JSON must contain non-empty "nodes" and "edges" arrays.');
      }
      const nextNodes: SbmNode[] = parsed.nodes.map((a) => ({
        id: String(a.id),
        label: String(a.label),
        x: Number(a.x),
        y: Number(a.y),
        tier: Number(a.tier),
        score: Number(a.score),
      }));
      const ids = new Set(nextNodes.map((n) => n.id));
      if (ids.size !== nextNodes.length) throw new Error('Duplicate node IDs found.');
      if (nextNodes.some((n) => [n.x, n.y, n.tier, n.score].some(Number.isNaN))) {
        throw new Error('Non-numeric coordinate, tier, or score field found.');
      }
      const nextEdges = parsed.edges.map((a) => ({
        source: String(a.source),
        target: String(a.target),
        s_ab: Number(a.s_ab),
      }));
      const badEdge = nextEdges.find(
        (ed) => !ids.has(ed.source) || !ids.has(ed.target) || Number.isNaN(ed.s_ab)
      );
      if (badEdge) throw new Error(`Invalid edge ${badEdge.source} -> ${badEdge.target}`);

      setCustomGraph({ nodes: nextNodes, edges: nextEdges });
      setSelectedNodeId(nextNodes[0].id);
      camRef.current = { x: 0, y: 0, z: -100, vx: 0, vy: 0, vz: 0 };
      tgRef.current = { x: nextNodes[0].x, y: nextNodes[0].y, z: -100 };
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to parse SBM JSON.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            3D System Dependency &amp; Control Map
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Interactive SBM 3D Navigator projecting MIS pillars, business systems, and live audit risk nodes by tier and health score
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {customGraph && (
            <button
              type="button"
              onClick={() => {
                setCustomGraph(null);
                setLoadError(null);
                setSelectedNodeId('MIS-CORE');
              }}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-amber-400 text-amber-700 dark:text-amber-300"
            >
              Restore Live MIS Graph
            </button>
          )}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Load SBM JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleLoadJson}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => exportSbmTopologyJson(state)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export SBM JSON</span>
          </button>
        </div>
      </div>

      {loadError && (
        <div className="p-3 rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 text-xs text-red-700 dark:text-red-300">
          JSON Load Error: {loadError}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
        {/* Main 3D Viewport */}
        <div className="xl:col-span-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col">
          {/* HUD Bar */}
          <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="font-medium text-slate-800 dark:text-slate-200 font-mono tabular-nums">
              {selectedNode?.label ?? '—'} · tier {selectedNode?.tier ?? 0} · health {(selectedNode?.score ?? 0).toFixed(2)} · camera z {cameraZDisplay}
              {paused ? ' · paused' : ''}
              {touring ? ' · touring' : ''}
            </div>
            <div className="text-slate-500 dark:text-slate-400">
              Drag pan · Wheel zoom · Tab cycle · 0–3 tier · T tour · Space pause · / search
            </div>
          </div>

          {/* Interactive Canvas */}
          <div className="relative h-[460px] bg-slate-50 dark:bg-slate-950">
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full touch-none block cursor-grab active:cursor-grabbing"
              onPointerDown={(e) => {
                const canvas = canvasRef.current;
                if (!canvas) return;
                canvas.setPointerCapture(e.pointerId);
                pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
                movedRef.current = 0;
                if (pointersRef.current.size === 2) {
                  const [a, b] = [...pointersRef.current.values()];
                  pinchDistRef.current = Math.hypot(a.x - b.x, a.y - b.y);
                }
              }}
              onPointerMove={(e) => {
                const p = pointersRef.current.get(e.pointerId);
                if (!p) return;
                const dx = e.clientX - p.x;
                const dy = e.clientY - p.y;
                if (pointersRef.current.size === 2) {
                  p.x = e.clientX;
                  p.y = e.clientY;
                  const [a, b] = [...pointersRef.current.values()];
                  const d = Math.hypot(a.x - b.x, a.y - b.y);
                  panCamera(0, 0, (pinchDistRef.current - d) * 1.5);
                  pinchDistRef.current = d;
                  movedRef.current = 99;
                  return;
                }
                movedRef.current += Math.abs(dx) + Math.abs(dy);
                const K = viewSizeRef.current.K || 1;
                if (movedRef.current > 6) {
                  panCamera(-dx / (K * 0.8), dy / (K * 0.8), 0);
                }
                p.x = e.clientX;
                p.y = e.clientY;
              }}
              onPointerUp={(e) => {
                const p = pointersRef.current.get(e.pointerId);
                pointersRef.current.delete(e.pointerId);
                if (movedRef.current > 6 || !p) return;
                const canvas = canvasRef.current;
                if (!canvas) return;
                const rect = canvas.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                let best: InternalNode | null = null;
                let bestDist = 1e9;
                for (const h of hitsRef.current) {
                  const d = Math.hypot(h.sx - x, h.sy - y);
                  if (d < Math.max(h.r + 12, 22) && d < bestDist) {
                    bestDist = d;
                    best = h.n;
                  }
                }
                if (best) {
                  stopTour();
                  flyToNode(best);
                }
              }}
              onPointerCancel={(e) => pointersRef.current.delete(e.pointerId)}
              onWheel={(e) => {
                e.preventDefault();
                panCamera(0, 0, e.deltaY * 0.4);
              }}
            />
          </div>

          {/* Control Bar */}
          <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => panCamera(0, 0, 50)}
              aria-label="Zoom out"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => panCamera(0, 0, -50)}
              aria-label="Zoom in"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={toggleTour}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border whitespace-nowrap ${
                touring
                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                  : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {touring ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{touring ? 'Stop Tour' : 'Tour'}</span>
            </button>
            <button
              type="button"
              onClick={resetView}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>

            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSearchGo(searchQuery);
              }}
              placeholder="Jump to node (e.g. QuickBooks)"
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 w-44"
            />

            <label className="ml-auto flex items-center gap-2 text-slate-600 dark:text-slate-400">
              <span>Edge &ge;</span>
              <input
                type="range"
                min="0.50"
                max="1.00"
                step="0.01"
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
              />
              <span className="font-mono tabular-nums w-9">{threshold.toFixed(2)}</span>
            </label>
          </div>
        </div>

        {/* Right Side Inspector */}
        <div className="space-y-4">
          {selectedNode && (
            <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
              <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {selectedNode.id} · Tier {selectedNode.tier}
              </div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {selectedNode.label}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {selectedNode.summary ?? 'Custom SBM node loaded from external topology file.'}
              </p>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Health / Prominence</span>
                  <span className="font-mono tabular-nums font-medium">
                    {Math.round(selectedNode.score * 100)}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">3D Depth (Z)</span>
                  <span className="font-mono tabular-nums">{selectedNode.z.toFixed(0)}</span>
                </div>
              </div>

              {selectedNode.domain && (
                <button
                  type="button"
                  onClick={() => onNavigate(selectedNode.domain!)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700"
                >
                  <span>Open Domain Workspace</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}

          {/* Connected Dependencies */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Linked Dependencies ({connectedEdges.length})
            </h3>
            <div className="space-y-1.5">
              {connectedEdges.map((c) => (
                <button
                  key={c.peerId}
                  type="button"
                  onClick={() => {
                    const target = nodes.find((n) => n.id === c.peerId);
                    if (target) {
                      stopTour();
                      flyToNode(target);
                    }
                  }}
                  className="w-full flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                >
                  <span className="text-slate-700 dark:text-slate-300 truncate">{c.peerLabel}</span>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {c.strength.toFixed(2)}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Tier Legend */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Tier Depth Legend
            </h3>
            <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              {TIER_LABELS.map((label, idx) => (
                <div key={label} className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: TIER_COLORS[idx] }}
                  />
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
