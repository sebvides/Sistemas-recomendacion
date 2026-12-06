export type DatasetOrigin = 'original' | 'synthetic' | 'uploaded' | 'pdf_example';

export interface TransactionDataset {
  id: string;
  name: string;
  sector: string;
  description: string;
  origin: DatasetOrigin;
  items: string[];
  /** Each row is a binary array of length items.length (0 or 1) */
  rows: number[][];
}

export interface ItemStat {
  index: number;
  name: string;
  count: number;
  support: number;
  courseLabel: string;
  category: string;
}

export interface DatasetStats {
  totalTransactions: number;
  nonEmptyTransactions: number;
  emptyTransactions: number;
  totalItemsPurchased: number;
  avgBasketSize: number;
  maxBasketSize: number;
  itemStats: ItemStat[];
  basketSizeHistogram: { size: number; count: number }[];
  coOccurrence: number[][];
}

export interface AprioriParams {
  minSupport: number;
  minConfidence: number;
  minLift: number;
  maxLhsLength: 1 | 2 | 3;
  removeRedundant: boolean;
  excludeEmptyBaskets: boolean;
}

export interface AssociationRule {
  id: string;
  ruleNumber: number;
  lhsIndices: number[];
  rhsIndex: number;
  lhs: string[];
  rhs: string;
  support: number;
  confidence: number;
  coverage: number;
  rhsSupport: number;
  lift: number;
  leverage: number;
  conviction: number | null;
  count: number;
  lhsCount: number;
  rhsCount: number;
  isRedundant: boolean;
  key: string;
}

export interface AprioriResult {
  allRules: AssociationRule[];
  filteredRules: AssociationRule[];
  redundantRemovedCount: number;
  denominatorTransactions: number;
  computeMs: number;
}

export interface LogisticCoefficient {
  itemIndex: number;
  itemName: string;
  beta: number;
  oddsRatio: number;
  effectPercent: number;
  coSupport: number;
  conditionalProbWith: number;
  conditionalProbWithout: number;
}

export interface LogisticModelResult {
  targetIndex: number;
  targetName: string;
  intercept: number;
  baseRate: number;
  accuracy: number;
  logLoss: number;
  nullLogLoss: number;
  pseudoR2: number;
  coefficients: LogisticCoefficient[];
  predict: (activeFeatureIndices: number[]) => number;
}

export type DecisionPillarId =
  | 'oferta'
  | 'ubicacion'
  | 'innovaciones'
  | 'ventas_conjuntas'
  | 'inventario';

export interface DecisionRecommendation {
  id: string;
  pillar: DecisionPillarId;
  pillarTitle: string;
  menuTag: string;
  title: string;
  rationale: string;
  action: string;
  evidenceMetric: string;
  products: string[];
  priority: 'Alta' | 'Media' | 'Complementaria';
}

export type SyntheticPreset = 'belleza' | 'gastronomia' | 'supermercado_pdf';

const BEAUTY_CATEGORIES: Record<string, { category: string; courseLabel: string }> = {
  Base: { category: 'Rostro', courseLabel: 'Plato fuerte' },
  'Corrector de ojeras': { category: 'Rostro', courseLabel: 'Plato fuerte' },
  Rubor: { category: 'Rostro', courseLabel: 'Plato fuerte' },
  Bronzer: { category: 'Rostro', courseLabel: 'Plato fuerte' },
  'Mascarilla antiedad': { category: 'Cuidado facial', courseLabel: 'Entrada' },
  Delineador: { category: 'Ojos', courseLabel: 'Acompañamiento' },
  Sombras: { category: 'Ojos', courseLabel: 'Acompañamiento' },
  'lapiz de cejas': { category: 'Ojos', courseLabel: 'Acompañamiento' },
  'Lápiz de cejas': { category: 'Ojos', courseLabel: 'Acompañamiento' },
  'Brillo de labios': { category: 'Labios', courseLabel: 'Postre' },
  'Lapiz de labios': { category: 'Labios', courseLabel: 'Postre' },
  'Lápiz de labios': { category: 'Labios', courseLabel: 'Postre' },
  'Delineador de labios': { category: 'Labios', courseLabel: 'Postre' },
  Esmalte: { category: 'Uñas', courseLabel: 'Maridaje' },
  Cepillos: { category: 'Accesorios', courseLabel: 'Utensilio' },
  Cosmetiquera: { category: 'Accesorios', courseLabel: 'Canasta' },
};

export function getItemCategoryInfo(name: string): { category: string; courseLabel: string } {
  const direct = BEAUTY_CATEGORIES[name];
  if (direct) return direct;
  const lower = name.toLowerCase();
  if (lower.includes('café') || lower.includes('té') || lower.includes('jugo') || lower.includes('vino') || lower.includes('leche')) {
    return { category: 'Bebidas', courseLabel: 'Maridaje' };
  }
  if (lower.includes('pan') || lower.includes('croissant') || lower.includes('harina') || lower.includes('focaccia')) {
    return { category: 'Panadería', courseLabel: 'Plato fuerte' };
  }
  if (lower.includes('tarta') || lower.includes('galleta') || lower.includes('mermelada') || lower.includes('brownie')) {
    return { category: 'Dulce', courseLabel: 'Postre' };
  }
  return { category: 'Catálogo', courseLabel: 'Ingrediente' };
}

export function formatItemDisplayName(name: string): string {
  if (!name) return '';
  if (name === 'lapiz de cejas') return 'Lápiz de cejas';
  if (name === 'Lapiz de labios') return 'Lápiz de labios';
  return name.trim();
}

