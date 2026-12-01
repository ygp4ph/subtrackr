import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { getExchangeRatesMap } from '@/db/repositories/exchange-rates';
import type { ExchangeRates } from '@/lib/money';
import type { CurrencyCode } from '@/types';

export function useExchangeRates(mainCurrency: CurrencyCode): ExchangeRates {
  const db = useSQLiteContext();
  const [rates, setRates] = useState<ExchangeRates>({});

  useEffect(() => {
    let active = true;
    getExchangeRatesMap(db, mainCurrency).then((map) => {
      if (active) setRates(map);
    });
    return () => {
      active = false;
    };
  }, [db, mainCurrency]);

  return rates;
}
