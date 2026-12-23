import type { Route } from 'next';
import { FileTextIcon, InboxIcon, WalletIcon } from 'lucide-react';

import type { StatusTone } from '@/components/common/status-badge';
import type { ApiSchema } from '@/lib/api';
import { useCan, useCapability } from '@/lib/auth';
import { formatDate, formatRupiah } from '@/lib/format';

import { ListCard, ListItem } from './parts';

type FollowUp = ApiSchema<'FollowUpInquiryDto'>;

interface InquiryRow {
  description: string;
  badge: { tone: StatusTone; label: string };
  action: string;
}

/** Teks baris inquiry menurut status inquiry dan status DP terbarunya. */
function inquiryRow(item: FollowUp, canConvert: boolean): InquiryRow {
  const need =
    [item.requestedDate ? formatDate(item.requestedDate) : null, item.requestedLocation]
      .filter(Boolean)
      .join(' · ') || 'Tanggal dan lokasi belum diisi';
  if (item.status === 'Baru') {
    return {
      description: `Kebutuhan event · ${need}`,
      badge: { tone: 'info', label: 'Baru' },
      action: 'Follow-up',
    };
  }
  if (item.status === 'Ditindaklanjuti') {
    return {
      description: `Kebutuhan event · ${need}`,
      badge: { tone: 'neutral', label: 'Ditindaklanjuti' },
      action: 'Buka',
    };
  }
  const badge = { tone: 'warning', label: 'Waiting for DP' } as const;
  switch (item.dpStatus) {
    case 'Dicatat':
      return { description: 'DP dicatat · menunggu verifikasi Owner', badge, action: 'Buka' };
    case 'Perlu Koreksi':
      return { description: 'DP dikembalikan Owner · perlu koreksi', badge, action: 'Buka' };
    case 'Tervalidasi':
      return {
        description: 'DP terverifikasi Owner · siap konversi',
        badge,
        action: canConvert ? 'Konversi' : 'Buka',
      };
    default:
      return { description: 'Menunggu DP dicatat', badge, action: 'Buka' };
  }
}

export function InquiryCard({ items }: { items: FollowUp[] }) {
  const canCreateBooking = useCan('booking', 'C');
  const canEditInquiry = useCan('inquiry', 'E');
  const hasConvertCap = useCapability('booking:convert');
  const canConvert = canCreateBooking && canEditInquiry && hasConvertCap;
  return (
    <ListCard
      title="Inquiry perlu tindak lanjut"
      action={{ label: 'Inquiry', href: '/inquiries' }}
      footer="Konversi aktif setelah DP diverifikasi Owner; client dan transaksi DP yang sama dipakai ulang."
    >
      {items.length === 0 ? (
        <p className="py-3 text-sm text-muted-foreground">
          Tidak ada inquiry yang perlu ditindaklanjuti.
        </p>
      ) : (
        <ul>
          {items.map((item) => {
            const row = inquiryRow(item, canConvert);
            return (
              <ListItem
                key={item.id}
                icon={<InboxIcon />}
                title={`${item.code} · ${item.clientName}`}
                description={row.description}
                badge={row.badge}
                action={{ label: row.action, href: `/inquiries/${item.id}` as Route }}
              />
            );
          })}
        </ul>
      )}
    </ListCard>
  );
}

export function DpCorrectionCard({ items }: { items: ApiSchema<'DpCorrectionDto'>[] }) {
  return (
    <ListCard
      title="DP perlu koreksi"
      action={{ label: 'Payment Tracking', href: '/down-payments' }}
      footer="Unggah bukti bukan verifikasi dana."
    >
      {items.length === 0 ? (
        <p className="py-3 text-sm text-muted-foreground">Tidak ada DP yang perlu dikoreksi.</p>
      ) : (
        <ul>
          {items.map((item) => (
            <ListItem
              key={item.id}
              icon={<WalletIcon />}
              title={[item.inquiryCode, item.clientName].filter(Boolean).join(' · ') || 'DP'}
              description={item.reason ?? 'Alasan koreksi belum dicatat'}
              badge={{ tone: 'warning', label: 'Perlu Koreksi' }}
            />
          ))}
        </ul>
      )}
    </ListCard>
  );
}

export function InvoiceCard({ items }: { items: ApiSchema<'OutstandingInvoiceDto'>[] }) {
  return (
    <ListCard title="Invoice & sisa pembayaran" action={{ label: 'Invoice', href: '/invoices' }}>
      {items.length === 0 ? (
        <p className="py-3 text-sm text-muted-foreground">Semua invoice terbit sudah lunas.</p>
      ) : (
        <ul>
          {items.map((item) => (
            <ListItem
              key={item.id}
              icon={<FileTextIcon />}
              title={`${item.code} · ${item.bookingCode}`}
              description={`V${String(item.versionNo)} · Sisa ${formatRupiah(item.remaining)}`}
              badge={{
                tone: item.paymentStatus === 'Unpaid' ? 'error' : 'warning',
                label: item.paymentStatus,
              }}
              action={{ label: 'Buka', href: `/invoices/${item.id}` as Route }}
            />
          ))}
        </ul>
      )}
    </ListCard>
  );
}
