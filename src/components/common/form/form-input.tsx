'use client';

import { type ComponentProps, type ReactNode, useId } from 'react';
import { type Control, Controller, type FieldPath, type FieldValues } from 'react-hook-form';

import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

type InputProps = Omit<
  ComponentProps<typeof Input>,
  'name' | 'value' | 'defaultValue' | 'onChange' | 'onBlur' | 'ref' | 'id'
>;

export type FormInputProps<
  TValues extends FieldValues,
  TOutput extends FieldValues | undefined,
> = InputProps & {
  control: Control<TValues, unknown, TOutput>;
  name: FieldPath<TValues>;
  label: ReactNode;
  description?: ReactNode;
};

/**
 * Input teks yang terhubung ke React Hook Form: label, deskripsi, dan pesan error
 * tertaut ke input lewat `htmlFor`/`aria-describedby`/`aria-invalid`.
 *
 * Nilai selalu string; konversi ke angka/tanggal dilakukan di skema Zod.
 * Komponen untuk kontrol lain (select, checkbox) mengikuti pola yang sama.
 */
export function FormInput<TValues extends FieldValues, TOutput extends FieldValues | undefined>({
  control,
  name,
  label,
  description,
  disabled,
  ...inputProps
}: FormInputProps<TValues, TOutput>) {
  const id = useId();
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState, formState }) => {
        // Sesuai Figma: petunjuk digantikan pesan error saat validasi gagal.
        const showDescription = Boolean(description) && !fieldState.error;
        let describedBy = showDescription ? descriptionId : undefined;
        if (fieldState.error) describedBy = errorId;
        const value: unknown = field.value;
        return (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            <Input
              {...inputProps}
              {...field}
              id={id}
              value={typeof value === 'string' || typeof value === 'number' ? value : ''}
              // readOnly (bukan disabled) saat submit: fokus tetap bisa pindah ke field bermasalah.
              readOnly={inputProps.readOnly === true || formState.isSubmitting}
              // `useForm({ disabled })` diteruskan lewat field.disabled.
              disabled={disabled ?? field.disabled}
              aria-invalid={fieldState.invalid}
              aria-describedby={describedBy}
            />
            {showDescription ? (
              <FieldDescription id={descriptionId}>{description}</FieldDescription>
            ) : null}
            <FieldError id={errorId} errors={[fieldState.error]} />
          </Field>
        );
      }}
    />
  );
}
