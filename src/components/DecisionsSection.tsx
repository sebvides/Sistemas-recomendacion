import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import {
  AssociationRule,
  DatasetStats,
  DecisionPillarId,
  TransactionDataset,
  buildManagerialDecisions,
} from '../lib/apriori';
import { SectorThemeConfig } from '../lib/sectorTheme';

interface DecisionsSectionProps {
  dataset: TransactionDataset;
  stats: DatasetStats;
  theme: SectorThemeConfig;
  rules: AssociationRule[];
}

const PILLARS: { id: 'all' | DecisionPillarId; label: string }[] = [
  { id: 'all', label: 'Todas (5 ejes)' },
  { id: 'oferta', label: 'Oferta de productos' },
  { id: 'ubicacion', label: 'Ubicación' },
  { id: 'innovaciones', label: 'Innovaciones' },
  { id: 'ventas_conjuntas', label: 'Ventas conjuntas' },
  { id: 'inventario', label: 'Inventario' },
];

export function DecisionsSection({ dataset, stats, theme, rules }: DecisionsSectionProps) {
  const [activePillar, setActivePillar] = useState<'all' | DecisionPillarId>('all');

  const recommendations = useMemo(
    () => buildManagerialDecisions(dataset, stats, rules),
    [dataset, stats, rules]
  );

  const visibleRecs = useMemo(
    () =>
      activePillar === 'all'
        ? recommendations
        : recommendations.filter((r) => r.pillar === activePillar),
    [recommendations, activePillar]
  );

  const topRule = rules[0];
  const topItems = stats.itemStats.slice(0, 3);
  const slowItems = [...stats.itemStats].reverse().slice(0, 3);

  const handleDownloadBrief = () => {
    const lines: string[] = [
      `INFORME GERENCIAL DE DECISIONES — ${dataset.name.toUpperCase()}`,
      `Sector: ${dataset.sector}`,
      `Transacciones: ${stats.totalTransactions} (${stats.nonEmptyTransactions} activas, promedio ${stats.avgBasketSize.toFixed(2)} ítems/ticket)`,
      `Reglas Apriori consideradas: ${rules.length}`,
      '',
      '====================================================================',
      '',
      ...recommendations.flatMap((r, i) => [
        `${i + 1}. [${r.pillarTitle.toUpperCase()} · Prioridad ${r.priority}] ${r.title}`,
        `   Evidencia: ${r.evidenceMetric}`,
        `   Hallazgo: ${r.rationale}`,
        `   Acción sugerida: ${r.action}`,
        `   Productos clave: ${r.products.join(', ')}`,
        '',
      ]),
    ];
    const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `plan_decisiones_${dataset.id}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[var(--s-ink-muted)] mb-1">
            Paso 6 · Toma de decisiones gerenciales · Recalculado con tus datos reales
          </p>
          <h1 className="font-display text-3xl font-semibold text-[var(--s-ink)] tracking-tight">
            {theme.decisionsTitle}
          </h1>
          <p className="text-sm text-[var(--s-ink-muted)] mt-1 max-w-2xl">
            Traducción directa de las reglas de asociación y frecuencias de{' '}
            <strong className="font-medium text-[var(--s-ink)]">{dataset.name}</strong> en acciones
            concretas de oferta, ubicación, innovación, ventas conjuntas y movimiento de inventario.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadBrief}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[var(--s-accent)] hover:bg-[var(--s-accent-dark)] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Descargar plan ejecutivo (.txt)
        </button>
      </div>

      {/* Store Floorplan */}
      <section className="bg-[var(--s-surface)] border border-[var(--s-border)] rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-4 border-b border-[var(--s-border-soft)]">
          <div>
            <h2 className="font-display text-xl font-semibold text-[var(--s-ink)]">
              {theme.floorplanTitle}
            </h2>
            <p className="text-xs text-[var(--s-ink-muted)] mt-0.5">
              Distribución basada en soporte individual y Lift para maximizar recorrido y venta cruzada
            </p>
          </div>
          <span className="font-mono text-[11px] text-[var(--s-ink-subtle)] tabular-nums">
            Entrada → Zona media → Cabecera → Caja
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-5">
          <div className="bg-[var(--s-canvas)] border border-[var(--s-border)] rounded-lg p-4">
            <p className="text-[11px] font-mono text-[var(--s-ink-muted)]">
              Zona 1 · Entrada / Vitrina
            </p>
            <h3 className="font-display text-base font-semibold text-[var(--s-ink)] mt-1">
              {theme.id === 'gastronomia' ? 'Maridaje estrella' : 'Combinación estrella'}
            </h3>
            <p className="text-xs text-[var(--s-ink-body)] mt-2 leading-relaxed">
              {topRule
                ? `${topRule.lhs.join(' + ')} junto a ${topRule.rhs}`
                : topItems[0]?.name ?? 'Productos destacados'}
            </p>
            <p className="mt-3 pt-2 border-t border-[var(--s-border)] font-mono text-[11px] text-[var(--s-lift)] tabular-nums">
              {topRule
                ? `Lift ${topRule.lift.toFixed(2)}× · Conf. ${(topRule.confidence * 100).toFixed(0)}%`
                : 'Alta afinidad'}
            </p>
          </div>

          <div className="bg-[var(--s-canvas)] border border-[var(--s-border)] rounded-lg p-4">
            <p className="text-[11px] font-mono text-[var(--s-ink-muted)]">
              Zona 2 · Pasillo central
            </p>
            <h3 className="font-display text-base font-semibold text-[var(--s-ink)] mt-1">
              Impulso y baja rotación
            </h3>
            <p className="text-xs text-[var(--s-ink-body)] mt-2 leading-relaxed">
              {slowItems.map((s) => s.name).join(' · ')}
            </p>
            <p className="mt-3 pt-2 border-t border-[var(--s-border)] font-mono text-[11px] text-[var(--s-warn)] tabular-nums">
              Visibilidad obligada · &lt;{' '}
              {slowItems[slowItems.length - 1]
                ? `${(slowItems[slowItems.length - 1].support * 100).toFixed(0)}%`
                : '15%'}{' '}
              soporte
            </p>
          </div>

          <div className="bg-[var(--s-canvas)] border border-[var(--s-border)] rounded-lg p-4">
            <p className="text-[11px] font-mono text-[var(--s-ink-muted)]">
              Zona 3 · Fondo / Destino
            </p>
            <h3 className="font-display text-base font-semibold text-[var(--s-ink)] mt-1">
              Productos ancla
            </h3>
            <p className="text-xs text-[var(--s-ink-body)] mt-2 leading-relaxed">
              {topItems.map((t) => t.name).join(' · ')}
            </p>
            <p className="mt-3 pt-2 border-t border-[var(--s-border)] font-mono text-[11px] text-[var(--s-accent)] tabular-nums">
              Tráfico líder · {(topItems[0]?.support * 100 || 0).toFixed(1)}% tickets
            </p>
          </div>

          <div className="bg-[var(--s-canvas)] border border-[var(--s-border)] rounded-lg p-4">
            <p className="text-[11px] font-mono text-[var(--s-ink-muted)]">
              Zona 4 · Caja / Checkout
            </p>
            <h3 className="font-display text-base font-semibold text-[var(--s-ink)] mt-1">
              Sugerencia final
            </h3>
            <p className="text-xs text-[var(--s-ink-body)] mt-2 leading-relaxed">
              Combos dúo y recordatorio digital del consecuente con mayor confianza.
            </p>
            <p className="mt-3 pt-2 border-t border-[var(--s-border)] font-mono text-[11px] text-[var(--s-ink-body)] tabular-nums">
              Meta: subir de {stats.avgBasketSize.toFixed(1)} a{' '}
              {(stats.avgBasketSize + 0.6).toFixed(1)} ítems
            </p>
          </div>
        </div>
      </section>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[var(--s-muted)] rounded-lg w-fit">
        {PILLARS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setActivePillar(p.id)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activePillar === p.id
                ? 'bg-[var(--s-surface)] text-[var(--s-ink)] shadow-xs'
                : 'text-[var(--s-ink-muted)] hover:text-[var(--s-ink)]'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Recommendations Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {visibleRecs.map((rec, idx) => (
          <article
            key={rec.id}
            className="bg-[var(--s-surface)] border border-[var(--s-border)] rounded-xl p-6 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-3 text-xs text-[var(--s-ink-muted)]">
                <span>
                  {String(idx + 1).padStart(2, '0')}. {rec.pillarTitle}
                  {theme.id === 'gastronomia' && (
                    <>
                      {' · '}
                      <span className="italic">{rec.menuTag}</span>
                    </>
                  )}
                </span>
                <span
                  className={`font-medium shrink-0 ${
                    rec.priority === 'Alta'
                      ? 'text-[var(--s-lift)]'
                      : rec.priority === 'Media'
                      ? 'text-[var(--s-accent)]'
                      : 'text-[var(--s-ink-muted)]'
                  }`}
                >
                  Prioridad {rec.priority}
                </span>
              </div>

              <h3 className="font-display text-xl font-semibold text-[var(--s-ink)] mt-2.5 leading-snug">
                {rec.title}
              </h3>

              <p className="text-sm text-[var(--s-ink-body)] mt-3 leading-relaxed">
                {rec.rationale}
              </p>

              <div className="mt-4 pt-4 border-t border-[var(--s-border-soft)]">
                <p className="text-[11px] font-medium text-[var(--s-accent)] mb-1">
                  Acción recomendada
                </p>
                <p className="text-xs text-[var(--s-ink)] leading-relaxed">{rec.action}</p>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-[var(--s-border-soft)] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--s-ink-muted)]">
              <span className="truncate">{rec.products.join(' · ')}</span>
              <span className="font-mono text-[var(--s-ink)] tabular-nums shrink-0">
                {rec.evidenceMetric}
              </span>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
