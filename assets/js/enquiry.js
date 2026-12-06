// Enquiry page: live estimate from the server rate card, then submit.
// Needs api.js (window.TW).
(function () {
  var form = document.getElementById('enq');
  if (!form || !window.TW) return;
  var f = form.elements;
  var $ = function (id) { return document.getElementById(id); };
  var card = $('est'), lines = $('est-lines'), total = $('est-total'), note = $('est-note'), sub = $('est-sub'), tikku = $('est-tikku');
  var err = $('enq-err'), go = $('enq-go');

  // Prefill from Tikku or a link: ?stalls=&footfall=&days=&type=
  var q = new URLSearchParams(location.search);
  [['stalls', 'f-stalls'], ['footfall', 'f-foot'], ['days', 'f-days']].forEach(function (p) {
    var v = parseInt(q.get(p[0]), 10);
    if (v > 0) $(p[1]).value = v;
  });
  if (q.get('type')) {
    var opt = f.event_type.querySelector('option[value="' + q.get('type').replace(/[^a-z]/g, '') + '"]');
    if (opt) f.event_type.value = opt.value;
  }

  function n(name) { return parseInt(String(f[name].value).replace(/[^0-9]/g, ''), 10); }
  function inputs() {
    return { stalls: n('stalls'), footfall: n('footfall'), days: n('days'),
             addons: { setup_days: n('setup_days') || 0, priority: f.priority.checked, branding: f.branding.checked,
                       bands: n('bands') || 0, cards: n('cards') || 0 } };
  }

  var seq = 0, timer = null;
  function render(est) {
    lines.innerHTML = '';
    (est.lines || []).forEach(function (l) {
      var li = document.createElement('li');
      var a = document.createElement('span');
      a.textContent = (l.estimated ? '~ ' : '') + l.description + (l.qty > 1 ? ' × ' + Number(l.qty).toLocaleString('en-IN') : '');
      var b = document.createElement('b');
      b.textContent = TW.inr(l.amount_paise);
      li.appendChild(a); li.appendChild(b); lines.appendChild(li);
    });
    total.textContent = TW.inr(est.total_paise);
    sub.textContent = est.plan === 'free' ? 'Free plan fits your event 🎉 · GST included' : 'Launch pricing · GST included';
    note.textContent = 'Based on about ' + TW.inr(est.expected_spend_paise) + ' spent at stalls (₹300 a visitor). ' +
      '~ marks the usage fee, billed monthly on actual payments. Money settles in your own account.';
    tikku.src = est.plan === 'free' ? '/assets/brand/tikku-wow.svg' : '/assets/brand/tikku-paid.svg';
  }
  function refresh() {
    var p = inputs();
    if (!(p.stalls >= 1 && p.footfall >= 1 && p.days >= 1)) {
      lines.innerHTML = '<li><span>Fill in stalls, visitors and days.</span></li>';
      total.textContent = '—';
      return;
    }
    var mine = ++seq;
    card.classList.add('loading');
    TW.estimate(p).then(function (est) {
      if (mine !== seq) return;
      card.classList.remove('loading');
      if (est && est.status === 'completed') render(est);
      else { lines.innerHTML = '<li><span>Check the numbers: stalls 1–2,000, visitors up to 10 lakh, days 1–60.</span></li>'; total.textContent = '—'; }
    }).catch(function () {
      if (mine !== seq) return;
      card.classList.remove('loading');
      lines.innerHTML = '<li><span>Couldn’t load the price just now. You can still send the enquiry.</span></li>';
    });
  }
  form.addEventListener('input', function (e) {
    if (['stalls', 'footfall', 'days', 'setup_days', 'priority', 'branding', 'bands', 'cards'].indexOf(e.target.name) < 0) return;
    clearTimeout(timer);
    timer = setTimeout(refresh, 250);
  });
  refresh();

  function bad(field, msg) {
    field.setAttribute('aria-invalid', 'true');
    field.focus();
    err.textContent = msg;
    return false;
  }
  function valid() {
    form.querySelectorAll('[aria-invalid]').forEach(function (x) { x.removeAttribute('aria-invalid'); });
    err.textContent = '';
    var p = inputs();
    if (!(p.stalls >= 1 && p.stalls <= 2000)) return bad(f.stalls, 'Stalls: a number from 1 to 2,000.');
    if (!(p.footfall >= 1 && p.footfall <= 1000000)) return bad(f.footfall, 'Visitors: a number up to 10,00,000.');
    if (!(p.days >= 1 && p.days <= 60)) return bad(f.days, 'Days: 1 to 60.');
    if (f.name.value.trim().length < 2) return bad(f.name, 'Please tell us your name.');
    var d = f.phone.value.replace(/[^0-9]/g, '').replace(/^(91|0)(?=[6-9][0-9]{9}$)/, '');
    if (!/^[6-9][0-9]{9}$/.test(d)) return bad(f.phone, 'Please enter a 10-digit Indian mobile number.');
    var em = f.email.value.trim();
    if (em && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return bad(f.email, 'That email doesn’t look right.');
    return true;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!valid()) return;
    var p = inputs();
    var body = {
      name: f.name.value, phone: f.phone.value, email: f.email.value, organisation: f.organisation.value,
      city: f.city.value, event_type: f.event_type.value, event_name: f.event_name.value,
      start_date: f.start_date.value || null, stalls: p.stalls, footfall: p.footfall, days: p.days, addons: p.addons,
      message: f.message.value, wants_quote: f.wants_quote.checked, website: f.website.value, source: 'page'
    };
    go.disabled = true;
    go.textContent = 'Sending…';
    TW.submit(body).then(function (r) {
      if (!r || r.status !== 'completed') {
        err.textContent = TW.reason(r);
        if (r && r.reason === 'phone_invalid') f.phone.setAttribute('aria-invalid', 'true');
        go.disabled = false; go.textContent = 'Send enquiry';
        return;
      }
      var done = document.createElement('div');
      done.className = 'enq-done';
      done.innerHTML = '<img src="/assets/brand/tikku-paid.svg" alt="" width="120" height="120">' +
        '<h2>Thank you! We’ve got it.</h2><p>Your reference</p><div class="ref"></div>' +
        '<p>' + (body.wants_quote
          ? 'We’ll check the numbers and send your formal quotation, usually within a working day.'
          : 'Someone from Tokenwala will call you soon.') + ' Keep the reference handy.</p>' +
        '<p><a class="btn btn--ghost" href="/">Back to home</a></p>';
      done.querySelector('.ref').textContent = r.ref;
      form.replaceWith(done);
      done.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }).catch(function () {
      err.textContent = 'Couldn’t send just now. Please try again in a minute, or write to hello@tokenwala.co.';
      go.disabled = false; go.textContent = 'Send enquiry';
    });
  });
})();
