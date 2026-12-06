// Approver review page for AI-drafted client packs (edge function enquiry-pack).
// The link carries #id=<pack>&t=<token>; the fragment never reaches a server.
// Loading only reads; nothing is sent to the client until "Approve" is pressed.
(function () {
  var FN = 'https://vdglfbvmahbcawrjuuzh.supabase.co/functions/v1/enquiry-pack';
  var h = new URLSearchParams(location.hash.slice(1));
  var id = h.get('id') || '', t = h.get('t') || '', wantsEdit = h.get('edit') === '1';
  var $ = function (x) { return document.getElementById(x); };
  var FIELDS = ['subject', 'email_intro', 'guide_md', 'advisory'];
  var hasEmail = false;

  function say(text, kind) { var m = $('msg'); m.textContent = text; m.className = 'note' + (kind ? ' ' + kind : ''); m.hidden = !text; }

  function call(op, extra) {
    var body = { id: id, t: t, op: op };
    for (var k in (extra || {})) body[k] = extra[k];
    return fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); });
  }

  function inline(el, text) { // **bold** only, built with text nodes (no HTML injection)
    text.split(/(\*\*[^*]+\*\*)/).forEach(function (part) {
      if (/^\*\*[^*]+\*\*$/.test(part)) { var b = document.createElement('strong'); b.textContent = part.slice(2, -2); el.appendChild(b); }
      else if (part) el.appendChild(document.createTextNode(part));
    });
  }
  function render(md) {
    var out = $('preview'); out.textContent = ''; var list = null, kind = null;
    md.replace(/\r/g, '').split('\n').forEach(function (line) {
      var m;
      if ((m = /^(#{1,3})\s+(.*)$/.exec(line))) { list = null; var hh = document.createElement('h' + (m[1].length + 1)); inline(hh, m[2]); out.appendChild(hh); }
      else if ((m = /^\s*[-*]\s+(.*)$/.exec(line)) || (m = /^\s*\d+[.)]\s+(.*)$/.exec(line))) {
        var k = /^\s*\d/.test(line) ? 'ol' : 'ul';
        if (!list || kind !== k) { list = document.createElement(k); kind = k; out.appendChild(list); }
        var li = document.createElement('li'); inline(li, m[1]); list.appendChild(li);
      } else if (!line.trim()) { list = null; }
      else { list = null; var p = document.createElement('p'); inline(p, line); out.appendChild(p); }
    });
  }

  function show(res, note, kind) {
    if (!res || res.status !== 'completed') { $('body').hidden = true; say('This link is not valid or has expired.', 'bad'); return; }
    var q = res.enquiry || {}, p = res.pack || {};
    hasEmail = typeof q.email === 'string' && q.email.indexOf('@') > 0;
    $('title').textContent = 'Client pack · ' + (q.name || '') + (q.ref ? ' (' + q.ref + ')' : '');
    var facts = $('facts'); facts.textContent = '';
    [['Organisation', q.organisation], ['City', q.city], ['Phone', q.phone], ['Email', q.email || '(none: send the WhatsApp advisory yourself)'],
     ['Event', q.event_name], ['Type', q.event_type], ['Start', q.start_date], ['Days', q.days], ['Stalls', q.stalls],
     ['Footfall', q.footfall], ['Message', q.message]].forEach(function (r) {
      if (r[1] === null || r[1] === undefined || r[1] === '') return;
      var tr = document.createElement('tr'), a = document.createElement('td'), b = document.createElement('td');
      a.textContent = r[0]; b.textContent = String(r[1]); tr.appendChild(a); tr.appendChild(b); facts.appendChild(tr);
    });
    var pending = p.status === 'pending_approval' && !p.expired;
    FIELDS.forEach(function (f) { $(f).value = p[f] || ''; $(f).readOnly = !pending; });
    $('btns').hidden = !pending;
    $('approve').textContent = hasEmail ? 'Approve & send to ' + q.email : 'Approve (no email: I’ll send on WhatsApp)';
    render($('guide_md').value);
    $('body').hidden = false;
    var status = { approved: 'Approved.', sent: 'Sent to ' + (p.sent_to || 'the client') + '.', rejected: 'Rejected. Nothing was sent.', failed: 'This draft failed.' }[p.status];
    if (note) say(note, kind);
    else if (p.expired && p.status === 'pending_approval') say('This link has expired (14 days).', 'bad');
    else if (!pending) say(status || p.status, 'ok');
    else say(wantsEdit ? 'Edit any field, then approve. Nothing has been sent yet.' : 'Nothing has been sent yet. Edit if needed, then approve.');
    if (pending && wantsEdit) $('email_intro').focus();
  }

  function decide(op) {
    if (op === 'reject' && !confirm('Reject this pack? Nothing will be sent.')) return;
    $('approve').disabled = $('reject').disabled = true;
    var edits = {}; FIELDS.forEach(function (f) { edits[f] = $(f).value; });
    say(op === 'approve' ? 'Sending…' : 'Saving…');
    call(op, edits).then(function (r) {
      var o = r.outcome;
      if (r.status !== 'completed') return call('get').then(function (g) { show(g, 'Not changed: ' + (r.reason || 'already decided') + '.', 'bad'); });
      if (o === 'sent') show(r, 'Sent to ' + r.sent_to + '. The enquiry is now marked contacted.', 'ok');
      else if (o === 'approved_no_email') show(r, 'Approved. The client gave no email: copy the WhatsApp advisory and send it from your phone.', 'ok');
      else if (o === 'send_failed') show(r, 'Approved, but the email failed (' + (r.error || '') + '). Forward it yourself or ask Claude.', 'bad');
      else show(r, 'Rejected. Nothing was sent to the client.', 'ok');
    }).catch(function () { say('Network problem. Nothing was changed; try again.', 'bad'); $('approve').disabled = $('reject').disabled = false; });
  }

  $('guide_md').addEventListener('input', function () { render(this.value); });
  $('approve').addEventListener('click', function () { decide('approve'); });
  $('reject').addEventListener('click', function () { decide('reject'); });
  $('copy').addEventListener('click', function () {
    var a = $('advisory'); a.select();
    (navigator.clipboard ? navigator.clipboard.writeText(a.value) : Promise.reject()).then(function () { $('copy').textContent = 'Copied'; }, function () { document.execCommand('copy'); });
  });

  if (!/^[0-9a-f-]{36}$/.test(id) || !/^[0-9a-f]{48}$/.test(t)) { say('This link is not valid or has expired.', 'bad'); return; }
  history.replaceState(null, '', location.pathname); // keep the token out of history/screenshots of the URL bar
  call('get').then(function (r) { show(r); }).catch(function () { say('Could not load. Check your connection and reload the link from the email.', 'bad'); });
})();
