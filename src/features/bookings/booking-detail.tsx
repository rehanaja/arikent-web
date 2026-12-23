'use client';

import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import {
  activityHistoryKeys,
  ActivityHistorySection,
} from '@/components/common/activity-history-section';
import { AttributionBar } from '@/components/common/attribution-bar';
import { Details } from '@/components/common/details';
import { zonedLocal } from '@/components/common/form/fields';
import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { NavigateMapsButton } from '@/components/common/navigate-maps-button';
import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { ReassignDialog } from '@/components/common/reassign-dialog';
import { RequirePermission } from '@/components/common/require-permission';
import { Section } from '@/components/common/section';
import { TextLink } from '@/components/common/text-link';
import { useCan, useCapability } from '@/lib/auth';
import { formatDateTime, formatRupiah } from '@/lib/format';

import {
  type Booking,
  type BookingEvent,
  bookingKeys,
  bookingQuery,
  cancelBooking,
  rescheduleEvent,
} from './api';
import { BookingStatusBadge, SCHEDULE_FIELDS } from './booking-parts';

const invalidate = [bookingKeys.all, activityHistoryKeys.all];

function EventItem({
  bookingId,
  event,
  canReschedule,
  canViewPrice,
}: {
  bookingId: string;
  event: BookingEvent;
  canReschedule: boolean;
  canViewPrice: boolean;
}) {
  const canSeeEvent = useCan('event_operations', 'V');
  return (
    <li className="flex flex-wrap items-start justify-between gap-2 py-3 text-sm">
      <div className="min-w-0">
        <p className="font-medium break-words">{event.title}</p>
        <p className="text-muted-foreground">
          {formatDateTime(event.startsAt)} – {formatDateTime(event.endsAt)} WIB ·{' '}
          {event.location ?? 'lokasi belum diisi'}
        </p>
        <p className="text-muted-foreground">
          {event.status}
          {canViewPrice && event.price !== null ? ` · ${formatRupiah(event.price)}` : ''}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          {canSeeEvent ? <TextLink href={`/events/${event.id}`}>Buka acara</TextLink> : null}
          <NavigateMapsButton
            locationMapUrl={event.locationMapUrl}
            location={event.location}
            size="xs"
          />
        </div>
      </div>
      {canReschedule ? (
        <FormDialog
          trigger={
            <ActionButton aria-label={`Jadwal ulang ${event.title}`}>Jadwal ulang</ActionButton>
          }
          title="Jadwal ulang acara"
          fields={[
            ...SCHEDULE_FIELDS,
            { name: 'reason', label: 'Alasan', kind: 'textarea', required: true, max: 300 },
          ]}
          initial={{
            startsAt: zonedLocal(event.startsAt, event.timezone),
            endsAt: zonedLocal(event.endsAt, event.timezone),
            timezone: event.timezone,
            location: event.location ?? '',
            locationMapUrl: event.locationMapUrl ?? '',
          }}
          submitLabel="Simpan jadwal"
          invalidate={invalidate}
          onSubmit={(values) => {
            const timezone = values.text('timezone') as 'Asia/Jakarta';
            return rescheduleEvent(bookingId, event.id, {
              startsAt: values.dateTime('startsAt', timezone) ?? '',
              endsAt: values.dateTime('endsAt', timezone) ?? '',
              timezone,
              location: values.optional('location'),
              locationMapUrl: values.optional('locationMapUrl'),
              reason: values.text('reason'),
            });
          }}
        />
      ) : null}
    </li>
  );
}

/** `related`: bagian dari fitur lain (invoice, WhatsApp), dipasang oleh halaman. */
export function BookingDetail({
  id,
  related,
}: {
  id: string;
  related?: (booking: Booking) => ReactNode;
}) {
  const booking = useQuery(bookingQuery(id));
  const canEdit = useCan('booking', 'E');
  const canCancel = useCan('booking', 'D');
  const canViewPrice = useCapability('booking:view_price');
  const canSeeClients = useCan('crm_clients', 'V');
  const canSeeInquiries = useCan('inquiry', 'V');

  return (
    <RequirePermission module="booking">
      <QueryState query={booking}>
        {(data) => (
          <>
            <PageHeader
              title={data.code}
              description={data.client.name}
              actions={
                <>
                  <BookingStatusBadge status={data.status} />
                  {canCancel && data.status === 'Confirmed' ? (
                    <FormDialog
                      trigger={<ActionButton>Batalkan booking</ActionButton>}
                      title="Batalkan booking"
                      fields={[
                        {
                          name: 'reason',
                          label: 'Alasan',
                          kind: 'textarea',
                          required: true,
                          max: 500,
                        },
                        {
                          name: 'impact',
                          label: 'Dampak (uang, jadwal, pihak terkait)',
                          kind: 'textarea',
                          required: true,
                          max: 1000,
                        },
                      ]}
                      submitLabel="Batalkan booking"
                      destructive
                      invalidate={invalidate}
                      onSubmit={(values) =>
                        cancelBooking(id, {
                          reason: values.text('reason'),
                          impact: values.text('impact'),
                        })
                      }
                    />
                  ) : null}
                </>
              }
            />
            <AttributionBar
              createdBy={data.createdBy ?? data.convertedBy}
              createdAt={data.convertedAt}
              handledBy={data.handledBy}
              showPic
              updatedBy={data.updatedBy}
              updatedAt={data.updatedAt}
              reassignSlot={
                canEdit && data.status === 'Confirmed' ? (
                  <ReassignDialog
                    kind="booking"
                    recordId={data.id}
                    recordCode={data.code}
                    currentHandlerId={data.handledBy?.id}
                    currentHandlerName={data.handledBy?.fullName}
                    invalidateKeys={[bookingKeys.all]}
                  />
                ) : null
              }
            />
            <Section title="Rincian">
              <Details
                items={[
                  [
                    'Klien',
                    canSeeClients ? (
                      <TextLink key="client" href={`/clients/${data.client.id}`}>
                        {data.client.name}
                      </TextLink>
                    ) : (
                      data.client.name
                    ),
                  ],
                  [
                    'Inquiry',
                    canSeeInquiries ? (
                      <TextLink key="inquiry" href={`/inquiries/${data.inquiry.id}`}>
                        {data.inquiry.code}
                      </TextLink>
                    ) : (
                      data.inquiry.code
                    ),
                  ],
                  ...(data.quotationCode
                    ? ([['Quotation', data.quotationCode]] as [string, string][])
                    : []),
                  ...(canViewPrice
                    ? ([['Total', formatRupiah(data.totalPrice)]] as [string, string][])
                    : []),
                  ['Dikonversi', formatDateTime(data.convertedAt)],
                  ['Oleh', data.convertedBy.fullName],
                  ['Alasan batal', data.cancelReason],
                  ['Dampak batal', data.cancelImpact],
                ]}
              />
            </Section>
            <Section title="Acara">
              <ul className="flex flex-col divide-y">
                {data.events.map((event) => (
                  <EventItem
                    key={event.id}
                    bookingId={data.id}
                    event={event}
                    canReschedule={canEdit && data.status === 'Confirmed'}
                    canViewPrice={canViewPrice}
                  />
                ))}
              </ul>
            </Section>
            {related?.(data)}
            <ActivityHistorySection objectType="booking" objectId={data.id} />
          </>
        )}
      </QueryState>
    </RequirePermission>
  );
}
