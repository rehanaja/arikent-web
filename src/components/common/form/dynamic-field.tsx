'use client';

import { useId } from 'react';
import { type Control, Controller } from 'react-hook-form';

import { ChoiceRow } from '@/components/common/choice-row';
import { DateField } from '@/components/common/date-field';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

import type { FieldSpec, RawValues } from './fields';
import { LookupField } from './lookup-field';

const NONE = 'kosong';

const INPUT_TYPES = {
  text: 'text',
  email: 'email',
  tel: 'tel',
  password: 'password',
  time: 'time',
  datetime: 'datetime-local',
  money: 'text',
  integer: 'text',
} as const;

/** Satu field sesuai spesifikasinya, lengkap dengan label dan pesan error. */
export function DynamicField({ spec, control }: { spec: FieldSpec; control: Control<RawValues> }) {
  const id = useId();
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;

  return (
    <Controller
      control={control}
      name={spec.name}
      render={({ field, fieldState }) => {
        const invalid = fieldState.invalid;
        let describedBy = spec.description ? descriptionId : undefined;
        if (fieldState.error) describedBy = errorId;
        const text = typeof field.value === 'string' ? field.value : '';
        const common = {
          id,
          'aria-invalid': invalid,
          'aria-describedby': describedBy,
          'aria-required': spec.required,
        };
        const error = <FieldError id={errorId} errors={[fieldState.error]} />;
        const help =
          spec.description && !fieldState.error ? (
            <FieldDescription id={descriptionId}>{spec.description}</FieldDescription>
          ) : null;

        if (spec.kind === 'checkbox') {
          return (
            <Field data-invalid={invalid}>
              <ChoiceRow>
                <Checkbox
                  {...common}
                  ref={field.ref}
                  checked={field.value === true}
                  onCheckedChange={(checked) => {
                    field.onChange(checked === true);
                  }}
                />
                <span>{spec.label}</span>
              </ChoiceRow>
              {help}
              {error}
            </Field>
          );
        }

        if (spec.kind === 'multiselect') {
          const selected = Array.isArray(field.value) ? field.value : [];
          return (
            <Field data-invalid={invalid}>
              <fieldset aria-describedby={describedBy} className="flex flex-col">
                <legend className="text-sm font-medium">{spec.label}</legend>
                <div className="max-h-48 overflow-y-auto">
                  {spec.options.map((option) => (
                    <ChoiceRow key={option.value}>
                      <Checkbox
                        checked={selected.includes(option.value)}
                        onCheckedChange={(checked) => {
                          field.onChange(
                            checked === true
                              ? [...selected, option.value]
                              : selected.filter((item) => item !== option.value),
                          );
                        }}
                      />
                      <span>{option.label}</span>
                    </ChoiceRow>
                  ))}
                </div>
              </fieldset>
              {help}
              {error}
            </Field>
          );
        }

        const label = <FieldLabel htmlFor={id}>{spec.label}</FieldLabel>;
        let input;
        if (spec.kind === 'textarea') {
          input = <Textarea {...common} {...field} value={text} rows={3} />;
        } else if (spec.kind === 'select') {
          input = (
            <Select
              value={text || (spec.required ? '' : NONE)}
              onValueChange={(value) => {
                field.onChange(value === NONE ? '' : value);
              }}
            >
              <SelectTrigger {...common} ref={field.ref} className="w-full">
                <SelectValue placeholder="Pilih…" />
              </SelectTrigger>
              <SelectContent>
                {spec.required ? null : <SelectItem value={NONE}>Tidak diisi</SelectItem>}
                {spec.options.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          );
        } else if (spec.kind === 'lookup') {
          input = (
            <LookupField
              id={id}
              label={spec.label}
              value={text}
              initialLabel={spec.initialLabel}
              source={spec.source}
              onChange={field.onChange}
              invalid={invalid}
              describedBy={describedBy}
            />
          );
        } else if (spec.kind === 'date') {
          input = (
            <DateField {...common} ref={field.ref} value={text} onValueChange={field.onChange} />
          );
        } else if (spec.kind === 'file') {
          input = (
            <Input
              {...common}
              ref={field.ref}
              type="file"
              accept={spec.accept}
              onBlur={field.onBlur}
              onChange={(event) => {
                field.onChange(event.target.files?.[0] ?? null);
              }}
            />
          );
        } else {
          input = (
            <Input
              {...common}
              {...field}
              value={text}
              type={INPUT_TYPES[spec.kind]}
              inputMode={spec.kind === 'money' || spec.kind === 'integer' ? 'numeric' : undefined}
              autoComplete={spec.kind === 'password' ? 'new-password' : 'off'}
            />
          );
        }

        return (
          <Field data-invalid={invalid}>
            {label}
            {input}
            {help}
            {error}
          </Field>
        );
      }}
    />
  );
}
