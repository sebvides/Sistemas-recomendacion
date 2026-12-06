import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { AssociationRule } from '../lib/apriori';
import { SectorThemeConfig } from '../lib/sectorTheme';

interface GraphRankingSectionProps {
  rules: AssociationRule[];
  theme: SectorThemeConfig;
}

type RankMetric = 'lift' | 'confidence' | 'support' | 'count';

interface GraphNode {
  id: string;
  kind: 'item' | 'rule';
  label: string;
  x: number;
  y: number;
  radius: number;
  rule?: AssociationRule;
}

const W = 820;
const H = 460;

function computeInitialLayout(topRules: AssociationRule[]): GraphNode[] {
  const itemSet = new Set<string>();
  topRules.forEach((r) => {
    r.lhs.forEach((i) => itemSet.add(i));
    itemSet.add(r.rhs);
  });
  const items = Array.from(itemSet);

  const cx = W / 2;
  const cy = H / 2;
  const rx = 310;
  const ry = 175;

  const itemPositions = new Map<string, { x: number; y: number }>();
  const nodes: GraphNode[] = [];

  items.forEach((name, idx) => {
    const angle = (idx / Math.max(1, items.length)) * Math.PI * 2 - Math.PI / 2;
    const x = cx + Math.cos(angle) * rx;
    const y = cy + Math.sin(angle) * ry;
    itemPositions.set(name, { x, y });
    nodes.push({
      id: `item:${name}`,
      kind: 'item',
      label: name,
      x,
      y,
      radius: 18,
    });
  });

  const maxSup = Math.max(0.01, ...topRules.map((r) => r.support));

  topRules.forEach((rule, idx) => {
    const participants = [...rule.lhs, rule.rhs];
    let sx = 0;
    let sy = 0;
    participants.forEach((p) => {
      const pos = itemPositions.get(p);
      if (pos) {
        sx += pos.x;
        sy += pos.y;
      }
    });
    const baseAngle = (idx / Math.max(1, topRules.length)) * Math.PI * 2;
    const jitter = 28 + (idx % 3) * 14;
    const x = sx / participants.length + Math.cos(baseAngle) * jitter;
    const y = sy / participants.length + Math.sin(baseAngle) * jitter;
    const radius = 12 + (rule.support / maxSup) * 10;

    nodes.push({
      id: `rule:${rule.key}`,
      kind: 'rule',
      label: rule.id,
      x: Math.max(60, Math.min(W - 60, x)),
      y: Math.max(45, Math.min(H - 45, y)),
      radius,
      rule,
    });
  });

  for (let iter = 0; iter < 55; iter++) {
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i];
        const b = nodes[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 0.01;
        const minDist =
          a.kind === 'item' && b.kind === 'item'
            ? 110
            : a.kind === 'rule' && b.kind === 'rule'
            ? 56
            : 72;
        if (dist < minDist) {
          const push = (minDist - dist) * 0.22;
          const ux = dx / dist;
          const uy = dy / dist;
          if (a.kind === 'rule') {
            a.x = Math.max(65, Math.min(W - 65, a.x - ux * push));
            a.y = Math.max(48, Math.min(H - 48, a.y - uy * push));
          }
          if (b.kind === 'rule') {
            b.x = Math.max(65, Math.min(W - 65, b.x + ux * push));
            b.y = Math.max(48, Math.min(H - 48, b.y + uy * push));
          }
        }
      }
    }
  }

  return nodes;
}

function liftColor(
  lift: number,
  minLift: number,
  maxLift: number,
  theme: SectorThemeConfig
): string {
  const t = maxLift > minLift ? (lift - minLift) / (maxLift - minLift) : 1;
  if (t >= 0.7) return theme.liftHex;
  if (t >= 0.35) return theme.liftMidHex;
  return theme.warnHex;
}

