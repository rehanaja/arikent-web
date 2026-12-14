'use client';

import { type Control, type FieldValues, useFormState } from 'react-hook-form';

import { FieldError } from '@/components/ui/field';

/** Pesan error tingkat form (`root.server` dari `applyServerErrors`). */
export function FormRootError<
  TValues extends FieldValues,
  TOutput extends FieldValues | undefined,
>({ control }: { control: Control<TValues, unknown, TOutput> }) {
  const { errors } = useFormState({ control });
  const message = errors.root?.server?.message;
  if (!message) return null;
  return <FieldError className="whitespace-pre-line">{message}</FieldError>;
}
