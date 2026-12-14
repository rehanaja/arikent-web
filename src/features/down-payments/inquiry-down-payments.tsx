'use client';

import { useQuery } from '@tanstack/react-query';

import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { ListTable } from '@/components/common/list-table';
import { QueryState } from '@/components/common/query-state';
import { Section } from '@/components/common/section';
import { useCan } from '@/lib/auth';

import {
  createDownPayment,
  downPaymentKeys,
  downPaymentListQuery,
  paymentMethodOptionsQuery,
} from './api';
import {
  downPaymentBody,
  downPaymentFields,
  inquiryDownPaymentColumns,
} from './down-payment-parts';

interface Props {
  inquiryId: string;
  /** Server hanya menerima DP saat inquiry berstatus Menunggu DP. */
  awaitingPayment: boolean;
}

function List({ inquiryId, awaitingPayment }: Props) {
  const canCreate = useCan('payment_tracking', 'C') && awaitingPayment;
  const list = useQuery(downPaymentListQuery({ inquiryId, limit: 100 }));
  const methods = useQuery(paymentMethodOptionsQuery);

  return (
    <Section
      title="DP"
      description={
        awaitingPayment
          ? 'Uang muka yang diterima untuk inquiry ini.'
          : 'DP bisa dicatat saat inquiry berstatus Menunggu DP.'
      }
      actions={
        canCreate ? (
          <FormDialog
            trigger={<ActionButton>Catat DP</ActionButton>}
            title="Catat DP"
            fields={downPaymentFields(methods.data ?? [])}
            submitLabel="Simpan"
            successMessage="DP dicatat"
            invalidate={[downPaymentKeys.all]}
            onSubmit={(values) => createDownPayment(inquiryId, downPaymentBody(values))}
          />
        ) : null
      }
    >
      <QueryState query={list}>
        {(page) => (
          <ListTable
            label="DP inquiry"
            rows={page.items}
            columns={inquiryDownPaymentColumns}
            rowKey={(row) => row.id}
            empty="Belum ada DP."
          />
        )}
      </QueryState>
    </Section>
  );
}

export function InquiryDownPayments(props: Props) {
  return useCan('payment_tracking', 'V') ? <List {...props} /> : null;
}
