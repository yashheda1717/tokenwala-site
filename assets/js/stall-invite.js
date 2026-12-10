// tokenwala.co/k/CODE (404.html → /k/?c=CODE): a stall's invite page, filled
// from public_stall_invite (migration 96). Shows only the event's public
// facts: name, dates, venue, helplines, organiser logos, no-PIN limit.
(function () {
  var M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function $(id) { return document.getElementById(id); }
  function d(x) { return x.getDate() + ' ' + M[x.getMonth()] + ' ' + x.getFullYear(); }
  function dates(a, b) {
    var s = new Date(a), e = new Date(b);
    if (s.toDateString() === e.toDateString()) return d(s);
    if (s.getFullYear() === e.getFullYear() && s.getMonth() === e.getMonth()) return s.getDate() + '–' + d(e);
    return d(s) + ' – ' + d(e);
  }
  function show(id) { $('k-loading').hidden = true; $(id).hidden = false; }
  function start() {
    var q = new URLSearchParams(location.search).get('c') || '';
    var code = q.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    if (code.length !== 8 || !window.TW) { show('k-missing'); return; }
    window.TW.stallInvite(code).then(function (r) {
      if (!r || r.status !== 'completed') { show('k-missing'); return; }
      var when = dates(r.starts_at, r.ends_at);
      $('k-eyebrow').textContent = [r.name, when, r.venue].filter(Boolean).join(' · ');
      $('k-lead').textContent = 'Take payments by QR at ' + r.name + '. No cash to count, no change to give. Takes 3 minutes.';
      $('k-lead-hi').textContent = r.name + ' में अपनी स्टॉल जोड़ें — सिर्फ़ 3 मिनट।';
      $('k-code').textContent = r.stall_code;
      $('k-code2').textContent = r.stall_code;
      var pf = r.pin_free_paise || 0;
      $('k-pin').textContent = pf > 0
        ? 'Kids use printed cards. Up to ' + window.TW.inr(pf) + ' pays at once; above that the child types the card’s PIN.'
        : 'Kids use printed cards and type the card’s PIN to pay.';
      var logos = (r.logos || []).filter(Boolean);
      if (logos.length) {
        var box = $('k-logos');
        logos.forEach(function (u) { var i = document.createElement('img'); i.src = u; i.alt = ''; i.loading = 'lazy'; box.appendChild(i); });
        box.hidden = false;
      }
      var help = r.helplines || [];
      if (help.length) {
        var tel = $('k-tel');
        help.forEach(function (h) {
          var n = document.createElement('span'); n.textContent = h.name || 'Helpline';
          var a = document.createElement('a'); a.href = 'tel:' + String(h.phone).replace(/[^0-9+]/g, ''); a.textContent = h.phone;
          tel.appendChild(n); tel.appendChild(a);
        });
        $('k-help').hidden = false;
      }
      document.title = 'Join ' + r.name + ' as a stall · Tokenwala';
      $('k-copy').addEventListener('click', function () {
        var b = this;
        (navigator.clipboard ? navigator.clipboard.writeText(r.stall_code) : Promise.reject()).then(
          function () { b.textContent = 'Copied'; }, function () { b.textContent = 'Code: ' + r.stall_code; });
      });
      show('k-ok');
    }).catch(function () { show('k-missing'); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
