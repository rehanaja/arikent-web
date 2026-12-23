import { queryOptions } from '@tanstack/react-query';

import { api, type ApiSchema, PAGINATION, unwrap } from '@/lib/api';
import { createQueryKeys } from '@/lib/query';

export type Booking = ApiSchema<'BookingDto'>;
export type BookingEvent = ApiSchema<'BookingEventDto'>;
export type BookingStatus = Booking['status'];
export const BOOKING_STATUSES: BookingStatus[] = ['Confirmed', 'Completed', 'Cancelled'];
export const bookingKeys = createQueryKeys('bookings');

export interface BookingFilter {
  page: number;
  limit: number;
  search?: string;
  status?: BookingStatus;
}

export const bookingListQuery = (params: BookingFilter) =>
  queryOptions({
    queryKey: bookingKeys.list({ ...params }),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/bookings', { params: { query: params }, signal })),
  });

export const bookingQuery = (id: string) =>
  queryOptions({
    queryKey: bookingKeys.detail(id),
    queryFn: ({ signal }) =>
      unwrap(api.GET('/api/v1/bookings/{id}', { params: { path: { id } }, signal })),
  });

/** Versi paket yang berlaku, untuk dipilih saat konversi. */
export const convertPackagesQuery = queryOptions({
  queryKey: ['packages', 'list', 'options'],
  queryFn: async ({ signal }) => {
    const page = await unwrap(
      api.GET('/api/v1/packages', { params: { query: { limit: PAGINATION.maxLimit } }, signal }),
    );
    return page.items.flatMap((item) =>
      item.currentVersion ? [{ value: item.currentVersion.id, label: item.name }] : [],
    );
  },
});

export const convertInquiry = (inquiryId: string, body: ApiSchema<'ConvertInquiryDto'>) =>
  unwrap(
    api.POST('/api/v1/inquiries/{inquiryId}/convert', { params: { path: { inquiryId } }, body }),
  );
export const cancelBooking = (id: string, body: ApiSchema<'CancelBookingDto'>) =>
  unwrap(api.POST('/api/v1/bookings/{id}/cancel', { params: { path: { id } }, body }));
export const reassignBooking = (id: string, body: ApiSchema<'ReassignBookingPicDto'>) =>
  unwrap(api.POST('/api/v1/bookings/{id}/reassign', { params: { path: { id } }, body }));
export const rescheduleEvent = (
  id: string,
  eventId: string,
  body: ApiSchema<'RescheduleEventDto'>,
) =>
  unwrap(
    api.POST('/api/v1/bookings/{id}/events/{eventId}/reschedule', {
      params: { path: { id, eventId } },
      body,
    }),
  );
