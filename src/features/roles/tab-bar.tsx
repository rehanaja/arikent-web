'use client';

import { cn } from '@/lib/utils';

export interface TabItem<TKey extends string> {
  key: TKey;
  label: string;
}

/** Deretan tab berbentuk pil (Figma "Role & Permission"): satu tab aktif, isinya di bawahnya. */
export function TabBar<TKey extends string>({
  label,
  tabs,
  value,
  onChange,
  idPrefix,
}: {
  label: string;
  tabs: readonly TabItem<TKey>[];
  value: TKey;
  onChange: (key: TKey) => void;
  idPrefix: string;
}) {
  return (
    <div role="tablist" aria-label={label} className="flex flex-wrap gap-1">
      {tabs.map((tab) => {
        const selected = tab.key === value;
        return (
          <button
            key={tab.key}
            type="button"
            role="tab"
            id={`${idPrefix}-tab-${tab.key}`}
            aria-selected={selected}
            aria-controls={`${idPrefix}-panel`}
            onClick={() => {
              onChange(tab.key);
            }}
            className={cn(
              'min-h-11 rounded-lg px-4 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring',
              selected
                ? 'bg-card text-primary shadow-sm'
                : 'text-muted-foreground hover:bg-hover hover:text-foreground',
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