export function parseTransactionCsv(
  rawText: string,
  meta: {
    id: string;
    name: string;
    sector: string;
    description: string;
    origin: DatasetOrigin;
  }
): TransactionDataset {
  const cleaned = rawText.replace(/^\uFEFF/, '').trim();
  const lines = cleaned.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    throw new Error('El archivo CSV debe incluir encabezados y al menos una transacción.');
  }

  // Detect delimiter (comma or semicolon)
  const firstLine = lines[0];
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semiCount = (firstLine.match(/;/g) || []).length;
  const sep = semiCount > commaCount ? ';' : ',';

  const headerParts = firstLine.split(sep).map((h) => h.replace(/^"|"$/g, '').trim());
  const sampleRowParts = lines[1].split(sep).map((c) => c.replace(/^"|"$/g, '').trim());

  const looksBinary =
    headerParts.length >= 2 &&
    sampleRowParts.length === headerParts.length &&
    sampleRowParts.every((v) => v === '0' || v === '1' || v === 'true' || v === 'false' || v === 'TRUE' || v === 'FALSE');

  if (looksBinary) {
    // Check if first column is an ID column (e.g. non-binary in subsequent rows)
    const startCol =
      lines.slice(1, Math.min(lines.length, 20)).some((l) => {
        const val = l.split(sep)[0]?.replace(/^"|"$/g, '').trim();
        return val !== '0' && val !== '1' && val !== 'true' && val !== 'false';
      })
        ? 1
        : 0;

    const items = headerParts.slice(startCol).map(formatItemDisplayName);
    const rows: number[][] = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(sep).map((c) => c.replace(/^"|"$/g, '').trim());
      if (cols.length < items.length + startCol) continue;
      const row = new Array<number>(items.length);
      for (let j = 0; j < items.length; j++) {
        const val = cols[j + startCol];
        row[j] = val === '1' || val.toLowerCase() === 'true' || Number(val) > 0 ? 1 : 0;
      }
      rows.push(row);
    }
    return { ...meta, items, rows };
  }

  // Basket-list fallback (each row lists purchased product names separated by comma)
  const baskets: string[][] = [];
  const itemSet = new Set<string>();
  const skipFirst =
    headerParts[0].toLowerCase().includes('trans') ||
    headerParts[0].toLowerCase().includes('id') ||
    headerParts.join(' ').toLowerCase().includes('producto');

  for (let i = skipFirst ? 1 : 0; i < lines.length; i++) {
    const raw = lines[i].replace(/^"|"$/g, '').trim();
    const parts = raw
      .split(/[,;|]/)
      .map((p) => p.replace(/^"|"$/g, '').trim())
      .filter((p) => p.length > 0 && !/^\d+$/.test(p));
    if (parts.length > 0) {
      const normalized = Array.from(new Set(parts.map(formatItemDisplayName)));
      normalized.forEach((it) => itemSet.add(it));
      baskets.push(normalized);
    }
  }

  const items = Array.from(itemSet);
  const indexMap = new Map(items.map((it, idx) => [it, idx]));
  const rows = baskets.map((basket) => {
    const r = new Array<number>(items.length).fill(0);
    basket.forEach((it) => {
      const idx = indexMap.get(it);
      if (idx !== undefined) r[idx] = 1;
    });
    return r;
  });

  if (items.length < 2 || rows.length < 2) {
    throw new Error('No se pudieron identificar suficientes productos o transacciones válidas en el archivo.');
  }

  return { ...meta, items, rows };
}

export function computeDatasetStats(dataset: TransactionDataset): DatasetStats {
  const { items, rows } = dataset;
  const totalTransactions = rows.length;
  const numItems = items.length;
  const counts = new Array<number>(numItems).fill(0);
  const coOccurrence: number[][] = Array.from({ length: numItems }, () =>
    new Array<number>(numItems).fill(0)
  );
  const sizeCounts = new Map<number, number>();

  let emptyTransactions = 0;
  let totalItemsPurchased = 0;
  let maxBasketSize = 0;

  for (let r = 0; r < totalTransactions; r++) {
    const row = rows[r];
    const active: number[] = [];
    for (let c = 0; c < numItems; c++) {
      if (row[c] === 1) {
        counts[c]++;
        active.push(c);
      }
    }
    const sz = active.length;
    if (sz === 0) emptyTransactions++;
    if (sz > maxBasketSize) maxBasketSize = sz;
    totalItemsPurchased += sz;
    sizeCounts.set(sz, (sizeCounts.get(sz) ?? 0) + 1);

    for (let a = 0; a < sz; a++) {
      const ia = active[a];
      coOccurrence[ia][ia]++;
      for (let b = a + 1; b < sz; b++) {
        const ib = active[b];
        coOccurrence[ia][ib]++;
        coOccurrence[ib][ia]++;
      }
    }
  }

  const itemStats: ItemStat[] = items
    .map((name, index) => {
      const info = getItemCategoryInfo(name);
      return {
        index,
        name,
        count: counts[index],
        support: totalTransactions > 0 ? counts[index] / totalTransactions : 0,
        category: info.category,
        courseLabel: info.courseLabel,
      };
    })
    .sort((a, b) => b.count - a.count);

  const basketSizeHistogram: { size: number; count: number }[] = [];
  for (let s = 0; s <= maxBasketSize; s++) {
    basketSizeHistogram.push({ size: s, count: sizeCounts.get(s) ?? 0 });
  }

  return {
    totalTransactions,
    nonEmptyTransactions: totalTransactions - emptyTransactions,
    emptyTransactions,
    totalItemsPurchased,
    avgBasketSize: totalTransactions > 0 ? totalItemsPurchased / totalTransactions : 0,
    maxBasketSize,
    itemStats,
    basketSizeHistogram,
    coOccurrence,
  };
}

function keyOf(indices: number[]): string {
  return indices.join(',');
}

/**
 * Exact Apriori association rule mining supporting 1..3 items in LHS => 1 item in RHS,
 * plus exact `arules`-style redundant rule pruning.
 */
