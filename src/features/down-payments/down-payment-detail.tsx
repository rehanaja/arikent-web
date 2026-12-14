'use client';

import { useQuery } from '@tanstack/react-query';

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
  cancelDownPayment,
  downPaymentKeys,
  downPaymentQuery,
  paymentMethodOptionsQuery,
  requestDownPaymentCorrection,
  updateDownPayment,
  verifyDownPayment,
} from './api';
import { downPaymentBody, downPaymentFields, DownPaymentStatusBadge } from './down-payment-parts';

const REASON = [
  { name: 'reason', label: 'Alasan', kind: 'textarea', required: true, max: 300 },
] as const;

export function DownPaymentDetail({ id }: { id: string }) {
  const detail = useQuery(downPaymentQuery(id));
  const methods = useQuery(paymentMethodOptionsQuery);
  const canEdit = useCan('payment_tracking', 'E');
  const canApprove = useCan('payment_tracking', 'A');
  const canCancel = useCan('payment_tracking', 'D');
  const invalidate = [downPaymentKeys.all];

  return (
    <RequirePermission module="payment_tracking">
      <QueryState query={detail}>
        {(data) => {
          const editable = data.status === 'Dicatat' || data.status === 'Perlu Koreksi';
          return (
            <>
              <PageHeader
                title={`DP ${formatRupiah(data.amount)}`}
                description={`${data.inquiry.code} · ${data.inquiry.clientName}`}
                actions={
                  <>
                    <DownPaymentStatusBadge status={data.status} />
                    {canApprove && data.status === 'Dicatat' ? (
                      <>
                        <FormDialog
                          trigger={<ActionButton variant="default">Validasi</ActionButton>}
                          title="Validasi DP ini?"
                          description={`${formatRupiah(data.amount)}, diterima ${formatDate(data.paidOn)}.`}
                          submitLabel="Validasi"
                          successMessage="DP divalidasi"
                          invalidate={invalidate}
                          onSubmit={() => verifyDownPayment(id, data.updatedAt)}
                        />
                        <FormDialog
                          trigger={<ActionButton>Minta koreksi</ActionButton>}
                          title="Minta koreksi DP"
                          fields={[...REASON]}
                          submitLabel="Kirim"
                          invalidate={invalidate}
                          onSubmit={(values) =>
                            requestDownPaymentCorrection(id, values.text('reason'))
                          }
                        />
                      </>
                    ) : null}
                    {canEdit && editable ? (
                      <FormDialog
                        trigger={<ActionButton>Ubah</ActionButton>}
                        title="Ubah DP"
                        fields={downPaymentFields(methods.data ?? [])}
                        initial={{
                          amount: data.amount,
                          paidOn: data.paidOn,
                          paymentMethodId: data.paymentMethod?.id ?? '',
                          note: data.note ?? '',
                        }}
                        submitLabel="Simpan"
                        invalidate={invalidate}
                        onSubmit={(values) => updateDownPayment(id, downPaymentBody(values))}
                      />
                    ) : null}
                    {canCancel && data.status !== 'Dibatalkan' ? (
                      <FormDialog
                        trigger={<ActionButton>Batalkan</ActionButton>}
                        title="Batalkan DP"
                        fields={[...REASON]}
                        submitLabel="Batalkan DP"
                        destructive
                        invalidate={invalidate}
                        onSubmit={(values) => cancelDownPayment(id, values.text('reason'))}
                      />
                    ) : null}
                  </>
                }
              />
              <Section title="Rincian">
                <Details
                  items={[
                    [
                      'Inquiry',
                      <TextLink key="inquiry" href={`/inquiries/${data.inquiry.id}`}>
                        {data.inquiry.code}
                      </TextLink>,
                    ],
                    ['Diterima', formatDate(data.paidOn)],
                    ['Metode', data.paymentMethod?.name],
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
            </>
          );
        }}
      </QueryState>
    </RequirePermission>
  );
}
