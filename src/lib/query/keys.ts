/**
 * Membuat factory query key untuk satu fitur dengan hierarki standar:
 *
 * ```
 * ['clients']                              all     → invalidasi seluruh fitur
 * ['clients', 'list']                      lists   → invalidasi semua daftar
 * ['clients', 'list', { page: 1 }]         list(params)
 * ['clients', 'detail']                    details
 * ['clients', 'detail', 'id-1']            detail(id)
 * ```
 *
 * @example
 * export const clientKeys = createQueryKeys('clients');
 * useQuery({ queryKey: clientKeys.list({ page }), queryFn: ... });
 * queryClient.invalidateQueries({ queryKey: clientKeys.lists() });
 */
export function createQueryKeys<const TFeature extends string>(feature: TFeature) {
  const all = [feature] as const;
  return {
    all,
    lists: () => [...all, 'list'] as const,
    // Record, bukan object: URLSearchParams/Map/Set di-hash menjadi {} sehingga semua filter
    // berbagi satu cache.
    list: <TParams extends Record<string, unknown>>(params: TParams) =>
      [...all, 'list', params] as const,
    details: () => [...all, 'detail'] as const,
    detail: (id: string) => [...all, 'detail', id] as const,
  };
}