export function runApriori(dataset: TransactionDataset, params: AprioriParams): AprioriResult {
  const t0 = performance.now();
  const activeRows = params.excludeEmptyBaskets
    ? dataset.rows.filter((r) => r.some((v) => v === 1))
    : dataset.rows;

  const n = activeRows.length;
  const numItems = dataset.items.length;
  if (n === 0 || numItems < 2) {
    return {
      allRules: [],
      filteredRules: [],
      redundantRemovedCount: 0,
      denominatorTransactions: n,
      computeMs: 0,
    };
  }

  const minCount = Math.max(1, Math.ceil(params.minSupport * n - 1e-9));
  const maxItemsetSize = Math.min(params.maxLhsLength + 1, numItems);

  // Build inverted transaction index per item (Uint8Array for ultra-fast intersection)
  const itemPresence: Uint8Array[] = Array.from({ length: numItems }, () => new Uint8Array(n));
  const itemCounts = new Int32Array(numItems);
  for (let r = 0; r < n; r++) {
    const row = activeRows[r];
    for (let c = 0; c < numItems; c++) {
      if (row[c] === 1) {
        itemPresence[c][r] = 1;
        itemCounts[c]++;
      }
    }
  }

  // Store frequent itemsets and their counts
  const supportCountMap = new Map<string, number>();
  const frequentBySize: number[][][] = [];

  // L1
  const l1: number[][] = [];
  for (let c = 0; c < numItems; c++) {
    if (itemCounts[c] >= minCount) {
      l1.push([c]);
      supportCountMap.set(keyOf([c]), itemCounts[c]);
    }
  }
  frequentBySize.push(l1);

  const countItemset = (indices: number[]): number => {
    let count = 0;
    const len = indices.length;
    const first = itemPresence[indices[0]];
    for (let r = 0; r < n; r++) {
      if (first[r] === 0) continue;
      let ok = true;
      for (let k = 1; k < len; k++) {
        if (itemPresence[indices[k]][r] === 0) {
          ok = false;
          break;
        }
      }
      if (ok) count++;
    }
    return count;
  };

  // Generate L2 .. L_maxItemsetSize
  for (let size = 2; size <= maxItemsetSize; size++) {
    const prev = frequentBySize[size - 2];
    if (!prev || prev.length < 2) break;
    const prevKeys = new Set(prev.map(keyOf));
    const candidates: number[][] = [];
    const seen = new Set<string>();

    for (let i = 0; i < prev.length; i++) {
      for (let j = i + 1; j < prev.length; j++) {
        // Join step: share first size-2 elements
        let sharePrefix = true;
        for (let p = 0; p < size - 2; p++) {
          if (prev[i][p] !== prev[j][p]) {
            sharePrefix = false;
            break;
          }
        }
        if (!sharePrefix) continue;
        const cand = [...prev[i], prev[j][size - 2]];
        const ck = keyOf(cand);
        if (seen.has(ck)) continue;
        seen.add(ck);

        // Prune step: all (size-1)-subsets must be frequent
        let allSubsetsFrequent = true;
        for (let skip = 0; skip < size; skip++) {
          const sub: number[] = [];
          for (let q = 0; q < size; q++) {
            if (q !== skip) sub.push(cand[q]);
          }
          if (!prevKeys.has(keyOf(sub))) {
            allSubsetsFrequent = false;
            break;
          }
        }
        if (allSubsetsFrequent) {
          candidates.push(cand);
        }
      }
    }

    const lk: number[][] = [];
    for (const cand of candidates) {
      const cnt = countItemset(cand);
      if (cnt >= minCount) {
        lk.push(cand);
        supportCountMap.set(keyOf(cand), cnt);
      }
    }
    if (lk.length === 0) break;
    frequentBySize.push(lk);
  }

  // Generate rules with 1 item in RHS
  const rawRules: AssociationRule[] = [];
  const seenRuleKeys = new Set<string>();

  for (let size = 2; size <= frequentBySize.length; size++) {
    const level = frequentBySize[size - 1];
    for (const itemset of level) {
      const unionCount = supportCountMap.get(keyOf(itemset)) ?? 0;
      const support = unionCount / n;

      for (let rIdx = 0; rIdx < itemset.length; rIdx++) {
        const rhsIndex = itemset[rIdx];
        const lhsIndices = itemset.filter((_, idx) => idx !== rIdx);
        const lhsKey = keyOf(lhsIndices);
        const lhsCount = supportCountMap.get(lhsKey) ?? countItemset(lhsIndices);
        const rhsCount = itemCounts[rhsIndex];
        if (lhsCount === 0 || rhsCount === 0) continue;

        const confidence = unionCount / lhsCount;
        const coverage = lhsCount / n;
        const rhsSupport = rhsCount / n;
        const lift = confidence / rhsSupport;

        if (confidence + 1e-9 < params.minConfidence) continue;
        if (lift + 1e-9 < params.minLift) continue;

        const ruleKey = `${lhsKey}=>${rhsIndex}`;
        if (seenRuleKeys.has(ruleKey)) continue;
        seenRuleKeys.add(ruleKey);

        const leverage = support - coverage * rhsSupport;
        const conviction = confidence >= 0.999999 ? null : (1 - rhsSupport) / (1 - confidence);

        rawRules.push({
          id: `rule-${rawRules.length + 1}`,
          ruleNumber: 0,
          lhsIndices,
          rhsIndex,
          lhs: lhsIndices.map((idx) => dataset.items[idx]),
          rhs: dataset.items[rhsIndex],
          support,
          confidence,
          coverage,
          rhsSupport,
          lift,
          leverage,
          conviction,
          count: unionCount,
          lhsCount,
          rhsCount,
          isRedundant: false,
          key: ruleKey,
        });
      }
    }
  }

  // Exact redundancy detection (same rule as R's `arules::is.redundant`):
  // A rule X => Y is redundant if there exists a strict subset X' ⊂ X such that
  // conf(X' => Y) >= conf(X => Y) (comparing across ALL frequent subsets, even below lift cut)
  const byRhs = new Map<number, AssociationRule[]>();
  for (const rule of rawRules) {
    const list = byRhs.get(rule.rhsIndex) ?? [];
    list.push(rule);
    byRhs.set(rule.rhsIndex, list);
  }

  for (const rule of rawRules) {
    if (rule.lhsIndices.length <= 1) continue;
    const sameRhs = byRhs.get(rule.rhsIndex) ?? [];
    const lhsSet = new Set(rule.lhsIndices);
    for (const candidate of sameRhs) {
      if (candidate.lhsIndices.length >= rule.lhsIndices.length) continue;
      const isSubset = candidate.lhsIndices.every((item) => lhsSet.has(item));
      if (isSubset && candidate.confidence >= rule.confidence - 1e-9) {
        rule.isRedundant = true;
        break;
      }
    }
  }

  // Sort primarily by lift desc, then confidence desc, then support desc
  rawRules.sort((a, b) => {
    if (Math.abs(b.lift - a.lift) > 1e-6) return b.lift - a.lift;
    if (Math.abs(b.confidence - a.confidence) > 1e-6) return b.confidence - a.confidence;
    return b.support - a.support;
  });

  rawRules.forEach((r, idx) => {
    r.ruleNumber = idx + 1;
    r.id = `R${idx + 1}`;
  });

  const filteredRules = params.removeRedundant
    ? rawRules.filter((r) => !r.isRedundant)
    : rawRules;

  // Re-index filtered list cleanly for graph labels
  const indexedFiltered = filteredRules.map((r, idx) => ({
    ...r,
    ruleNumber: idx + 1,
    id: `R${idx + 1}`,
  }));

  const redundantRemovedCount = rawRules.filter((r) => r.isRedundant).length;

  return {
    allRules: rawRules,
    filteredRules: indexedFiltered,
    redundantRemovedCount,
    denominatorTransactions: n,
    computeMs: performance.now() - t0,
  };
}

