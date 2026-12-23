import type { FieldSpec, FormValues } from '@/components/common/form/fields';
import { api, type ApiSchema, PAGINATION, unwrap } from '@/lib/api';
import type { ModuleKey } from '@/lib/auth/permissions';

export type ResourceType = 'talent' | 'crew' | 'asset' | 'operator';
export type AssetCondition = ApiSchema<'AssetDto'>['condition'];

/** Bentuk gabungan keempat jenis resource; kolom di luar jenisnya tidak ada. */
export interface Resource {
  id: string;
  name: string;
  isActive: boolean;
  category?: string | null;
  roleLabel?: string | null;
  phone?: string | null;
  code?: string;
  condition?: AssetCondition;
  notes?: string | null;
}

export interface ResourceFilter {
  page?: number;
  limit?: number;
  search?: string;
  active?: 'true' | 'false';
}

export interface ResourceConfig {
  type: ResourceType;
  label: string;
  module: ModuleKey;
  createFields: FieldSpec[];
  editFields: FieldSpec[];
  list: (
    query: ResourceFilter,
    signal: AbortSignal,
  ) => Promise<{
    items: Resource[];
    meta: ApiSchema<'PaginationMetaDto'>;
  }>;
  create: (values: FormValues) => Promise<unknown>;
  update: (id: string, values: FormValues) => Promise<unknown>;
  setActive: (id: string, active: boolean) => Promise<unknown>;
}

const name: FieldSpec = { name: 'name', label: 'Nama', kind: 'text', required: true, max: 120 };
const category: FieldSpec = { name: 'category', label: 'Kategori', kind: 'text', max: 80 };
const roleLabel: FieldSpec = { name: 'roleLabel', label: 'Peran', kind: 'text', max: 80 };
const phone: FieldSpec = { name: 'phone', label: 'Nomor kontak / WA', kind: 'tel', max: 32 };
const notes: FieldSpec = {
  name: 'notes',
  label: 'Komposisi & catatan teknis',
  kind: 'textarea',
  max: 1000,
};
const condition: FieldSpec = {
  name: 'condition',
  label: 'Kondisi',
  kind: 'select',
  required: true,
  options: [
    { value: 'Good', label: 'Good' },
    { value: 'Needs Maintenance', label: 'Needs Maintenance' },
    { value: 'Damaged', label: 'Damaged' },
  ],
};

const operatorUsers: FieldSpec = {
  name: 'userId',
  label: 'Akun operator',
  kind: 'lookup',
  required: true,
  source: {
    key: ['users', 'list', 'operators'],
    load: async (search, signal) => {
      const page = await unwrap(
        api.GET('/api/v1/users', { params: { query: { limit: PAGINATION.maxLimit } }, signal }),
      );
      const term = search.toLowerCase();
      return page.items
        .filter((user) => user.role === 'operator' && user.isActive)
        .filter((user) => user.fullName.toLowerCase().includes(term))
        .map((user) => ({ value: user.id, label: `${user.fullName} (${user.username})` }));
    },
  },
};

const id = (value: string) => ({ params: { path: { id: value } } });

