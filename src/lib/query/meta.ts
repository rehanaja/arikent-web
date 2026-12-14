/**
 * Opsi per query/mutation lewat `meta`, dibaca handler error global
 * (lihat docs/data-fetching.md).
 *
 * @example
 * useMutation({ mutationFn, meta: { errorToast: false } }); // form menampilkan error sendiri
 */
export interface AppQueryMeta extends Record<string, unknown> {
  /** `false`: jangan tampilkan toast error global. Default `true`. */
  errorToast?: boolean;
  /**
   * `false`: `UNAUTHENTICATED` tidak memicu penanganan sesi berakhir (mis. login dengan
   * password salah). Default `true`.
   */
  authRedirect?: boolean;
}

declare module '@tanstack/react-query' {
  interface Register {
    queryMeta: AppQueryMeta;
    mutationMeta: AppQueryMeta;
  }
}
