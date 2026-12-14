'use client';

import { LoaderCircleIcon } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { type Control, type FieldValues, useFormState } from 'react-hook-form';

import { Button } from '@/components/ui/button';

type SubmitButtonProps<TValues extends FieldValues, TOutput extends FieldValues | undefined> = Omit<
  ComponentProps<typeof Button>,
  'type'
> & {
  control: Control<TValues, unknown, TOutput>;
  /** Teks selama submit berjalan. */
  pendingLabel?: ReactNode;
};

/** Tombol submit yang nonaktif selama form dikirim, untuk mencegah submit ganda. */
export function SubmitButton<TValues extends FieldValues, TOutput extends FieldValues | undefined>({
  control,
  pendingLabel = 'Menyimpan…',
  children,
  disabled,
  ...props
}: SubmitButtonProps<TValues, TOutput>) {
  const { isSubmitting } = useFormState({ control });
  return (
    <Button
      {...props}
      type="submit"
      disabled={disabled === true || isSubmitting}
      aria-busy={isSubmitting}
    >
      {isSubmitting ? (
        <>
          <LoaderCircleIcon
            className="animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
          {pendingLabel}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
