// Plain-language summary of a frequency rule (French), for the picker summary
// and the subscription detail screen.

import { dateOnlyToDate } from '@/lib/dates';
import type { DateOnly, Frequency } from '@/types';

function formatDate(dateOnly: DateOnly): string {
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(dateOnlyToDate(dateOnly));
}

function ruleLabel(frequency: Frequency): string {
  const { kind, every } = frequency;
  switch (kind) {
    case 'daily':
      return every <= 1 ? 'Tous les jours' : `Tous les ${every} jours`;
    case 'weekly':
      if (every <= 1) return 'Chaque semaine';
      return every === 2 ? 'Toutes les 2 semaines' : `Toutes les ${every} semaines`;
    case 'monthly':
      if (every <= 1) return 'Chaque mois';
      return `Tous les ${every} mois`;
    case 'yearly':
      if (every <= 1) return 'Chaque année';
      return `Tous les ${every} ans`;
    case 'twice_monthly':
      return '2 fois par mois';
  }
}

/** Example: "Tous les 2 mois, à partir du 5 mars 2027". */
export function describeFrequency(frequency: Frequency, startDate: DateOnly): string {
  return `${ruleLabel(frequency)}, à partir du ${formatDate(startDate)}`;
}
