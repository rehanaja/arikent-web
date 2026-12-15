'use client';

import { useQuery } from '@tanstack/react-query';

import { Details } from '@/components/common/details';
import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { ListTable } from '@/components/common/list-table';
import { PageHeader } from '@/components/common/page-header';
import { QueryState } from '@/components/common/query-state';
import { RequirePermission } from '@/components/common/require-permission';
import { Section } from '@/components/common/section';
import { StatusBadge } from '@/components/common/status-badge';
import { useCan } from '@/lib/auth';
import { formatDateTime, formatRupiah } from '@/lib/format';

import {
  addPackageVersion,
  archivePackage,
  type PackageDetail as Detail,
  packageKeys,
  packageQuery,
  updatePackage,
} from './api';
import { compositionItems, formatComposition } from './composition';
import { useVersionFields, versionBody } from './package-fields';

const invalidate = [packageKeys.all];

function Actions({ data }: { data: Detail }) {
  const canEdit = useCan('packages', 'E');
  const canArchive = useCan('packages', 'D');
  const versionFields = useVersionFields();
  const isOwner = useCan('settings', 'E');
  const current = data.currentVersion;

  if (data.archivedAt) return <StatusBadge tone="neutral" label="Diarsipkan" />;
  return (
    <>
      {canEdit ? (
        <FormDialog
          trigger={<ActionButton>Ubah</ActionButton>}
          title="Ubah paket"
          fields={[
            { name: 'name', label: 'Nama', kind: 'text', required: true, max: 120 },
            ...(isOwner
              ? ([
                  { name: 'isPublic', label: 'Tampilkan sebagai paket publik', kind: 'checkbox' },
                ] as const)
              : []),
          ]}
          initial={{ name: data.name, isPublic: data.isPublic }}
          submitLabel="Simpan"
          invalidate={invalidate}
          onSubmit={(values) =>
            updatePackage(data.id, {
              name: values.text('name'),
              ...(isOwner ? { isPublic: values.flag('isPublic') } : {}),
            })
          }
        />
      ) : null}
      {canEdit && versionFields ? (
        <FormDialog
          trigger={<ActionButton>Versi baru</ActionButton>}
          title="Buat versi baru"
          description="Inquiry dan booking lama tetap memakai versinya sendiri."
          fields={versionFields}
          initial={{
            publicPrice: current?.publicPrice ?? '',
            composition: current ? formatComposition(current.composition) : '',
            dpPolicyId: current?.dpPolicy?.id ?? '',
            settlementPolicyId: current?.settlementPolicy?.id ?? '',
          }}
          submitLabel="Simpan versi"
          invalidate={invalidate}
          onSubmit={(values) =>
            addPackageVersion(data.id, versionBody(values, current?.composition))
          }
        />
      ) : null}
      {canArchive ? (
        <FormDialog
          trigger={<ActionButton>Arsipkan</ActionButton>}
          title="Arsipkan paket?"
          submitLabel="Arsipkan"
          destructive
          successMessage="Paket diarsipkan"
          invalidate={invalidate}
          onSubmit={() => archivePackage(data.id)}
        />
      ) : null}
    </>
  );
}

export function PackageDetail({ id }: { id: string }) {
  const detail = useQuery(packageQuery(id));

  return (
    <RequirePermission module="packages">
      <QueryState query={detail}>
        {(data) => (
          <>
            <PageHeader
              title={data.name}
              description={data.code}
              actions={<Actions data={data} />}
            />
            {data.currentVersion ? (
              <Section title={`Versi berlaku (v${String(data.currentVersion.versionNo)})`}>
                <Details
                  items={[
                    ['Harga jual', formatRupiah(data.currentVersion.publicPrice)],
                    ['Kebijakan DP', data.currentVersion.dpPolicy?.name],
                    ['Kebijakan pelunasan', data.currentVersion.settlementPolicy?.name],
                    ...compositionItems(data.currentVersion.composition),
                  ]}
                />
              </Section>
            ) : null}
            {data.versions.length > 0 ? (
              <Section title="Riwayat versi">
                <ListTable
                  label="Riwayat versi"
                  rows={data.versions}
                  rowKey={(row) => row.id}
                  columns={[
                    { header: 'Versi', cell: (row) => `v${String(row.versionNo)}` },
                    { header: 'Berlaku sejak', cell: (row) => formatDateTime(row.effectiveFrom) },
                    {
                      header: 'Harga',
                      cell: (row) => formatRupiah(row.publicPrice),
                      align: 'right',
                    },
                  ]}
                />
              </Section>
            ) : null}
          </>
        )}
      </QueryState>
    </RequirePermission>
  );
}
