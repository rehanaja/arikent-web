'use client';

import { useId } from 'react';

import { SearchInput } from '@/components/common/search-input';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useFilterParams } from '@/lib/url/use-filter-params';

/** Nilai "tanpa filter"; Radix Select tidak menerima string kosong. */
const ALL = 'semua';

export interface Option {
  value: string;
  label: string;
}

export const toOptions = (values: readonly string[]): Option[] =>
  values.map((value) => ({ value, label: value }));

export function FilterBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-2 items-end gap-2 sm:flex sm:flex-row sm:flex-wrap sm:items-end">
      {children}
    </div>
  );
}

export function SearchFilter({ label, name = 'search' }: { label: string; name?: string }) {
  const { get, set } = useFilterParams();
  const id = useId();
  return (
    <div className="col-span-2 flex min-w-0 flex-col gap-1 sm:w-64">
      <Label htmlFor={id}>{label}</Label>
      <SearchInput
        id={id}
        value={get(name)}
        maxLength={100}
        onChange={(event) => {
          set(name, event.target.value);
        }}
      />
    </div>
  );
}

export function SelectFilter({
  label,
  name,
  options,
  allLabel = 'Semua',
}: {
  label: string;
  name: string;
  options: Option[];
  allLabel?: string;
}) {
  const { get, set } = useFilterParams();
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1 sm:w-48">
      <Label htmlFor={id}>{label}</Label>
      <Select
        value={get(name) || ALL}
        onValueChange={(value) => {
          set(name, value === ALL ? '' : value);
        }}
      >
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{allLabel}</SelectItem>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function DateFilter({ label, name }: { label: string; name: string }) {
  const { get, set } = useFilterParams();
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1 sm:w-44">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="date"
        value={get(name)}
        onChange={(event) => {
          set(name, event.target.value);
        }}
      />
    </div>
  );
}
