'use client';

import { RefreshCwIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';

export function OfflineRetryButton() {
  return (
    <Button
      type="button"
      onClick={() => {
        window.location.reload();
      }}
      className="w-full sm:w-auto"
    >
      <RefreshCwIcon className="mr-2 size-4" aria-hidden="true" />
      Coba muat ulang
    </Button>
  );
}
