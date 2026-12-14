import { SearchIcon } from 'lucide-react';
import type { ComponentProps } from 'react';

import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

/** "Form/Search" di Figma. Beri label yang menyebut apa yang bisa dicari. */
export function SearchInput({ className, ...props }: Omit<ComponentProps<typeof Input>, 'type'>) {
  return (
    <div className="relative">
      <SearchIcon
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-placeholder"
      />
      <Input type="search" className={cn('pl-10', className)} {...props} />
    </div>
  );
}
