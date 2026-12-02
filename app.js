(function () {
  'use strict';
  var cfg = window.EV_CONFIG || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var still = false;
  try { still = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* ---------- hero video (iOS / Low Power friendly) + pause button ---------- */
  var vid = $('#hero-vid'), vbtn = $('#vid-btn'), userPaused = false;
  function setIcons() {
    if (!vbtn) return;
    var paused = vid.paused;
    $('.vid-ico-pause', vbtn).style.display = paused ? 'none' : 'flex';
    $('.vid-ico-play', vbtn).style.display = paused ? 'flex' : 'none';
    vbtn.setAttribute('aria-label', paused ? 'Play the Porsche video' : 'Pause the Porsche video');
  }
  function play() {
    if (!vid || userPaused) return;
    vid.muted = true; vid.setAttribute('muted', ''); vid.setAttribute('playsinline', '');
    if (vid.paused) { var p = vid.play(); if (p && p.catch) p.catch(function () {}); }
  }
  if (vid) {
    vid.addEventListener('play', setIcons); vid.addEventListener('pause', setIcons);
    play(); setTimeout(play, 800); setTimeout(play, 2500);
    ['touchstart', 'scroll'].forEach(function (ev) { window.addEventListener(ev, play, { passive: true, once: true }); });
    if (vbtn) vbtn.addEventListener('click', function () {
      if (vid.paused) { userPaused = false; play(); } else { userPaused = true; vid.pause(); }
    });
    // pause while scrolled off screen to save battery, resume when back
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) play(); else if (!vid.paused) vid.pause();
      }).observe(vid);
    }
  }

  /* ---------- before / after sliders ---------- */
  $$('[data-ba-range]').forEach(function (range) {
    var k = range.getAttribute('data-ba-range');
    var clip = $('[data-ba-clip="' + k + '"]'), moves = $$('[data-ba-move="' + k + '"]');
    var upd = function () {
      var v = Number(range.value);
      clip.style.clipPath = 'inset(0 ' + (100 - v) + '% 0 0)';
      moves.forEach(function (m) { m.style.left = v + '%'; });
    };
    range.addEventListener('input', upd); range.addEventListener('change', upd);
  });

  /* ---------- PPF package tabs ---------- */
  var PKGS = {"front": {"img": "assets/ppf-red-front.jpg", "name": "Front end", "who": "For daily drivers doing motorway miles. Everything that faces the road.", "panels": ["Front bumper", "Full bonnet", "Front wings", "Wing mirrors", "Headlights"]}, "track": {"img": "assets/ppf-red-track.jpg", "name": "Track pack", "who": "For performance cars. Front end plus every high-impact zone.", "panels": ["Everything in Front end", "A-pillars & screen header", "Sills & lower doors"]}, "full": {"img": "assets/ppf-red-full.jpg", "name": "Full car", "who": "Every painted panel, in gloss, satin, matte or carbon.", "panels": ["Bumpers, bonnet & wings", "Doors, sills & quarters", "Roof, pillars & boot", "Mirrors & headlights", "Free ceramic top coat"]}};
  var LI = "<li style=\"display:flex;gap:10px\"><svg width=\"18\" height=\"18\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#FF4D4D\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" style=\"flex:0 0 auto;margin-top:3px\"><path d=\"M5 12l5 5L20 7\"></path></svg><span>%P%</span></li>";
  var TAB_ON = 'min-height:44px;padding:10px 20px;border-radius:999px;font-weight:700;font-size:15px;cursor:pointer;background:#D90D0C;color:#FFFFFF;border:1px solid #D90D0C', TAB_OFF = 'min-height:44px;padding:10px 20px;border-radius:999px;font-weight:600;font-size:15px;cursor:pointer;background:transparent;color:#F4F4F0;border:1px solid #3A3A3E';
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  $$('.ppf-tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var p = PKGS[btn.getAttribute('data-pkg')];
      $$('.ppf-tab').forEach(function (b) {
        var on = b === btn; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.setAttribute('style', on ? TAB_ON : TAB_OFF);
      });
      var img = $('#ppf-img');
      img.src = p.img; img.alt = p.name + ' PPF coverage: ' + p.panels.join(', ');
      $('#ppf-name').textContent = p.name;
      $('#ppf-who').textContent = p.who;
      $('#ppf-panels').innerHTML = p.panels.map(function (t) { return LI.replace('%P%', esc(t)); }).join('');
    });
  });
  Object.keys(PKGS).forEach(function (k) { var i = new Image(); i.src = PKGS[k].img; });

  /* ---------- review arrows ---------- */
  var revs = $('#revs');
  function scrollRevs(dir) {
    if (!revs) return;
    revs.scrollBy({ left: dir * Math.max(300, revs.clientWidth * 0.8), behavior: still ? 'auto' : 'smooth' });
  }
  var rp = $('#rev-prev'), rn = $('#rev-next');
  if (rp) rp.addEventListener('click', function () { scrollRevs(-1); });
  if (rn) rn.addEventListener('click', function () { scrollRevs(1); });

  /* ---------- service chips ---------- */
  var CH_ON = 'min-height:44px;padding:10px 18px;border-radius:999px;font-weight:600;font-size:15px;cursor:pointer;background:#D90D0C;color:#FFFFFF;border:1px solid #D90D0C', CH_OFF = 'min-height:44px;padding:10px 18px;border-radius:999px;font-weight:600;font-size:15px;cursor:pointer;background:transparent;color:#F4F4F0;border:1px solid #3A3A3E';
  var service = 'Full wrap';
  $$('.svc-chip').forEach(function (btn) {
    btn.addEventListener('click', function () {
      service = btn.getAttribute('data-svc');
      $$('.svc-chip').forEach(function (b) {
        var on = b === btn; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.setAttribute('style', on ? CH_ON : CH_OFF);
      });
    });
  });

  /* ---------- tracking params (kept for the session, sent with the enquiry) ---------- */
  var TRACK = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid', 'ttclid'];
  var tracked = {};
  try { tracked = JSON.parse(sessionStorage.getItem('ev_track') || '{}'); } catch (e) {}
  var qs = new URLSearchParams(location.search);
  TRACK.forEach(function (k) { if (qs.get(k)) tracked[k] = qs.get(k); });
  try { sessionStorage.setItem('ev_track', JSON.stringify(tracked)); } catch (e) {}

  /* ---------- lead form ---------- */
  var form = $('#lead-form');
  if (!form) return;
  var status = $('#lead-status'), submit = $('#lead-submit'), label = submit.textContent;
  var tel = 'tel:' + (cfg.phone || ''), telD = cfg.phoneDisplay || '';

  function show(kind, html) {
    status.style.display = 'block';
    status.style.background = kind === 'ok' ? 'rgba(46,160,90,0.12)' : 'rgba(217,13,12,0.12)';
    status.style.border = '1px solid ' + (kind === 'ok' ? '#2EA05A' : '#D90D0C');
    status.style.color = '#F4F4F0';
    status.innerHTML = html;
  }
  function e164(p) {
    var d = String(p).replace(/[^\d+]/g, '');
    if (d.indexOf('+') === 0) return d;
    if (d.indexOf('44') === 0) return '+' + d;
    if (d.indexOf('0') === 0) return '+44' + d.slice(1);
    return d;
  }
  function send(d) {
    if (!cfg.webhook) return Promise.reject(new Error('no webhook'));
    return fetch(cfg.webhook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); });
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var f = form.elements;
    var d = {
      name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim(),
      car: f.car.value.trim(), service: service, budget: f.budget.value, timeline: f.timeline.value,
      finish: f.finish.value.trim(), consent: f.consent.checked ? 'yes' : 'no'
    };
    var err = null, bad = null;
    if (!d.name) { err = 'Please add your name.'; bad = f.name; }
    else if (d.phone.replace(/\D/g, '').length < 10) { err = 'Please add a phone number we can ring you back on.'; bad = f.phone; }
    else if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) { err = 'That email doesn\'t look right.'; bad = f.email; }
    else if (d.car.length < 2) { err = 'Please tell us your car (make and model) so we can price it.'; bad = f.car; }
    else if (!f.consent.checked) { err = 'Please tick the box so we can contact you about your enquiry.'; bad = f.consent; }
    if (err) { show('err', esc(err)); if (bad && bad.focus) bad.focus(); return; }

    var parts = d.name.split(/\s+/);
    d.first_name = parts[0]; d.last_name = parts.slice(1).join(' ');
    d.phone_e164 = e164(d.phone);
    d.details = ['Service: ' + d.service, d.car && 'Car: ' + d.car, d.budget && 'Budget: ' + d.budget,
      d.timeline && 'When: ' + d.timeline, d.finish && 'Colour/finish: ' + d.finish].filter(Boolean).join('\n');
    d.source = 'Website form (' + location.hostname + ')';
    d.page = location.href.split('#')[0];
    d.submitted_at = new Date().toISOString();
    Object.keys(tracked).forEach(function (k) { d[k] = tracked[k]; });

    submit.disabled = true; submit.style.opacity = '0.6'; submit.textContent = 'Sending…';
    send(d).then(function () {
      Array.prototype.slice.call(form.children).forEach(function (el) { if (el !== status) el.style.display = 'none'; });
      show('ok', '<strong style="font-size:18px">Thanks ' + esc(d.first_name) + ', that\'s with us.</strong><br>Reuben will be in touch shortly with your exact price and the next free dates. Can\'t wait? <a href="' + tel + '">Call ' + esc(telD) + '</a>.');
      status.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
      try { window.dispatchEvent(new CustomEvent('ev:enquiry', { detail: { service: d.service, budget: d.budget, timeline: d.timeline } })); } catch (e) {}
      // The Lead event goes to Meta from GHL (Conversions API), the same way Facebook form leads do, so the Pixel doesn't send a second one.
    }).catch(function () {
      submit.disabled = false; submit.style.opacity = '1'; submit.textContent = label;
      show('err', 'Sorry, that didn\'t send. Please <a href="' + tel + '">call ' + esc(telD) + '</a> or email <a href="mailto:sales@evolve-automotive.com">sales@evolve-automotive.com</a> and we\'ll get straight back to you.');
    });
  });
})();
