/* Chef Amit's Kitchen – free media helper.
 * Photo: Wikimedia Commons public API, no API key (internet required).
 * Video: YouTube recipe SEARCH link, not a verified individual video.
 * Artist/licence/source must remain visible when reusing Commons photos.
 */
(function () {
  'use strict';
  const ignored = new Set(['and', 'or', 'the', 'a', 'recipe', 'food', 'dish', 'homemade', 'style', 'special', 'of', 'with', 'ka', 'ki', 'ke']);
  const cache = new Map();
  function words(input) {
    return String(input || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9\u0900-\u097f]+/g, ' ').trim().split(/\s+/).filter(w => w.length > 1 && !ignored.has(w));
  }
  function videoSearch(title) {
    return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(String(title || '').trim() + ' recipe');
  }
  function isVideoSearch(url) {
    try { const u = new URL(url); return /(^|\.)youtube\.com$/.test(u.hostname) && u.pathname === '/results'; }
    catch (_) { return false; }
  }
  function textFromHtml(html) {
    try {
      const doc = new DOMParser().parseFromString(String(html || ''), 'text/html');
      return (doc.body.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 120);
    } catch (_) { return String(html || '').replace(/<[^>]+>/g, '').slice(0, 120); }
  }
  function score(candidateName, title) {
    const target = words(title);
    const file = words(candidateName.replace(/^File:/, '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_-]/g, ' '));
    if (!target.length) return 0;
    const matches = target.filter(t => file.some(f => f === t || (t.length > 5 && f.startsWith(t))));
    if (target.length >= 3 && matches.length < 2) return 0;
    if (target.length === 2 && matches.length < 2) return 0;
    return matches.length / target.length;
  }
  function usableLicense(name) {
    const v = String(name || '').toLowerCase().trim();
    return v === 'cc0' || v === 'public domain' || v.startsWith('cc by') || v.startsWith('pd-') || v === 'pd';
  }
  async function searchPhoto(title, signal) {
    title = String(title || '').trim();
    if (title.length < 3) return null;
    const key = title.toLowerCase();
    if (cache.has(key)) return cache.get(key);
    const queries = [title, title + ' food'];
    let best = null;
    try {
      for (const q of queries) {
        const params = new URLSearchParams({
          action: 'query', format: 'json', formatversion: '2', origin: '*',
          generator: 'search', gsrsearch: q, gsrnamespace: '6', gsrlimit: '15',
          prop: 'imageinfo', iiprop: 'url|mime|extmetadata', iiurlwidth: '800'
        });
        const response = await fetch('https://commons.wikimedia.org/w/api.php?' + params, { signal, mode: 'cors' });
        if (!response.ok) throw new Error('Wikimedia photo service unavailable');
        const data = await response.json();
        const pages = data && data.query && Array.isArray(data.query.pages) ? data.query.pages : [];
        const results = pages.map(page => {
          const info = (page.imageinfo || [])[0];
          if (!info || !/^image\/(jpeg|png|webp)$/.test(info.mime || '')) return null;
          const m = info.extmetadata || {};
          const license = m.LicenseShortName && m.LicenseShortName.value;
          if (!usableLicense(license)) return null;
          const image = info.thumburl || info.url;
          const source = info.descriptionurl;
          if (!image || !/^https:\/\/upload\.wikimedia\.org\//.test(image) || !source || !/^https:\/\/commons\.wikimedia\.org\//.test(source)) return null;
          const rank = score(page.title || '', title);
          if (rank < 0.66) return null;
          const artist = textFromHtml(m.Artist && m.Artist.value) || 'Contributor';
          return { image, source, credit: artist + ' · ' + license + ' · Wikimedia Commons', rank };
        }).filter(Boolean).sort((a, b) => b.rank - a.rank);
        if (results.length) { best = results[0]; break; }
      }
    } catch (e) {
      if (signal && signal.aborted) throw e;
      return null;
    }
    if (best) cache.set(key, best);
    return best;
  }
  window.ChefRecipeMediaFill = { videoSearch, isVideoSearch, searchPhoto };
}());
