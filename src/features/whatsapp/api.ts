import { queryOptions } from '@tanstack/react-query';

import { api, type ApiSchema, unwrap } from '@/lib/api';
import { createQueryKeys } from '@/lib/query';

export type Template = ApiSchema<'TemplateDto'>;
export type TemplateKind = Template['kind'];
export const templateKeys = createQueryKeys('whatsapp-templates');

export const KIND_LABELS: Record<TemplateKind, string> = {
  client_invoicing: 'Tagihan ke klien',
  team_brief: 'Brief tim',
};

/** Template aktif untuk dipilih saat menyalin pesan. */
export const activeTemplatesQuery = queryOptions({
  queryKey: templateKeys.list({ scope: 'active' }),
  queryFn: ({ signal }) => unwrap(api.GET('/api/v1/whatsapp-templates', { signal })),
});
/** Semua template, untuk Settings. */
export const allTemplatesQuery = queryOptions({
  queryKey: templateKeys.list({ scope: 'all' }),
  queryFn: ({ signal }) => unwrap(api.GET('/api/v1/settings/whatsapp-templates', { signal })),
});

export const createTemplate = (body: ApiSchema<'TemplateInputDto'>) =>
  unwrap(api.POST('/api/v1/settings/whatsapp-templates', { body }));
export const updateTemplate = (id: string, body: ApiSchema<'UpdateTemplateDto'>) =>
  unwrap(api.PATCH('/api/v1/settings/whatsapp-templates/{id}', { params: { path: { id } }, body }));
export const clientInvoicingMessage = (bookingId: string, templateId?: string) =>
  unwrap(
    api.POST('/api/v1/bookings/{bookingId}/whatsapp/client-invoicing', {
      params: { path: { bookingId } },
      body: templateId ? { templateId } : {},
    }),
  );
export const teamBriefMessage = (eventId: string, templateId?: string) =>
  unwrap(
    api.POST('/api/v1/events/{eventId}/whatsapp/team-brief', {
      params: { path: { eventId } },
      body: templateId ? { templateId } : {},
    }),
  );
