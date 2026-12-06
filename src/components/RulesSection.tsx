import { useMemo, useState } from 'react';
import { ArrowUpDown, Download, RotateCcw, Search } from 'lucide-react';
import {
  AprioriParams,
  AprioriResult,
  AssociationRule,
  TransactionDataset,
  exportRulesToCsv,
} from '../lib/apriori';

interface RulesSectionProps {
  dataset: TransactionDataset;
  params: AprioriParams;
  onChangeParams: (next: AprioriParams) => void;
  onResetParams: () => void;
  result: AprioriResult;
}

type SortKey = 'lift' | 'confidence' | 'support' | 'coverage' | 'count';

export function RulesSection({
  dataset,
  params,
  onChangeParams,
  onResetParams,
  result,
}: RulesSectionProps) {
  const [lhsFilter, setLhsFilter] = useState<string>('all');
  const [rhsFilter, setRhsFilter] = useState<string>('all');
  const [searchText, setSearchText] = useState<string>('');
  const [sortKey, setSortKey] = useState<SortKey>('lift');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');
  const [selectedRuleKey, setSelectedRuleKey] = useState<string | null>(null);

  const visibleRules = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    const list = result.filteredRules.filter((r) => {
      if (lhsFilter !== 'all' && !r.lhs.includes(lhsFilter)) return false;
      if (rhsFilter !== 'all' && r.rhs !== rhsFilter) return false;
      if (q) {
        const txt = `${r.id} ${r.lhs.join(' ')} ${r.rhs}`.toLowerCase();
        if (!txt.includes(q)) return false;
      }
      return true;
    });
    list.sort((a, b) => {
      const diff = a[sortKey] - b[sortKey];
      return sortDir === 'desc' ? -diff : diff;
    });
    return list;
  }, [result.filteredRules, lhsFilter, rhsFilter, searchText, sortKey, sortDir]);

  const selectedRule: AssociationRule | undefined = useMemo(() => {
    if (selectedRuleKey) {
      return visibleRules.find((r) => r.key === selectedRuleKey) ?? visibleRules[0];
    }
    return visibleRules[0];
  }, [visibleRules, selectedRuleKey]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  return (
    <div className="space-y-8">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[var(--s-ink-muted)] mb-1">
            Paso 3 · Algoritmo Apriori · Soporte, Confianza, Cobertura y Lift
          </p>
          <h1 className="font-display text-3xl font-semibold text-[var(--s-ink)] tracking-tight">
            Reglas de asociación y acotamientos
          </h1>
          <p className="text-sm text-[var(--s-ink-muted)] mt-1 max-w-2xl">
            Ajusta los umbrales mínimos para podar combinaciones débiles y elimina reglas duplicadas o
            redundantes (cuando un subconjunto del antecedente ya garantiza igual o mayor confianza).
          </p>
        </div>
        <button
          type="button"
          onClick={() => exportRulesToCsv(visibleRules, dataset.name)}
          disabled={visibleRules.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[var(--s-ink)] bg-[var(--s-surface)] border border-[var(--s-border)] hover:bg-[var(--s-muted)] disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Descargar {visibleRules.length} reglas (CSV)
        </button>
      </div>

      {/* Interactive Threshold Controls */}
      <section className="bg-[var(--s-surface)] border border-[var(--s-border)] rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[var(--s-border-soft)]">
          <div>
            <h2 className="font-display text-lg font-semibold text-[var(--s-ink)]">
              Parámetros de acotamiento
            </h2>
            <p className="text-xs text-[var(--s-ink-muted)] mt-0.5 font-mono tabular-nums">
              {result.filteredRules.length} reglas activas · {result.redundantRemovedCount} redundantes detectadas · base N = {result.denominatorTransactions}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onResetParams();
              setLhsFilter('all');
              setRhsFilter('all');
              setSearchText('');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--s-ink-muted)] hover:text-[var(--s-ink)] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restablecer umbrales
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-5">
          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <label htmlFor="min-support" className="font-medium text-[var(--s-ink)]">
                Soporte mínimo
              </label>
              <span className="font-mono font-semibold text-[var(--s-accent)] tabular-nums">
                {(params.minSupport * 100).toFixed(0)}% ({params.minSupport.toFixed(2)})
              </span>
            </div>
            <input
              id="min-support"
              type="range"
              min={0.02}
              max={0.45}
              step={0.01}
              value={params.minSupport}
              onChange={(e) => onChangeParams({ ...params, minSupport: Number(e.target.value) })}
              className="menu-slider"
            />
            <p className="text-[11px] text-[var(--s-ink-subtle)] mt-1 font-mono tabular-nums">
              ≥ {Math.ceil(params.minSupport * result.denominatorTransactions)} transacciones
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <label htmlFor="min-conf" className="font-medium text-[var(--s-ink)]">
                Confianza mínima
              </label>
              <span className="font-mono font-semibold text-[var(--s-accent)] tabular-nums">
                {(params.minConfidence * 100).toFixed(0)}% ({params.minConfidence.toFixed(2)})
              </span>
            </div>
            <input
              id="min-conf"
              type="range"
              min={0.2}
              max={1.0}
              step={0.02}
              value={params.minConfidence}
              onChange={(e) => onChangeParams({ ...params, minConfidence: Number(e.target.value) })}
              className="menu-slider"
            />
            <p className="text-[11px] text-[var(--s-ink-subtle)] mt-1">
              Probabilidad condicional P(Y | X)
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <label htmlFor="min-lift" className="font-medium text-[var(--s-ink)]">
                Lift mínimo
              </label>
              <span className="font-mono font-semibold text-[var(--s-lift)] tabular-nums">
                {params.minLift.toFixed(2)}×
              </span>
            </div>
            <input
              id="min-lift"
              type="range"
              min={0.8}
              max={3.5}
              step={0.05}
              value={params.minLift}
              onChange={(e) => onChangeParams({ ...params, minLift: Number(e.target.value) })}
              className="menu-slider"
            />
            <p className="text-[11px] text-[var(--s-ink-subtle)] mt-1">
              &gt; 1.00 indica complementariedad real
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-medium text-[var(--s-ink)]">Máx. ítems en LHS</span>
              <span className="font-mono text-[var(--s-ink-muted)] tabular-nums">
                1–{params.maxLhsLength} → 1
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1 p-1 bg-[var(--s-muted)] rounded-lg">
              {([1, 2, 3] as const).map((len) => (
                <button
                  key={len}
                  type="button"
                  onClick={() => onChangeParams({ ...params, maxLhsLength: len })}
                  className={`py-1.5 text-xs font-mono font-medium rounded-md transition-colors cursor-pointer ${
                    params.maxLhsLength === len
                      ? 'bg-[var(--s-surface)] text-[var(--s-ink)] shadow-xs'
                      : 'text-[var(--s-ink-muted)] hover:text-[var(--s-ink)]'
                  }`}
                >
                  {len} ítem{len > 1 ? 's' : ''}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-[var(--s-ink-subtle)] mt-1">
              Tamaño del antecedente
            </p>
          </div>
        </div>

        <div className="mt-5 pt-5 border-t border-[var(--s-border-soft)] flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6 text-xs text-[var(--s-ink)]">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={params.removeRedundant}
                onChange={(e) => onChangeParams({ ...params, removeRedundant: e.target.checked })}
                style={{ accentColor: 'var(--s-accent)' }}
              />
              <span>
                Quitar reglas duplicadas y redundantes
                {result.redundantRemovedCount > 0 && (
                  <span className="text-[var(--s-ink-muted)] font-mono ml-1.5 tabular-nums">
                    ({result.redundantRemovedCount} omitidas)
                  </span>
                )}
              </span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={params.excludeEmptyBaskets}
                onChange={(e) =>
                  onChangeParams({ ...params, excludeEmptyBaskets: e.target.checked })
                }
                style={{ accentColor: 'var(--s-accent)' }}
              />
              <span>Excluir tickets vacíos (0 ítems)</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={lhsFilter}
              onChange={(e) => setLhsFilter(e.target.value)}
              aria-label="Filtrar por antecedente LHS"
              className="px-2.5 py-1.5 text-xs bg-[var(--s-canvas)] border border-[var(--s-border)] rounded-lg focus:outline-none focus:border-[var(--s-accent)]"
            >
              <option value="all">LHS: Todos</option>
              {dataset.items.map((it) => (
                <option key={it} value={it}>
                  Si compra: {it}
                </option>
              ))}
            </select>
            <select
              value={rhsFilter}
              onChange={(e) => setRhsFilter(e.target.value)}
              aria-label="Filtrar por consecuente RHS"
              className="px-2.5 py-1.5 text-xs bg-[var(--s-canvas)] border border-[var(--s-border)] rounded-lg focus:outline-none focus:border-[var(--s-accent)]"
            >
              <option value="all">RHS: Todos</option>
              {dataset.items.map((it) => (
                <option key={it} value={it}>
                  Sugiere: {it}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Selected Rule Interpretation */}
      {selectedRule && (
        <section className="bg-[var(--s-surface)] border border-[var(--s-border)] rounded-xl p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-3xl">
              <p className="text-xs text-[var(--s-ink-muted)] font-mono tabular-nums">
                Lectura de regla seleccionada · {selectedRule.id} ·{' '}
                {selectedRule.lift >= 2
                  ? 'Asociación muy fuerte'
                  : selectedRule.lift >= 1.35
                  ? 'Asociación sólida'
                  : 'Asociación moderada'}
              </p>
              <h3 className="font-display text-2xl font-semibold text-[var(--s-ink)] mt-1">
                {`{${selectedRule.lhs.join(', ')}}`} → {`{${selectedRule.rhs}}`}
              </h3>
              <p className="text-sm text-[var(--s-ink-body)] mt-2 leading-relaxed">
                Cuando un cliente incluye{' '}
                <strong className="font-semibold text-[var(--s-ink)]">
                  {selectedRule.lhs.join(' y ')}
                </strong>{' '}
                en su canasta ({selectedRule.lhsCount} tickets, cobertura del{' '}
                <span className="font-mono tabular-nums">
                  {(selectedRule.coverage * 100).toFixed(1)}%
                </span>
                ), existe un{' '}
                <strong className="font-semibold text-[var(--s-accent)] font-mono tabular-nums">
                  {(selectedRule.confidence * 100).toFixed(1)}%
                </strong>{' '}
                de probabilidad de que también compre{' '}
                <strong className="font-semibold text-[var(--s-ink)]">{selectedRule.rhs}</strong>{' '}
                ({selectedRule.count} veces juntos). Esto ocurre{' '}
                <strong className="font-semibold text-[var(--s-lift)] font-mono tabular-nums">
                  {selectedRule.lift.toFixed(2)} veces más
                </strong>{' '}
                que si ambos productos se compraran por azar (soporte base de {selectedRule.rhs}:{' '}
                <span className="font-mono tabular-nums">
                  {(selectedRule.rhsSupport * 100).toFixed(1)}%
                </span>
                ).
              </p>
            </div>

            <div className="grid grid-cols-4 lg:grid-cols-2 gap-x-8 gap-y-3 shrink-0 border-t lg:border-t-0 lg:border-l border-[var(--s-border)] pt-4 lg:pt-0 lg:pl-6 font-mono tabular-nums">
              <div>
                <p className="text-[11px] font-sans text-[var(--s-ink-muted)]">Soporte</p>
                <p className="text-lg font-semibold text-[var(--s-ink)]">
                  {selectedRule.support.toFixed(3)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-sans text-[var(--s-ink-muted)]">Confianza</p>
                <p className="text-lg font-semibold text-[var(--s-accent)]">
                  {(selectedRule.confidence * 100).toFixed(1)}%
                </p>
              </div>
              <div>
                <p className="text-[11px] font-sans text-[var(--s-ink-muted)]">Lift</p>
                <p className="text-lg font-semibold text-[var(--s-lift)]">
                  {selectedRule.lift.toFixed(2)}×
                </p>
              </div>
              <div>
                <p className="text-[11px] font-sans text-[var(--s-ink-muted)]">Convicción</p>
                <p className="text-lg font-semibold text-[var(--s-ink)]">
                  {selectedRule.conviction === null ? '∞' : selectedRule.conviction.toFixed(2)}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Rules Data Table */}
      <section className="bg-[var(--s-surface)] border border-[var(--s-border)] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--s-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-[var(--s-ink)]">
            Tabla de reglas ({visibleRules.length})
          </h2>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--s-ink-subtle)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Buscar regla o producto..."
              className="pl-8 pr-3 py-1.5 text-xs bg-[var(--s-canvas)] border border-[var(--s-border)] rounded-lg focus:outline-none focus:border-[var(--s-accent)] w-56"
            />
          </div>
        </div>

        {visibleRules.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm font-medium text-[var(--s-ink)]">
              Ninguna regla supera los acotamientos actuales
            </p>
            <p className="text-xs text-[var(--s-ink-muted)]">
              Reduce ligeramente el soporte mínimo, la confianza mínima o el lift mínimo para descubrir asociaciones.
            </p>
            <button
              type="button"
              onClick={onResetParams}
              className="px-4 py-2 text-xs font-medium text-white bg-[var(--s-accent)] rounded-lg hover:bg-[var(--s-accent-dark)] transition-colors cursor-pointer"
            >
              Restablecer umbrales sugeridos
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto thin-scroll max-h-[540px]">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-[var(--s-canvas)] border-b border-[var(--s-border)] text-[var(--s-ink-muted)] z-10">
                <tr>
                  <th className="py-3 px-4 font-medium w-14">ID</th>
                  <th className="py-3 px-4 font-medium">Antecedente (LHS)</th>
                  <th className="py-3 px-2 font-medium text-center w-8" aria-hidden="true">→</th>
                  <th className="py-3 px-4 font-medium">Consecuente (RHS)</th>
                  {(
                    [
                      ['support', 'Soporte'],
                      ['confidence', 'Confianza'],
                      ['coverage', 'Cobertura'],
                      ['lift', 'Lift'],
                      ['count', 'Conteo'],
                    ] as [SortKey, string][]
                  ).map(([key, label]) => (
                    <th key={key} className="py-3 px-4 font-medium text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleSort(key)}
                        className={`inline-flex items-center gap-1 hover:text-[var(--s-ink)] cursor-pointer ${
                          sortKey === key ? 'text-[var(--s-ink)] font-semibold' : ''
                        }`}
                      >
                        {label}
                        <ArrowUpDown className="w-3 h-3 opacity-60" />
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--s-border-soft)]">
                {visibleRules.map((rule) => {
                  const isSel = selectedRule?.key === rule.key;
                  return (
                    <tr
                      key={rule.key}
                      onClick={() => setSelectedRuleKey(rule.key)}
                      className={`cursor-pointer transition-colors ${
                        isSel ? 'bg-[var(--s-accent-soft)]' : 'hover:bg-[var(--s-canvas)]'
                      }`}
                    >
                      <td className="py-2.5 px-4 font-mono text-[var(--s-ink-muted)] tabular-nums">
                        {rule.id}
                      </td>
                      <td className="py-2.5 px-4 text-[var(--s-ink)] font-medium">
                        {`{${rule.lhs.join(', ')}}`}
                        {rule.isRedundant && (
                          <span className="ml-2 text-[11px] font-normal text-[var(--s-warn)]">
                            · redundante
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-center font-mono text-[var(--s-ink-subtle)]">
                        ⇒
                      </td>
                      <td className="py-2.5 px-4 text-[var(--s-ink)] font-semibold">
                        {`{${rule.rhs}}`}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[var(--s-ink-body)]">
                        {rule.support.toFixed(3)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium text-[var(--s-accent)]">
                        {rule.confidence.toFixed(3)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[var(--s-ink-muted)]">
                        {rule.coverage.toFixed(3)}
                      </td>
                      <td
                        className={`py-2.5 px-4 text-right font-mono tabular-nums font-semibold ${
                          rule.lift >= 2
                            ? 'text-[var(--s-lift)]'
                            : rule.lift >= 1.35
                            ? 'text-[var(--s-accent)]'
                            : 'text-[var(--s-ink-muted)]'
                        }`}
                      >
                        {rule.lift.toFixed(3)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[var(--s-ink-body)]">
                        {rule.count}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
