'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { toast } from 'sonner';

import { Section } from '@/components/common/section';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useCan, useSession } from '@/lib/auth';

import {
  activeTemplatesQuery,
  clientInvoicingMessage,
  teamBriefMessage,
  type TemplateKind,
} from './api';

function MessageCard({
  title,
  kind,
  build,
}: {
  title: string;
  kind: TemplateKind;
  build: (templateId?: string) => ReturnType<typeof teamBriefMessage>;
}) {
  const id = useId();
  const canPick = useCan('booking', 'V');
  const templates = useQuery({ ...activeTemplatesQuery, enabled: canPick });
  const [templateId, setTemplateId] = useState('');
  const message = useMutation({ mutationFn: () => build(templateId || undefined) });
  const options = templates.data?.templates.filter((item) => item.kind === kind) ?? [];

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Pesan disalin');
    } catch {
      toast.error('Tidak bisa menyalin otomatis. Pilih teksnya lalu salin.');
    }
  };

  return (
    <Section title={title} description="Pesan disalin manual; aplikasi tidak mengirim apa pun.">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        {options.length > 1 ? (
          <div className="flex flex-col gap-1 sm:w-64">
            <Label htmlFor={id}>Template</Label>
            <Select value={templateId} onValueChange={setTemplateId}>
              <SelectTrigger id={id} className="w-full">
                <SelectValue placeholder="Template bawaan" />
              </SelectTrigger>
              <SelectContent>
                {options.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
        <Button
          variant="outline"
          disabled={message.isPending}
          onClick={() => {
            message.mutate();
          }}
        >
          Susun pesan
        </Button>
      </div>
      {message.data ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-muted-foreground">
            Penerima: {message.data.recipientName ?? 'belum ditentukan'}
            {message.data.recipientPhone ? ` · ${message.data.recipientPhone}` : ''}
          </p>
          <Textarea aria-label="Teks pesan" readOnly rows={8} value={message.data.text} />
          <Button className="self-start" onClick={() => void copy(message.data.text)}>
            Salin pesan
          </Button>
        </div>
      ) : null}
    </Section>
  );
}

export function InvoicingMessage({ bookingId }: { bookingId: string }) {
  return useCan('invoice', 'V') ? (
    <MessageCard
      title="WhatsApp ke klien"
      kind="client_invoicing"
      build={(templateId) => clientInvoicingMessage(bookingId, templateId)}
    />
  ) : null;
}

export function TeamBriefMessage({ eventId }: { eventId: string }) {
  const { user } = useSession();
  const canView = useCan('event_operations', 'V');
  return canView && user.role !== 'operator' ? (
    <MessageCard
      title="Brief tim (WhatsApp)"
      kind="team_brief"
      build={(templateId) => teamBriefMessage(eventId, templateId)}
    />
  ) : null;
}
