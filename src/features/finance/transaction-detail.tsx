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
  cancelTransaction,
  proofUrl,
  requestTransactionCorrection,
  transactionKeys,
  transactionQuery,
  updateTransaction,
  uploadProof,
  verifyTransaction,
} from './api';
import {
  type ExpenseKind,
  transactionBody,
  TransactionStatusBadge,
  useTransactionFields,
} from './transaction-parts';

type Detail = Awaited<ReturnType<typeof updateTransaction>>;

const REASON = {
  name: 'reason',
  label: 'Alasan',
  kind: 'textarea',
  required: true,
  max: 300,
} as const;
const invalidate = [transactionKeys.all, ['honor-recap'], activityHistoryKeys.all];

function Edit({ data, kind }: { data: Detail; kind: ExpenseKind }) {
  const fields = useTransactionFields(kind, data.direction);
  return (
    <FormDialog
      trigger={<ActionButton>Ubah</ActionButton>}
      title="Ubah transaksi"
      fields={fields.map((field) =>
        field.kind === 'lookup' && field.name === 'eventId'
          ? { ...field, initialLabel: data.event?.title }
          : field.kind === 'lookup' && field.name === 'vendorId'
            ? { ...field, initialLabel: data.vendor?.name }
            : field,
      )}
      initial={{
        amount: data.amount,
        paidOn: data.paidOn,
        eventId: data.event?.id ?? '',
        payeeUserId: data.payee?.id ?? '',
        vendorId: data.vendor?.id ?? '',
        categoryId: data.category?.id ?? '',
        note: data.note ?? '',
      }}
      submitLabel="Simpan"
      invalidate={invalidate}
      onSubmit={(values) => updateTransaction(data.id, transactionBody(values))}
    />
  );
}

function Actions({ data }: { data: Detail }) {
  // Ubah dan unggah bukti juga butuh hak menurut arah uang.
  const moneyModule = data.direction === 'masuk' ? 'payment_tracking' : 'honor_event_cost';
  const canEditModule = useCan(moneyModule, 'E');
  const canCreateModule = useCan(moneyModule, 'C');
  const canEdit = useCan('income_expenses', 'E') && canEditModule;
  const canCreate = useCan('income_expenses', 'C') && canCreateModule;
  const canApprove = useCan('income_expenses', 'A');
  const canCancel = useCan('income_expenses', 'D');
  const canSeePayments = useCan('payment_tracking', 'V');
  // Uang dari klien dikelola di menu DP dan pembayaran.
  const kind =
    data.kind === 'honor' || data.kind === 'vendor' || data.kind === 'operasional'
      ? data.kind
      : null;
  const editable = data.status === 'Dicatat' || data.status === 'Perlu Koreksi';

  return (
    <>
      <TransactionStatusBadge status={data.status} />
      {kind || !canSeePayments ? null : (
        // Uang dari klien divalidasi dan diubah di halamannya sendiri.
        <TextLink href={data.kind === 'DP' ? `/down-payments/${data.id}` : `/payments/${data.id}`}>
          Kelola {data.kind === 'DP' ? 'DP' : 'pembayaran'}
        </TextLink>
      )}
      {kind && canApprove && data.status === 'Dicatat' ? (
        <FormDialog
          trigger={<ActionButton variant="default">Validasi</ActionButton>}
          title="Validasi transaksi ini?"
          description={`${formatRupiah(data.amount)}, ${formatDate(data.paidOn)}.`}
          submitLabel="Validasi"
          successMessage="Transaksi divalidasi"
          invalidate={invalidate}
          onSubmit={() => verifyTransaction(data.id, data.updatedAt)}
        />
      ) : null}
      {kind && canApprove && (data.status === 'Dicatat' || data.status === 'Tervalidasi') ? (
        <FormDialog
          trigger={<ActionButton>Minta koreksi</ActionButton>}
          title="Minta koreksi"
          fields={[REASON]}
          submitLabel="Kirim"
          invalidate={invalidate}
          onSubmit={(values) => requestTransactionCorrection(data.id, values.text('reason'))}
        />
      ) : null}
      {kind && canEdit && editable ? <Edit data={data} kind={kind} /> : null}
      {kind && canCreate && editable ? (
        <FormDialog
          trigger={<ActionButton>{data.hasProof ? 'Ganti bukti' : 'Unggah bukti'}</ActionButton>}
          title="Unggah bukti"
          fields={[
            {
              name: 'file',
              label: 'Berkas',
              kind: 'file',
              accept: 'image/jpeg,image/png,image/webp,application/pdf',
              required: true,
            },
          ]}
          submitLabel="Unggah"
          invalidate={invalidate}
          onSubmit={(values) => uploadProof(data.id, values.file('file'))}
        />
      ) : null}
      {kind && canCancel && data.status !== 'Dibatalkan' ? (
        <FormDialog
          trigger={<ActionButton>Batalkan</ActionButton>}
          title="Batalkan transaksi"
          fields={[REASON]}
          submitLabel="Batalkan transaksi"
          destructive
          invalidate={invalidate}
          onSubmit={(values) => cancelTransaction(data.id, values.text('reason'))}
        />
      ) : null}
    </>
  );
}

export function TransactionDetail({ id }: { id: string }) {
  const detail = useQuery(transactionQuery(id));
  const canSeeBooking = useCan('booking', 'V');

  return (
    <RequirePermission module="income_expenses">
      <QueryState query={detail}>
        {(data) => (
          <>
            <PageHeader
              title={`${data.kind} ${formatRupiah(data.amount)}`}
              description={data.direction === 'masuk' ? 'Uang masuk' : 'Uang keluar'}
              actions={<Actions data={data} />}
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
                  ['Tanggal', formatDate(data.paidOn)],
                  ['Kategori', data.category?.name],
                  ['Metode', data.paymentMethod?.name],
                  ['Acara', data.event?.title],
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
                  ['Penerima', data.payee?.name],
                  ['Vendor', data.vendor?.name],
                  ['Catatan', data.note],
                  [
                    'Bukti',
                    data.hasProof ? (
                      <a
                        key="proof"
                        className="underline underline-offset-4"
                        href={proofUrl(data.id)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Lihat bukti
                      </a>
                    ) : null,
                  ],
                  ['Dicatat oleh', data.createdBy?.fullName],
                  ['Divalidasi oleh', data.validatedBy?.fullName],
                ]}
              />
            </Section>
            <Section title="Riwayat">
              <ol className="flex flex-col gap-2 text-sm">
                {data.history.map((item) => (
                  <li key={item.at}>
                    <span className="font-medium">{item.toStatus}</span> oleh {item.actor.fullName}{' '}
                    · {formatDateTime(item.at)}
                    {item.reason ? (
                      <span className="block text-muted-foreground">{item.reason}</span>
                    ) : null}
                  </li>
                ))}
              </ol>
            </Section>
            <ActivityHistorySection objectType="transaction" objectId={data.id} />
          </>
        )}
      </QueryState>
    </RequirePermission>
  );
}
