import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Download } from 'lucide-react';
import {
  AprioriParams,
  SyntheticPreset,
  TransactionDataset,
  computeDatasetStats,
  exportRulesToCsv,
  generateSyntheticDataset,
  getPdfExactDataset,
  parseTransactionCsv,
  runApriori,
} from './lib/apriori';
import {
  SECTOR_THEMES,
  SectorThemeId,
  resolveSectorTheme,
} from './lib/sectorTheme';
import { SectorMark } from './components/CulinaryFlourish';
import { OverviewSection } from './components/OverviewSection';
import { TransactionsSection } from './components/TransactionsSection';
import { RulesSection } from './components/RulesSection';
import { GraphRankingSection } from './components/GraphRankingSection';
import { LogisticSection } from './components/LogisticSection';
import { DecisionsSection } from './components/DecisionsSection';

export type TabId = 'overview' | 'transactions' | 'rules' | 'graph' | 'logistic' | 'decisions';

const DEFAULT_BEAUTY_PARAMS: AprioriParams = {
  minSupport: 0.08,
  minConfidence: 0.65,
  minLift: 1.2,
  maxLhsLength: 2,
  removeRedundant: true,
  excludeEmptyBaskets: false,
};

const PDF_EXAMPLE_PARAMS: AprioriParams = {
  minSupport: 0.16,
  minConfidence: 0.75,
  minLift: 1.0,
  maxLhsLength: 2,
  removeRedundant: true,
  excludeEmptyBaskets: false,
};

const STEPS: { id: TabId; num: number; shortLabel: string; label: string }[] = [
  { id: 'overview', num: 1, shortLabel: 'Contexto', label: 'Contexto y datos' },
  { id: 'transactions', num: 2, shortLabel: 'Transacciones', label: 'Base transaccional' },
  { id: 'rules', num: 3, shortLabel: 'Reglas', label: 'Métricas y reglas' },
  { id: 'graph', num: 4, shortLabel: 'Grafo y ranking', label: 'Grafo y ranking' },
  { id: 'logistic', num: 5, shortLabel: 'Logística', label: 'Regresión logística' },
  { id: 'decisions', num: 6, shortLabel: 'Decisiones', label: 'Toma de decisiones' },
];

const ASSET_CSV_URL = '/assets/aistudio/cosmeticspan_65d398ca';

