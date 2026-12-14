'use client';

import { ConvertInquiry } from '@/features/bookings';
import { InquiryDownPayments } from '@/features/down-payments';

import { InquiryDetail } from './inquiry-detail';

/** Detail inquiry beserta bagian DP dan konversi booking. */
export function InquiryView({ id }: { id: string }) {
  return (
    <InquiryDetail
      id={id}
      whenLoaded={(inquiry) => (
        <>
          <ConvertInquiry inquiryId={id} status={inquiry.status} />
          <InquiryDownPayments
            inquiryId={id}
            awaitingPayment={inquiry.status === 'Menunggu DP' && !inquiry.archivedAt}
          />
        </>
      )}
    />
  );
}
