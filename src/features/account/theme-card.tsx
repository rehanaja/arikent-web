'use client';

import { useMutation } from '@tanstack/react-query';
import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';
import { toast } from 'sonner';

import { ChoiceRow } from '@/components/common/choice-row';
import { Section } from '@/components/common/section';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

import { savePreferences } from './api';

const THEMES = [
  { value: 'light', label: 'Terang' },
  { value: 'dark', label: 'Gelap' },
  { value: 'system', label: 'Ikuti sistem' },
] as const;

const noop = () => () => undefined;

export function ThemeCard() {
  const { theme, setTheme } = useTheme();
  // Tema tersimpan hanya diketahui di browser; hindari beda render server dan klien.
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const save = useMutation({
    mutationFn: savePreferences,
    onSuccess: () => toast.success('Preferensi tema disimpan'),
  });

  return (
    <Section title="Tema" description="Tersimpan di akun dan berlaku di perangkat ini.">
      <RadioGroup
        aria-label="Tema"
        value={mounted ? (theme ?? 'system') : ''}
        onValueChange={(value) => {
          const themePref = value as (typeof THEMES)[number]['value'];
          setTheme(themePref);
          save.mutate({ themePref });
        }}
      >
        {THEMES.map((item) => (
          <ChoiceRow key={item.value}>
            <RadioGroupItem value={item.value} />
            <span>{item.label}</span>
          </ChoiceRow>
        ))}
      </RadioGroup>
    </Section>
  );
}
