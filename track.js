/* Evolve Automotive first-party analytics + consent-gated Meta Pixel.
   Anonymous: no names, numbers or emails. Without consent nothing is stored on the visitor's device
   (each page view gets an in-memory id) and the Meta Pixel is never loaded. With consent a random
   visitor id is kept so returning visits link up, and the Meta Pixel loads (PageView, Contact, Lead). */
(function () {
  'use strict';
  if (navigator.webdriver) return;                                  // headless browsers / bots
  var qs = new URLSearchParams(location.search);
  try {
    if (qs.has('notrack')) localStorage.setItem('ev_notrack', qs.get('notrack') === '0' ? '' : '1');
    if (localStorage.getItem('ev_notrack') === '1') return;         // owner's own devices
  } catch (e) {}

  var ENDPOINT = 'https://sorozowdcfukxipvnurd.supabase.co/rest/v1/evolve_site_events';
  var KEY = 'sb_publishable_AbPhizWmBS7Xny-ESt3hlA_nBcC_mUX';

  function rid() {
    var s = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : (Math.random().toString(36).slice(2) + Date.now().toString(36) + Math.random().toString(36).slice(2));
    return s.replace(/-/g, '').slice(0, 24);
  }
  var pageId = rid();
  var CONSENT_KEY = 'ev_consent_v1';
  var consent = null, visitorId = null;
  try { consent = localStorage.getItem(CONSENT_KEY); } catch (e) {}
  function loadVisitor() {
    if (consent !== 'yes') { visitorId = null; return; }
    try { visitorId = localStorage.getItem('ev_vid') || rid(); localStorage.setItem('ev_vid', visitorId); } catch (e) {}
  }
  loadVisitor();

  /* ---- Meta Pixel: only after the visitor accepts ---- */
  var PIXEL = (window.EV_CONFIG && window.EV_CONFIG.pixel) || '';
  function loadPixel() {
    if (consent !== 'yes' || !PIXEL || window.fbq) return;
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', PIXEL);
    window.fbq('track', 'PageView');
  }
  function pixel(name, params) { try { if (window.fbq) window.fbq('track', name, params || {}); } catch (e) {} }
  loadPixel();

  var w = window.innerWidth || document.documentElement.clientWidth || 0;
  var device = w < 768 ? 'mobile' : (w < 1100 ? 'tablet' : 'desktop');
  var ref = '';
  try { if (document.referrer && new URL(document.referrer).host !== location.host) ref = document.referrer.slice(0, 300); } catch (e) {}
  function clip(v, n) { return v ? String(v).slice(0, n) : null; }

  function send(event, extra, keep) {
    var body = {
      event: event, page_id: pageId, visitor_id: visitorId, consent: consent === 'yes',
      path: clip(location.pathname, 200), device: device, screen_w: w
    };
    if (extra) for (var k in extra) if (extra[k] !== undefined && extra[k] !== null && extra[k] !== '') body[k] = extra[k];
    try {
      fetch(ENDPOINT, {
        method: 'POST', keepalive: !!keep,
        headers: { 'apikey': KEY, 'Content-Type': 'application/json', 'Prefer': 'return=minimal' },
        body: JSON.stringify(body)
      }).catch(function () {});
    } catch (e) {}
  }

  /* ---- page view ---- */
  send('page_view', {
    referrer: ref || null,
    utm_source: clip(qs.get('utm_source') || (qs.get('fbclid') ? 'facebook' : (qs.get('gclid') ? 'google' : '')), 100),
    utm_medium: clip(qs.get('utm_medium') || (qs.get('gclid') ? 'paid' : ''), 100),   // fbclid is on organic Facebook links too, so not "paid"
    utm_campaign: clip(qs.get('utm_campaign'), 150)
  });

  /* ---- sections reached (where people stop) ---- */
  var sections = Array.prototype.slice.call(document.querySelectorAll('[data-track]'));
  var seen = {}, deepest = '', deepestIdx = -1;
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var name = en.target.getAttribute('data-track');
        if (seen[name]) return;
        seen[name] = 1;
        var idx = sections.indexOf(en.target);
        if (idx > deepestIdx) { deepestIdx = idx; deepest = name; }
        send('section_view', { section: name, value: idx });
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -45% 0px', threshold: 0 });
    sections.forEach(function (s) { io.observe(s); });
  }

  /* ---- scroll depth milestones ---- */
  var maxPct = 0, marks = [25, 50, 75, 90, 100], sentMarks = {};
  function onScroll() {
    var doc = document.documentElement;
    var h = Math.max(1, doc.scrollHeight - window.innerHeight);
    var pct = Math.min(100, Math.round((window.scrollY || doc.scrollTop) / h * 100));
    if (pct > maxPct) maxPct = pct;
    marks.forEach(function (m) { if (maxPct >= m && !sentMarks[m]) { sentMarks[m] = 1; send('scroll', { value: m }); } });
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---- clicks on calls to action ---- */
  document.addEventListener('click', function (ev) {
    var el = ev.target && ev.target.closest ? ev.target.closest('a,button') : null;
    if (!el) return;
    var href = el.getAttribute('href') || '';
    var text = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    var sec = el.closest('[data-track]');
    var label = null;
    if (href.indexOf('tel:') === 0) label = 'Call: ' + text;
    else if (href.indexOf('wa.me') > -1) label = 'WhatsApp: ' + text;
    else if (href === '#quote') label = 'Quote: ' + text;
    else if (/google\.com\/maps/.test(href)) label = 'Google reviews link';
    else if (/instagram|tiktok|facebook/.test(href)) label = 'Social: ' + text;
    else if (el.classList.contains('ppf-tab')) label = 'PPF package: ' + text;
    else if (href.charAt(0) === '#' && href.length > 1) label = 'Nav: ' + text;
    else if (el.id === 'lead-submit') label = 'Submit pressed';
    else if (el.id === 'vid-btn') label = 'Hero video: play/pause';
    else if (el.id === 'rev-next' || el.id === 'rev-prev') label = 'Reviews: ' + (el.id === 'rev-next' ? 'next' : 'previous');
    if (label) send('cta_click', { label: label.slice(0, 120), section: sec ? sec.getAttribute('data-track') : null });
    if (href.indexOf('tel:') === 0) pixel('Contact', { content_name: 'Call' });
    else if (href.indexOf('wa.me') > -1) pixel('Contact', { content_name: 'WhatsApp' });
  }, true);

  /* ---- form ---- */
  // Counts only a real person typing or picking something (focus alone is triggered by in-app browsers and autofill).
  var form = document.getElementById('lead-form'), started = false;
  function startForm(ev) {
    if (started || !ev.isTrusted) return;
    if (ev.type === 'click' && !(ev.target.closest && ev.target.closest('.svc-chip'))) return;
    started = true; send('form_start', { section: 'enquiry-form' });
  }
  if (form) ['input', 'change', 'click'].forEach(function (t) { form.addEventListener(t, startForm, true); });
  window.addEventListener('ev:enquiry', function (ev) {
    var d = ev.detail || {};
    send('enquiry', { label: clip([d.service, d.budget, d.timeline].filter(Boolean).join(' | '), 120), section: 'enquiry-form' }, true);
  });

  /* ---- leaving: time on page + deepest section ---- */
  var t0 = Date.now(), visibleMs = 0, lastShow = Date.now(), exited = false;
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { visibleMs += Date.now() - lastShow; exit(); }
    else { lastShow = Date.now(); exited = false; }
  });
  window.addEventListener('pagehide', function () { if (document.visibilityState !== 'hidden') visibleMs += Date.now() - lastShow; exit(); });
  function exit() {
    if (exited) return; exited = true;
    send('page_exit', { value: Math.round(visibleMs / 1000), section: deepest || null, label: 'max_scroll:' + maxPct }, true);
  }

  /* ---- cookie choice: remembering returning visitors + Meta Pixel ---- */
  if (consent !== 'yes' && consent !== 'no') {
    var bar = document.createElement('div');
    bar.setAttribute('role', 'dialog');
    bar.setAttribute('aria-label', 'Cookie choice');
    bar.className = 'ev-consent';
    bar.innerHTML =
      '<p style="margin:0;flex:1 1 260px;font-size:14px;line-height:1.45;color:#D7D7D2">We use cookies to remember your visit and to measure our Facebook &amp; Instagram ads (Meta Pixel). Is that OK? ' +
      '<a href="privacy.html" target="_blank" rel="noopener" style="color:#FF6B6B">Privacy</a></p>' +
      '<div style="display:flex;gap:8px;flex:0 0 auto">' +
      '<button type="button" data-c="no" style="min-height:44px;padding:10px 16px;border-radius:6px;border:1px solid #3A3A3E;background:transparent;color:#F4F4F0;font-weight:600;font-size:14px;cursor:pointer">No thanks</button>' +
      '<button type="button" data-c="yes" style="min-height:44px;padding:10px 18px;border-radius:6px;border:0;background:#D90D0C;color:#FFFFFF;font-weight:800;font-size:14px;cursor:pointer">Accept</button></div>';
    var css = document.createElement('style');
    css.textContent = '.ev-consent{position:fixed;left:12px;right:12px;bottom:12px;z-index:60;max-width:720px;margin:0 auto;display:flex;flex-wrap:wrap;gap:12px;align-items:center;' +
      'background:rgba(20,20,22,0.97);border:1px solid #2E2E32;border-radius:10px;padding:14px 16px;box-shadow:0 10px 30px rgba(0,0,0,0.45);font-family:Inter,system-ui,sans-serif}' +
      '@media (max-width:700px){.ev-consent{bottom:84px}}';
    document.head.appendChild(css);
    document.body.appendChild(bar);
    bar.addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-c]'); if (!b) return;
      consent = b.getAttribute('data-c');
      try { localStorage.setItem(CONSENT_KEY, consent); } catch (e) {}
      loadVisitor();
      loadPixel();
      send('cta_click', { label: consent === 'yes' ? 'Cookies: accepted' : 'Cookies: declined' });
      bar.remove();
    });
  }
})();
