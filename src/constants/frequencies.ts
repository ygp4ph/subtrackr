import type { Frequency } from '@/types';

export interface FrequencyPreset {
  id: string;
  label: string;
  frequency: Frequency;
}

// Presets first, custom last (see AGENTS.md). The picker renders these in order.
export const FREQUENCY_PRESETS: FrequencyPreset[] = [
  { id: 'weekly', label: 'Hebdomadaire', frequency: { kind: 'weekly', every: 1 } },
  {
    id: 'biweekly',
    label: 'Toutes les 2 semaines',
    frequency: { kind: 'weekly', every: 2 },
  },
  {
    id: 'twice_monthly',
    label: '2 fois par mois',
    frequency: { kind: 'twice_monthly', every: 1 },
  },
  { id: 'monthly', label: 'Mensuel', frequency: { kind: 'monthly', every: 1 } },
  {
    id: 'bimonthly',
    label: 'Tous les 2 mois',
    frequency: { kind: 'monthly', every: 2 },
  },
  {
    id: 'quarterly',
    label: 'Trimestriel',
    frequency: { kind: 'monthly', every: 3 },
  },
  {
    id: 'every_4_months',
    label: 'Tous les 4 mois',
    frequency: { kind: 'monthly', every: 4 },
  },
  {
    id: 'semiannual',
    label: 'Semestriel',
    frequency: { kind: 'monthly', every: 6 },
  },
  { id: 'annual', label: 'Annuel', frequency: { kind: 'yearly', every: 1 } },
];

export const CUSTOM_FREQUENCY_UNITS = [
  { value: 'daily', label: 'jours' },
  { value: 'weekly', label: 'semaines' },
  { value: 'monthly', label: 'mois' },
  { value: 'yearly', label: 'ans' },
] as const;
