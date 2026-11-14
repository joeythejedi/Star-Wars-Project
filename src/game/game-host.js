// A health ping keeps an active session warm without invoking any paid service.
// Browsers may suspend background tabs; this cannot keep a closed game online.
export function keepGameHostAwake() {
  const ping = () =>
    fetch('/api/health', { cache: 'no-store', signal: AbortSignal.timeout(10000) }).catch(() => {});
  ping();
  const timer = setInterval(ping, 5 * 60 * 1000);
  const wake = () => {
    if (!document.hidden) ping();
  };
  document.addEventListener('visibilitychange', wake);
  addEventListener(
    'pagehide',
    () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', wake);
    },
    { once: true }
  );
}