export const RESOURCES: Record<ResourceType, ResourceConfig> = {
  talent: {
    type: 'talent',
    label: 'Talent',
    module: 'talent_crew',
    createFields: [name, category, phone],
    editFields: [name, category, phone],
    list: (query, signal) => unwrap(api.GET('/api/v1/talents', { params: { query }, signal })),
    create: (values) =>
      unwrap(
        api.POST('/api/v1/talents', {
          body: {
            name: values.text('name'),
            category: values.optional('category'),
            phone: values.optional('phone'),
          },
        }),
      ),
    update: (value, values) =>
      unwrap(
        api.PATCH('/api/v1/talents/{id}', {
          ...id(value),
          body: {
            name: values.text('name'),
            category: values.optional('category'),
            phone: values.optional('phone'),
          },
        }),
      ),
    setActive: (value, active) =>
      unwrap(
        api.POST(
          active ? '/api/v1/talents/{id}/activate' : '/api/v1/talents/{id}/deactivate',
          id(value),
        ),
      ),
  },
  crew: {
    type: 'crew',
    label: 'Crew',
    module: 'talent_crew',
    createFields: [name, roleLabel, phone],
    editFields: [name, roleLabel, phone],
    list: (query, signal) => unwrap(api.GET('/api/v1/crews', { params: { query }, signal })),
    create: (values) =>
      unwrap(
        api.POST('/api/v1/crews', {
          body: {
            name: values.text('name'),
            roleLabel: values.optional('roleLabel'),
            phone: values.optional('phone'),
          },
        }),
      ),
    update: (value, values) =>
      unwrap(
        api.PATCH('/api/v1/crews/{id}', {
          ...id(value),
          body: {
            name: values.text('name'),
            roleLabel: values.optional('roleLabel'),
            phone: values.optional('phone'),
          },
        }),
      ),
    setActive: (value, active) =>
      unwrap(
        api.POST(
          active ? '/api/v1/crews/{id}/activate' : '/api/v1/crews/{id}/deactivate',
          id(value),
        ),
      ),
  },
  asset: {
    type: 'asset',
    label: 'Aset',
    module: 'sound_assets',
    createFields: [
      {
        name: 'code',
        label: 'Kode',
        kind: 'text',
        required: true,
        max: 30,
        description: 'Unik, mis. SPK-01.',
      },
      name,
      category,
      condition,
      notes,
    ],
    editFields: [name, category, condition, notes],
    list: (query, signal) => unwrap(api.GET('/api/v1/assets', { params: { query }, signal })),
    create: (values) =>
      unwrap(
        api.POST('/api/v1/assets', {
          body: {
            code: values.text('code'),
            name: values.text('name'),
            category: values.optional('category'),
            condition: values.text('condition') as AssetCondition,
            notes: values.optional('notes'),
          },
        }),
      ),
    update: (value, values) =>
      unwrap(
        api.PATCH('/api/v1/assets/{id}', {
          ...id(value),
          body: {
            name: values.text('name'),
            category: values.optional('category'),
            condition: values.text('condition') as AssetCondition,
            notes: values.optional('notes'),
          },
        }),
      ),
    setActive: (value, active) =>
      unwrap(
        api.POST(
          active ? '/api/v1/assets/{id}/activate' : '/api/v1/assets/{id}/deactivate',
          id(value),
        ),
      ),
  },
  operator: {
    type: 'operator',
    label: 'Operator',
    module: 'operators',
    createFields: [operatorUsers, name],
    editFields: [name],
    list: (query, signal) => unwrap(api.GET('/api/v1/operators', { params: { query }, signal })),
    create: (values) =>
      unwrap(
        api.POST('/api/v1/operators', {
          body: { userId: values.text('userId'), name: values.text('name') },
        }),
      ),
    update: (value, values) =>
      unwrap(
        api.PATCH('/api/v1/operators/{id}', { ...id(value), body: { name: values.text('name') } }),
      ),
    setActive: (value, active) =>
      unwrap(
        api.POST(
          active ? '/api/v1/operators/{id}/activate' : '/api/v1/operators/{id}/deactivate',
          id(value),
        ),
      ),
  },
};

export const resourceKey = (type: ResourceType) => ['resources', type] as const;

/** Resource aktif sebagai pilihan `lookup`. */
export const resourceLookup = (type: ResourceType) => ({
  key: resourceKey(type),
  load: async (search: string, signal: AbortSignal) => {
    const page = await RESOURCES[type].list(
      { active: 'true', limit: PAGINATION.maxLimit, ...(search ? { search } : {}) },
      signal,
    );
    return page.items.map((item) => ({ value: item.id, label: item.name }));
  },
});
