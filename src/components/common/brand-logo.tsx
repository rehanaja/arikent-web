import Image from 'next/image';

import { cn } from '@/lib/utils';

const SIZE_CONFIG = {
  sm: { px: 32, className: 'size-8 rounded-lg' },
  md: { px: 40, className: 'size-10 rounded-xl' },
  lg: { px: 48, className: 'size-12 rounded-xl' },
} as const;

export interface BrandLogoProps {
  size?: keyof typeof SIZE_CONFIG;
  className?: string;
}

/** Logo resmi Arikent Music Entertainment untuk shell aplikasi, auth, dan header cetak. */
export function BrandLogo({ size = 'sm', className }: BrandLogoProps) {
  const { px, className: sizeClass } = SIZE_CONFIG[size];
  return (
    <Image
      src="/arikent-logo.jpg"
      alt=""
      aria-hidden="true"
      width={px}
      height={px}
      preload
      className={cn('shrink-0 object-cover ring-1 ring-border/60', sizeClass, className)}
    />
  );
}
