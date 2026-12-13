'use client';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';

export function DemoToastButton(): React.JSX.Element {
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="outline"
        onClick={() => {
          toast.success('Data berhasil disimpan');
        }}
      >
        Toast sukses
      </Button>
      <Button
        variant="outline"
        onClick={() => {
          toast.error('Gagal menyimpan data', {
            description: 'ID permintaan: 3f1c9a52-7b0e-4a3d-9d2e-5c1f0b8a6e11',
          });
        }}
      >
        Toast error
      </Button>
    </div>
  );
}
