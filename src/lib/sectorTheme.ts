import { SyntheticPreset, TransactionDataset } from './apriori';

export type SectorThemeId = 'belleza' | 'gastronomia' | 'supermercado';

export interface SectorThemeConfig {
  id: SectorThemeId;
  brandTitle: string;
  heroTitle: string;
  heroLead: string;
  summaryTitle: string;
  anchorLabel: string;
  pairingLabel: string;
  dividerLabel: string;
  transactionsTitle: string;
  decisionsTitle: string;
  floorplanTitle: string;
  accentHex: string;
  accentDarkHex: string;
  liftHex: string;
  liftMidHex: string;
  warnHex: string;
  borderHex: string;
  mutedHex: string;
  inkHex: string;
  inkMutedHex: string;
  canvasHex: string;
  displayFontStyle: 'serif' | 'sans';
}

export const SECTOR_THEMES: Record<SectorThemeId, SectorThemeConfig> = {
  belleza: {
    id: 'belleza',
    brandTitle: 'Atelier de Belleza',
    heroTitle: 'Patrones de compra y rutinas en retail de belleza',
    heroLead:
      'Descubre cómo se combinan cosméticos y productos de cuidado personal en cada ticket usando el algoritmo Apriori y regresión logística.',
    summaryTitle: 'Hallazgos del catálogo',
    anchorLabel: 'Producto ancla (más vendido)',
    pairingLabel: 'Dúo estrella (mayor Lift)',
    dividerLabel: 'Guía metodológica · Algoritmo Apriori',
    transactionsTitle: 'Catálogo y registros de compra',
    decisionsTitle: 'Plan de decisiones comerciales',
    floorplanTitle: 'Mapa sugerido de exhibición (Boutique y góndolas)',
    accentHex: '#831843',
    accentDarkHex: '#661133',
    liftHex: '#BE185D',
    liftMidHex: '#9D174D',
    warnHex: '#B45309',
    borderHex: '#E9DEDA',
    mutedHex: '#F5EFEA',
    inkHex: '#26181B',
    inkMutedHex: '#6A565A',
    canvasHex: '#FBF8F7',
    displayFontStyle: 'serif',
  },
  gastronomia: {
    id: 'gastronomia',
    brandTitle: 'Carta de Maridajes',
    heroTitle: 'Menú de maridajes y ocasiones en bistró y pastelería',
    heroLead:
      'Igual que un chef combina ingredientes que potencian un plato, Apriori y la regresión logística revelan qué bebidas y horneados viajan juntos en cada mesa.',
    summaryTitle: 'Especialidades de la carta',
    anchorLabel: 'Plato ancla (más pedido)',
    pairingLabel: 'Maridaje líder (mayor Lift)',
    dividerLabel: 'Recetario metodológico · Algoritmo Apriori',
    transactionsTitle: 'Despensa y comandas registradas',
    decisionsTitle: 'Carta de decisiones gastronómicas',
    floorplanTitle: 'Mapa sugerido de barra, vitrina y mesas',
    accentHex: '#2E6F40',
    accentDarkHex: '#225430',
    liftHex: '#9F1239',
    liftMidHex: '#C2410C',
    warnHex: '#B45309',
    borderHex: '#E4DEC9',
    mutedHex: '#F3EFE4',
    inkHex: '#231B14',
    inkMutedHex: '#65594D',
    canvasHex: '#FAF8F2',
    displayFontStyle: 'serif',
  },
  supermercado: {
    id: 'supermercado',
    brandTitle: 'Mercado Analítico',
    heroTitle: 'Canasta de mercado y asociaciones en supermercado',
    heroLead:
      'Basado en el taller de clase DatosCompras.csv: analiza compras cotidianas de abarrotes, poda reglas redundantes y optimiza pasillos y combos.',
    summaryTitle: 'Resumen de la canasta',
    anchorLabel: 'Básico líder (más frecuente)',
    pairingLabel: 'Combo principal (mayor Lift)',
    dividerLabel: 'Fórmulas del taller · Algoritmo Apriori',
    transactionsTitle: 'Inventario y tickets de caja',
    decisionsTitle: 'Decisiones de gerencia de tienda',
    floorplanTitle: 'Plano sugerido de pasillos y cabeceras',
    accentHex: '#0F5257',
    accentDarkHex: '#0A3B3F',
    liftHex: '#C2410C',
    liftMidHex: '#D97706',
    warnHex: '#A16207',
    borderHex: '#D8E1DD',
    mutedHex: '#EBF0EE',
    inkHex: '#15221E',
    inkMutedHex: '#4F635D',
    canvasHex: '#F5F8F7',
    displayFontStyle: 'sans',
  },
};

export function resolveSectorTheme(dataset: TransactionDataset | null): SectorThemeId {
  if (!dataset) return 'belleza';
  if (dataset.origin === 'pdf_example') return 'supermercado';
  const s = `${dataset.sector} ${dataset.name}`.toLowerCase();
  if (s.includes('gastro') || s.includes('bistró') || s.includes('bistro') || s.includes('pastel') || s.includes('alimento') || s.includes('café')) {
    return 'gastronomia';
  }
  if (s.includes('supermercado') || s.includes('abarrote') || s.includes('datoscompras') || s.includes('pdf')) {
    return 'supermercado';
  }
  return 'belleza';
}

export function presetToSectorTheme(preset: SyntheticPreset): SectorThemeId {
  if (preset === 'gastronomia') return 'gastronomia';
  if (preset === 'supermercado_pdf') return 'supermercado';
  return 'belleza';
}