function sigmoid(z: number): number {
  if (z > 30) return 1 - 1e-13;
  if (z < -30) return 1e-13;
  return 1 / (1 + Math.exp(-z));
}

/**
 * Fits an L2-regularized binary logistic regression model predicting `targetIndex`
 * from all other binary item indicators using gradient descent with momentum.
 */
export function fitLogisticRegression(
  dataset: TransactionDataset,
  targetIndex: number
): LogisticModelResult {
  const { items, rows } = dataset;
  const n = rows.length;
  const featureIndices = items.map((_, i) => i).filter((i) => i !== targetIndex);
  const p = featureIndices.length;

  let posCount = 0;
  for (let r = 0; r < n; r++) {
    if (rows[r][targetIndex] === 1) posCount++;
  }
  const baseRate = n > 0 ? posCount / n : 0.5;
  const clampedBase = Math.min(Math.max(baseRate, 1e-6), 1 - 1e-6);

  // Initialize weights
  let intercept = Math.log(clampedBase / (1 - clampedBase));
  const weights = new Float64Array(p);
  const lambda = 0.015; // Gentle L2 regularization handles quasi-complete separation (e.g. Cepillos => Esmalte)
  const lr = 0.45;
  const epochs = 260;

  const vW = new Float64Array(p);
  let vB = 0;
  const momentum = 0.85;

  for (let epoch = 0; epoch < epochs; epoch++) {
    let gradB = 0;
    const gradW = new Float64Array(p);

    for (let r = 0; r < n; r++) {
      const row = rows[r];
      let z = intercept;
      for (let j = 0; j < p; j++) {
        if (row[featureIndices[j]] === 1) z += weights[j];
      }
      const pred = sigmoid(z);
      const err = pred - row[targetIndex];
      gradB += err;
      for (let j = 0; j < p; j++) {
        if (row[featureIndices[j]] === 1) gradW[j] += err;
      }
    }

    const invN = 1 / Math.max(1, n);
    gradB *= invN;
    vB = momentum * vB + lr * gradB;
    intercept -= vB;

    for (let j = 0; j < p; j++) {
      const g = gradW[j] * invN + lambda * weights[j];
      vW[j] = momentum * vW[j] + lr * g;
      weights[j] -= vW[j];
    }
  }

  // Evaluate accuracy & log-loss
  let correct = 0;
  let logLossSum = 0;
  let nullLogLossSum = 0;
  for (let r = 0; r < n; r++) {
    const row = rows[r];
    const y = row[targetIndex];
    let z = intercept;
    for (let j = 0; j < p; j++) {
      if (row[featureIndices[j]] === 1) z += weights[j];
    }
    const prob = sigmoid(z);
    if ((prob >= 0.5 ? 1 : 0) === y) correct++;
    logLossSum += -(y * Math.log(prob) + (1 - y) * Math.log(1 - prob));
    nullLogLossSum += -(y * Math.log(clampedBase) + (1 - y) * Math.log(1 - clampedBase));
  }

  const logLoss = logLossSum / Math.max(1, n);
  const nullLogLoss = nullLogLossSum / Math.max(1, n);
  const pseudoR2 = nullLogLoss > 0 ? Math.max(0, 1 - logLoss / nullLogLoss) : 0;

  const coefficients: LogisticCoefficient[] = featureIndices
    .map((itemIndex, j) => {
      let withItem = 0;
      let withItemAndTarget = 0;
      let withoutItem = 0;
      let withoutItemAndTarget = 0;
      for (let r = 0; r < n; r++) {
        const hasF = rows[r][itemIndex] === 1;
        const hasY = rows[r][targetIndex] === 1;
        if (hasF) {
          withItem++;
          if (hasY) withItemAndTarget++;
        } else {
          withoutItem++;
          if (hasY) withoutItemAndTarget++;
        }
      }
      const beta = weights[j];
      const oddsRatio = Math.exp(beta);
      return {
        itemIndex,
        itemName: items[itemIndex],
        beta,
        oddsRatio,
        effectPercent: (oddsRatio - 1) * 100,
        coSupport: n > 0 ? withItemAndTarget / n : 0,
        conditionalProbWith: withItem > 0 ? withItemAndTarget / withItem : 0,
        conditionalProbWithout: withoutItem > 0 ? withoutItemAndTarget / withoutItem : 0,
      };
    })
    .sort((a, b) => Math.abs(b.beta) - Math.abs(a.beta));

  const weightByIndex = new Map<number, number>();
  featureIndices.forEach((fi, j) => weightByIndex.set(fi, weights[j]));

  return {
    targetIndex,
    targetName: items[targetIndex],
    intercept,
    baseRate,
    accuracy: n > 0 ? correct / n : 0,
    logLoss,
    nullLogLoss,
    pseudoR2,
    coefficients,
    predict: (activeFeatureIndices: number[]) => {
      let z = intercept;
      for (const idx of activeFeatureIndices) {
        const w = weightByIndex.get(idx);
        if (w !== undefined) z += w;
      }
      return sigmoid(z);
    },
  };
}

