/** Daftar tanpa paginasi: beri tahu bila server punya lebih banyak daripada yang tampil. */
export function TruncationNotice({
  shown,
  total,
  hint,
}: {
  shown: number;
  total: number;
  hint: string;
}) {
  return total > shown ? (
    <p className="text-sm text-muted-foreground">
      Menampilkan {shown} dari {total}. {hint}
    </p>
  ) : null;
}
