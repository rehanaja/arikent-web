'use client';

import { useState } from 'react';
import type { DateRange } from 'react-day-picker';
import { id } from 'react-day-picker/locale';

import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';

// Tanggal kalender (tanpa jam), jadi diformat di zona waktu browser yang membuatnya.
const summaryFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

type DatePickerProps = { className?: string } & (
  | { mode: 'single'; value?: Date; onApply: (value: Date) => void }
  | { mode: 'range'; value?: DateRange; onApply: (value: Required<DateRange>) => void }
);

const shared = {
  locale: id,
  showOutsideDays: false,
  formatters: {
    formatWeekdayName: (date: Date) => date.toLocaleDateString('id-ID', { weekday: 'narrow' }),
  },
} as const;

/** "Form/Calendar date picker" di Figma: pilih dulu, lalu "Terapkan". */
export function DatePicker(props: DatePickerProps) {
  const [single, setSingle] = useState(props.mode === 'single' ? props.value : undefined);
  const [range, setRange] = useState(props.mode === 'range' ? props.value : undefined);

  let summary = 'Belum ada tanggal';
  if (props.mode === 'single' && single) summary = summaryFormat.format(single);
  if (props.mode === 'range' && range?.from) {
    summary = range.to
      ? summaryFormat.formatRange(range.from, range.to)
      : summaryFormat.format(range.from);
  }
  const complete = props.mode === 'single' ? Boolean(single) : Boolean(range?.from && range.to);

  const apply = () => {
    if (props.mode === 'single') {
      if (single) props.onApply(single);
    } else if (range?.from && range.to) {
      props.onApply({ from: range.from, to: range.to });
    }
  };

  return (
    <div
      className={cn(
        'flex w-[360px] max-w-full flex-col gap-2 rounded-xl border bg-card p-4 md:w-[352px]',
        props.className,
      )}
    >
      {props.mode === 'single' ? (
        <Calendar
          {...shared}
          mode="single"
          selected={single}
          onSelect={setSingle}
          defaultMonth={single}
        />
      ) : (
        <Calendar
          {...shared}
          mode="range"
          selected={range}
          onSelect={setRange}
          defaultMonth={range?.from}
        />
      )}
      <p className="text-xs text-muted-foreground" aria-live="polite">
        {summary}
      </p>
      <Button
        type="button"
        className="self-stretch md:self-start"
        disabled={!complete}
        onClick={apply}
      >
        Terapkan tanggal
      </Button>
    </div>
  );
}