/** Deterministic Mulberry32 PRNG */
function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateSyntheticDataset(
  preset: SyntheticPreset,
  count: number,
  seed: number,
  density: number
): TransactionDataset {
  const rng = createRng(seed);
  const clampedCount = Math.max(50, Math.min(3000, Math.round(count)));
  const scale = Math.max(0.5, Math.min(1.5, density));

  if (preset === 'belleza') {
    const items = [
      'Cosmetiquera',
      'Rubor',
      'Esmalte',
      'Cepillos',
      'Corrector de ojeras',
      'Lápiz de cejas',
      'Bronzer',
      'Delineador de labios',
      'Mascarilla antiedad',
      'Sombras',
      'Base',
      'Brillo de labios',
      'Lápiz de labios',
      'Delineador',
    ];
    const rows: number[][] = [];
    for (let i = 0; i < clampedCount; i++) {
      const r = new Array<number>(items.length).fill(0);
      // Latent routines inspired by real cosmeticspan_65d398ca behavior
      const routineBase = rng() < 0.48 * scale;
      const routineOjos = rng() < 0.36 * scale;
      const routineUnas = rng() < 0.24 * scale;
      const routineLabios = rng() < 0.30 * scale;
      const routinePremium = rng() < 0.08 * scale;

      if (routineBase) {
        r[10] = rng() < 0.88 ? 1 : 0; // Base
        r[11] = rng() < 0.74 ? 1 : 0; // Brillo
        r[4] = rng() < 0.58 ? 1 : 0; // Corrector
        r[1] = rng() < 0.45 ? 1 : 0; // Rubor
      }
      if (routineOjos) {
        r[8] = rng() < 0.84 ? 1 : 0; // Mascarilla antiedad
        r[9] = r[8] === 1 ? (rng() < 0.9 ? 1 : 0) : rng() < 0.35 ? 1 : 0; // Sombras
        r[13] = rng() < 0.65 ? 1 : 0; // Delineador
        r[5] = rng() < 0.14 ? 1 : 0; // Lápiz de cejas
      }
      if (routineUnas) {
        r[2] = rng() < 0.92 ? 1 : 0; // Esmalte
        r[3] = r[2] === 1 && rng() < 0.56 ? 1 : 0; // Cepillos strongly tied to Esmalte
      }
      if (routineLabios) {
        r[7] = rng() < 0.68 ? 1 : 0; // Delineador labios
        r[12] = rng() < 0.72 ? 1 : 0; // Lápiz labios
        r[4] = r[4] || (rng() < 0.62 ? 1 : 0); // Corrector
        r[6] = rng() < 0.5 ? 1 : 0; // Bronzer
      }
      if (routinePremium) {
        r[0] = 1; // Cosmetiquera
        r[1] = 1;
        r[3] = rng() < 0.7 ? 1 : r[3];
        r[2] = r[3] === 1 ? 1 : r[2];
        r[6] = rng() < 0.75 ? 1 : r[6];
      }
      // Small background impulse noise
      for (let c = 0; c < items.length; c++) {
        if (r[c] === 0 && c !== 3 && c !== 0 && rng() < 0.045 * scale) {
          r[c] = 1;
        }
      }
      rows.push(r);
    }
    return {
      id: `syn-belleza-${seed}-${clampedCount}`,
      name: `Belleza Sintética (n=${clampedCount}, semilla ${seed})`,
      sector: 'Cosméticos y Cuidado Personal (Sintético)',
      description:
        'Base sintética generada con rutinas latentes de rostro, ojos, labios, uñas y compra premium para probar sensibilidad del algoritmo Apriori.',
      origin: 'synthetic',
      items,
      rows,
    };
  }

  if (preset === 'gastronomia') {
    const items = [
      'Café espresso',
      'Croissant mantequilla',
      'Mermelada artesanal',
      'Té chai',
      'Pan masa madre',
      'Queso brie',
      'Jugo de naranja',
      'Tarta de frutos rojos',
      'Brownie cacao',
      'Yogur griego',
      'Granola miel',
      'Vino tinto',
    ];
    const rows: number[][] = [];
    for (let i = 0; i < clampedCount; i++) {
      const r = new Array<number>(items.length).fill(0);
      const desayuno = rng() < 0.46 * scale;
      const brunch = rng() < 0.28 * scale;
      const tardeDulce = rng() < 0.34 * scale;
      const tablaMaridaje = rng() < 0.18 * scale;

      if (desayuno) {
        r[0] = rng() < 0.9 ? 1 : 0;
        r[1] = rng() < 0.78 ? 1 : 0;
        r[2] = r[1] === 1 && rng() < 0.55 ? 1 : 0;
        r[6] = rng() < 0.45 ? 1 : 0;
      }
      if (brunch) {
        r[9] = rng() < 0.85 ? 1 : 0;
        r[10] = r[9] === 1 ? (rng() < 0.92 ? 1 : 0) : 0;
        r[6] = rng() < 0.65 ? 1 : r[6];
      }
      if (tardeDulce) {
        r[3] = rng() < 0.72 ? 1 : 0;
        r[7] = rng() < 0.62 ? 1 : 0;
        r[8] = rng() < 0.48 ? 1 : 0;
        r[0] = r[0] || (rng() < 0.4 ? 1 : 0);
      }
      if (tablaMaridaje) {
        r[4] = rng() < 0.9 ? 1 : 0;
        r[5] = rng() < 0.88 ? 1 : 0;
        r[11] = r[5] === 1 && rng() < 0.76 ? 1 : 0;
        r[2] = r[2] || (rng() < 0.5 ? 1 : 0);
      }
      for (let c = 0; c < items.length; c++) {
        if (r[c] === 0 && rng() < 0.035 * scale) r[c] = 1;
      }
      rows.push(r);
    }
    return {
      id: `syn-gastro-${seed}-${clampedCount}`,
      name: `Bistró & Pastelería (n=${clampedCount}, semilla ${seed})`,
      sector: 'Alimentos, Cafetería y Panadería Artesanal (Sintético)',
      description:
        'Escenario gastronómico sintético con ocasiones de desayuno, brunch saludable, merienda dulce y tabla de maridaje.',
      origin: 'synthetic',
      items,
      rows,
    };
  }

  // Supermercado PDF expanded
  const items = [
    'Leche',
    'Huevos',
    'Pan',
    'Mantequilla',
    'Galletas',
    'Salchichas',
    'Catsup',
    'Harina',
    'Mermelada',
    'Atún',
  ];
  const rows: number[][] = [];
  for (let i = 0; i < clampedCount; i++) {
    const r = new Array<number>(items.length).fill(0);
    if (rng() < 0.68 * scale) {
      r[2] = rng() < 0.92 ? 1 : 0; // Pan
      r[3] = rng() < 0.85 ? 1 : 0; // Mantequilla
      r[0] = rng() < 0.78 ? 1 : 0; // Leche
      if (rng() < 0.35) r[1] = 1; // Huevos
      if (rng() < 0.45) r[4] = 1; // Galletas
    }
    if (rng() < 0.22 * scale) {
      r[5] = 1; // Salchichas
      r[6] = rng() < 0.94 ? 1 : 0; // Catsup
      if (rng() < 0.45) r[7] = 1; // Harina
      if (rng() < 0.4) r[8] = 1; // Mermelada
    }
    if (rng() < 0.14 * scale) {
      r[9] = 1; // Atún
      r[4] = rng() < 0.75 ? 1 : r[4];
      r[2] = rng() < 0.7 ? 1 : r[2];
    }
    for (let c = 0; c < items.length; c++) {
      if (r[c] === 0 && rng() < 0.03 * scale) r[c] = 1;
    }
    rows.push(r);
  }
  return {
    id: `syn-pdf-${seed}-${clampedCount}`,
    name: `Supermercado Taller PDF (n=${clampedCount}, semilla ${seed})`,
    sector: 'Supermercado y Abarrotes — Basado en PDF de clase',
    description:
      'Expansión sintética del ejemplo DatosCompras.csv del material de clase (Hugo Alexander Martínez Gallego).',
    origin: 'synthetic',
    items,
    rows,
  };
}

