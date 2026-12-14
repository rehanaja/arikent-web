import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { Slot } from 'radix-ui';

// Spesifikasi "Action/Button" dan "Action/Icon button" di Figma.
// Nonaktif memakai isian subtle; saat loading (`aria-busy`) warna tone dipertahankan.
const disabledFill =
  'disabled:not-aria-busy:bg-secondary disabled:not-aria-busy:text-disabled-foreground';
// Tombol berisi warna: border fokus sewarna isian, jadi ditambah outline berjarak.
const filledFocus =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid';

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-md border border-transparent text-sm font-medium whitespace-nowrap transition-colors outline-none select-none focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring active:opacity-[0.88] disabled:pointer-events-none aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: `bg-primary text-primary-foreground hover:bg-primary-hover ${filledFocus} ${disabledFill}`,
        outline: `border-input bg-card text-foreground hover:bg-secondary aria-expanded:bg-secondary ${disabledFill}`,
        secondary: `bg-secondary text-secondary-foreground ${disabledFill}`,
        ghost: `text-foreground hover:bg-secondary aria-expanded:bg-secondary ${disabledFill}`,
        destructive: `bg-destructive text-destructive-foreground hover:bg-destructive-hover ${filledFocus} ${disabledFill}`,
        link: 'text-primary underline-offset-4 hover:underline disabled:text-disabled-foreground',
      },
      size: {
        // L (48) di layar sentuh kecil, M (40) di desktop.
        default: 'h-12 px-3 md:h-10',
        xs: "h-6 gap-1 rounded-sm px-2 text-xs [&_svg:not([class*='size-'])]:size-3",
        sm: 'h-8 px-3',
        lg: 'h-12 px-4',
        icon: "size-11 md:size-8 [&_svg:not([class*='size-'])]:size-5",
        'icon-xs': "size-6 rounded-sm [&_svg:not([class*='size-'])]:size-3",
        'icon-sm': 'size-8',
        'icon-lg': "size-12 [&_svg:not([class*='size-'])]:size-5",
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : 'button';

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
