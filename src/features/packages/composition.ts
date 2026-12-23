/** Komposisi paket berbentuk bebas; di UI ditulis satu baris per isi, `Nama: rincian`. */
export function parseComposition(text: string, original: object = {}): Record<string, unknown> {
  const entries = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const at = line.indexOf(':');
      return at < 0
        ? ([line, 'ya'] as const)
        : ([line.slice(0, at).trim(), line.slice(at + 1).trim()] as const);
    });
  // Isi yang tidak diubah memakai nilai aslinya, agar tipenya tidak menjadi teks.
  const previous = new Map(Object.entries(original));
  return Object.fromEntries(
    entries.map(([key, value]) => {
      const before: unknown = previous.get(key);
      return [key, before !== undefined && display(before) === value ? before : value];
    }),
  );
}

const display = (value: unknown) => (typeof value === 'string' ? value : JSON.stringify(value));

export const compositionItems = (composition: object): [string, string][] =>
  Object.entries(composition).map(([key, value]) => [key, display(value)]);

const DISPLAY_ORDER = [
  'Tier',
  'Kategori',
  'Jumlah pemain',
  'Jumlah personil',
  'Daya',
  'Personil',
  'Perangkat',
  'Operator',
  'Bonus',
  'Layanan',
  'Rentang harga',
  'Durasi',
  'Sound system',
  'Fasilitas termasuk',
  'Profil musisi',
  'Ketentuan',
] as const;

/** Urutan tampilan baca di halaman detail agar rincian utama selalu di atas. */
export function orderedCompositionItems(composition: object): [string, string][] {
  const order = new Map<string, number>(DISPLAY_ORDER.map((key, index) => [key, index]));
  return compositionItems(composition).sort(([a], [b]) => {
    const ia = order.get(a) ?? Number.MAX_SAFE_INTEGER;
    const ib = order.get(b) ?? Number.MAX_SAFE_INTEGER;
    return ia - ib;
  });
}

export const formatComposition = (composition: object): string =>
  compositionItems(composition)
    .map(([key, value]) => `${key}: ${value}`)
    .join('\n');

export type PackageTierFilter = 'all' | 'gold' | 'platinum' | 'mc' | 'sound';

export const PACKAGE_TIER_FILTERS: readonly { key: PackageTierFilter; label: string }[] = [
  { key: 'all', label: 'Semua' },
  { key: 'gold', label: 'Gold' },
  { key: 'platinum', label: 'Platinum' },
  { key: 'mc', label: 'MC' },
  { key: 'sound', label: 'Sound System' },
];

export interface PackageBadgeMeta {
  label: string;
  tone: 'warning' | 'info' | 'neutral';
}

/** Menentukan lencana tier/kategori dari kode dan komposisi paket. */
export function packageTierBadge(
  code: string,
  composition?: object | null,
): PackageBadgeMeta | null {
  const upper = code.toUpperCase();
  const comp = (composition ?? {}) as Record<string, unknown>;
  const tier = typeof comp.Tier === 'string' ? comp.Tier.toLowerCase() : '';
  const kategori = typeof comp.Kategori === 'string' ? comp.Kategori.toLowerCase() : '';

  if (upper.startsWith('MC-') || tier === 'mc' || kategori.includes('ceremony')) {
    return { label: 'MC', tone: 'neutral' };
  }
  if (upper.includes('SOUND') || kategori.includes('sound')) {
    if (upper.startsWith('PLAT-') || tier === 'platinum') {
      return { label: 'Platinum · Sound', tone: 'info' };
    }
    if (upper.startsWith('GOLD-') || tier === 'gold') {
      return { label: 'Gold · Sound', tone: 'warning' };
    }
    return { label: 'Sound System', tone: 'neutral' };
  }
  if (upper.startsWith('GOLD-') || tier === 'gold') {
    return { label: 'Gold', tone: 'warning' };
  }
  if (upper.startsWith('PLAT-') || tier === 'platinum') {
    return { label: 'Platinum', tone: 'info' };
  }
  return null;
}

/** Pencocokan filter cepat tier/kategori katalog paket. */
export function matchesPackageTier(
  pkg: { code: string; name: string; currentVersion?: { composition?: object | null } | null },
  tier: PackageTierFilter,
): boolean {
  if (tier === 'all') return true;
  const upper = pkg.code.toUpperCase();
  const comp = (pkg.currentVersion?.composition ?? {}) as Record<string, unknown>;
  const compTier = typeof comp.Tier === 'string' ? comp.Tier.toLowerCase() : '';
  const compKat = typeof comp.Kategori === 'string' ? comp.Kategori.toLowerCase() : '';
  const lowerName = pkg.name.toLowerCase();

  switch (tier) {
    case 'gold':
      return upper.startsWith('GOLD-') || compTier === 'gold';
    case 'platinum':
      return upper.startsWith('PLAT-') || compTier === 'platinum';
    case 'mc':
      return upper.startsWith('MC-') || compTier === 'mc' || compKat.includes('ceremony');
    case 'sound':
      return (
        upper.includes('SOUND') || compKat.includes('sound') || lowerName.includes('sound system')
      );
  }
}
