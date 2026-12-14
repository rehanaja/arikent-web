'use client';

// Contoh kontrol form dari frame "Components" di Figma.
import { useState } from 'react';

import { ChoiceRow } from '@/components/common/choice-row';
import { DateField } from '@/components/common/date-field';
import { DatePicker } from '@/components/common/date-picker';
import { SearchInput } from '@/components/common/search-input';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';

export function DemoControls() {
  const [date, setDate] = useState('');

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="demo-search">Cari klien</FieldLabel>
          <SearchInput id="demo-search" placeholder="Cari berdasarkan nama" />
          <FieldDescription>Mencari di direktori klien.</FieldDescription>
        </Field>
        <Field>
          <FieldLabel htmlFor="demo-date">Tanggal tampil</FieldLabel>
          <DateField id="demo-date" value={date} onValueChange={setDate} />
          <FieldDescription>Samakan dengan tanggal di booking.</FieldDescription>
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor="demo-notes">Catatan acara</FieldLabel>
        <Textarea id="demo-notes" placeholder="Tambahkan kebutuhan penampilan" />
      </Field>
      <div className="grid gap-2 sm:grid-cols-3">
        <div>
          <ChoiceRow>
            <Checkbox defaultChecked />
            <span>Sound system</span>
          </ChoiceRow>
          <ChoiceRow>
            <Checkbox checked="indeterminate" />
            <span>Perlengkapan acara</span>
          </ChoiceRow>
          <ChoiceRow>
            <Checkbox disabled />
            <span>Lampu panggung</span>
          </ChoiceRow>
        </div>
        <RadioGroup defaultValue="transfer" aria-label="Metode pembayaran">
          <ChoiceRow>
            <RadioGroupItem value="transfer" />
            <span>Transfer bank</span>
          </ChoiceRow>
          <ChoiceRow>
            <RadioGroupItem value="tunai" />
            <span>Tunai</span>
          </ChoiceRow>
        </RadioGroup>
        <div>
          <ChoiceRow>
            <Switch defaultChecked />
            <span>Pengingat email</span>
          </ChoiceRow>
          <ChoiceRow>
            <Switch />
            <span>Pengingat SMS</span>
          </ChoiceRow>
        </div>
      </div>
      <div className="flex flex-wrap items-start gap-4">
        <DatePicker mode="single" onApply={() => undefined} />
        <DatePicker mode="range" onApply={() => undefined} />
      </div>
    </div>
  );
}
