import { useEffect, useState } from 'react';

type BIPEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

let deferred: BIPEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach(l => l());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as BIPEvent; notify(); });
  window.addEventListener('appinstalled', () => { deferred = null; notify(); });
}

export function registerSW() {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  if (import.meta.env.DEV) {
    // Never run the PWA worker in dev; stale caches can shadow Vite assets.
    navigator.serviceWorker.getRegistrations()
      .then((regs) => Promise.all(regs.map((r) => r.unregister())))
      .catch(() => {});
    if (typeof caches !== 'undefined') {
      caches.keys()
        .then((keys) => Promise.all(keys.filter((k) => k.startsWith('bags-')).map((k) => caches.delete(k))))
        .catch(() => {});
    }
    return;
  }
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

const isStandalone = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true);

const isIOS = () =>
  typeof navigator !== 'undefined' && /iphone|ipad|ipod/i.test(navigator.userAgent);

/** Install affordance state: whether we can prompt, whether already installed, and platform hint. */
export function useInstall() {
  const [available, setAvailable] = useState(!!deferred);
  const [installed, setInstalled] = useState(isStandalone());
  useEffect(() => {
    const l = () => { setAvailable(!!deferred); setInstalled(isStandalone()); };
    listeners.add(l);
    return () => { listeners.delete(l); };
  }, []);
  async function promptInstall() {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice;
    deferred = null; notify();
  }
  return { available, installed, isIOS: isIOS(), promptInstall };
}
