/* Chef Amit's Kitchen: safe, user-approved PWA updating.
   No push permissions, external servers or API keys needed. */
(() => {
  'use strict';
  if (!('serviceWorker' in navigator)) return;
  let registration = null;
  let refreshing = false;
  let pending = false;
  let lastPageDigest = null;
  let lastCheck = 0;
  let banner = null;
  const CHECK_GAP = 5 * 60 * 1000;
  const RESOURCE_URL = new URL('./index.html', location.href).href;

  const css = `
    #chef-update-banner { position: fixed; z-index: 2147483645; left: 12px; right: 12px;
      bottom: max(78px, env(safe-area-inset-bottom, 0px) + 78px);
      margin: 0 auto; max-width: 520px; padding: 13px 14px;
      border: 1px solid #d6aa55; border-radius: 16px;
      background: #102441; color: #fff6e6; box-shadow: 0 18px 46px rgba(0,0,0,.62);
      font: 14px/1.45 system-ui, sans-serif; }
    #chef-update-banner[hidden] { display: none !important; }
    .chef-update-title { font-size: 15px; color: #ffcc63; font-weight: 800; margin-bottom: 4px; }
    .chef-update-actions { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
    .chef-update-actions button { border: 1px solid #b88e45; padding: 9px 13px; border-radius: 10px;
      background: #142f52; color: #fbe6b2; font: 700 13px system-ui; cursor: pointer; }
    #chef-update-accept { background: #f5b829; color: #13233b; border-color: #f5b829; }
    @media (prefers-reduced-motion: no-preference) { #chef-update-banner { animation: chef-update-in .18s ease-out; } }
    @keyframes chef-update-in { from { opacity: 0; transform: translateY(12px) } to { opacity: 1; transform: translateY(0) } }
  `;

  function setupBanner() {
    if (banner) return banner;
    const style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
    banner = document.createElement('section');
    banner.id = 'chef-update-banner';
    banner.hidden = true;
    banner.setAttribute('role', 'status');
    banner.setAttribute('aria-live', 'polite');
    banner.innerHTML = `<div class="chef-update-title">✨ New Update Available</div>
      <div>Food Library का नया वर्जन आ गया है। आपकी recipes और saved settings बनी रहेंगी।</div>
      <div class="chef-update-actions">
        <button type="button" id="chef-update-later">Later</button>
        <button type="button" id="chef-update-accept">Update Now</button>
      </div>`;
    document.body.appendChild(banner);
    banner.querySelector('#chef-update-later').addEventListener('click', () => { banner.hidden = true; });
    banner.querySelector('#chef-update-accept').addEventListener('click', applyUpdate);
    return banner;
  }

  function showUpdate() {
    pending = true;
    setupBanner().hidden = false;
  }

  async function digest(text) {
    if (crypto?.subtle) {
      const buffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(buffer), x => x.toString(16).padStart(2, '0')).join('');
    }
    // Fallback non-cryptographic fingerprint for environments without subtle.
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
    return (hash >>> 0).toString(16) + '-' + text.length;
  }

  async function checkPageVersion() {
    if (!navigator.onLine) return;
    try {
      // force HTTP revalidation; SW uses network-first and thus checks the deployed HTML.
      const res = await fetch(RESOURCE_URL + '?chef_update_check=' + Date.now(), { cache: 'no-store' });
      if (!res.ok || !(res.headers.get('content-type') || '').includes('text/html')) return;
      const current = await digest(await res.text());
      if (lastPageDigest && current !== lastPageDigest) showUpdate();
      lastPageDigest = current;
    } catch (_) { /* offline: keep current app usable */ }
  }

  async function check(force = false) {
    if (!registration || !navigator.onLine) return;
    if (!force && Date.now() - lastCheck < CHECK_GAP) return;
    lastCheck = Date.now();
    try { await registration.update(); } catch (_) { /* network may be unavailable */ }
    if (registration.waiting && navigator.serviceWorker.controller) showUpdate();
    await checkPageVersion();
  }

  async function applyUpdate() {
    const accept = document.getElementById('chef-update-accept');
    if (accept) { accept.disabled = true; accept.textContent = 'Updating…'; }
    if (registration?.waiting) {
      registration.waiting.postMessage({type: 'SKIP_WAITING'});
      // A controllerchange event performs the reload after activation.
      setTimeout(() => { if (!refreshing) location.reload(); }, 3500);
    } else {
      // HTML-only changes also refresh on the same installed app URL.
      location.reload();
    }
  }

  function trackWorker(worker) {
    if (!worker) return;
    if (worker.state === 'installed' && navigator.serviceWorker.controller) showUpdate();
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed' && navigator.serviceWorker.controller) showUpdate();
    });
  }

  async function start() {
    try {
      setupBanner();
      registration = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
      if (registration.waiting && navigator.serviceWorker.controller) showUpdate();
      registration.addEventListener('updatefound', () => trackWorker(registration.installing));
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (refreshing) return;
        refreshing = true;
        location.reload();
      });
      await checkPageVersion();
      await check(true);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) check(true); });
      window.addEventListener('focus', () => check());
      window.addEventListener('online', () => check(true));
      setInterval(() => { if (!document.hidden) check(); }, CHECK_GAP);
    } catch (error) { console.warn('Update detection unavailable:', error); }
  }

  window.ChefAppUpdates = { start, check: () => check(true) };
})();
