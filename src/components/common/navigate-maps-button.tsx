'use client';

import { NavigationIcon } from 'lucide-react';

import { buttonVariants } from '@/components/ui/button';
import { buildGoogleMapsNavigationUrl } from '@/lib/maps';
import { cn } from '@/lib/utils';

export function NavigateMapsButton({
  locationMapUrl,
  location,
  label = 'Arahkan Saya',
  variant = 'outline',
  size = 'sm',
  showSourceHint = false,
  className,
}: {
  locationMapUrl?: string | null;
  location?: string | null;
  label?: string;
  variant?: 'default' | 'outline' | 'secondary' | 'ghost';
  size?: 'default' | 'sm' | 'xs';
  showSourceHint?: boolean;
  className?: string;
}) {
  const nav = buildGoogleMapsNavigationUrl(locationMapUrl, location);
  if (!nav) {
    return null;
  }
  const link = (
    <a
      href={nav.href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(buttonVariants({ variant, size }), 'gap-1.5', className)}
    >
      <NavigationIcon className="size-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </a>
  );
  if (!showSourceHint) {
    return link;
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {link}
      <span className="text-xs text-muted-foreground">
        {nav.source === 'verified_link'
          ? 'Titik Google Maps terverifikasi'
          : 'Berdasarkan alamat teks'}
      </span>
    </span>
  );
}
