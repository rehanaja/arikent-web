'use client';

import { useQuery } from '@tanstack/react-query';

import { ActionButton, FormDialog } from '@/components/common/form/form-dialog';
import { QueryState } from '@/components/common/query-state';
import { Section } from '@/components/common/section';
import { useCan } from '@/lib/auth';

import { readinessKeys, readinessTemplateQuery, saveReadinessTemplate } from './api';

function Template() {
  const canEdit = useCan('settings', 'E');
  const template = useQuery(readinessTemplateQuery);
  return (
    <Section title="Checklist kesiapan" description="Dipakai untuk acara baru.">
      <QueryState query={template}>
        {({ items }) => (
          <>
            <ol className="list-decimal pl-5 text-sm">
              {items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
            {canEdit ? (
              <div>
                <FormDialog
                  trigger={<ActionButton>Ubah checklist</ActionButton>}
                  title="Ubah checklist kesiapan"
                  fields={[
                    {
                      name: 'items',
                      label: 'Butir',
                      kind: 'textarea',
                      required: true,
                      description: 'Satu butir per baris.',
                    },
                  ]}
                  initial={{ items: items.join('\n') }}
                  submitLabel="Simpan"
                  invalidate={[readinessKeys.all]}
                  onSubmit={(values) =>
                    saveReadinessTemplate(
                      values
                        .text('items')
                        .split('\n')
                        .map((line) => line.trim())
                        .filter(Boolean),
                    )
                  }
                />
              </div>
            ) : null}
          </>
        )}
      </QueryState>
    </Section>
  );
}

export function ReadinessSection() {
  return useCan('settings', 'V') ? <Template /> : null;
}
