import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, RotateCcw, Shuffle } from 'lucide-react';
import {
  AssociationRule,
  DatasetStats,
  SyntheticPreset,
  TransactionDataset,
} from '../lib/apriori';
import {
  SECTOR_THEMES,
  SectorThemeConfig,
  SectorThemeId,
  presetToSectorTheme,
} from '../lib/sectorTheme';
import { MenuDivider, SectorMark } from './CulinaryFlourish';

interface OverviewSectionProps {
  dataset: TransactionDataset;
  stats: DatasetStats;
  theme: SectorThemeConfig;
  topRules: AssociationRule[];
  totalRulesCount: number;
  onGenerateSynthetic: (preset: SyntheticPreset, count: number, seed: number, density: number) => void;
  onPreviewSector: (sector: SectorThemeId) => void;
  onQuickSwitchSector: (sector: SectorThemeId) => void;
  onLoadPdfExample: () => void;
  onRestoreOriginal: () => void;
  onNavigate: (tab: 'transactions' | 'rules' | 'graph' | 'logistic' | 'decisions') => void;
}

const PRESET_INFO: Record<
  SyntheticPreset,
  {
    title: string;
    subtitle: string;
    itemsPreview: string;
    sectorId: SectorThemeId;
    paletteDesc: string;
  }
> = {
  belleza: {
    title: 'Belleza y cosméticos',
    subtitle: 'Simula rutinas latentes de rostro, ojos, labios, uñas y compra premium.',
    itemsPreview: 'Base · Brillo · Cepillos · Esmalte · Mascarilla · Sombras (14 ítems)',
    sectorId: 'belleza',
    paletteDesc: 'Ciruela editorial · Porcelana rosada',
  },
  gastronomia: {
    title: 'Bistró y pastelería',
    subtitle: 'Escenario gastronómico con desayuno, brunch, merienda y tabla de maridaje.',
    itemsPreview: 'Espresso · Croissant · Mermelada · Pan masa madre · Brie · Vino (12 ítems)',
    sectorId: 'gastronomia',
    paletteDesc: 'Verde albahaca · Lino cálido',
  },
  supermercado_pdf: {
    title: 'Supermercado (Taller PDF)',
    subtitle: 'Expande el catálogo de DatosCompras.csv visto en clase a mayor volumen.',
    itemsPreview: 'Leche · Huevos · Pan · Mantequilla · Salchichas · Catsup (10 ítems)',
    sectorId: 'supermercado',
    paletteDesc: 'Azul petróleo · Salvia limpio',
  },
};

