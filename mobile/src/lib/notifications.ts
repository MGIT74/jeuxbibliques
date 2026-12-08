import { useCallback, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { useFocusEffect } from 'expo-router';
import { api } from './api';
import type { AppNotification } from './types';

const LAST_SEEN_KEY = 'notifications_last_seen';

export async function getLastSeen(): Promise<number> {
  try { return Number(await SecureStore.getItemAsync(LAST_SEEN_KEY)) || 0; } catch { return 0; }
}
export async function markAllSeen() {
  try { await SecureStore.setItemAsync(LAST_SEEN_KEY, String(Date.now())); } catch { /* ignore */ }
}

/** Nombre de notifications non lues (rafraîchi à chaque retour sur l'écran). */
export function useUnreadNotifications(enabled: boolean) {
  const [count, setCount] = useState(0);
  useFocusEffect(useCallback(() => {
    if (!enabled) { setCount(0); return; }
    let cancelled = false;
    (async () => {
      try {
        const [list, lastSeen] = await Promise.all([api.get<AppNotification[]>('/notifications'), getLastSeen()]);
        if (!cancelled) setCount(list.filter((n) => new Date(n.created_at).getTime() > lastSeen).length);
      } catch { /* ignore */ }
    })();
    return () => { cancelled = true; };
  }, [enabled]));
  return count;
}
