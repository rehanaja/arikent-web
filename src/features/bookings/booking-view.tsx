'use client';

import { BookingInvoices } from '@/features/invoices';
import { InvoicingMessage } from '@/features/whatsapp';

import { BookingDetail } from './booking-detail';

/** Detail booking beserta invoice dan pesan tagihan. */
export function BookingView({ id }: { id: string }) {
  return (
    <BookingDetail
      id={id}
      related={(booking) => (
        <>
          <BookingInvoices bookingId={id} cancelled={booking.status === 'Cancelled'} />
          <InvoicingMessage bookingId={id} />
        </>
      )}
    />
  );
}
