'use client';

import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import {
  activityHistoryKeys,
  ActivityHistorySection,
} from '@/components/common/activity-history-section';
import { AttributionBar } from '@/components/common/attribution-bar';
import { Details } from '@/components/common/details';
import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { ListTable } from '@/components/common/list-table';
import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { RequirePermission } from '@/components/common/require-permission';
import { Section } from '@/components/common/section';
import { TextLink } from '@/components/common/text-link';
import { Button } from '@/components/ui/button';
import { useCan } from '@/lib/auth';
import { formatDate, formatRupiah } from '@/lib/format';

import {
  type Invoice,
  invoiceKeys,
  invoicePdfUrl,
  invoiceQuery,
  type InvoiceVersion,
  issueInvoice,
  paymentSummaryQuery,
  reviseInvoice,
  updateDraft,
  voidInvoice,
} from './api';
import { DRAFT_FIELDS, draftBody, draftInitial } from './invoice-fields';
import { InvoiceStatusBadge } from './invoice-parts';

const invalidate = [invoiceKeys.all, activityHistoryKeys.all];

function Actions({ data }: { data: Invoice }) {
  const canEdit = useCan('invoice', 'E');
  const canVoid = useCan('invoice', 'D');
  const { activeVersion, draftVersion } = data;
  const issued = ['Draft', 'Void'].includes(activeVersion.status) ? null : activeVersion;

  return (
    <>
      <InvoiceStatusBadge invoice={data} />
      {issued ? (
        <Button asChild variant="outline" size="sm">
          <a href={invoicePdfUrl(data.id)} target="_blank" rel="noreferrer">
            Unduh PDF
          </a>
        </Button>
      ) : null}
      {canEdit && draftVersion ? (
        <>
          <FormDialog
            trigger={<ActionButton variant="default">Terbitkan</ActionButton>}
            title="Terbitkan invoice?"
            description="Versi yang terbit tidak bisa diubah, hanya direvisi."
            submitLabel="Terbitkan"
            successMessage="Invoice diterbitkan"
            invalidate={invalidate}
            onSubmit={() => issueInvoice(data.id)}
          />
          <FormDialog
            trigger={<ActionButton>Ubah draf</ActionButton>}
            title="Ubah draf"
            fields={DRAFT_FIELDS}
            initial={draftInitial(draftVersion)}
            submitLabel="Simpan draf"
            invalidate={invalidate}
            onSubmit={(values) => updateDraft(data.id, draftBody(values))}
          />
        </>
      ) : null}
      {canEdit && issued && !draftVersion ? (
        <FormDialog
          trigger={<ActionButton>Revisi</ActionButton>}
          title="Revisi invoice"
          fields={[
            ...DRAFT_FIELDS,
            { name: 'reason', label: 'Alasan revisi', kind: 'textarea', required: true, max: 300 },
          ]}
          initial={draftInitial(issued)}
          submitLabel="Simpan revisi"
          invalidate={invalidate}
          onSubmit={(values) =>
            reviseInvoice(data.id, { ...draftBody(values), reason: values.text('reason') })
          }
        />
      ) : null}
      {canVoid && issued ? (
        <FormDialog
          trigger={<ActionButton>Void</ActionButton>}
          title="Void invoice"
          fields={[{ name: 'reason', label: 'Alasan', kind: 'textarea', required: true, max: 300 }]}
          submitLabel="Void invoice"
          destructive
          invalidate={invalidate}
          onSubmit={(values) => voidInvoice(data.id, values.text('reason'))}
        />
      ) : null}
    </>
  );
}

function Version({ title, version }: { title: string; version: InvoiceVersion }) {
  return (
    <Section title={`${title} (v${String(version.versionNo)})`}>
      <ListTable
        label={title}
        rows={version.items}
        rowKey={(row) => row.id}
        columns={[
          { header: 'Uraian', cell: (row) => row.description },
          { header: 'Jumlah', cell: (row) => row.qty.toLocaleString('id-ID'), align: 'right' },
          { header: 'Harga', cell: (row) => formatRupiah(row.unitPrice), align: 'right' },
          { header: 'Total', cell: (row) => formatRupiah(row.lineTotal), align: 'right' },
        ]}
      />
      <Details
        items={[
          ['Subtotal', formatRupiah(version.subtotal)],
          ['Diskon', formatRupiah(version.discount)],
          ['Total', formatRupiah(version.total)],
          ['Jatuh tempo', formatDate(version.dueDate)],
        ]}
      />
    </Section>
  );
}

function Summary({ id }: { id: string }) {
  const summary = useQuery(paymentSummaryQuery(id));
  return (
    <Section title="Status pembayaran">
      <QueryState query={summary}>
        {(data) => (
          <Details
            items={[
              ['Status', data.paymentStatus],
              ['DP tervalidasi', formatRupiah(data.downPaymentValidated)],
              ['Pembayaran lain', formatRupiah(data.otherPaymentsValidated)],
              ['Refund', formatRupiah(data.refundsValidated)],
              ['Diterima bersih', formatRupiah(data.netPaid)],
              ['Sisa', formatRupiah(data.remaining)],
              ['Kelebihan', formatRupiah(data.overpayment)],
            ]}
          />
        )}
      </QueryState>
    </Section>
  );
}

/** `related`: daftar pembayaran, dipasang oleh halaman. */
export function InvoiceDetail({ id, related }: { id: string; related?: ReactNode }) {
  const invoice = useQuery(invoiceQuery(id));
  const canSeeBooking = useCan('booking', 'V');

  return (
    <RequirePermission module="invoice">
      <QueryState query={invoice}>
        {(data) => (
          <>
            <PageHeader
              title={data.code}
              description={
                <>
                  {data.clientName} ·{' '}
                  {canSeeBooking ? (
                    <TextLink href={`/bookings/${data.bookingId}`}>{data.bookingCode}</TextLink>
                  ) : (
                    data.bookingCode
                  )}
                </>
              }
              actions={<Actions data={data} />}
            />
            <AttributionBar
              createdBy={data.createdBy}
              createdAt={data.createdAt}
              updatedBy={data.updatedBy}
              updatedAt={data.updatedAt}
            />
            {data.draftVersion ? <Version title="Draf" version={data.draftVersion} /> : null}
            {data.activeVersion.status === 'Void' ? (
              <Version title="Versi void" version={data.activeVersion} />
            ) : null}
            {data.activeVersion.status !== 'Issued' ? null : (
              <>
                <Version title="Versi terbit" version={data.activeVersion} />
                <Summary id={data.id} />
                {related}
              </>
            )}
            <ActivityHistorySection objectType="invoice" objectId={data.id} />
          </>
        )}
      </QueryState>
    </RequirePermission>
  );
}
