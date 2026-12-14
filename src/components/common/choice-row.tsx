import type { ComponentProps } from 'react';

import { cn } from '@/lib/utils';

/**
 * Baris pilihan 44 px untuk checkbox, radio, dan switch: seluruh baris bisa diklik.
 * Kontrol menjadi anak pertama, teksnya dibungkus `<span>`.
 */
export function ChoiceRow({ className, children, ...props }: ComponentProps<'label'>) {
  return (
    <label
      className={cn(
        'flex min-h-11 cursor-pointer items-center gap-2 rounded-md p-2 text-sm hover:bg-hover has-disabled:cursor-not-allowed has-disabled:hover:bg-transparent [&:has(:disabled)>span]:opacity-45',
        className,
      )}
      {...props}
    >
      {children}
    </label>
  );
}
