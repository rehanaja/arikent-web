/** Komposisi paket berbentuk bebas; di UI ditulis satu baris per isi, `Nama: rincian`. */
export function parseComposition(text: string): Record<string, string> {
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
  return Object.fromEntries(entries);
}

const display = (value: unknown) => (typeof value === 'string' ? value : JSON.stringify(value));

export const compositionItems = (composition: object): [string, string][] =>
  Object.entries(composition).map(([key, value]) => [key, display(value)]);

export const formatComposition = (composition: object): string =>
  compositionItems(composition)
    .map(([key, value]) => `${key}: ${value}`)
    .join('\n');
