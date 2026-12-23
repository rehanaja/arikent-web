'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { InfoIcon } from 'lucide-react';
import { type ReactNode, useId, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';

import { createActivity, EDITABLE_STATUSES, type EditableStatus, marketingKeys } from './api';
import { usePlanOptions } from './fields';

const NONE = '__none__';

/** Drawer kanan "Buat aktivitas promosi" (Figma Desktop 118:6359). */
export function CreateActivitySheet({
  trigger,
  defaultCampaignId = '',
}: {
  trigger: ReactNode;
  defaultCampaignId?: string;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [campaignId, setCampaignId] = useState(defaultCampaignId);
  const [packageId, setPackageId] = useState('');
  const [plannedDate, setPlannedDate] = useState('');
  const [platformId, setPlatformId] = useState('');
  const [status, setStatus] = useState<EditableStatus>('Draft');
  const [notes, setNotes] = useState('');
  const [materialUrl, setMaterialUrl] = useState('');

  const options = usePlanOptions();
  const queryClient = useQueryClient();
  const ids = {
    name: useId(),
    date: useId(),
    notes: useId(),
    url: useId(),
  };

  const reset = () => {
    setName('');
    setCampaignId(defaultCampaignId);
    setPackageId('');
    setPlannedDate('');
    setPlatformId('');
    setStatus('Draft');
    setNotes('');
    setMaterialUrl('');
  };

  const save = useMutation({
    mutationFn: () =>
      createActivity({
        name: name.trim(),
        campaignId: campaignId || null,
        packageId: packageId || null,
        plannedDate: plannedDate || null,
        platformId: platformId || null,
        status,
        notes: notes.trim() || null,
        materialUrl: materialUrl.trim() || null,
      }),
    onSuccess: async () => {
      toast.success('Aktivitas promosi disimpan');
      reset();
      setOpen(false);
      await queryClient.invalidateQueries({ queryKey: marketingKeys.all });
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const canSubmit = name.trim().length > 0 && !save.isPending;

  return (
    <Sheet
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        if (!value) reset();
      }}
    >
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent side="right" className="w-full p-0 sm:max-w-md">
        <div className="flex h-full flex-col">
          <div className="border-b border-border px-5 py-4 pr-12">
            <SheetTitle className="text-lg font-semibold">Buat aktivitas promosi</SheetTitle>
            <SheetDescription className="sr-only">
              Catat rencana aktivitas promosi beserta tautan campaign, paket, dan materi.
            </SheetDescription>
          </div>

          <form
            className="flex flex-1 flex-col gap-4 overflow-y-auto p-5"
            onSubmit={(event) => {
              event.preventDefault();
              if (canSubmit) save.mutate();
            }}
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={ids.name}>Nama aktivitas</Label>
              <Input
                id={ids.name}
                maxLength={150}
                placeholder="Teaser Gala Lentera"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                }}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label>Campaign</Label>
              <Select
                value={campaignId || NONE}
                onValueChange={(value) => {
                  setCampaignId(value === NONE ? '' : value);
                }}
              >
                <SelectTrigger className="w-full bg-card">
                  <SelectValue placeholder="Opsional" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Opsional</SelectItem>
                  {options.campaigns.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label>Paket</Label>
              <Select
                value={packageId || NONE}
                onValueChange={(value) => {
                  setPackageId(value === NONE ? '' : value);
                }}
              >
                <SelectTrigger className="w-full bg-card">
                  <SelectValue placeholder="Opsional" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Opsional</SelectItem>
                  {options.packages.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor={ids.date}>Tanggal rencana</Label>
              <Input
                id={ids.date}
                type="date"
                value={plannedDate}
                onChange={(event) => {
                  setPlannedDate(event.target.value);
                }}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label>Platform</Label>
              <Select
                value={platformId || NONE}
                onValueChange={(value) => {
                  setPlatformId(value === NONE ? '' : value);
                }}
              >
                <SelectTrigger className="w-full bg-card">
                  <SelectValue placeholder="Pilih platform" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Tidak dipilih</SelectItem>
                  {options.platforms.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Master data dikelola Owner; Admin Marketing memilih nilai aktif
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label>Status</Label>
              <Select
                value={status}
                onValueChange={(value) => {
                  setStatus(value as EditableStatus);
                }}
              >
                <SelectTrigger className="w-full bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EDITABLE_STATUSES.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Draft · Scheduled · Active · Paused · Completed · Archived
              </p>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor={ids.notes}>Catatan</Label>
              <Textarea
                id={ids.notes}
                rows={3}
                maxLength={2000}
                placeholder="Uraian rencana"
                value={notes}
                onChange={(event) => {
                  setNotes(event.target.value);
                }}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor={ids.url}>Materi / tautan</Label>
              <Input
                id={ids.url}
                maxLength={500}
                placeholder="Tempel tautan materi"
                value={materialUrl}
                onChange={(event) => {
                  setMaterialUrl(event.target.value);
                }}
              />
            </div>

            <div className="flex items-start gap-2 rounded-lg bg-info p-3 text-xs leading-4 text-info-foreground">
              <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p>
                Aktivitas hanya menyimpan rencana dan tautan; tidak mempublikasikan ke platform
                sosial.
              </p>
            </div>

            <div className="mt-auto flex justify-end gap-2 border-t border-border pt-4">
              <Button
                type="button"
                variant="outline"
                disabled={save.isPending}
                onClick={() => {
                  setOpen(false);
                }}
              >
                Batal
              </Button>
              <Button type="submit" disabled={!canSubmit}>
                {save.isPending ? 'Menyimpan…' : 'Simpan'}
              </Button>
            </div>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}
