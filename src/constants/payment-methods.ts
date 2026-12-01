import type { PaymentMethod } from '@/types';

export interface PaymentMethodOption {
  value: PaymentMethod;
  label: string;
}

export const PAYMENT_METHODS: PaymentMethodOption[] = [
  { value: 'bank_transfer', label: 'Virement bancaire' },
  { value: 'direct_debit', label: 'Prélèvement automatique' },
  { value: 'apple_pay', label: 'Apple Pay' },
  { value: 'credit_card', label: 'Carte bancaire' },
  { value: 'paypal', label: 'PayPal' },
  { value: 'cash', label: 'Espèces' },
  { value: 'other', label: 'Autre' },
];

export function paymentMethodLabel(value: PaymentMethod): string {
  return PAYMENT_METHODS.find((p) => p.value === value)?.label ?? value;
}
