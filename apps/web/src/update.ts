// New versions of the app. Look for one every 30 minutes and whenever the app comes back to the front, and switch to it only
// at a safe moment: on his island's home screen with nothing open. Never in the middle of a session or a Today, not even
// while the app is in the background (he may be asking for help), where a reload loses his place (his answers are saved).
let pending: 'activate' | 'reload' | undefined;
let safeNow = () => false;
let apply: (reload?: boolean) => Promise<void> = async () => {};

/** Whether to switch to a waiting new version now. */
export const shouldSwitch = (o: { waiting: boolean; safe: boolean }) => o.waiting && o.safe;

/** Switches to a waiting new version if now is a safe moment. Call it when a safe moment begins. */
export function maybeSwitch() {
  if (!shouldSwitch({ waiting: !!pending, safe: safeNow() })) return;
  if (pending === 'reload') {
    pending = undefined;
    window.location.reload();
  } else void apply(true);
}

export async function startUpdates(isSafe: () => boolean) {
  safeNow = isSafe;
  if (!('serviceWorker' in navigator)) return;
  const { registerSW } = await import('virtual:pwa-register');
  apply = registerSW({
    onNeedRefresh() { pending ??= 'activate'; maybeSwitch(); },
    // Another tab can activate the shared worker, or a game can start
    // between asking for activation and taking control. Each tab decides
    // separately when it is safe to replace the page the player can see.
    onNeedReload() {
      // An external update can be reported twice, at install and waiting.
      // Consume the request once, even if both listeners see the handoff.
      if (!pending) return;
      pending = 'reload';
      maybeSwitch();
    },
    onRegisteredSW(_url, r) {
      if (!r) return;
      // On the live site the new version needs the family sign-in; while it has expired a check fails quietly, and the
      // new version arrives after the next sign-in.
      const check = () => r.update().catch(() => {});
      setInterval(check, 30 * 60_000);
      document.addEventListener('visibilitychange', () => { if (document.hidden) maybeSwitch(); else void check(); });
    },
  });
}
