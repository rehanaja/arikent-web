import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';

import { ThemeToggle } from '@/components/common/theme-toggle';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { authMode } from '@/lib/auth/mode';

import { DemoControls } from './demo-controls';
import { DemoForm } from './demo-form';
import { DemoTable } from './demo-table';
import { DemoToastButton } from './demo-toast-button';

// Halaman contoh komponen dasar; di luar app shell dan tidak ada di menu.
export const metadata: Metadata = {
  title: 'Contoh Komponen',
  robots: { index: false, follow: false },
};

const SAMPLE_ROWS = [
  { code: 'INQ-0001', client: 'Budi Santoso', status: 'Baru' },
  { code: 'INQ-0002', client: 'Siti Aminah', status: 'Menunggu DP' },
  { code: 'INQ-0003', client: 'Andi Wijaya', status: 'Dikonversi' },
] as const;

export default function UiDemoPage() {
  // Halaman contoh untuk pengembangan saja.
  if (authMode !== 'dev') notFound();

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-8 p-6 md:p-8">
      <header className="flex items-center justify-between gap-4 rounded-2xl glass-bar p-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold">Contoh Komponen</h1>
          <p className="text-sm text-muted-foreground">
            Komponen dasar shadcn/ui dengan tema terang, gelap, dan ikuti sistem.
          </p>
        </div>
        <ThemeToggle />
      </header>

      <section
        aria-labelledby="sec-button"
        className="flex flex-col gap-3 rounded-2xl glass-panel p-4 md:p-6"
      >
        <h2 id="sec-button" className="text-lg font-medium">
          Tombol dan badge
        </h2>
        <div className="flex flex-wrap gap-2">
          <Button>Simpan</Button>
          <Button variant="secondary">Sekunder</Button>
          <Button variant="outline">Batal</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Hapus</Button>
          <Button variant="link">Tautan</Button>
          <Button disabled>Nonaktif</Button>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge>Baru</Badge>
          <Badge variant="secondary">Ditindaklanjuti</Badge>
          <Badge variant="outline">Menunggu DP</Badge>
          <Badge variant="destructive">Ditutup</Badge>
        </div>
      </section>

      <section
        aria-labelledby="sec-form"
        className="flex flex-col gap-3 rounded-2xl glass-panel p-4 md:p-6"
      >
        <h2 id="sec-form" className="text-lg font-medium">
          Input
        </h2>
        <Card>
          <CardHeader>
            <CardTitle>Data klien</CardTitle>
            <CardDescription>Contoh tata letak field (belum terhubung ke form).</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="demo-name">Nama</Label>
              <Input id="demo-name" placeholder="Nama lengkap" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="demo-wa">Nomor WhatsApp</Label>
              <Input id="demo-wa" inputMode="tel" placeholder="08xxxxxxxxxx" />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="demo-status">Status</Label>
              <Select defaultValue="Baru">
                <SelectTrigger id="demo-status" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Baru">Baru</SelectItem>
                  <SelectItem value="Ditindaklanjuti">Ditindaklanjuti</SelectItem>
                  <SelectItem value="Menunggu DP">Menunggu DP</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="demo-invalid">Email (contoh error)</Label>
              <Input id="demo-invalid" aria-invalid="true" defaultValue="bukan-email" />
            </div>
          </CardContent>
          <CardFooter className="justify-end gap-2">
            <Button variant="outline">Batal</Button>
            <Button>Simpan</Button>
          </CardFooter>
        </Card>
      </section>

      <section
        aria-labelledby="sec-feedback"
        className="flex flex-col gap-3 rounded-2xl glass-panel p-4 md:p-6"
      >
        <h2 id="sec-feedback" className="text-lg font-medium">
          Dialog, toast, dan skeleton
        </h2>
        <div className="flex flex-wrap gap-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">Buka dialog</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Batalkan transaksi?</DialogTitle>
                <DialogDescription>
                  Transaksi yang dibatalkan tidak bisa diaktifkan kembali.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <DialogClose asChild>
                  <Button variant="outline">Kembali</Button>
                </DialogClose>
                <Button variant="destructive">Batalkan</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <DemoToastButton />
        </div>
        <div className="flex flex-col gap-2" aria-hidden="true">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      </section>

      <section
        aria-labelledby="sec-rhf"
        className="flex flex-col gap-3 rounded-2xl glass-panel p-4 md:p-6"
      >
        <h2 id="sec-rhf" className="text-lg font-medium">
          Form
        </h2>
        <DemoForm />
      </section>

      <section
        aria-labelledby="sec-controls"
        className="flex flex-col gap-3 rounded-2xl glass-panel p-4 md:p-6"
      >
        <h2 id="sec-controls" className="text-lg font-medium">
          Kontrol form
        </h2>
        <DemoControls />
      </section>

      <section
        aria-labelledby="sec-table"
        className="flex flex-col gap-3 rounded-2xl glass-panel p-4 md:p-6"
      >
        <h2 id="sec-table" className="text-lg font-medium">
          Tabel
        </h2>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kode</TableHead>
              <TableHead>Klien</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {SAMPLE_ROWS.map((row) => (
              <TableRow key={row.code}>
                <TableCell className="font-medium">{row.code}</TableCell>
                <TableCell>{row.client}</TableCell>
                <TableCell>
                  <Badge variant="secondary">{row.status}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <h3 className="text-base font-semibold">DataTable</h3>
        <Suspense fallback={<Skeleton className="h-40 w-full" />}>
          <DemoTable />
        </Suspense>
      </section>
    </main>
  );
}
