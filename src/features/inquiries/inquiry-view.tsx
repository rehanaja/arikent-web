'use client';

import { ConvertInquiry } from '@/features/bookings';
import { InquiryDownPayments } from '@/features/down-payments';
import { InquiryQuotations } from '@/features/quotations';

import { InquiryDetail } from './inquiry-detail';

/** Detail inquiry beserta quotation, DP, dan konversi booking. */
export function InquiryView({ id }: { id: string }) {
  return (
    <InquiryDetail
      id={id}
      whenLoaded={(inquiry) => (
        <>
          <InquiryQuotations
            inquiryId={id}
            inquiryStatus={inquiry.status}
            archived={Boolean(inquiry.archivedAt)}
            defaultPackageVersionId={inquiry.package?.versionId}
          />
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
