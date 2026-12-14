'use client';

import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { ListTable } from '@/components/common/list-table';
import { QueryState } from '@/components/common/query-state';
import { Section } from '@/components/common/section';
import { TextLink } from '@/components/common/text-link';
import { useCan } from '@/lib/auth';

import { createInvoice, invoiceKeys, invoiceListQuery } from './api';
import { DRAFT_FIELDS, draftBody } from './invoice-fields';
import { InvoiceStatusBadge, invoiceTotal } from './invoice-parts';

function List({ bookingId, cancelled }: { bookingId: string; cancelled: boolean }) {
  const router = useRouter();
  const canCreate = useCan('invoice', 'C');
  const list = useQuery(invoiceListQuery({ bookingId, limit: 100 }));
  // Satu booking punya satu invoice berjalan; sesudah Void boleh dibuat lagi.
  const hasLive = list.data?.items.some((item) => item.activeVersion.status !== 'Void') ?? true;

  return (
    <Section
      title="Invoice"
      actions={
        canCreate && !cancelled && !hasLive ? (
          <FormDialog
            trigger={<ActionButton>Buat invoice</ActionButton>}
            title="Buat draf invoice"
            fields={DRAFT_FIELDS}
            submitLabel="Simpan draf"
            successMessage="Draf invoice dibuat"
            invalidate={[invoiceKeys.all]}
            onSubmit={async (values) => {
              const invoice = await createInvoice(bookingId, draftBody(values));
              router.push(`/invoices/${invoice.id}`);
            }}
          />
        ) : null
      }
    >
      <QueryState query={list}>
        {(page) => (
          <ListTable
            label="Invoice booking"
            rows={page.items}
            rowKey={(row) => row.id}
            empty="Belum ada invoice."
            columns={[
              {
                header: 'Nomor',
                cell: (row) => <TextLink href={`/invoices/${row.id}`}>{row.code}</TextLink>,
              },
              { header: 'Status', cell: (row) => <InvoiceStatusBadge invoice={row} /> },
              { header: 'Total', cell: invoiceTotal, align: 'right' },
            ]}
          />
        )}
      </QueryState>
    </Section>
  );
}

export function BookingInvoices({
  bookingId,
  cancelled,
}: {
  bookingId: string;
  cancelled: boolean;
}) {
  return useCan('invoice', 'V') ? <List bookingId={bookingId} cancelled={cancelled} /> : null;
}
