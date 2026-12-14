'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import type { Option } from '@/components/common/filters';
import { SearchInput } from '@/components/common/search-input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

import type { LookupSource } from './fields';

/** Pilih satu data dari daftar yang dicari di server. */
export function LookupField({
  id,
  label,
  value,
  initialLabel,
  source,
  onChange,
  invalid,
  describedBy,
}: {
  id: string;
  label: string;
  value: string;
  initialLabel: string | undefined;
  source: LookupSource;
  onChange: (value: string) => void;
  invalid: boolean;
  describedBy: string | undefined;
}) {
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState<Option | null>(
    value ? { value, label: initialLabel ?? value } : null,
  );
  const term = search.trim();
  const result = useQuery({
    queryKey: [...source.key, { options: term }],
    queryFn: ({ signal }) => source.load(term, signal),
    placeholderData: keepPreviousData,
  });
  const options = result.data ?? [];
  // Pilihan aktif tetap terlihat walau tidak cocok dengan pencarian.
  const visible =
    picked?.value === value && !options.some((item) => item.value === value)
      ? [picked, ...options]
      : options;

  return (
    <div className="flex flex-col gap-2">
      <SearchInput
        id={id}
        value={search}
        placeholder="Ketik untuk mencari"
        aria-invalid={invalid}
        aria-describedby={describedBy}
        onChange={(event) => {
          setSearch(event.target.value);
        }}
      />
      <RadioGroup
        aria-label={label}
        className="max-h-40 overflow-y-auto rounded-md border bg-card p-1"
        value={value}
        onValueChange={(next) => {
          setPicked(visible.find((item) => item.value === next) ?? null);
          onChange(next);
        }}
      >
        {visible.map((item) => (
          <label
            key={item.value}
            className="flex min-h-10 cursor-pointer items-center gap-2 rounded-md px-2 text-sm hover:bg-hover"
          >
            <RadioGroupItem value={item.value} />
            <span>{item.label}</span>
          </label>
        ))}
        {visible.length === 0 ? (
          <p role="status" className="p-2 text-sm text-muted-foreground">
            {result.isPending ? 'Memuat…' : (result.error?.message ?? 'Tidak ada yang cocok.')}
          </p>
        ) : null}
      </RadioGroup>
    </div>
  );
}
