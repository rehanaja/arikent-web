import type { ReactNode } from 'react';

import { BrandLogo } from '@/components/common/brand-logo';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

/** Kartu halaman publik: judul (`h1`), penjelasan, dan isi. */
export function AuthCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="mb-1 flex items-center gap-2.5">
          <BrandLogo size="sm" />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-semibold">Arikent ERP</p>
            <p className="truncate text-[11px] text-muted-foreground">
              Arikent Music Entertainment
            </p>
          </div>
        </div>
        <CardTitle>
          <h1>{title}</h1>
        </CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      {children ? <CardContent>{children}</CardContent> : null}
    </Card>
  );
}
