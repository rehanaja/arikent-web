import { createDataColumns } from '@/components/common/data-table';
import type { ListColumn } from '@/components/common/list-table';
import { TextLink } from '@/components/common/text-link';
import { formatDate } from '@/lib/format';

import type { Inquiry } from './api';
import { InquiryStatusBadge } from './inquiry-status';

const column = createDataColumns<Inquiry>();

export const inquiryColumns = column.columns([
  column.accessor('code', {
    header: 'Kode',
    cell: (info) => (
      <TextLink href={`/inquiries/${info.row.original.id}`}>{info.getValue()}</TextLink>
    ),
  }),
  column.display({ id: 'client', header: 'Klien', cell: (info) => info.row.original.client.name }),
  column.accessor('requestedDate', {
    header: 'Tanggal acara',
    cell: (info) => formatDate(info.getValue()),
  }),
  column.accessor('status', {
    header: 'Status',
    cell: (info) => <InquiryStatusBadge status={info.getValue()} />,
  }),
]);

export const clientInquiryColumns: ListColumn<Inquiry>[] = [
  { header: 'Kode', cell: (row) => <TextLink href={`/inquiries/${row.id}`}>{row.code}</TextLink> },
  { header: 'Tanggal acara', cell: (row) => formatDate(row.requestedDate) },
  { header: 'Status', cell: (row) => <InquiryStatusBadge status={row.status} /> },
];