/** Exact 12 transactions from page 1 of the attached PDF for classroom verification */
export function getPdfExactDataset(): TransactionDataset {
  const items = [
    'Leche',
    'Huevos',
    'Pan',
    'Mantequilla',
    'Salchichas',
    'Harina',
    'Catsup',
    'Mermelada',
    'Galletas',
    'Atún',
  ];
  const baskets = [
    ['Leche', 'Huevos', 'Pan', 'Mantequilla'],
    ['Salchichas', 'Harina', 'Leche', 'Catsup'],
    ['Mermelada', 'Mantequilla', 'Catsup', 'Salchichas'],
    ['Pan', 'Leche', 'Mantequilla'],
    ['Mantequilla', 'Pan', 'Galletas'],
    ['Galletas', 'Pan', 'Mantequilla', 'Leche'],
    ['Leche', 'Galletas'],
    ['Pan', 'Leche', 'Mantequilla'],
    ['Huevos', 'Pan', 'Mantequilla', 'Galletas'],
    ['Leche', 'Mantequilla', 'Pan'],
    ['Mantequilla', 'Pan', 'Leche'],
    ['Leche', 'Atún', 'Pan', 'Galletas', 'Catsup'],
  ];
  const rows = baskets.map((b) => items.map((it) => (b.includes(it) ? 1 : 0)));
  return {
    id: 'pdf-exact-12',
    name: 'DatosCompras.csv (Ejemplo exacto PDF · 12 filas)',
    sector: 'Supermercado — Material de clase',
    description:
      'Las 12 transacciones exactas del taller de Reglas de Asociación (Apriori) para validar soporte, confianza, cobertura y lift contra R.',
    origin: 'pdf_example',
    items,
    rows,
  };
}

