'use client';

import { useQuery } from '@tanstack/react-query';

import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { ListTable } from '@/components/common/list-table';
import { QueryState } from '@/components/common/query-state';
import { Section } from '@/components/common/section';
import { useCan } from '@/lib/auth';

import { createPayment, methodOptionsQuery, paymentKeys, paymentListQuery } from './api';
import { amountBody, amountFields, invoicePaymentColumns } from './payment-parts';

function List({ invoiceId }: { invoiceId: string }) {
  const canCreate = useCan('payment_tracking', 'C');
  const list = useQuery(paymentListQuery({ invoiceId, limit: 100 }));
  const methods = useQuery(methodOptionsQuery);

  return (
    <Section
      title="Pembayaran"
      actions={
        canCreate ? (
          <FormDialog
            trigger={<ActionButton>Catat pembayaran</ActionButton>}
            title="Catat pembayaran"
            fields={[
              {
                name: 'kind',
                label: 'Jenis',
                kind: 'select',
                required: true,
                options: [
                  { value: 'pelunasan', label: 'Pelunasan' },
                  { value: 'sebagian', label: 'Sebagian' },
                ],
              },
              ...amountFields(methods.data ?? []),
              { name: 'note', label: 'Referensi transaksi', kind: 'text', max: 300 },
            ]}
            submitLabel="Simpan"
            successMessage="Pembayaran dicatat"
            invalidate={[paymentKeys.all, ['invoices']]}
            onSubmit={(values) =>
              createPayment(invoiceId, {
                ...amountBody(values),
                kind: values.text('kind') as 'pelunasan' | 'sebagian',
                note: values.optional('note'),
              })
            }
          />
        ) : null
      }
    >
      <QueryState query={list}>
        {(page) => (
          <ListTable
            label="Pembayaran invoice"
            rows={page.items}
            columns={invoicePaymentColumns}
            rowKey={(row) => row.id}
            empty="Belum ada pembayaran."
          />
        )}
      </QueryState>
    </Section>
  );
}

export function InvoicePayments({ invoiceId }: { invoiceId: string }) {
  return useCan('payment_tracking', 'V') ? <List invoiceId={invoiceId} /> : null;
}
