// Plays the Motaa sound when a new notification arrives while the site is open (orders, bookings, wallet, car
// requests, support replies…), whether or not this browser has push notifications turned on. Mounted once inside the
// router in App.jsx as <NotificationSound />. Checks every minute while the tab is visible and when it is looked at
// again. The first check only learns what is already there: only notifications that appear after it make a sound.
import { useContext, useEffect } from 'react';
import { GlobalStore } from '../App';
import { asList } from '../utils';
import { playNotifySound } from '../utils/notifySound';

export const NOTIFICATION_SOUND_MS = 60000;

/** The ids in `items` that aren't in `seen` (a Set, or null before the first check). */
export function newNotificationIds(seen, items) {
  const ids = asList(items).map((item) => String(item?.uuid ?? item?.id ?? '')).filter(Boolean);
  return seen ? ids.filter((id) => !seen.has(id)) : [];
}

export function NotificationSound() {
  const { api, authUser } = useContext(GlobalStore);
  const token = authUser?.token;

  useEffect(() => {
    if (!token || !api) return undefined;
    let active = true;
    let seen = null;
    const check = () => {
      if (document.visibilityState !== 'visible') return;
      api.get('/accounts/notifications/').then((body) => {
        if (!active) return;
        const items = asList(body?.data);
        if (newNotificationIds(seen, items).length) playNotifySound();
        seen = new Set([...(seen || []), ...items.map((item) => String(item?.uuid ?? item?.id ?? '')).filter(Boolean)]);
      }).catch(() => {});
    };
    check();
    const timer = window.setInterval(check, NOTIFICATION_SOUND_MS);
    document.addEventListener('visibilitychange', check);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, [api, token]);

  return null;
}