export default function App() {
  const [originalDataset, setOriginalDataset] = useState<TransactionDataset | null>(null);
  const [dataset, setDataset] = useState<TransactionDataset | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [visitedTabs, setVisitedTabs] = useState<Set<TabId>>(() => new Set(['overview']));
  const [params, setParams] = useState<AprioriParams>(DEFAULT_BEAUTY_PARAMS);
  const [sectorOverride, setSectorOverride] = useState<SectorThemeId | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        const res = await fetch(ASSET_CSV_URL);
        if (!res.ok) {
          throw new Error(`No se pudo leer el archivo adjunto (HTTP ${res.status}).`);
        }
        const text = await res.text();
        const parsed = parseTransactionCsv(text, {
          id: 'cosmeticspan-original',
          name: 'cosmeticspan (Original · 1.000 filas)',
          sector: 'Belleza y Cosméticos — Retail',
          description:
            'Registros reales de compra de productos de belleza en formato binario (1 = comprado, 0 = no comprado).',
          origin: 'original',
        });
        if (!cancelled) {
          setOriginalDataset(parsed);
          setDataset(parsed);
          setLoadError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : 'Error inesperado al cargar los datos.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const sectorId: SectorThemeId = sectorOverride ?? resolveSectorTheme(dataset);
  const theme = SECTOR_THEMES[sectorId];

  useEffect(() => {
    document.documentElement.setAttribute('data-sector', sectorId);
  }, [sectorId]);

  const stats = useMemo(
    () => (dataset ? computeDatasetStats(dataset) : null),
    [dataset]
  );

  const aprioriResult = useMemo(
    () => (dataset ? runApriori(dataset, params) : null),
    [dataset, params]
  );

  const handleGenerateSynthetic = (
    preset: SyntheticPreset,
    count: number,
    seed: number,
    density: number
  ) => {
    const syn = generateSyntheticDataset(preset, count, seed, density);
    setSectorOverride(null);
    setDataset(syn);
    setUploadError(null);
    setParams({
      minSupport: preset === 'gastronomia' ? 0.06 : 0.08,
      minConfidence: 0.6,
      minLift: 1.15,
      maxLhsLength: 2,
      removeRedundant: true,
      excludeEmptyBaskets: false,
    });
  };

  const handleQuickSwitchSector = (target: SectorThemeId) => {
    setSectorOverride(null);
    setUploadError(null);
    if (target === 'belleza') {
      if (originalDataset) {
        setDataset(originalDataset);
        setParams(DEFAULT_BEAUTY_PARAMS);
      } else {
        handleGenerateSynthetic('belleza', 1000, 2026, 1.0);
      }
      return;
    }
    if (target === 'gastronomia') {
      const syn = generateSyntheticDataset('gastronomia', 600, 2026, 1.0);
      setDataset(syn);
      setParams({
        minSupport: 0.06,
        minConfidence: 0.6,
        minLift: 1.15,
        maxLhsLength: 2,
        removeRedundant: true,
        excludeEmptyBaskets: false,
      });
      return;
    }
    // supermercado
    const pdfDs = getPdfExactDataset();
    setDataset(pdfDs);
    setParams(PDF_EXAMPLE_PARAMS);
  };

  const handleLoadPdfExample = () => {
    setSectorOverride(null);
    const pdfDs = getPdfExactDataset();
    setDataset(pdfDs);
    setUploadError(null);
    setParams(PDF_EXAMPLE_PARAMS);
  };

  const handleRestoreOriginal = () => {
    if (originalDataset) {
      setSectorOverride(null);
      setDataset(originalDataset);
      setUploadError(null);
      setParams(DEFAULT_BEAUTY_PARAMS);
    }
  };

  const handleUploadCsv = async (file: File) => {
    try {
      setUploadError(null);
      const text = await file.text();
      const parsed = parseTransactionCsv(text, {
        id: `upload-${Date.now()}`,
        name: file.name,
        sector: 'Archivo cargado por usuario',
        description: `Base transaccional cargada desde ${file.name}.`,
        origin: 'uploaded',
      });
      setDataset(parsed);
      setParams({
        minSupport: parsed.rows.length <= 50 ? 0.15 : 0.06,
        minConfidence: 0.55,
        minLift: 1.05,
        maxLhsLength: 2,
        removeRedundant: true,
        excludeEmptyBaskets: false,
      });
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'No se pudo procesar el archivo CSV.'
      );
    }
  };

  const handleResetParams = () => {
    if (dataset?.origin === 'pdf_example') {
      setParams(PDF_EXAMPLE_PARAMS);
    } else {
      setParams(DEFAULT_BEAUTY_PARAMS);
    }
  };

  const handleSelectTab = (id: TabId) => {
    setActiveTab(id);
    setVisitedTabs((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const currentIdx = STEPS.findIndex((s) => s.id === activeTab);
  const prevStep = currentIdx > 0 ? STEPS[currentIdx - 1] : null;
  const nextStep = currentIdx < STEPS.length - 1 ? STEPS[currentIdx + 1] : null;

  return (
    <div
      data-sector={sectorId}
      className="min-h-screen flex flex-col bg-[var(--s-canvas)] text-[var(--s-ink)] transition-colors duration-200"
    >
      {/* Top Bar: strict single-row 3-zone contract (Brand — Sector Links — Primary Action) */}
      <header className="bg-[var(--s-surface)] border-b border-[var(--s-border)] px-4 sm:px-8 h-14 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={() => handleSelectTab('overview')}
          className="inline-flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer"
        >
          <SectorMark sector={sectorId} className="w-6 h-6 text-[var(--s-accent)] shrink-0" />
          <span className="font-display text-lg font-semibold tracking-tight text-[var(--s-ink)] whitespace-nowrap">
            {theme.brandTitle}
          </span>
        </button>

        <nav
          className="hidden md:flex items-center gap-6 text-xs font-medium"
          aria-label="Cambiar sector"
        >
          {(
            [
              ['belleza', 'Belleza'],
              ['gastronomia', 'Gastronomía'],
              ['supermercado', 'Supermercado'],
            ] as [SectorThemeId, string][]
          ).map(([id, label]) => {
            const active = sectorId === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleQuickSwitchSector(id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  active
                    ? 'border-[var(--s-accent)] text-[var(--s-ink)] font-semibold'
                    : 'border-transparent text-[var(--s-ink-muted)] hover:text-[var(--s-ink)]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          disabled={!dataset || !aprioriResult || aprioriResult.filteredRules.length === 0}
          onClick={() =>
            dataset &&
            aprioriResult &&
            exportRulesToCsv(aprioriResult.filteredRules, dataset.name)
          }
          className="inline-flex items-center gap-2 px-4 py-1.5 text-xs font-medium text-white bg-[var(--s-accent)] hover:bg-[var(--s-accent-dark)] disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
        >
          <Download className="w-3.5 h-3.5" />
          Exportar CSV
        </button>
      </header>

      {/* Always-visible Guided Step Flow Bar (replaces hidden hamburger menu on all screen sizes) */}
      <div className="sticky top-0 z-20 bg-[var(--s-canvas)]/95 backdrop-blur-xs border-b border-[var(--s-border)]">
        <div className="max-w-[1240px] mx-auto px-3 sm:px-8">
          <nav
            aria-label="Pasos del análisis"
            className="flex items-center gap-1 overflow-x-auto no-scrollbar py-2"
          >
            {STEPS.map((step, idx) => {
              const isActive = step.id === activeTab;
              const isDone = visitedTabs.has(step.id) && !isActive && idx < currentIdx;
              return (
                <div key={step.id} className="flex items-center shrink-0">
                  <button
                    type="button"
                    onClick={() => handleSelectTab(step.id)}
                    aria-current={isActive ? 'step' : undefined}
                    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[var(--s-accent)] text-white font-semibold'
                        : 'text-[var(--s-ink-muted)] hover:text-[var(--s-ink)] hover:bg-[var(--s-muted)] font-medium'
                    }`}
                  >
                    <span
                      className={`inline-flex items-center justify-center w-4 h-4 rounded-full font-mono text-[10px] tabular-nums shrink-0 ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : isDone
                          ? 'bg-[var(--s-accent-soft)] text-[var(--s-accent)]'
                          : 'bg-[var(--s-muted)] text-[var(--s-ink-muted)]'
                      }`}
                    >
                      {isDone ? <Check className="w-2.5 h-2.5" /> : step.num}
                    </span>
                    <span className="sm:hidden">{step.shortLabel}</span>
                    <span className="hidden sm:inline">{step.label}</span>
                  </button>
                  {idx < STEPS.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="mx-1 text-[var(--s-ink-subtle)]/50 text-xs select-none"
                    >
                      ›
                    </span>
                  )}
                </div>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-[1240px] mx-auto px-4 sm:px-8 py-8">
        {/* Compact mobile sector selector (below sticky header so mobile sticky stays compact) */}
        <div className="flex md:hidden items-center justify-between gap-2 mb-6 pb-4 border-b border-[var(--s-border)]">
          <span className="text-xs text-[var(--s-ink-muted)]">Sector:</span>
          <div className="inline-flex items-center gap-1 p-1 bg-[var(--s-muted)] rounded-lg">
            {(
              [
                ['belleza', 'Belleza'],
                ['gastronomia', 'Gastronomía'],
                ['supermercado', 'Supermercado'],
              ] as [SectorThemeId, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => handleQuickSwitchSector(id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  sectorId === id
                    ? 'bg-[var(--s-surface)] text-[var(--s-ink)] shadow-xs'
                    : 'text-[var(--s-ink-muted)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="space-y-6 animate-pulse">
            <div className="h-56 bg-[var(--s-surface)] border border-[var(--s-border)] rounded-xl" />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-28 bg-[var(--s-surface)] border border-[var(--s-border)] rounded-xl"
                />
              ))}
            </div>
            <div className="h-64 bg-[var(--s-surface)] border border-[var(--s-border)] rounded-xl" />
          </div>
        ) : loadError || !dataset || !stats || !aprioriResult ? (
          <div className="bg-[var(--s-surface)] border border-[var(--s-border)] rounded-xl p-10 text-center space-y-4">
            <h1 className="font-display text-2xl font-semibold text-[var(--s-ink)]">
              No se pudo cargar el archivo transaccional
            </h1>
            <p className="text-sm text-[var(--s-ink-muted)] max-w-md mx-auto">
              {loadError ??
                'Verifica que el archivo adjunto exista o genera una base sintética para empezar.'}
            </p>
            <button
              type="button"
              onClick={() => handleGenerateSynthetic('belleza', 1000, 2026, 1.0)}
              className="px-4 py-2 text-xs font-medium text-white bg-[var(--s-accent)] rounded-lg hover:bg-[var(--s-accent-dark)] cursor-pointer"
            >
              Generar base sintética de belleza
            </button>
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <OverviewSection
                dataset={dataset}
                stats={stats}
                theme={theme}
                topRules={aprioriResult.filteredRules}
                totalRulesCount={aprioriResult.filteredRules.length}
                onGenerateSynthetic={handleGenerateSynthetic}
                onPreviewSector={(s) => setSectorOverride(s)}
                onQuickSwitchSector={handleQuickSwitchSector}
                onLoadPdfExample={handleLoadPdfExample}
                onRestoreOriginal={handleRestoreOriginal}
                onNavigate={handleSelectTab}
              />
            )}
            {activeTab === 'transactions' && (
              <TransactionsSection
                dataset={dataset}
                stats={stats}
                theme={theme}
                onUploadCsv={handleUploadCsv}
                uploadError={uploadError}
                onRestoreOriginal={handleRestoreOriginal}
              />
            )}
            {activeTab === 'rules' && (
              <RulesSection
                dataset={dataset}
                params={params}
                onChangeParams={setParams}
                onResetParams={handleResetParams}
                result={aprioriResult}
              />
            )}
            {activeTab === 'graph' && (
              <GraphRankingSection rules={aprioriResult.filteredRules} theme={theme} />
            )}
            {activeTab === 'logistic' && <LogisticSection dataset={dataset} />}
            {activeTab === 'decisions' && (
              <DecisionsSection
                dataset={dataset}
                stats={stats}
                theme={theme}
                rules={aprioriResult.filteredRules}
              />
            )}

            {/* Guided Previous / Next Step Footer Navigation */}
            <nav
              aria-label="Continuar flujo"
              className="mt-10 pt-6 border-t border-[var(--s-border)] flex items-center justify-between gap-4"
            >
              {prevStep ? (
                <button
                  type="button"
                  onClick={() => handleSelectTab(prevStep.id)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium text-[var(--s-ink)] bg-[var(--s-surface)] border border-[var(--s-border)] hover:bg-[var(--s-muted)] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>
                    {prevStep.num}. {prevStep.shortLabel}
                  </span>
                </button>
              ) : (
                <div />
              )}

              <span className="font-mono text-xs text-[var(--s-ink-subtle)] tabular-nums hidden sm:inline">
                Paso {currentIdx + 1} de {STEPS.length} · {dataset.name}
              </span>

              {nextStep ? (
                <button
                  type="button"
                  onClick={() => handleSelectTab(nextStep.id)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium text-white bg-[var(--s-accent)] hover:bg-[var(--s-accent-dark)] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>
                    Siguiente: {nextStep.num}. {nextStep.shortLabel}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSelectTab('overview')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium text-[var(--s-ink)] bg-[var(--s-muted)] hover:bg-[var(--s-muted-hover)] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Volver al paso 1
                </button>
              )}
            </nav>
          </>
        )}
      </main>

      <footer className="max-w-[1240px] w-full mx-auto px-4 sm:px-8 py-5 border-t border-[var(--s-border)] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--s-ink-subtle)]">
        <span>
          {theme.brandTitle} · Reglas de Asociación (Apriori) y Regresión Logística
        </span>
        <span>Referencia: Taller Algoritmo Apriori</span>
      </footer>
    </div>
  );
}
