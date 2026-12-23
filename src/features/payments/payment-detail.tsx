'use client';

import { useQuery } from '@tanstack/react-query';

import {
  activityHistoryKeys,
  ActivityHistorySection,
} from '@/components/common/activity-history-section';
import { AttributionBar } from '@/components/common/attribution-bar';
import { Details } from '@/components/common/details';
import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { RequirePermission } from '@/components/common/require-permission';
import { Section } from '@/components/common/section';
import { TextLink } from '@/components/common/text-link';
import { useCan } from '@/lib/auth';
import { formatDate, formatDateTime, formatRupiah } from '@/lib/format';

import {
  cancelPayment,
  createRefund,
  methodOptionsQuery,
  paymentKeys,
  paymentQuery,
  requestPaymentCorrection,
  updatePayment,
  verifyPayment,
} from './api';
import { amountBody, amountFields, PaymentStatusBadge } from './payment-parts';

const REASON = {
  name: 'reason',
  label: 'Alasan',
  kind: 'textarea',
  required: true,
  max: 300,
} as const;
const invalidate = [paymentKeys.all, ['invoices'], activityHistoryKeys.all];

export function PaymentDetail({ id }: { id: string }) {
  const detail = useQuery(paymentQuery(id));
  const methods = useQuery(methodOptionsQuery);
  const canEdit = useCan('payment_tracking', 'E');
  const canApprove = useCan('payment_tracking', 'A');
  const canCancel = useCan('payment_tracking', 'D');
  const canSeeInvoice = useCan('invoice', 'V');
  const canSeeBooking = useCan('booking', 'V');

  return (
    <RequirePermission module="payment_tracking">
      <QueryState query={detail}>
        {(data) => {
          const editable =
            data.kind !== 'DP' && (data.status === 'Dicatat' || data.status === 'Perlu Koreksi');
          return (
            <>
              <PageHeader
                title={`${data.kind === 'refund' ? 'Refund' : 'Pembayaran'} ${formatRupiah(data.amount)}`}
                description={data.invoice?.code}
                actions={
                  <>
                    <PaymentStatusBadge status={data.status} />
                    {canApprove && data.status === 'Dicatat' ? (
                      <FormDialog
                        trigger={<ActionButton variant="default">Validasi</ActionButton>}
                        title="Validasi transaksi ini?"
                        description={`${formatRupiah(data.amount)}, ${formatDate(data.paidOn)}.`}
                        submitLabel="Validasi"
                        successMessage="Transaksi divalidasi"
                        invalidate={invalidate}
                        onSubmit={() => verifyPayment(id, data.updatedAt)}
                      />
                    ) : null}
                    {canApprove && (data.status === 'Dicatat' || data.status === 'Tervalidasi') ? (
                      <FormDialog
                        trigger={<ActionButton>Minta koreksi</ActionButton>}
                        title="Minta koreksi"
                        fields={[REASON]}
                        submitLabel="Kirim"
                        invalidate={invalidate}
                        onSubmit={(values) => requestPaymentCorrection(id, values.text('reason'))}
                      />
                    ) : null}
                    {canApprove && data.status === 'Tervalidasi' && data.direction === 'masuk' ? (
                      <FormDialog
                        trigger={<ActionButton>Refund</ActionButton>}
                        title="Catat refund"
                        fields={[...amountFields(methods.data ?? []), REASON]}
                        submitLabel="Simpan refund"
                        successMessage="Refund dicatat"
                        invalidate={invalidate}
                        onSubmit={(values) =>
                          createRefund(id, {
                            ...amountBody(values),
                            reason: values.text('reason'),
                          })
                        }
                      />
                    ) : null}
                    {canEdit && editable && (data.kind !== 'refund' || canApprove) ? (
                      <FormDialog
                        trigger={<ActionButton>Ubah</ActionButton>}
                        title="Ubah transaksi"
                        fields={[
                          ...amountFields(methods.data ?? []),
                          {
                            name: 'note',
                            label: 'Catatan',
                            kind: 'textarea',
                            max: 300,
                            required: data.kind === 'refund',
                          },
                        ]}
                        initial={{
                          amount: data.amount,
                          paidOn: data.paidOn,
                          paymentMethodId: data.paymentMethod?.id ?? '',
                          note: data.note ?? '',
                        }}
                        submitLabel="Simpan"
                        invalidate={invalidate}
                        onSubmit={(values) =>
                          updatePayment(id, {
                            ...amountBody(values),
                            note: values.optional('note'),
                          })
                        }
                      />
                    ) : null}
                    {canCancel && data.status !== 'Dibatalkan' && data.kind !== 'DP' ? (
                      <FormDialog
                        trigger={<ActionButton>Batalkan</ActionButton>}
                        title="Batalkan transaksi"
                        fields={[REASON]}
                        submitLabel="Batalkan transaksi"
                        destructive
                        invalidate={invalidate}
                        onSubmit={(values) => cancelPayment(id, values.text('reason'))}
                      />
                    ) : null}
                  </>
                }
              />
              <AttributionBar
                createdBy={data.createdBy}
                createdAt={data.createdAt}
                updatedBy={data.updatedBy}
                updatedAt={data.updatedAt}
              />
              <Section title="Rincian">
                <Details
                  items={[
                    ['Jenis', data.kind],
                    ['Tanggal', formatDate(data.paidOn)],
                    ['Metode', data.paymentMethod?.name],
                    [
                      'Invoice',
                      data.invoice ? (
                        canSeeInvoice ? (
                          <TextLink key="invoice" href={`/invoices/${data.invoice.id}`}>
                            {data.invoice.code}
                          </TextLink>
                        ) : (
                          data.invoice.code
                        )
                      ) : null,
                    ],
                    [
                      'Booking',
                      data.booking ? (
                        canSeeBooking ? (
                          <TextLink key="booking" href={`/bookings/${data.booking.id}`}>
                            {data.booking.code}
                          </TextLink>
                        ) : (
                          data.booking.code
                        )
                      ) : null,
                    ],
                    ['Catatan', data.note],
                    ['Dicatat oleh', data.createdBy?.fullName],
                    ['Divalidasi oleh', data.validatedBy?.fullName],
                  ]}
                />
              </Section>
              <Section title="Riwayat">
                <ol className="flex flex-col gap-2 text-sm">
                  {data.history.map((item) => (
                    <li key={item.at}>
                      <span className="font-medium">{item.toStatus}</span> oleh{' '}
                      {item.actor.fullName} · {formatDateTime(item.at)}
                      {item.reason ? (
                        <span className="block text-muted-foreground">{item.reason}</span>
                      ) : null}
                    </li>
                  ))}
                </ol>
              </Section>
              <ActivityHistorySection objectType="transaction" objectId={data.id} />
            </>
          );
        }}
      </QueryState>
    </RequirePermission>
  );
}
