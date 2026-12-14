'use client';

import { useQuery } from '@tanstack/react-query';

import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { QueryState } from '@/components/common/query-state';
import { Section } from '@/components/common/section';
import { createUsage, usageListQuery, UsageTable, vendorLookup } from '@/features/vendors';
import { TeamBriefMessage } from '@/features/whatsapp';
import { useCan } from '@/lib/auth';

import type { EventDetail as Detail } from './api';
import { EventDetail } from './event-detail';

function Vendors({ event }: { event: Detail }) {
  const canCreate = useCan('vendor_usage', 'C');
  const list = useQuery(usageListQuery({ bookingId: event.bookingId, limit: 100 }));
  return (
    <Section
      title="Vendor"
      actions={
        canCreate && event.status !== 'Cancelled' ? (
          <FormDialog
            trigger={<ActionButton>Ajukan vendor</ActionButton>}
            title="Ajukan pemakaian vendor"
            fields={[
              {
                name: 'vendorId',
                label: 'Vendor',
                kind: 'lookup',
                required: true,
                source: vendorLookup,
              },
              { name: 'description', label: 'Layanan', kind: 'text', required: true, max: 300 },
              { name: 'technicalNeeds', label: 'Kebutuhan teknis', kind: 'textarea', max: 1000 },
            ]}
            description="Waktu mengikuti jadwal acara."
            submitLabel="Ajukan"
            invalidate={[['vendor-usages']]}
            onSubmit={(values) => {
              const technicalNeeds = values.maybe('technicalNeeds');
              return createUsage(event.bookingId, event.eventId, {
                vendorId: values.text('vendorId'),
                description: values.text('description'),
                ...(technicalNeeds ? { technicalNeeds } : {}),
              });
            }}
          />
        ) : null
      }
    >
      <QueryState query={list}>
        {(page) => (
          <UsageTable rows={page.items.filter((item) => item.bookingEventId === event.eventId)} />
        )}
      </QueryState>
    </Section>
  );
}

function Related({ event }: { event: Detail }) {
  const canSeeVendors = useCan('vendor_usage', 'V');
  return (
    <>
      {canSeeVendors ? <Vendors event={event} /> : null}
      <TeamBriefMessage eventId={event.eventId} />
    </>
  );
}

export function EventView({ id }: { id: string }) {
  return <EventDetail id={id} related={(event) => <Related event={event} />} />;
}
