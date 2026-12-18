import { apiFetch } from './api';

export function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const arr = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
  return arr;
}

export async function subscribeToPush(
  reminderTime: string,
  isDemoMode: boolean
): Promise<{ ok: boolean; message: string }> {
  if (isDemoMode) {
    localStorage.setItem('ielts_demo_push', JSON.stringify({ enabled: true, reminderTime }));
    return { ok: true, message: `Eslatma ${reminderTime} ga yoqildi (demo)` };
  }

  if (!isPushSupported()) {
    return { ok: false, message: 'Brauzer Web Push bildirishnomalarni qo‘llamaydi' };
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return { ok: false, message: 'Bildirishnomalarga ruxsat berilmadi' };
  }

  const vapid = await apiFetch<{ publicKey: string | null; enabled: boolean }>(
    '/api/push/vapid-public-key'
  );
  if (!vapid.enabled || !vapid.publicKey) {
    return { ok: false, message: 'Serverda VAPID kalitlari sozlanmagan' };
  }

  const reg = await navigator.serviceWorker.ready;
  const sub = await reg.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(vapid.publicKey) as unknown as BufferSource,
  });

  const json = sub.toJSON();
  await apiFetch('/api/push/subscribe', {
    method: 'POST',
    body: JSON.stringify({
      endpoint: sub.endpoint,
      keys: {
        p256dh: json.keys?.p256dh ?? '',
        auth: json.keys?.auth ?? '',
      },
      reminderTime,
    }),
  });

  return { ok: true, message: `Kunlik eslatma ${reminderTime} ga sozlandi!` };
}

export async function unsubscribeFromPush(isDemoMode: boolean): Promise<void> {
  if (isDemoMode) {
    localStorage.removeItem('ielts_demo_push');
    return;
  }
  await apiFetch('/api/push/unsubscribe', { method: 'DELETE' }).catch(() => undefined);
}
