// Tokenwala /e/CODE and /s/CODE handoff.
// 1. Read the code from the path (/e/CODE, /s/CODE) or ?c=CODE.
// 2. Try the app: tokenwala://e/CODE or tokenwala://s/CODE
//    (Android: intent:// URL with a fallback back to this page; iOS: only on tap,
//    because Safari shows an error alert for an unknown scheme).
// 3. Always offer the web wallet: /w/#/e/CODE or /w/#/s/CODE.
(function () {
  var k0 = document.documentElement.getAttribute('data-kind');
  var kind = k0 === 's' || k0 === 't' ? k0 : 'e';
  var ANDROID_PACKAGE = 'in.tokenwala.tokenwala';
  var $ = function (id) { return document.getElementById(id); };

  function readCode() {
    var parts = location.pathname.split('/').filter(Boolean);
    var i = parts.indexOf(kind);
    var fromPath = i >= 0 && parts[i + 1] && parts[i + 1] !== 'index.html' ? parts[i + 1] : '';
    var fromQuery = new URLSearchParams(location.search).get('c') || '';
    var raw = fromPath || fromQuery;
    try { raw = decodeURIComponent(raw); } catch (e) { /* keep raw */ }
    return raw.replace(/\s+/g, '');
  }
  function valid(c) { return /^[A-Za-z0-9_-]{3,64}$/.test(c); }
  function pretty(c) { return c.length === 8 && /^[A-Z0-9]+$/.test(c) ? c.slice(0, 4) + ' ' + c.slice(4) : c; }

  var code = readCode();
  var ua = navigator.userAgent || '';
  var isAndroid = /Android/i.test(ua);
  var isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var noApp = location.hash === '#noapp';

  if (!valid(code)) {
    $('ok').hidden = true;
    $('bad').hidden = false;
    if (code) $('bad-msg').hidden = false;
    var form = $('code-form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = $('code-input').value.replace(/\s+/g, '').toUpperCase();
      if (valid(v)) location.href = '/' + kind + '/' + encodeURIComponent(v);
      else { $('code-input').setAttribute('aria-invalid', 'true'); $('code-hint').textContent = $('code-hint').getAttribute('data-err'); $('code-input').focus(); }
    });
    return;
  }

  var enc = encodeURIComponent(code);
  var appUrl = 'tokenwala://' + kind + '/' + enc;
  var webUrl = '/w/#/' + kind + '/' + enc;
  var here = location.origin + location.pathname + location.search + '#noapp';
  var intentUrl = 'intent://' + kind + '/' + enc + '#Intent;scheme=tokenwala;package=' + ANDROID_PACKAGE +
    ';S.browser_fallback_url=' + encodeURIComponent(here) + ';end';

  $('code').textContent = pretty(code);
  // One-off event details (JOYFUL JOURNEY 3.0, 12–13 Dec 2026). Remove after the event.
  if (kind === 'e' && code.toUpperCase() === 'JOYFULL3' && $('event-info')) $('event-info').hidden = false;
  document.title = document.title.replace(' · ', ' ' + pretty(code) + ' · ');

  // Wording by what the code is: a café/shop prepaid pass (outlet) or an event.
  // Shown neutral ("Welcome") until the lookup answers, so a café never reads "mela".
  function setText(id, t) { var el = $(id); if (el) el.textContent = t; }
  var EVENT_COPY = {
    title: 'You’re invited to the mela', hi: 'मेले में आपका स्वागत है',
    lead: 'Join the event to top up and pay every stall with a scan.'
  };
  if (kind === 'e' && window.TW && window.TW.joinInfo) {
    window.TW.joinInfo(code).then(function (j) {
      if (!j || j.status !== 'completed') return;
      if (j.kind === 'outlet') {
        setText('join-title', 'Welcome to ' + j.name);
        setText('join-hi', j.name + ' में आपका स्वागत है');
        setText('join-lead', 'Get your prepaid pass: top up once, then order and pay at the counter with a scan.');
        setText('join-label', 'Pass code');
        setText('join-admit', 'Prepaid pass');
        $('join-ticket').setAttribute('aria-label', 'Pass code');
        var days = +j.pass_validity_days;
        if (days > 0) {
          var span = days % 365 === 0 ? (days / 365 === 1 ? '1 year' : days / 365 + ' years') : days + ' days';
          setText('join-note', 'Your balance stays valid for ' + span + ' after each top-up.');
          $('join-note').hidden = false;
        }
        document.title = j.name + ' · Prepaid pass · Tokenwala';
      } else {
        setText('join-title', EVENT_COPY.title);
        setText('join-hi', EVENT_COPY.hi);
        setText('join-lead', EVENT_COPY.lead);
      }
      if (j.card_art_url) {
        var img = $('join-card');
        img.alt = j.name;
        img.src = j.card_art_url;
        img.hidden = false;
      }
    }).catch(function () { /* keep the neutral wording */ });
  }
  $('open-app').href = isAndroid ? intentUrl : appUrl;
  if (!isAndroid && !isIOS) $('open-app').hidden = true; // no app on desktop
  $('open-web').href = webUrl;
  if (kind === 't') $('open-web').textContent = 'Open the menu';

  var status = $('status');
  function say(text, spin) {
    status.innerHTML = '';
    if (spin) { var s = document.createElement('span'); s.className = 'spinner'; s.setAttribute('aria-hidden', 'true'); status.appendChild(s); }
    status.appendChild(document.createTextNode(text));
  }

  // Table / screen QRs (seat orders, migration 102): the web wallet asks for the
  // seat; the store apps learn that in 1.0.3. Until then these open on the web.
  if (kind === 't') {
    $('open-app').hidden = true;
    say('');
    return;
  }

  if (noApp) {
    say(status.getAttribute('data-noapp'));
  } else if (isAndroid) {
    say(status.getAttribute('data-opening'), true);
    setTimeout(function () { location.href = intentUrl; }, 250);
    setTimeout(function () { if (!document.hidden) say(status.getAttribute('data-fallback')); }, 2200);
  } else if (isIOS) {
    say(status.getAttribute('data-ios'));
  } else {
    say(status.getAttribute('data-desktop'));
  }
})();
