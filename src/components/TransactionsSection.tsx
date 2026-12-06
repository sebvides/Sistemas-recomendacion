import { useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, Search, Upload } from 'lucide-react';
import { DatasetStats, TransactionDataset } from '../lib/apriori';
import { SectorThemeConfig } from '../lib/sectorTheme';

interface TransactionsSectionProps {
  dataset: TransactionDataset;
  stats: DatasetStats;
  theme: SectorThemeConfig;
  onUploadCsv: (file: File) => void;
  uploadError: string | null;
  onRestoreOriginal: () => void;
}

const PAGE_SIZE = 20;

export function TransactionsSection({
  dataset,
  stats,
  theme,
  onUploadCsv,
  uploadError,
  onRestoreOriginal,
}: TransactionsSectionProps) {
  const [viewMode, setViewMode] = useState<'binary' | 'basket'>('binary');
  const [itemFilter, setItemFilter] = useState<string>('all');
  const [onlyNonEmpty, setOnlyNonEmpty] = useState<boolean>(false);
  const [searchTx, setSearchTx] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const firstFive = useMemo(() => dataset.rows.slice(0, 5), [dataset.rows]);

  const filteredIndexedRows = useMemo(() => {
    const filterIdx = itemFilter === 'all' ? -1 : dataset.items.indexOf(itemFilter);
    const query = searchTx.trim();
    const out: { txNumber: number; row: number[]; count: number; bought: string[] }[] = [];

    for (let i = 0; i < dataset.rows.length; i++) {
      const row = dataset.rows[i];
      if (filterIdx >= 0 && row[filterIdx] !== 1) continue;
      let cnt = 0;
      const bought: string[] = [];
      for (let c = 0; c < row.length; c++) {
        if (row[c] === 1) {
          cnt++;
          bought.push(dataset.items[c]);
        }
      }
      if (onlyNonEmpty && cnt === 0) continue;
      const txNumber = i + 1;
      if (query) {
        const lower = query.toLowerCase();
        const matchNum = String(txNumber) === lower || `#${txNumber}` === lower;
        const matchItem = bought.some((b) => b.toLowerCase().includes(lower));
        if (!matchNum && !matchItem) continue;
      }
      out.push({ txNumber, row, count: cnt, bought });
    }
    return out;
  }, [dataset.rows, dataset.items, itemFilter, onlyNonEmpty, searchTx]);

  const totalPages = Math.max(1, Math.ceil(filteredIndexedRows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredIndexedRows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const maxItemCount = stats.itemStats[0]?.count || 1;
  const maxHistCount = Math.max(1, ...stats.basketSizeHistogram.map((h) => h.count));

  return (
    <div className="space-y-8">
      {/* Header & CSV Upload */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[var(--s-ink-muted)] mb-1">
            Paso 2 · Base transaccional · {dataset.name}
          </p>
          <h1 className="font-display text-3xl font-semibold text-[var(--s-ink)] tracking-tight">
            {theme.transactionsTitle}
          </h1>
          <p className="text-sm text-[var(--s-ink-muted)] mt-1 max-w-2xl">
            Cada fila equivale a una transacción comercial. El valor{' '}
            <code className="font-mono text-xs">1</code> indica producto comprado y{' '}
            <code className="font-mono text-xs">0</code> no comprado. Alterna al formato canasta{' '}
            <code className="font-mono text-xs">{'{ítem1, ítem2}'}</code> como en el PDF de clase.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.txt"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                onUploadCsv(f);
                setPage(1);
              }
              e.target.value = '';
            }}
          />
          {dataset.origin !== 'original' && (
            <button
              type="button"
              onClick={() => {
                onRestoreOriginal();
                setPage(1);
                setItemFilter('all');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[var(--s-ink-muted)] hover:text-[var(--s-ink)] bg-[var(--s-surface)] border border-[var(--s-border)] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restaurar original
            </button>
          )}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[var(--s-ink)] bg-[var(--s-surface)] border border-[var(--s-border)] hover:bg-[var(--s-muted)] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Subir archivo CSV
          </button>
        </div>
      </div>

      {uploadError && (
        <div className="p-4 bg-[var(--s-lift-soft)] border border-[var(--s-lift)]/30 rounded-lg text-sm text-[var(--s-lift)]">
          {uploadError}
        </div>
      )}

      {/* First 5 Transactions */}
      <section className="bg-[var(--s-surface)] border border-[var(--s-border)] rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-[var(--s-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[var(--s-ink)]">
              Primeras 5 transacciones
            </h2>
            <p className="text-xs text-[var(--s-ink-muted)] mt-0.5">
              Muestra inicial de inspección ({firstFive.length} de{' '}
              {dataset.rows.length.toLocaleString('es-CO')} registros)
            </p>
          </div>

          <div className="inline-flex items-center p-1 bg-[var(--s-muted)] rounded-lg self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setViewMode('binary')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'binary'
                  ? 'bg-[var(--s-surface)] text-[var(--s-ink)] shadow-xs'
                  : 'text-[var(--s-ink-muted)] hover:text-[var(--s-ink)]'
              }`}
            >
              Matriz 0 / 1
            </button>
            <button
              type="button"
              onClick={() => setViewMode('basket')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'basket'
                  ? 'bg-[var(--s-surface)] text-[var(--s-ink)] shadow-xs'
                  : 'text-[var(--s-ink-muted)] hover:text-[var(--s-ink)]'
              }`}
            >
              Formato canasta
            </button>
          </div>
        </div>

        {viewMode === 'binary' ? (
          <div className="overflow-x-auto thin-scroll">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--s-canvas)] border-b border-[var(--s-border)] text-[var(--s-ink-muted)]">
                  <th className="py-3 px-4 font-medium sticky left-0 bg-[var(--s-canvas)] z-10 whitespace-nowrap">
                    Tx
                  </th>
                  {dataset.items.map((item) => (
                    <th
                      key={item}
                      className="py-3 px-2.5 font-medium text-center whitespace-nowrap max-w-[110px] truncate"
                      title={item}
                    >
                      {item}
                    </th>
                  ))}
                  <th className="py-3 px-4 font-medium text-right whitespace-nowrap">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--s-border-soft)] font-mono tabular-nums">
                {firstFive.map((row, idx) => {
                  const sum = row.reduce((a, b) => a + b, 0);
                  return (
                    <tr key={idx} className="hover:bg-[var(--s-canvas)] transition-colors">
                      <td className="py-2.5 px-4 font-semibold text-[var(--s-ink)] sticky left-0 bg-[var(--s-surface)]">
                        #{idx + 1}
                      </td>
                      {row.map((val, cIdx) => (
                        <td key={cIdx} className="py-2.5 px-2.5 text-center">
                          {val === 1 ? (
                            <span className="inline-block w-6 py-0.5 rounded bg-[var(--s-accent-soft)] text-[var(--s-accent)] font-semibold">
                              1
                            </span>
                          ) : (
                            <span className="text-[var(--s-border)]">0</span>
                          )}
                        </td>
                      ))}
                      <td className="py-2.5 px-4 text-right font-semibold text-[var(--s-ink)]">
                        {sum}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="divide-y divide-[var(--s-border-soft)]">
            {firstFive.map((row, idx) => {
              const bought = dataset.items.filter((_, cIdx) => row[cIdx] === 1);
              return (
                <div
                  key={idx}
                  className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 text-sm hover:bg-[var(--s-canvas)]"
                >
                  <div className="flex items-baseline gap-4 min-w-0">
                    <span className="font-mono text-xs font-semibold text-[var(--s-ink-muted)] tabular-nums shrink-0">
                      [{idx + 1}]
                    </span>
                    <span className="font-mono text-xs md:text-[13px] text-[var(--s-ink)] leading-relaxed break-words">
                      {bought.length > 0 ? `{${bought.join(', ')}}` : '{Sin compra}'}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-[var(--s-accent)] tabular-nums shrink-0">
                    {bought.length} ítems
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Product Frequency + Basket Size Distribution */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-[var(--s-surface)] border border-[var(--s-border)] rounded-xl p-6">
          <div className="flex items-baseline justify-between mb-5">
            <div>
              <h2 className="font-display text-xl font-semibold text-[var(--s-ink)]">
                Frecuencia por producto (Soporte individual)
              </h2>
              <p className="text-xs text-[var(--s-ink-muted)] mt-0.5">
                Haz clic en un producto para filtrar la tabla transaccional inferior
              </p>
            </div>
            {itemFilter !== 'all' && (
              <button
                type="button"
                onClick={() => {
                  setItemFilter('all');
                  setPage(1);
                }}
                className="text-xs font-medium text-[var(--s-accent)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Limpiar filtro
              </button>
            )}
          </div>

          <div className="space-y-2.5">
            {stats.itemStats.map((it) => {
              const pctWidth = (it.count / maxItemCount) * 100;
              const selected = itemFilter === it.name;
              const subtitle = theme.id === 'gastronomia' ? it.courseLabel : it.category;
              return (
                <button
                  key={it.name}
                  type="button"
                  onClick={() => {
                    setItemFilter(selected ? 'all' : it.name);
                    setPage(1);
                  }}
                  className={`w-full text-left group py-1 px-2 -mx-2 rounded-md transition-colors cursor-pointer ${
                    selected ? 'bg-[var(--s-accent-soft)]' : 'hover:bg-[var(--s-canvas)]'
                  }`}
                >
                  <div className="flex items-baseline justify-between text-xs mb-1 gap-3">
                    <span className="font-medium text-[var(--s-ink)] truncate">
                      {it.name}
                      <span className="text-[var(--s-ink-subtle)] font-normal ml-2">
                        · {subtitle}
                      </span>
                    </span>
                    <span className="font-mono text-[var(--s-ink-body)] tabular-nums shrink-0">
                      {it.count} · {(it.support * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-2 w-full bg-[var(--s-muted)] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-200"
                      style={{
                        width: `${pctWidth}%`,
                        backgroundColor: selected
                          ? theme.liftHex
                          : it.support < 0.1
                          ? theme.warnHex
                          : theme.accentHex,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 bg-[var(--s-surface)] border border-[var(--s-border)] rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-[var(--s-ink)]">
              Distribución de tamaño de canasta
            </h2>
            <p className="text-xs text-[var(--s-ink-muted)] mt-0.5">
              Cantidad de tickets según el número de productos comprados
            </p>
          </div>

          <div className="mt-6 flex-1 flex flex-col justify-end">
            <svg
              viewBox="0 0 380 210"
              className="w-full h-auto overflow-visible"
              role="img"
              aria-label="Histograma de tamaño de canasta"
            >
              {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                const y = 175 - t * 145;
                return (
                  <g key={t}>
                    <line
                      x1="28"
                      y1={y}
                      x2="372"
                      y2={y}
                      stroke={theme.borderHex}
                      strokeDasharray={t === 0 ? undefined : '2 3'}
                    />
                    <text
                      x="22"
                      y={y + 3}
                      textAnchor="end"
                      fill={theme.inkMutedHex}
                      className="font-mono text-[9px]"
                    >
                      {Math.round(maxHistCount * t)}
                    </text>
                  </g>
                );
              })}

              {stats.basketSizeHistogram.map((bin, idx) => {
                const totalBins = Math.max(1, stats.basketSizeHistogram.length);
                const plotW = 340;
                const step = plotW / totalBins;
                const barW = Math.max(6, step - 4);
                const x = 30 + idx * step + (step - barW) / 2;
                const barH = (bin.count / maxHistCount) * 145;
                const y = 175 - barH;
                const isEmpty = bin.size === 0;
                return (
                  <g key={bin.size}>
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={Math.max(0, barH)}
                      rx="2"
                      fill={isEmpty ? theme.warnHex : theme.accentHex}
                      fillOpacity={isEmpty ? 0.65 : 0.85}
                    >
                      <title>{`${bin.size} ítems: ${bin.count} transacciones`}</title>
                    </rect>
                    <text
                      x={x + barW / 2}
                      y="192"
                      textAnchor="middle"
                      fill={theme.inkMutedHex}
                      className="font-mono text-[9px]"
                    >
                      {bin.size}
                    </text>
                  </g>
                );
              })}
              <text
                x="200"
                y="207"
                textAnchor="middle"
                fill={theme.inkMutedHex}
                className="text-[10px]"
              >
                Número de ítems por transacción
              </text>
            </svg>
          </div>

          <div className="mt-4 pt-4 border-t border-[var(--s-border-soft)] flex items-center justify-between text-xs text-[var(--s-ink-muted)]">
            <span>
              Promedio:{' '}
              <strong className="font-mono text-[var(--s-ink)] tabular-nums">
                {stats.avgBasketSize.toFixed(2)}
              </strong>{' '}
              ítems
            </span>
            <span>
              Vacías (0):{' '}
              <strong className="font-mono text-[var(--s-warn)] tabular-nums">
                {stats.emptyTransactions}
              </strong>
            </span>
          </div>
        </div>
      </section>

      {/* Full Paginated Transaction Explorer */}
      <section className="bg-[var(--s-surface)] border border-[var(--s-border)] rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-[var(--s-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[var(--s-ink)]">
              Explorador completo de transacciones
            </h2>
            <p className="text-xs text-[var(--s-ink-muted)] mt-0.5 font-mono tabular-nums">
              Mostrando {filteredIndexedRows.length.toLocaleString('es-CO')} de{' '}
              {dataset.rows.length.toLocaleString('es-CO')} registros
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--s-ink-subtle)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTx}
                onChange={(e) => {
                  setSearchTx(e.target.value);
                  setPage(1);
                }}
                placeholder="Buscar #ticket o producto..."
                className="pl-8 pr-3 py-1.5 text-xs bg-[var(--s-canvas)] border border-[var(--s-border)] rounded-lg focus:outline-none focus:border-[var(--s-accent)] w-48"
              />
            </div>

            <select
              value={itemFilter}
              onChange={(e) => {
                setItemFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filtrar por producto"
              className="px-3 py-1.5 text-xs bg-[var(--s-canvas)] border border-[var(--s-border)] rounded-lg focus:outline-none focus:border-[var(--s-accent)]"
            >
              <option value="all">Todos los productos</option>
              {dataset.items.map((it) => (
                <option key={it} value={it}>
                  Contiene: {it}
                </option>
              ))}
            </select>

            <label className="inline-flex items-center gap-2 text-xs text-[var(--s-ink-body)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={onlyNonEmpty}
                onChange={(e) => {
                  setOnlyNonEmpty(e.target.checked);
                  setPage(1);
                }}
                style={{ accentColor: theme.accentHex }}
              />
              Ocultar vacías
            </label>
          </div>
        </div>

        {pageRows.length === 0 ? (
          <div className="p-12 text-center text-sm text-[var(--s-ink-muted)]">
            No hay transacciones que coincidan con el filtro aplicado.
          </div>
        ) : (
          <div className="overflow-x-auto thin-scroll">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--s-canvas)] border-b border-[var(--s-border)] text-[var(--s-ink-muted)]">
                  <th className="py-2.5 px-4 font-medium sticky left-0 bg-[var(--s-canvas)] z-10 w-20">
                    Ticket
                  </th>
                  <th className="py-2.5 px-4 font-medium">Canasta de productos comprados</th>
                  <th className="py-2.5 px-4 font-medium text-right whitespace-nowrap">Ítems</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--s-border-soft)]">
                {pageRows.map(({ txNumber, count, bought }) => (
                  <tr key={txNumber} className="hover:bg-[var(--s-canvas)] transition-colors">
                    <td className="py-2.5 px-4 font-mono font-medium text-[var(--s-ink)] tabular-nums sticky left-0 bg-[var(--s-surface)]">
                      #{txNumber}
                    </td>
                    <td className="py-2.5 px-4 text-[var(--s-ink-body)]">
                      {bought.length > 0 ? (
                        <span className="leading-relaxed">{bought.join(' · ')}</span>
                      ) : (
                        <span className="italic text-[var(--s-ink-subtle)]">
                          Transacción sin ítems (0)
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-right text-[var(--s-ink)] tabular-nums">
                      {count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-6 py-3.5 border-t border-[var(--s-border)] bg-[var(--s-canvas)] flex items-center justify-between text-xs text-[var(--s-ink-muted)]">
          <span className="font-mono tabular-nums">
            Página {safePage} de {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-[var(--s-surface)] border border-[var(--s-border)] rounded-md text-[var(--s-ink)] disabled:opacity-40 hover:bg-[var(--s-muted)] transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Anterior
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-[var(--s-surface)] border border-[var(--s-border)] rounded-md text-[var(--s-ink)] disabled:opacity-40 hover:bg-[var(--s-muted)] transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              Siguiente
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
