'use client';

import { useQuery } from '@tanstack/react-query';

import type { FieldSpec } from '@/components/common/form/fields';
import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { ListTable } from '@/components/common/list-table';
import { QueryState } from '@/components/common/query-state';
import { Section } from '@/components/common/section';
import { StatusBadge } from '@/components/common/status-badge';
import { useCan } from '@/lib/auth';

import {
  allTemplatesQuery,
  createTemplate,
  KIND_LABELS,
  type TemplateKind,
  templateKeys,
  updateTemplate,
} from './api';

const CONTENT_FIELDS: FieldSpec[] = [
  { name: 'name', label: 'Nama', kind: 'text', required: true, max: 120 },
  {
    name: 'body',
    label: 'Isi pesan',
    kind: 'textarea',
    required: true,
    max: 4000,
    description: 'Placeholder berbentuk {{nama}}.',
  },
];

function Templates() {
  const canEdit = useCan('settings', 'E');
  const list = useQuery(allTemplatesQuery);

  return (
    <Section
      title="Template WhatsApp"
      actions={
        canEdit ? (
          <FormDialog
            trigger={<ActionButton>Tambah template</ActionButton>}
            title="Tambah template"
            fields={[
              {
                name: 'kind',
                label: 'Jenis',
                kind: 'select',
                required: true,
                options: Object.entries(KIND_LABELS).map(([value, label]) => ({ value, label })),
              },
              ...CONTENT_FIELDS,
            ]}
            submitLabel="Simpan"
            invalidate={[templateKeys.all]}
            onSubmit={(values) =>
              createTemplate({
                kind: values.text('kind') as TemplateKind,
                name: values.text('name'),
                body: values.text('body'),
              })
            }
          />
        ) : null
      }
    >
      <QueryState query={list}>
        {({ templates, placeholders }) => (
          <>
            <ul className="text-sm break-words text-muted-foreground">
              {Object.entries(placeholders).map(([kind, names]) => (
                <li key={kind}>
                  {KIND_LABELS[kind as TemplateKind]}:{' '}
                  {(names as string[]).map((name) => `{{${name}}}`).join(' ')}
                </li>
              ))}
            </ul>
            <ListTable
              label="Template WhatsApp"
              rows={templates}
              rowKey={(row) => row.id}
              columns={[
                { header: 'Nama', cell: (row) => row.name },
                { header: 'Jenis', cell: (row) => KIND_LABELS[row.kind] },
                {
                  header: 'Status',
                  cell: (row) => (
                    <StatusBadge
                      tone={row.isActive ? 'success' : 'neutral'}
                      label={row.isActive ? 'Aktif' : 'Nonaktif'}
                    />
                  ),
                },
                {
                  header: 'Aksi',
                  cell: (row) =>
                    canEdit ? (
                      <FormDialog
                        trigger={<ActionButton aria-label={`Ubah ${row.name}`}>Ubah</ActionButton>}
                        title="Ubah template"
                        fields={[
                          ...CONTENT_FIELDS,
                          { name: 'isActive', label: 'Aktif', kind: 'checkbox' },
                        ]}
                        initial={{ name: row.name, body: row.body, isActive: row.isActive }}
                        submitLabel="Simpan"
                        invalidate={[templateKeys.all]}
                        onSubmit={(values) =>
                          updateTemplate(row.id, {
                            name: values.text('name'),
                            body: values.text('body'),
                            isActive: values.flag('isActive'),
                          })
                        }
                      />
                    ) : null,
                },
              ]}
            />
          </>
        )}
      </QueryState>
    </Section>
  );
}

export function TemplateSection() {
  return useCan('settings', 'V') ? <Templates /> : null;
}
