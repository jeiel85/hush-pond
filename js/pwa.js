// Installable-app support: the offline service worker and the browser's install prompt.

// How often a page that stays open asks for a newer release (see registerServiceWorker).
const UPDATE_CHECK_MS = 60 * 60 * 1000;

/**
 * Registers sw.js on the deployed build only — scripts/build-pages.mjs stamps
 * <meta name="hush-build"> — so a development server never ends up serving cached files.
 *
 * Browsers look for a new worker only when a page is opened, and the pond is often left running
 * as a wallpaper for days. So the page also asks hourly while it is visible and online. A new
 * release then installs in the background (verified whole, like any install) and the running pond
 * carries on with the files it already loaded; the next launch opens the new release, offline too.
 */
export function registerServiceWorker() {
  if (!document.querySelector('meta[name="hush-build"]') || !('serviceWorker' in navigator)) return;
  const register = () =>
    navigator.serviceWorker
      .register('sw.js')
      .then((registration) => {
        setInterval(() => {
          if (document.visibilityState !== 'visible' || !navigator.onLine) return;
          registration.update().catch((err) => console.warn('hush pond: update check failed', err));
        }, UPDATE_CHECK_MS);
      })
      .catch((err) => console.warn('hush pond: offline support is unavailable', err));
  // after the page's own loading, so the worker's precache doesn't compete with it
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register, { once: true });
}

/**
 * Shows `button` while the browser offers to install the app (Chromium's beforeinstallprompt).
 * Browsers without that event (Safari, Firefox) never show it; iOS installs via Share → Add to Home Screen.
 */
export function setupInstallButton(button) {
  let offer = null;
  const hide = () => {
    offer = null;
    button.hidden = true;
  };
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // keep the mini-infobar away; our own button asks instead
    offer = e;
    button.hidden = false;
  });
  window.addEventListener('appinstalled', hide);
  button.addEventListener('click', async () => {
    if (!offer) return;
    const prompt = offer;
    hide(); // an install offer can be used only once
    await prompt.prompt();
  });
}
