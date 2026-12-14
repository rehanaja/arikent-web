import * as React from 'react';
import { cn } from 'cn';

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        'flex field-sizing-content min-h-26 w-full min-w-0 rounded-md border border-input bg-card px-3 py-2 text-base text-foreground transition-colors outline-none placeholder:text-placeholder focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:bg-secondary disabled:text-disabled-foreground aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive md:text-sm',
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
