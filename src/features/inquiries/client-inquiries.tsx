'use client';

import { useQuery } from '@tanstack/react-query';

import { ListTable } from '@/components/common/list-table';
import { QueryState } from '@/components/common/query-state';
import { Section } from '@/components/common/section';
import { useCan } from '@/lib/auth';

import { inquiryListQuery } from './api';
import { clientInquiryColumns } from './inquiry-columns';

function List({ clientId }: { clientId: string }) {
  const inquiries = useQuery(inquiryListQuery({ clientId, limit: 100 }));
  return (
    <Section title="Inquiry klien ini">
      <QueryState query={inquiries}>
        {(page) => (
          <ListTable
            label="Inquiry klien"
            rows={page.items}
            columns={clientInquiryColumns}
            rowKey={(row) => row.id}
          />
        )}
      </QueryState>
    </Section>
  );
}

export function ClientInquiries({ clientId }: { clientId: string }) {
  return useCan('inquiry', 'V') ? <List clientId={clientId} /> : null;
}
