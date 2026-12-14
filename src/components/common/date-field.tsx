'use client';

import { CalendarIcon } from 'lucide-react';
import { type ComponentProps, useState } from 'react';

import { DatePicker } from '@/components/common/date-picker';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { fromIsoDate, toDisplayDate, toIsoDate, typedToIsoDate } from '@/lib/form/date-input';
import { cn } from '@/lib/utils';

type DateFieldProps = Omit<ComponentProps<typeof Input>, 'value' | 'onChange' | 'type'> & {
  /** `YYYY-MM-DD`; selama belum lengkap berisi teks apa adanya agar skema bisa menolaknya. */
  value: string;
  onValueChange: (value: string) => void;
};

/** "Form/Date field" di Figma: ketik DD / MM / YYYY atau pilih dari kalender. */
export function DateField({
  value,
  onValueChange,
  className,
  disabled,
  readOnly,
  ...props
}: DateFieldProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <Input
        {...props}
        inputMode="numeric"
        placeholder="DD / MM / YYYY"
        disabled={disabled}
        readOnly={readOnly}
        value={toDisplayDate(value)}
        onChange={(event) => {
          const text = event.target.value;
          onValueChange(typedToIsoDate(text) ?? text);
        }}
        className={cn('pr-12', className)}
      />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="absolute top-1/2 right-1 -translate-y-1/2"
            disabled={disabled === true || readOnly === true}
            aria-label="Buka kalender"
          >
            <CalendarIcon className="size-5" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          className="max-h-(--radix-popover-content-available-height) w-auto overflow-y-auto border-0 bg-transparent p-0 shadow-none"
          collisionPadding={8}
        >
          <DatePicker
            mode="single"
            value={fromIsoDate(value)}
            className="shadow-overlay"
            onApply={(date) => {
              onValueChange(toIsoDate(date));
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