export function GraphRankingSection({ rules, theme }: GraphRankingSectionProps) {
  const [rankMetric, setRankMetric] = useState<RankMetric>('lift');
  const [topN, setTopN] = useState<number>(10);
  const [focusId, setFocusId] = useState<string>('all');
  const [nodes, setNodes] = useState<GraphNode[]>([]);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const rankedRules = useMemo(() => {
    const copy = [...rules];
    copy.sort((a, b) => {
      const diff = b[rankMetric] - a[rankMetric];
      if (Math.abs(diff) > 1e-6) return diff;
      return b.lift - a.lift;
    });
    return copy.slice(0, topN);
  }, [rules, rankMetric, topN]);

  const layoutSignature = useMemo(
    () => rankedRules.map((r) => r.key).join('|'),
    [rankedRules]
  );

  useEffect(() => {
    setNodes(computeInitialLayout(rankedRules));
    setFocusId('all');
  }, [layoutSignature, rankedRules]);

  const nodeMap = useMemo(() => {
    const map = new Map<string, GraphNode>();
    nodes.forEach((n) => map.set(n.id, n));
    return map;
  }, [nodes]);

  const minLift = useMemo(
    () => (rankedRules.length ? Math.min(...rankedRules.map((r) => r.lift)) : 1),
    [rankedRules]
  );
  const maxLift = useMemo(
    () => (rankedRules.length ? Math.max(...rankedRules.map((r) => r.lift)) : 2),
    [rankedRules]
  );

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingId || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    const y = ((e.clientY - rect.top) / rect.height) * H;
    setNodes((prev) =>
      prev.map((n) =>
        n.id === draggingId
          ? {
              ...n,
              x: Math.max(55, Math.min(W - 55, x)),
              y: Math.max(30, Math.min(H - 30, y)),
            }
          : n
      )
    );
  };

  const isRuleHighlighted = (rule: AssociationRule): boolean => {
    if (focusId === 'all') return true;
    if (focusId === `rule:${rule.key}`) return true;
    if (focusId.startsWith('item:')) {
      const itemName = focusId.slice(5);
      return rule.lhs.includes(itemName) || rule.rhs === itemName;
    }
    return false;
  };

  const isItemHighlighted = (itemName: string): boolean => {
    if (focusId === 'all') return true;
    if (focusId === `item:${itemName}`) return true;
    if (focusId.startsWith('rule:')) {
      const ruleKey = focusId.slice(5);
      const r = rankedRules.find((x) => x.key === ruleKey);
      return Boolean(r && (r.lhs.includes(itemName) || r.rhs === itemName));
    }
    return false;
  };

  const focusedRule = focusId.startsWith('rule:')
    ? rankedRules.find((r) => r.key === focusId.slice(5))
    : undefined;

  const scatterRules = useMemo(() => rules.slice(0, 120), [rules]);
  const maxScatterSup = Math.max(0.2, ...scatterRules.map((r) => r.support)) * 1.08;
  const minScatterConf = Math.max(
    0,
    Math.min(0.5, ...scatterRules.map((r) => r.confidence)) - 0.05
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[var(--s-ink-muted)] mb-1">
            Paso 4 · Visualización de red y podio · Referencia PDF Apriori
          </p>
          <h1 className="font-display text-3xl font-semibold text-[var(--s-ink)] tracking-tight">
            Grafo de reglas y ranking de combinaciones
          </h1>
          <p className="text-sm text-[var(--s-ink-muted)] mt-1 max-w-2xl">
            Explora el grafo interactivo (arrastra cualquier nodo para acomodarlo) y revisa el
            ranking de las mejores combinaciones ordenadas por la métrica que elijas.
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-[var(--s-muted)] rounded-lg shrink-0 self-start md:self-auto">
          {(
            [
              ['lift', 'Lift'],
              ['confidence', 'Confianza'],
              ['support', 'Soporte'],
              ['count', 'Conteo'],
            ] as [RankMetric, string][]
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setRankMetric(k)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                rankMetric === k
                  ? 'bg-[var(--s-surface)] text-[var(--s-ink)] shadow-xs'
                  : 'text-[var(--s-ink-muted)] hover:text-[var(--s-ink)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {rankedRules.length === 0 ? (
        <div className="bg-[var(--s-surface)] border border-[var(--s-border)] rounded-xl p-12 text-center text-sm text-[var(--s-ink-muted)]">
          No hay reglas activas para graficar. Ajusta los acotamientos en el paso{' '}
          <strong className="text-[var(--s-ink)]">3. Métricas y reglas</strong>.
        </div>
      ) : (
        <>
          {/* Interactive Network Graph */}
          <section className="bg-[var(--s-surface)] border border-[var(--s-border)] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[var(--s-border)] flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={focusId}
                  onChange={(e) => setFocusId(e.target.value)}
                  aria-label="Seleccionar por ID de regla o producto"
                  className="px-3 py-1.5 text-xs bg-[var(--s-canvas)] border border-[var(--s-border)] rounded-lg focus:outline-none focus:border-[var(--s-accent)]"
                >
                  <option value="all">Seleccionar por ID (mostrar todo)</option>
                  <optgroup label="Reglas">
                    {rankedRules.map((r) => (
                      <option key={r.key} value={`rule:${r.key}`}>
                        {r.id}: {r.lhs.join(' + ')} → {r.rhs} (Lift {r.lift.toFixed(2)})
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Productos">
                    {nodes
                      .filter((n) => n.kind === 'item')
                      .sort((a, b) => a.label.localeCompare(b.label))
                      .map((n) => (
                        <option key={n.id} value={n.id}>
                          Producto: {n.label}
                        </option>
                      ))}
                  </optgroup>
                </select>

                <label className="inline-flex items-center gap-2 text-xs text-[var(--s-ink-muted)]">
                  Top:
                  <select
                    value={topN}
                    onChange={(e) => setTopN(Number(e.target.value))}
                    className="px-2 py-1 text-xs font-mono bg-[var(--s-canvas)] border border-[var(--s-border)] rounded-md text-[var(--s-ink)]"
                  >
                    {[6, 8, 10, 12, 15].map((n) => (
                      <option key={n} value={n}>
                        {n} reglas
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="flex items-center gap-4 text-[11px] text-[var(--s-ink-muted)]">
                <span>Tamaño = Soporte</span>
                <span aria-hidden="true">·</span>
                <span className="text-[var(--s-lift)] font-medium">Color = Lift</span>
                <button
                  type="button"
                  onClick={() => {
                    setNodes(computeInitialLayout(rankedRules));
                    setFocusId('all');
                  }}
                  className="inline-flex items-center gap-1 text-xs text-[var(--s-ink)] hover:text-[var(--s-accent)] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reordenar
                </button>
              </div>
            </div>

            <div className="bg-[var(--s-canvas)] relative select-none">
              <svg
                ref={svgRef}
                viewBox={`0 0 ${W} ${H}`}
                className="w-full h-auto block max-h-[500px] touch-none"
                onPointerMove={handlePointerMove}
                onPointerUp={() => setDraggingId(null)}
                onPointerLeave={() => setDraggingId(null)}
                role="img"
                aria-label="Grafo dirigido de reglas de asociación"
              >
                <defs>
                  <marker
                    id={`arrow-active-${theme.id}`}
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={theme.inkMutedHex} />
                  </marker>
                  <marker
                    id={`arrow-rhs-${theme.id}`}
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6.5"
                    markerHeight="6.5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={theme.liftHex} />
                  </marker>
                  <marker
                    id={`arrow-dim-${theme.id}`}
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="5"
                    markerHeight="5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill={theme.borderHex} />
                  </marker>
                </defs>

                {rankedRules.map((rule) => {
                  const rNode = nodeMap.get(`rule:${rule.key}`);
                  const rhsNode = nodeMap.get(`item:${rule.rhs}`);
                  if (!rNode || !rhsNode) return null;
                  const active = isRuleHighlighted(rule);

                  const rhsDx = rhsNode.x - rNode.x;
                  const rhsDy = rhsNode.y - rNode.y;
                  const rhsDist = Math.hypot(rhsDx, rhsDy) || 1;
                  const rhsEndX = rhsNode.x - (rhsDx / rhsDist) * 28;
                  const rhsEndY = rhsNode.y - (rhsDy / rhsDist) * 16;

                  return (
                    <g key={`edges-${rule.key}`} opacity={active ? 1 : 0.2}>
                      {rule.lhs.map((lhsName) => {
                        const lNode = nodeMap.get(`item:${lhsName}`);
                        if (!lNode) return null;
                        const dx = rNode.x - lNode.x;
                        const dy = rNode.y - lNode.y;
                        const d = Math.hypot(dx, dy) || 1;
                        const ex = rNode.x - (dx / d) * (rNode.radius + 3);
                        const ey = rNode.y - (dy / d) * (rNode.radius + 3);
                        return (
                          <line
                            key={`${lhsName}-${rule.key}`}
                            x1={lNode.x}
                            y1={lNode.y}
                            x2={ex}
                            y2={ey}
                            stroke={active ? theme.inkMutedHex : theme.borderHex}
                            strokeWidth={active ? 1.3 : 1}
                            markerEnd={
                              active
                                ? `url(#arrow-active-${theme.id})`
                                : `url(#arrow-dim-${theme.id})`
                            }
                          />
                        );
                      })}
                      <line
                        x1={rNode.x}
                        y1={rNode.y}
                        x2={rhsEndX}
                        y2={rhsEndY}
                        stroke={active ? theme.liftHex : theme.borderHex}
                        strokeWidth={active ? 1.8 : 1}
                        markerEnd={
                          active
                            ? `url(#arrow-rhs-${theme.id})`
                            : `url(#arrow-dim-${theme.id})`
                        }
                      />
                    </g>
                  );
                })}

                {nodes
                  .filter((n) => n.kind === 'rule' && n.rule)
                  .map((n) => {
                    const rule = n.rule!;
                    const active = isRuleHighlighted(rule);
                    const color = liftColor(rule.lift, minLift, maxLift, theme);
                    return (
                      <g
                        key={n.id}
                        transform={`translate(${n.x}, ${n.y})`}
                        opacity={active ? 1 : 0.22}
                        className="cursor-grab active:cursor-grabbing"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setDraggingId(n.id);
                          setFocusId(focusId === n.id ? 'all' : n.id);
                        }}
                      >
                        <circle
                          r={n.radius}
                          fill={color}
                          stroke={focusId === n.id ? theme.inkHex : '#FFFFFF'}
                          strokeWidth={focusId === n.id ? 2.5 : 1.5}
                        />
                        <text
                          textAnchor="middle"
                          dy="0.35em"
                          className="fill-white font-mono text-[9.5px] font-semibold pointer-events-none"
                        >
                          {n.label}
                        </text>
                        <title>
                          {`${rule.id}: {${rule.lhs.join(', ')}} => {${rule.rhs}}\nSoporte: ${rule.support.toFixed(3)} | Confianza: ${(rule.confidence * 100).toFixed(1)}% | Lift: ${rule.lift.toFixed(2)}×`}
                        </title>
                      </g>
                    );
                  })}

                {nodes
                  .filter((n) => n.kind === 'item')
                  .map((n) => {
                    const active = isItemHighlighted(n.label);
                    const boxW = Math.max(66, Math.min(138, n.label.length * 6.5 + 18));
                    const shortLabel =
                      n.label.length > 18 ? n.label.slice(0, 17) + '…' : n.label;
                    return (
                      <g
                        key={n.id}
                        transform={`translate(${n.x}, ${n.y})`}
                        opacity={active ? 1 : 0.28}
                        className="cursor-grab active:cursor-grabbing"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setDraggingId(n.id);
                          setFocusId(focusId === n.id ? 'all' : n.id);
                        }}
                      >
                        <rect
                          x={-boxW / 2}
                          y={-13}
                          width={boxW}
                          height={26}
                          rx="5"
                          fill={focusId === n.id ? theme.accentHex : '#FFFFFF'}
                          stroke={focusId === n.id ? theme.accentDarkHex : theme.borderHex}
                          strokeWidth="1.2"
                        />
                        <text
                          textAnchor="middle"
                          dy="0.35em"
                          fill={focusId === n.id ? '#FFFFFF' : theme.inkHex}
                          className="text-[10.5px] font-medium pointer-events-none"
                        >
                          {shortLabel}
                        </text>
                        <title>{n.label}</title>
                      </g>
                    );
                  })}
              </svg>

              {focusedRule && (
                <div className="px-6 py-3 bg-[var(--s-surface)] border-t border-[var(--s-border)] flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="text-[var(--s-ink)] font-medium">
                    <span className="font-mono text-[var(--s-lift)] mr-2">{focusedRule.id}</span>
                    {`{${focusedRule.lhs.join(', ')}}`} ⇒ {`{${focusedRule.rhs}}`}
                  </span>
                  <span className="font-mono text-[var(--s-ink-body)] tabular-nums">
                    Soporte {focusedRule.support.toFixed(3)} · Confianza{' '}
                    {(focusedRule.confidence * 100).toFixed(1)}% · Lift{' '}
                    {focusedRule.lift.toFixed(2)}× · {focusedRule.count} tickets
                  </span>
                </div>
              )}
            </div>
          </section>

          {/* Ranking + Scatter */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7 bg-[var(--s-surface)] border border-[var(--s-border)] rounded-xl overflow-hidden">
              <div className="px-6 py-5 border-b border-[var(--s-border)]">
                <h2 className="font-display text-xl font-semibold text-[var(--s-ink)]">
                  Ranking Top {rankedRules.length} por{' '}
                  {rankMetric === 'lift'
                    ? 'Lift'
                    : rankMetric === 'confidence'
                    ? 'Confianza'
                    : rankMetric === 'support'
                    ? 'Soporte'
                    : 'Conteo'}
                </h2>
                <p className="text-xs text-[var(--s-ink-muted)] mt-0.5">
                  Haz clic en cualquier posición para resaltarla en el grafo superior
                </p>
              </div>

              <div className="divide-y divide-[var(--s-border-soft)]">
                {rankedRules.map((rule, idx) => {
                  const active = focusId === `rule:${rule.key}`;
                  const maxVal = rankedRules[0]?.[rankMetric] || 1;
                  const barPct = (rule[rankMetric] / maxVal) * 100;
                  return (
                    <button
                      key={rule.key}
                      type="button"
                      onClick={() => setFocusId(active ? 'all' : `rule:${rule.key}`)}
                      className={`w-full text-left px-6 py-3.5 transition-colors cursor-pointer ${
                        active ? 'bg-[var(--s-lift-soft)]' : 'hover:bg-[var(--s-canvas)]'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-4">
                        <div className="flex items-baseline gap-3 min-w-0">
                          <span className="font-mono text-xs font-semibold text-[var(--s-ink-subtle)] tabular-nums w-6 shrink-0">
                            {String(idx + 1).padStart(2, '0')}.
                          </span>
                          <span className="text-sm font-medium text-[var(--s-ink)] truncate">
                            {rule.lhs.join(' + ')}{' '}
                            <span className="text-[var(--s-ink-subtle)]">⇒</span>{' '}
                            <strong className="font-semibold">{rule.rhs}</strong>
                          </span>
                        </div>
                        <span className="font-mono text-sm font-semibold text-[var(--s-lift)] tabular-nums shrink-0">
                          {rankMetric === 'lift' && `${rule.lift.toFixed(2)}×`}
                          {rankMetric === 'confidence' && `${(rule.confidence * 100).toFixed(1)}%`}
                          {rankMetric === 'support' && `${(rule.support * 100).toFixed(1)}%`}
                          {rankMetric === 'count' && `${rule.count} uds`}
                        </span>
                      </div>
                      <div className="mt-2 pl-9 flex items-center gap-4">
                        <div className="h-1.5 flex-1 bg-[var(--s-muted)] rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{ width: `${barPct}%`, backgroundColor: theme.accentHex }}
                          />
                        </div>
                        <span className="font-mono text-[11px] text-[var(--s-ink-muted)] tabular-nums shrink-0">
                          Sup {(rule.support * 100).toFixed(1)}% · Conf{' '}
                          {(rule.confidence * 100).toFixed(0)}% · Lift {rule.lift.toFixed(2)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 bg-[var(--s-surface)] border border-[var(--s-border)] rounded-xl p-6 flex flex-col justify-between">
              <div>
                <h2 className="font-display text-xl font-semibold text-[var(--s-ink)]">
                  Mapa Soporte vs. Confianza
                </h2>
                <p className="text-xs text-[var(--s-ink-muted)] mt-0.5">
                  {scatterRules.length} reglas graficadas · intensidad de color según Lift
                </p>
              </div>

              <div className="mt-5 flex-1 flex items-center">
                <svg
                  viewBox="0 0 380 280"
                  className="w-full h-auto overflow-visible"
                  role="img"
                  aria-label="Dispersión de soporte frente a confianza"
                >
                  {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                    const y = 232 - t * 200;
                    const confVal = minScatterConf + t * (1 - minScatterConf);
                    const x = 44 + t * 316;
                    const supVal = t * maxScatterSup;
                    return (
                      <g key={t}>
                        <line
                          x1="44"
                          y1={y}
                          x2="360"
                          y2={y}
                          stroke={theme.borderHex}
                          strokeDasharray={t === 0 ? undefined : '2 3'}
                        />
                        <text
                          x="38"
                          y={y + 3}
                          textAnchor="end"
                          fill={theme.inkMutedHex}
                          className="font-mono text-[9px]"
                        >
                          {(confVal * 100).toFixed(0)}%
                        </text>
                        <line
                          x1={x}
                          y1="32"
                          x2={x}
                          y2="232"
                          stroke={theme.borderHex}
                          strokeDasharray={t === 0 ? undefined : '2 3'}
                        />
                        <text
                          x={x}
                          y="248"
                          textAnchor="middle"
                          fill={theme.inkMutedHex}
                          className="font-mono text-[9px]"
                        >
                          {(supVal * 100).toFixed(0)}%
                        </text>
                      </g>
                    );
                  })}

                  <text
                    x="202"
                    y="268"
                    textAnchor="middle"
                    fill={theme.inkMutedHex}
                    className="text-[10px]"
                  >
                    Soporte (% de transacciones)
                  </text>
                  <text
                    x="11"
                    y="132"
                    textAnchor="middle"
                    transform="rotate(-90 11 132)"
                    fill={theme.inkMutedHex}
                    className="text-[10px]"
                  >
                    Confianza (%)
                  </text>

                  {scatterRules.map((r) => {
                    const x = 44 + (r.support / maxScatterSup) * 316;
                    const y =
                      232 -
                      ((r.confidence - minScatterConf) / Math.max(0.05, 1 - minScatterConf)) * 200;
                    const isTop = rankedRules.some((tr) => tr.key === r.key);
                    const isFocus = focusId === `rule:${r.key}`;
                    return (
                      <circle
                        key={r.key}
                        cx={x}
                        cy={y}
                        r={isFocus ? 7.5 : isTop ? 5.5 : 3.5}
                        fill={liftColor(r.lift, minLift, maxLift, theme)}
                        fillOpacity={isFocus ? 1 : isTop ? 0.88 : 0.4}
                        stroke={isFocus ? theme.inkHex : '#FFFFFF'}
                        strokeWidth={isFocus ? 2 : 0.8}
                        className="cursor-pointer"
                        onClick={() => isTop && setFocusId(isFocus ? 'all' : `rule:${r.key}`)}
                      >
                        <title>
                          {`${r.id}: {${r.lhs.join(', ')}} => {${r.rhs}}\nSoporte: ${(r.support * 100).toFixed(1)}% | Confianza: ${(r.confidence * 100).toFixed(1)}% | Lift: ${r.lift.toFixed(2)}×`}
                        </title>
                      </circle>
                    );
                  })}
                </svg>
              </div>

              <div className="mt-4 pt-3 border-t border-[var(--s-border-soft)] flex items-center justify-between text-[11px] text-[var(--s-ink-muted)]">
                <span>Lift menor ({minLift.toFixed(2)}×)</span>
                <div
                  className="h-2 w-28 rounded-full"
                  style={{
                    background: `linear-gradient(to right, ${theme.warnHex}, ${theme.liftMidHex}, ${theme.liftHex})`,
                  }}
                />
                <span>Lift mayor ({maxLift.toFixed(2)}×)</span>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