export function OverviewSection({
  dataset,
  stats,
  theme,
  topRules,
  totalRulesCount,
  onGenerateSynthetic,
  onPreviewSector,
  onQuickSwitchSector,
  onLoadPdfExample,
  onRestoreOriginal,
  onNavigate,
}: OverviewSectionProps) {
  const [preset, setPreset] = useState<SyntheticPreset>(
    theme.id === 'gastronomia'
      ? 'gastronomia'
      : theme.id === 'supermercado'
      ? 'supermercado_pdf'
      : 'belleza'
  );
  const [rowCount, setRowCount] = useState<number>(600);
  const [seed, setSeed] = useState<number>(2026);
  const [density, setDensity] = useState<number>(1.0);

  useEffect(() => {
    setPreset(
      theme.id === 'gastronomia'
        ? 'gastronomia'
        : theme.id === 'supermercado'
        ? 'supermercado_pdf'
        : 'belleza'
    );
  }, [theme.id]);

  const starRule = topRules[0];
  const topProduct = stats.itemStats[0];
  const slowProduct = stats.itemStats[stats.itemStats.length - 1];

  return (
    <div className="space-y-8">
      {/* Editorial Hero Card */}
      <section className="bg-[var(--s-surface)] border border-[var(--s-border)] rounded-xl p-7 md:p-10 transition-colors duration-200">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-[var(--s-ink-muted)] tracking-wide mb-3">
                Paso 1 · Contexto del sector · {dataset.sector}
              </p>
              <h1
                className="font-display text-3xl md:text-4xl font-semibold text-[var(--s-ink)] leading-tight tracking-tight max-w-2xl"
                style={{ textWrap: 'balance' }}
              >
                {theme.heroTitle}
              </h1>
              <p className="mt-4 text-[15px] leading-relaxed text-[var(--s-ink-body)] max-w-2xl">
                {theme.heroLead} Cada fila representa una transacción donde{' '}
                <code className="font-mono text-xs bg-[var(--s-muted)] px-1.5 py-0.5 rounded">
                  1
                </code>{' '}
                indica compra del ítem y{' '}
                <code className="font-mono text-xs bg-[var(--s-muted)] px-1.5 py-0.5 rounded">
                  0
                </code>{' '}
                ausencia.
              </p>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('transactions')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[var(--s-accent)] hover:bg-[var(--s-accent-dark)] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Comenzar: ver primeras 5 transacciones
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('rules')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[var(--s-ink)] bg-[var(--s-muted)] hover:bg-[var(--s-muted-hover)] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Ir directo a reglas Apriori
              </button>
              {dataset.origin !== 'original' && (
                <button
                  type="button"
                  onClick={onRestoreOriginal}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-medium text-[var(--s-ink-muted)] hover:text-[var(--s-ink)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Volver al original (1.000)
                </button>
              )}
            </div>
          </div>

          {/* Sector Summary Panel */}
          <div className="lg:col-span-5 bg-[var(--s-canvas)] border border-[var(--s-border)] rounded-lg p-6 flex flex-col justify-between transition-colors duration-200">
            <div>
              <div className="flex items-baseline justify-between border-b border-[var(--s-border)] pb-3">
                <span className="font-display italic text-base font-medium text-[var(--s-ink)]">
                  {theme.summaryTitle}
                </span>
                <span className="font-mono text-xs text-[var(--s-ink-muted)] tabular-nums">
                  {stats.totalTransactions.toLocaleString('es-CO')} tickets
                </span>
              </div>

              <dl className="mt-4 divide-y divide-[var(--s-border-soft)] text-sm">
                <div className="py-3 flex items-baseline justify-between gap-4">
                  <div>
                    <dt className="font-medium text-[var(--s-ink)]">{theme.anchorLabel}</dt>
                    <dd className="text-xs text-[var(--s-ink-muted)] mt-0.5">
                      {topProduct ? `${topProduct.name} · ${topProduct.category}` : '—'}
                    </dd>
                  </div>
                  <span className="font-mono text-sm font-semibold text-[var(--s-accent)] tabular-nums shrink-0">
                    {topProduct ? `${(topProduct.support * 100).toFixed(1)}%` : '—'}
                  </span>
                </div>

                <div className="py-3 flex items-baseline justify-between gap-4">
                  <div>
                    <dt className="font-medium text-[var(--s-ink)]">{theme.pairingLabel}</dt>
                    <dd className="text-xs text-[var(--s-ink-muted)] mt-0.5">
                      {starRule
                        ? `${starRule.lhs.join(' + ')} → ${starRule.rhs}`
                        : 'Ajusta umbrales en Reglas'}
                    </dd>
                  </div>
                  <span className="font-mono text-sm font-semibold text-[var(--s-lift)] tabular-nums shrink-0">
                    {starRule ? `${starRule.lift.toFixed(2)}×` : '—'}
                  </span>
                </div>

                <div className="py-3 flex items-baseline justify-between gap-4">
                  <div>
                    <dt className="font-medium text-[var(--s-ink)]">Baja rotación (oportunidad)</dt>
                    <dd className="text-xs text-[var(--s-ink-muted)] mt-0.5">
                      {slowProduct ? `${slowProduct.name} · ${slowProduct.count} uds` : '—'}
                    </dd>
                  </div>
                  <span className="font-mono text-sm font-medium text-[var(--s-warn)] tabular-nums shrink-0">
                    {slowProduct ? `${(slowProduct.support * 100).toFixed(1)}%` : '—'}
                  </span>
                </div>
              </dl>
            </div>

            <div className="mt-4 pt-3 border-t border-[var(--s-border)] flex items-center justify-between text-xs text-[var(--s-ink-muted)] gap-2">
              <span className="truncate">Fuente: {dataset.name}</span>
              <span className="font-mono tabular-nums shrink-0">{dataset.items.length} ítems</span>
            </div>
          </div>
        </div>
      </section>

      {/* Full-width 4-column KPI strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-[var(--s-border)] rounded-xl bg-[var(--s-surface)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--s-border)]">
        <div className="p-6">
          <p className="text-xs text-[var(--s-ink-muted)]">Transacciones totales</p>
          <p className="mt-2 font-mono text-2xl md:text-3xl font-semibold text-[var(--s-ink)] tabular-nums">
            {stats.totalTransactions.toLocaleString('es-CO')}
          </p>
          <p className="mt-1 text-xs text-[var(--s-ink-subtle)] tabular-nums">
            {stats.nonEmptyTransactions} con compra · {stats.emptyTransactions} vacías
          </p>
        </div>
        <div className="p-6">
          <p className="text-xs text-[var(--s-ink-muted)]">Productos en catálogo</p>
          <p className="mt-2 font-mono text-2xl md:text-3xl font-semibold text-[var(--s-ink)] tabular-nums">
            {dataset.items.length}
          </p>
          <p className="mt-1 text-xs text-[var(--s-ink-subtle)] tabular-nums">
            {stats.totalItemsPurchased.toLocaleString('es-CO')} ítems vendidos
          </p>
        </div>
        <div className="p-6">
          <p className="text-xs text-[var(--s-ink-muted)]">Tamaño medio de canasta</p>
          <p className="mt-2 font-mono text-2xl md:text-3xl font-semibold text-[var(--s-ink)] tabular-nums">
            {stats.avgBasketSize.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-[var(--s-ink-subtle)] tabular-nums">
            Máximo {stats.maxBasketSize} productos por ticket
          </p>
        </div>
        <div className="p-6">
          <p className="text-xs text-[var(--s-ink-muted)]">Reglas activas (acotadas)</p>
          <p className="mt-2 font-mono text-2xl md:text-3xl font-semibold text-[var(--s-accent)] tabular-nums">
            {totalRulesCount}
          </p>
          <p className="mt-1 text-xs text-[var(--s-ink-subtle)]">
            Sin duplicados ni redundancias
          </p>
        </div>
      </section>

      {/* Sector Selector & Synthetic Data Generator */}
      <section className="bg-[var(--s-surface)] border border-[var(--s-border)] rounded-xl p-7 md:p-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[var(--s-border)]">
          <div>
            <p className="text-xs text-[var(--s-ink-muted)] mb-1">
              Selector de sector y laboratorio de datos
            </p>
            <h2 className="font-display text-2xl font-semibold text-[var(--s-ink)]">
              Escoge un sector y genera data sintética
            </h2>
            <p className="text-sm text-[var(--s-ink-muted)] mt-1 max-w-2xl">
              Al seleccionar un sector, el diseño completo de la aplicación (paleta, tipografía, emblema y
              etiquetas) se adapta automáticamente.
            </p>
          </div>
          <button
            type="button"
            onClick={onLoadPdfExample}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[var(--s-ink)] bg-[var(--s-muted)] hover:bg-[var(--s-muted-hover)] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Ejemplo exacto PDF (12 filas)
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
          {(Object.keys(PRESET_INFO) as SyntheticPreset[]).map((key) => {
            const item = PRESET_INFO[key];
            const cardTheme = SECTOR_THEMES[item.sectorId];
            const active = preset === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setPreset(key);
                  onPreviewSector(presetToSectorTheme(key));
                }}
                className={`text-left p-5 rounded-xl border transition-all cursor-pointer ${
                  active
                    ? 'border-[var(--s-accent)] bg-[var(--s-accent-tint)]'
                    : 'border-[var(--s-border)] bg-[var(--s-canvas)] hover:border-[var(--s-ink-subtle)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <SectorMark
                      sector={item.sectorId}
                      className="w-5 h-5 shrink-0"
                    />
                    <span className="font-semibold text-sm text-[var(--s-ink)]">
                      {item.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0" aria-hidden="true">
                    <span
                      className="w-3 h-3 rounded-xs border border-black/10"
                      style={{ backgroundColor: cardTheme.accentHex }}
                    />
                    <span
                      className="w-3 h-3 rounded-xs border border-black/10"
                      style={{ backgroundColor: cardTheme.liftHex }}
                    />
                    <span
                      className="w-3 h-3 rounded-xs border border-black/10"
                      style={{ backgroundColor: cardTheme.canvasHex }}
                    />
                  </div>
                </div>
                <p className="text-xs text-[var(--s-ink-muted)] mt-2 leading-relaxed">
                  {item.subtitle}
                </p>
                <div className="mt-3 pt-2.5 border-t border-[var(--s-border-soft)] flex items-center justify-between gap-2 text-[11px] text-[var(--s-ink-subtle)]">
                  <span className="truncate">{item.paletteDesc}</span>
                  {active && (
                    <span className="font-mono text-[var(--s-accent)] font-medium shrink-0">
                      Activo
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6 pt-6 border-t border-[var(--s-border-soft)]">
          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <label htmlFor="syn-rows" className="font-medium text-[var(--s-ink)]">
                Número de transacciones
              </label>
              <span className="font-mono text-[var(--s-ink)] tabular-nums">{rowCount}</span>
            </div>
            <input
              id="syn-rows"
              type="range"
              min={100}
              max={2000}
              step={50}
              value={rowCount}
              onChange={(e) => setRowCount(Number(e.target.value))}
              className="menu-slider"
            />
            <div className="flex justify-between text-[11px] text-[var(--s-ink-subtle)] mt-1 font-mono tabular-nums">
              <span>100</span>
              <span>1.000</span>
              <span>2.000</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <label htmlFor="syn-density" className="font-medium text-[var(--s-ink)]">
                Densidad de canasta
              </label>
              <span className="font-mono text-[var(--s-ink)] tabular-nums">
                {density.toFixed(2)}×
              </span>
            </div>
            <input
              id="syn-density"
              type="range"
              min={0.6}
              max={1.4}
              step={0.05}
              value={density}
              onChange={(e) => setDensity(Number(e.target.value))}
              className="menu-slider"
            />
            <div className="flex justify-between text-[11px] text-[var(--s-ink-subtle)] mt-1">
              <span>Ligera</span>
              <span>Normal</span>
              <span>Abundante</span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <label htmlFor="syn-seed" className="font-medium text-[var(--s-ink)]">
                Semilla aleatoria (reproducible)
              </label>
              <button
                type="button"
                onClick={() => setSeed(Math.floor(100 + Math.random() * 9000))}
                className="text-[11px] text-[var(--s-accent)] hover:underline cursor-pointer"
              >
                Cambiar
              </button>
            </div>
            <input
              id="syn-seed"
              type="number"
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value) || 1)}
              className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-[var(--s-canvas)] border border-[var(--s-border)] rounded-lg focus:outline-none focus:border-[var(--s-accent)]"
            />
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs text-[var(--s-ink-muted)]">
            {preset === 'belleza' && dataset.origin !== 'original' ? (
              <button
                type="button"
                onClick={() => onQuickSwitchSector('belleza')}
                className="text-[var(--s-accent)] font-medium hover:underline cursor-pointer"
              >
                ¿Prefieres los 1.000 registros reales de cosmeticspan? Haz clic aquí.
              </button>
            ) : (
              <span>
                Al generar, todas las vistas (transacciones, reglas, grafo, logística y decisiones) se
                actualizan al instante.
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onGenerateSynthetic(preset, rowCount, seed, density)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[var(--s-accent)] hover:bg-[var(--s-accent-dark)] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Shuffle className="w-4 h-4" />
            Generar {PRESET_INFO[preset].title} ({rowCount} filas)
          </button>
        </div>
      </section>

      <MenuDivider label={theme.dividerLabel} />

      {/* Methodological reference from class PDF */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          {
            name: 'Soporte',
            formula: 'P(X ∩ Y) = conteo(X, Y) / N',
            desc: 'Proporción de transacciones en toda la base que contienen simultáneamente los ítems de X y de Y.',
          },
          {
            name: 'Confianza',
            formula: 'P(Y | X) = Soporte(X ∪ Y) / Soporte(X)',
            desc: 'Probabilidad condicional de que el cliente compre Y dado que ya incluyó X en su canasta.',
          },
          {
            name: 'Cobertura',
            formula: 'P(X) = conteo(X) / N',
            desc: 'Frecuencia relativa del antecedente (LHS). Mide a qué porcentaje de clientes aplica la regla.',
          },
          {
            name: 'Lift (Elevación)',
            formula: 'Confianza(X → Y) / Soporte(Y)',
            desc: 'Mide fuerza real: > 1 asociación positiva (complementarios), = 1 independencia, < 1 sustitución.',
          },
        ].map((m) => (
          <div
            key={m.name}
            className="bg-[var(--s-surface)] border border-[var(--s-border)] rounded-xl p-5"
          >
            <h3 className="font-display text-lg font-semibold text-[var(--s-ink)]">{m.name}</h3>
            <p className="mt-2 font-mono text-[11px] text-[var(--s-accent)] bg-[var(--s-canvas)] px-2.5 py-1.5 rounded border border-[var(--s-border-soft)]">
              {m.formula}
            </p>
            <p className="mt-3 text-xs leading-relaxed text-[var(--s-ink-muted)]">{m.desc}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
