import { useEffect, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { TransactionDataset, fitLogisticRegression } from '../lib/apriori';

interface LogisticSectionProps {
  dataset: TransactionDataset;
}

export function LogisticSection({ dataset }: LogisticSectionProps) {
  const defaultTarget = useMemo(() => {
    const esmalteIdx = dataset.items.findIndex((i) => i.toLowerCase() === 'esmalte');
    if (esmalteIdx >= 0) return esmalteIdx;
    const croissantIdx = dataset.items.findIndex((i) => i.toLowerCase().includes('croissant'));
    if (croissantIdx >= 0) return croissantIdx;
    const panIdx = dataset.items.findIndex((i) => i.toLowerCase() === 'pan');
    if (panIdx >= 0) return panIdx;
    return 0;
  }, [dataset.items]);

  const [targetIndex, setTargetIndex] = useState<number>(defaultTarget);
  const [basketSelection, setBasketSelection] = useState<number[]>([]);

  useEffect(() => {
    setTargetIndex(defaultTarget);
    setBasketSelection([]);
  }, [defaultTarget, dataset.id]);

  const model = useMemo(
    () => fitLogisticRegression(dataset, Math.min(targetIndex, dataset.items.length - 1)),
    [dataset, targetIndex]
  );

  const predictedProb = useMemo(
    () => model.predict(basketSelection),
    [model, basketSelection]
  );

  const maxAbsBeta = Math.max(0.5, ...model.coefficients.map((c) => Math.abs(c.beta)));

  const toggleItemInSimulator = (itemIndex: number) => {
    setBasketSelection((prev) =>
      prev.includes(itemIndex) ? prev.filter((x) => x !== itemIndex) : [...prev, itemIndex]
    );
  };

  const deltaVsBase = predictedProb - model.baseRate;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[var(--s-ink-muted)] mb-1">
            Paso 5 · Modelado predictivo binario · Complemento a Apriori
          </p>
          <h1 className="font-display text-3xl font-semibold text-[var(--s-ink)] tracking-tight">
            Regresión logística de compra
          </h1>
          <p className="text-sm text-[var(--s-ink-muted)] mt-1 max-w-2xl">
            Estima la probabilidad <code className="font-mono text-xs">P(Y = 1 | X)</code> de que un cliente
            compre un producto objetivo en función de los demás ítems presentes en su canasta (con regularización L2).
          </p>
        </div>

        <div className="shrink-0">
          <label htmlFor="target-select" className="block text-[11px] text-[var(--s-ink-muted)] mb-1">
            Producto objetivo (Y)
          </label>
          <select
            id="target-select"
            value={targetIndex}
            onChange={(e) => {
              setTargetIndex(Number(e.target.value));
              setBasketSelection([]);
            }}
            className="px-3.5 py-2 text-sm font-medium bg-[var(--s-surface)] border border-[var(--s-border)] rounded-lg text-[var(--s-ink)] focus:outline-none focus:border-[var(--s-accent)] min-w-[210px]"
          >
            {dataset.items.map((name, idx) => (
              <option key={name} value={idx}>
                {name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Model Quality Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-[var(--s-border)] rounded-xl bg-[var(--s-surface)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--s-border)]">
        <div className="p-5">
          <p className="text-xs text-[var(--s-ink-muted)]">Tasa base P(Y = 1)</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[var(--s-ink)] tabular-nums">
            {(model.baseRate * 100).toFixed(1)}%
          </p>
          <p className="text-[11px] text-[var(--s-ink-subtle)] mt-0.5">Compra sin conocer la canasta</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[var(--s-ink-muted)]">Exactitud (Accuracy)</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[var(--s-accent)] tabular-nums">
            {(model.accuracy * 100).toFixed(1)}%
          </p>
          <p className="text-[11px] text-[var(--s-ink-subtle)] mt-0.5">Clasificación umbral 0.50</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[var(--s-ink-muted)]">Pseudo-R² (McFadden)</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[var(--s-ink)] tabular-nums">
            {model.pseudoR2.toFixed(3)}
          </p>
          <p className="text-[11px] text-[var(--s-ink-subtle)] mt-0.5">
            Log-loss {model.logLoss.toFixed(3)} vs nulo {model.nullLogLoss.toFixed(3)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-[var(--s-ink-muted)]">Intercepto (β₀)</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold text-[var(--s-ink)] tabular-nums">
            {model.intercept >= 0 ? '+' : ''}
            {model.intercept.toFixed(3)}
          </p>
          <p className="text-[11px] text-[var(--s-ink-subtle)] mt-0.5">Log-odds con canasta vacía</p>
        </div>
      </section>

      {/* Simulator + Coefficients Table */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 bg-[var(--s-surface)] border border-[var(--s-border)] rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-[var(--s-border-soft)]">
              <div>
                <h2 className="font-display text-xl font-semibold text-[var(--s-ink)]">
                  Simulador de canasta
                </h2>
                <p className="text-xs text-[var(--s-ink-muted)] mt-0.5">
                  Marca ítems en el carrito para predecir{' '}
                  <strong className="text-[var(--s-ink)]">{model.targetName}</strong>
                </p>
              </div>
              {basketSelection.length > 0 && (
                <button
                  type="button"
                  onClick={() => setBasketSelection([])}
                  className="inline-flex items-center gap-1 text-xs text-[var(--s-ink-muted)] hover:text-[var(--s-ink)] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Limpiar
                </button>
              )}
            </div>

            <div className="my-5 p-5 bg-[var(--s-canvas)] border border-[var(--s-border)] rounded-lg">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs text-[var(--s-ink-muted)]">
                  Probabilidad estimada de {model.targetName}
                </span>
                <span
                  className={`font-mono text-xs font-medium tabular-nums shrink-0 ${
                    deltaVsBase >= 0.01
                      ? 'text-[var(--s-accent)]'
                      : deltaVsBase <= -0.01
                      ? 'text-[var(--s-lift)]'
                      : 'text-[var(--s-ink-muted)]'
                  }`}
                >
                  {deltaVsBase >= 0 ? '+' : ''}
                  {(deltaVsBase * 100).toFixed(1)} pp vs base
                </span>
              </div>
              <p className="mt-2 font-mono text-4xl font-semibold text-[var(--s-ink)] tabular-nums">
                {(predictedProb * 100).toFixed(1)}%
              </p>
              <div className="mt-3 h-2.5 w-full bg-[var(--s-muted)] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-200"
                  style={{
                    width: `${Math.min(100, Math.max(1, predictedProb * 100))}%`,
                    backgroundColor:
                      predictedProb >= 0.65
                        ? 'var(--s-accent)'
                        : predictedProb >= 0.35
                        ? 'var(--s-warn)'
                        : 'var(--s-ink-subtle)',
                  }}
                />
              </div>
              <div className="mt-1.5 flex justify-between text-[10px] font-mono text-[var(--s-ink-subtle)] tabular-nums">
                <span>0%</span>
                <span>Base {(model.baseRate * 100).toFixed(0)}%</span>
                <span>100%</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[300px] overflow-y-auto thin-scroll pr-1">
              {model.coefficients.map((c) => {
                const active = basketSelection.includes(c.itemIndex);
                return (
                  <button
                    key={c.itemIndex}
                    type="button"
                    onClick={() => toggleItemInSimulator(c.itemIndex)}
                    className={`flex items-center justify-between gap-2 px-3 py-2 text-xs rounded-md border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--s-accent)] text-white border-[var(--s-accent-dark)]'
                        : 'bg-[var(--s-canvas)] text-[var(--s-ink)] border-[var(--s-border-soft)] hover:border-[var(--s-ink-subtle)]'
                    }`}
                  >
                    <span className="truncate font-medium">{c.itemName}</span>
                    <span
                      className={`font-mono text-[10px] tabular-nums shrink-0 ${
                        active
                          ? 'text-white/90'
                          : c.beta >= 0
                          ? 'text-[var(--s-accent)]'
                          : 'text-[var(--s-lift)]'
                      }`}
                    >
                      {c.beta >= 0 ? '+' : ''}
                      {c.beta.toFixed(2)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="mt-4 pt-3 border-t border-[var(--s-border-soft)] text-[11px] text-[var(--s-ink-muted)]">
            {basketSelection.length === 0
              ? 'Selecciona uno o varios productos para simular un ticket real.'
              : `Canasta activa (${basketSelection.length}): ${basketSelection
                  .map((i) => dataset.items[i])
                  .join(', ')}.`}
          </p>
        </div>

        <div className="lg:col-span-7 bg-[var(--s-surface)] border border-[var(--s-border)] rounded-xl overflow-hidden">
          <div className="px-6 py-5 border-b border-[var(--s-border)]">
            <h2 className="font-display text-xl font-semibold text-[var(--s-ink)]">
              Coeficientes (β) y Odds Ratios para {model.targetName}
            </h2>
            <p className="text-xs text-[var(--s-ink-muted)] mt-0.5">
              Un Odds Ratio &gt; 1 multiplica la probabilidad de compra; &lt; 1 la reduce manteniendo lo demás constante
            </p>
          </div>

          <div className="overflow-x-auto thin-scroll">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--s-canvas)] border-b border-[var(--s-border)] text-[var(--s-ink-muted)]">
                  <th className="py-3 px-4 font-medium">Predictor (X)</th>
                  <th className="py-3 px-4 font-medium w-36 text-center">Dirección (β)</th>
                  <th className="py-3 px-4 font-medium text-right">β</th>
                  <th className="py-3 px-4 font-medium text-right">Odds Ratio</th>
                  <th className="py-3 px-4 font-medium text-right whitespace-nowrap">P(Y | X=1)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--s-border-soft)]">
                {model.coefficients.map((c) => {
                  const pct = (Math.abs(c.beta) / maxAbsBeta) * 50;
                  const pos = c.beta >= 0;
                  return (
                    <tr key={c.itemIndex} className="hover:bg-[var(--s-canvas)]">
                      <td className="py-2.5 px-4 font-medium text-[var(--s-ink)]">{c.itemName}</td>
                      <td className="py-2.5 px-4">
                        <div className="relative h-2 bg-[var(--s-muted)] rounded-full overflow-hidden">
                          <div className="absolute left-1/2 top-0 bottom-0 w-px bg-[var(--s-border)]" />
                          <div
                            className="absolute top-0 bottom-0 rounded-full"
                            style={{
                              ...(pos
                                ? { left: '50%', width: `${pct}%` }
                                : { right: '50%', width: `${pct}%` }),
                              backgroundColor: pos ? 'var(--s-accent)' : 'var(--s-lift)',
                            }}
                          />
                        </div>
                      </td>
                      <td
                        className={`py-2.5 px-4 text-right font-mono tabular-nums font-medium ${
                          pos ? 'text-[var(--s-accent)]' : 'text-[var(--s-lift)]'
                        }`}
                      >
                        {pos ? '+' : ''}
                        {c.beta.toFixed(3)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-[var(--s-ink)]">
                        {c.oddsRatio.toFixed(2)}×
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[var(--s-ink-body)]">
                        {(c.conditionalProbWith * 100).toFixed(1)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
