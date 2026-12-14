'use client';

import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { Details } from '@/components/common/details';
import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { RequirePermission } from '@/components/common/require-permission';
import { Section } from '@/components/common/section';
import { StatusBadge } from '@/components/common/status-badge';
import { TextLink } from '@/components/common/text-link';
import { Can } from '@/lib/auth';
import { formatDateTime } from '@/lib/format';

import { archiveClient, clientKeys, clientQuery, updateClient } from './api';
import { CLIENT_FIELDS, clientBody } from './client-fields';

/** `related`: daftar milik fitur lain (mis. inquiry klien), dipasang oleh halaman. */
export function ClientDetail({ id, related }: { id: string; related?: ReactNode }) {
  const client = useQuery(clientQuery(id));
  const invalidate = [clientKeys.all];

  return (
    <RequirePermission module="crm_clients">
      <QueryState query={client}>
        {(data) => (
          <>
            <PageHeader
              title={data.name}
              description={data.code}
              actions={
                data.archivedAt ? (
                  <StatusBadge tone="neutral" label="Diarsipkan" />
                ) : (
                  <>
                    <Can module="crm_clients" action="E">
                      <FormDialog
                        trigger={<ActionButton>Ubah</ActionButton>}
                        title="Ubah klien"
                        fields={CLIENT_FIELDS}
                        initial={{
                          name: data.name,
                          waNumber: data.waNumber,
                          email: data.email ?? '',
                          address: data.address ?? '',
                          notes: data.notes ?? '',
                        }}
                        submitLabel="Simpan"
                        invalidate={invalidate}
                        onSubmit={(values) => updateClient(id, clientBody(values))}
                      />
                    </Can>
                    <Can module="crm_clients" action="D">
                      <FormDialog
                        trigger={<ActionButton>Arsipkan</ActionButton>}
                        title="Arsipkan klien?"
                        description="Klien tidak lagi tampil di daftar aktif. Riwayatnya tetap ada."
                        submitLabel="Arsipkan"
                        destructive
                        successMessage="Klien diarsipkan"
                        invalidate={invalidate}
                        onSubmit={() => archiveClient(id)}
                      />
                    </Can>
                  </>
                )
              }
            />
            {data.possibleDuplicates.length > 0 ? (
              <Section title="Mungkin duplikat" description="Periksa sebelum melanjutkan.">
                <ul className="flex flex-col gap-1 text-sm">
                  {data.possibleDuplicates.map((item) => (
                    <li key={item.id}>
                      <TextLink href={`/clients/${item.id}`}>
                        {item.name} ({item.code})
                      </TextLink>{' '}
                      — {item.sameWaNumber ? 'nomor WhatsApp sama' : 'nama mirip'}
                    </li>
                  ))}
                </ul>
              </Section>
            ) : null}
            <Section title="Kontak">
              <Details
                items={[
                  ['WhatsApp', data.waNumber],
                  ['Email', data.email],
                  ['Alamat', data.address],
                  ['Catatan', data.notes],
                  ['Ditambahkan', formatDateTime(data.createdAt)],
                ]}
              />
            </Section>
            {related}
          </>
        )}
      </QueryState>
    </RequirePermission>
  );
}
