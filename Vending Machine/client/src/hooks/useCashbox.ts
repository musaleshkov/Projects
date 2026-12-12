import type { Dispatch } from 'react';
import { useEffect } from 'react';

import { fetchCashbox } from '../api/machineApi';
import type { VendingAction } from '../state/vendingReducer';

export function useCashbox(dispatch: Dispatch<VendingAction>) {
  useEffect(() => {
    const controller = new AbortController();
    fetchCashbox(controller.signal)
      .then((cashbox) => dispatch({ type: 'cashboxLoaded', cashbox }))
      .catch(() => {
        // Best-effort: the machine keeps its default reserve if loading fails.
      });
    return () => controller.abort();
  }, [dispatch]);
}