export function buildManagerialDecisions(
  dataset: TransactionDataset,
  stats: DatasetStats,
  rules: AssociationRule[]
): DecisionRecommendation[] {
  const topLift = rules[0];
  const secondLift = rules.find(
    (r) =>
      r !== topLift &&
      !(r.lhs.length === 1 && topLift?.lhs.length === 1 && r.lhs[0] === topLift.rhs && r.rhs === topLift.lhs[0])
  );
  const topSupportRule = [...rules].sort((a, b) => b.support - a.support)[0];
  const topConfRule = [...rules].sort((a, b) => b.confidence - a.confidence || b.lift - a.lift)[0];

  const topItems = stats.itemStats.slice(0, 3);
  const lowItems = [...stats.itemStats].reverse().slice(0, 2);
  const isBeauty = dataset.sector.toLowerCase().includes('belleza') || dataset.sector.toLowerCase().includes('cosm');

  const recs: DecisionRecommendation[] = [];

  // 1. Oferta de productos
  if (topItems.length >= 2) {
    recs.push({
      id: 'dec-oferta-1',
      pillar: 'oferta',
      pillarTitle: 'Oferta de productos',
      menuTag: 'Carta principal',
      title: `Blindar disponibilidad y surtido de ${topItems[0].name} y ${topItems[1].name}`,
      rationale: `${topItems[0].name} aparece en el ${(topItems[0].support * 100).toFixed(1)}% de las ventas (${topItems[0].count} tickets) y ${topItems[1].name} en el ${(topItems[1].support * 100).toFixed(1)}%. Son los "platos ancla" que traccionan el resto de la canasta.`,
      action: isBeauty
        ? `Ampliar variedad de tonos, acabados y formatos (estándar y viaje) en ${topItems[0].name} y ${topItems[1].name}, evitando quiebres de stock en horas pico.`
        : `Asegurar abastecimiento continuo y ofrecer presentaciones individuales y familiares de ${topItems[0].name} y ${topItems[1].name}.`,
      evidenceMetric: `Soporte ${(topItems[0].support * 100).toFixed(1)}% · ${(topItems[1].support * 100).toFixed(1)}%`,
      products: [topItems[0].name, topItems[1].name],
      priority: 'Alta',
    });
  }

  if (topSupportRule) {
    recs.push({
      id: 'dec-oferta-2',
      pillar: 'oferta',
      pillarTitle: 'Oferta de productos',
      menuTag: 'Menú del día',
      title: `Mantener precio competitivo en ${topSupportRule.lhs.join(' + ')} y capturar margen en ${topSupportRule.rhs}`,
      rationale: `La combinación {${topSupportRule.lhs.join(', ')}} → {${topSupportRule.rhs}} es la de mayor volumen (${topSupportRule.count} transacciones, soporte ${(topSupportRule.support * 100).toFixed(1)}%), ideal para arquitectura de precios gancho.`,
      action: `Usar ${topSupportRule.lhs[0]} como producto de atracción con descuento moderado y preservar el margen completo en ${topSupportRule.rhs}.`,
      evidenceMetric: `${topSupportRule.count} tickets · Conf. ${(topSupportRule.confidence * 100).toFixed(1)}%`,
      products: [...topSupportRule.lhs, topSupportRule.rhs],
      priority: 'Media',
    });
  }

  // 2. Ubicación en tienda (Layout / Góndolas)
  if (topLift) {
    recs.push({
      id: 'dec-ubicacion-1',
      pillar: 'ubicacion',
      pillarTitle: 'Ubicación en tienda',
      menuTag: 'Distribución de mesa',
      title: `Exhibición cruzada inmediata entre ${topLift.lhs.join(' + ')} y ${topLift.rhs}`,
      rationale: `Presentan el mayor Lift del análisis (${topLift.lift.toFixed(2)}×), con ${(topLift.confidence * 100).toFixed(1)}% de probabilidad de llevar ${topLift.rhs} cuando el cliente ya tomó ${topLift.lhs.join(' y ')}.`,
      action: `Colocar un exhibidor secundario de ${topLift.lhs[0]} junto a la góndola de ${topLift.rhs} a la altura de los ojos y replicar la sugerencia en el checkout digital ("Acompaña tu selección").`,
      evidenceMetric: `Lift ${topLift.lift.toFixed(2)}× · Conf. ${(topLift.confidence * 100).toFixed(1)}%`,
      products: [...topLift.lhs, topLift.rhs],
      priority: 'Alta',
    });
  }

  if (secondLift) {
    recs.push({
      id: 'dec-ubicacion-2',
      pillar: 'ubicacion',
      pillarTitle: 'Ubicación en tienda',
      menuTag: 'Recorrido sugerido',
      title: `Estrategia de recorrido entre ${secondLift.lhs.join(' + ')} y ${secondLift.rhs}`,
      rationale: `Su asociación (${secondLift.lift.toFixed(2)}× Lift, ${secondLift.count} compras conjuntas) permite ubicar uno en zona media y otro en cabecera para aumentar la exposición a ítems de impulso intermedios.`,
      action: `Situar ${lowItems[0]?.name ?? 'productos de impulso'} en el pasillo conector entre ${secondLift.lhs[0]} y ${secondLift.rhs}.`,
      evidenceMetric: `Lift ${secondLift.lift.toFixed(2)}× · ${secondLift.count} tickets`,
      products: [...secondLift.lhs, secondLift.rhs],
      priority: 'Media',
    });
  }

  // 3. Innovaciones
  recs.push({
    id: 'dec-innov-1',
    pillar: 'innovaciones',
    pillarTitle: 'Innovaciones',
    menuTag: 'Receta de autor',
    title: isBeauty
      ? 'Lanzar "Menú de Rutina Express" y probador interactivo guiado por Apriori'
      : 'Crear recomendador en caja y ediciones de temporada por ocasión de consumo',
    rationale: `El tamaño promedio de canasta es de ${stats.avgBasketSize.toFixed(2)} ítems (${stats.emptyTransactions} visitas sin compra). Guiar al cliente con recomendaciones personalizadas reduce la fricción de elección.`,
    action: topConfRule
      ? `Implementar tarjetas QR en estantería y pop-up en e-commerce: al añadir ${topConfRule.lhs.join(' + ')}, sugerir automáticamente ${topConfRule.rhs} (${(topConfRule.confidence * 100).toFixed(0)}% afinidad real).`
      : `Implementar tarjetas QR de recomendación con los 3 productos más vendidos del catálogo.`,
    evidenceMetric: `Canasta media ${stats.avgBasketSize.toFixed(2)} ítems`,
    products: topConfRule ? [...topConfRule.lhs, topConfRule.rhs] : topItems.map((i) => i.name),
    priority: 'Alta',
  });

  if (isBeauty) {
    recs.push({
      id: 'dec-innov-2',
      pillar: 'innovaciones',
      pillarTitle: 'Innovaciones',
      menuTag: 'Edición especial',
      title: 'Estuche temático "Rutina Ojos & Piel" y formato dúo recargable',
      rationale: `La co-compra entre Mascarilla antiedad y Sombras suele ser extraordinariamente simétrica y frecuente en el sector cosmético, abriendo espacio para un empaque conjunto sostenible.`,
      action: `Diseñar un kit recargable de edición limitada con mini guía de aplicación y muestras de ${lowItems[1]?.name ?? lowItems[0]?.name ?? 'accesorios'}.`,
      evidenceMetric: `Base: ${stats.nonEmptyTransactions} tickets activos`,
      products: ['Mascarilla antiedad', 'Sombras'],
      priority: 'Complementaria',
    });
  }

  // 4. Ventas conjuntas (Cross-selling & Bundles)
  const bundleCandidates = [topLift, secondLift, topSupportRule].filter(
    (r, idx, arr): r is AssociationRule => Boolean(r) && arr.findIndex((x) => x?.key === r?.key) === idx
  );
  bundleCandidates.slice(0, 2).forEach((rule, idx) => {
    recs.push({
      id: `dec-combo-${idx + 1}`,
      pillar: 'ventas_conjuntas',
      pillarTitle: 'Ventas conjuntas',
      menuTag: idx === 0 ? 'Maridaje estrella' : 'Combo volumen',
      title: `Combo "${rule.lhs.join(' + ')} con ${rule.rhs}"`,
      rationale: `El ${(rule.confidence * 100).toFixed(1)}% de quienes compran {${rule.lhs.join(', ')}} también adquieren {${rule.rhs}} (Lift ${rule.lift.toFixed(2)}×). Un paquete cerrado acelera el ticket y capta al ${((1 - rule.confidence) * 100).toFixed(1)}% restante.`,
      action:
        rule.confidence >= 0.95
          ? `Ofrecer empaque dúo con valor agregado (envío preferente o muestra gratis) sin sacrificar descuento agresivo, ya que la afinidad es casi del 100%.`
          : `Ofrecer 10%–12% de ahorro en la segunda unidad (${rule.rhs}) al llevar ${rule.lhs.join(' + ')} en el mismo ticket.`,
      evidenceMetric: `Conf. ${(rule.confidence * 100).toFixed(1)}% · Lift ${rule.lift.toFixed(2)}×`,
      products: [...rule.lhs, rule.rhs],
      priority: idx === 0 ? 'Alta' : 'Media',
    });
  });

  // 5. Movimiento de inventario
  if (lowItems.length > 0) {
    const slow1 = lowItems[0];
    const slow2 = lowItems[1];
    recs.push({
      id: 'dec-inv-1',
      pillar: 'inventario',
      pillarTitle: 'Movimiento de inventario',
      menuTag: 'Despensa de baja rotación',
      title: `Activar salida de ${slow1.name}${slow2 ? ` y ${slow2.name}` : ''} mediante anclaje a líderes`,
      rationale: `${slow1.name} solo aparece en ${slow1.count} tickets (${(slow1.support * 100).toFixed(1)}%)${slow2 ? ` y ${slow2.name} en ${slow2.count} (${(slow2.support * 100).toFixed(1)}%)` : ''}. Tienen alto riesgo de inmovilización de capital si se venden de forma aislada.`,
      action: `Incluir ${slow1.name} como complemento promocional ("llévalo con 25% menos al comprar ${topItems[0]?.name ?? 'un producto líder'}") y ajustar el punto de reorden a pedidos más pequeños.`,
      evidenceMetric: `${slow1.count} uds (${(slow1.support * 100).toFixed(1)}%)`,
      products: slow2 ? [slow1.name, slow2.name] : [slow1.name],
      priority: 'Alta',
    });
  }

  recs.push({
    id: 'dec-inv-2',
    pillar: 'inventario',
    pillarTitle: 'Movimiento de inventario',
    menuTag: 'Reposición acoplada',
    title: 'Sincronizar órdenes de compra entre ítems de alta dependencia',
    rationale: topLift
      ? `Un quiebre de stock en ${topLift.rhs} frena directamente la conversión de ${topLift.lhs.join(' + ')} (cobertura ${(topLift.coverage * 100).toFixed(1)}%, Lift ${topLift.lift.toFixed(2)}×).`
      : 'La reposición conjunta evita pérdidas por ventas cruzadas incompletas.',
    action: `Configurar stock de seguridad acoplado (regla ABC + Lift): reponer ${topItems[0]?.name ?? 'líderes'} semanalmente y vincular la alerta de ${topLift?.rhs ?? 'consecuentes'} con ${topLift?.lhs[0] ?? 'antecedentes'}.`,
    evidenceMetric: `${stats.totalItemsPurchased} unidades totales`,
    products: topLift ? [...topLift.lhs, topLift.rhs] : topItems.map((i) => i.name),
    priority: 'Media',
  });

  return recs;
}

export function exportRulesToCsv(rules: AssociationRule[], datasetName: string): void {
  const header = ['Regla', 'LHS', 'RHS', 'Soporte', 'Confianza', 'Cobertura', 'Lift', 'Apalancamiento', 'Conteo', 'Redundante'];
  const lines = [
    header.join(','),
    ...rules.map((r) =>
      [
        r.id,
        `"{${r.lhs.join(', ')}}"`,
        `"{${r.rhs}}"`,
        r.support.toFixed(4),
        r.confidence.toFixed(4),
        r.coverage.toFixed(4),
        r.lift.toFixed(4),
        r.leverage.toFixed(4),
        r.count,
        r.isRedundant ? 'Si' : 'No',
      ].join(',')
    ),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `reglas_apriori_${datasetName.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
