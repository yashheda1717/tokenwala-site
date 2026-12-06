// /q/<token>: a quotation the Tokenwala team has sent. Printable.
// Needs api.js (window.TW).
(function () {
  var box = document.getElementById('qt');
  if (!box || !window.TW) return;
  var m = location.pathname.match(/\/q\/([0-9a-f]{32})/i);
  var token = (m && m[1]) || new URLSearchParams(location.search).get('t') || '';

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function date(s) {
    if (!s) return '';
    var d = new Date(s.length === 10 ? s + 'T00:00:00+05:30' : s);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
  }
  function money(p) {
    return '₹' + ((p || 0) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fail(msg) {
    box.removeAttribute('aria-busy');
    box.innerHTML = '<img src="/assets/brand/tikku-sleepy-expired.svg" alt="" width="110" height="110" style="margin:0 auto 12px">' +
      '<h1 style="text-align:center;font-size:26px">' + esc(msg) + '</h1>' +
      '<p style="text-align:center">If you were sent this link, please check it or write to <a href="mailto:hello@tokenwala.co">hello@tokenwala.co</a>.</p>';
  }
  if (!/^[0-9a-f]{32}$/i.test(token)) { fail('This quotation link is incomplete.'); return; }

  TW.quote(token.toLowerCase()).then(function (r) {
    if (!r || r.status !== 'completed') { fail('We couldn’t find this quotation.'); return; }
    var q = r.quote, s = q.supplier || {};
    var rows = (q.items || []).map(function (it, i) {
      return '<tr><td>' + (i + 1) + '</td><td>' + esc(it.description) + '</td><td class="n">' + Number(it.qty).toLocaleString('en-IN') +
        '</td><td class="n">' + money(it.rate_paise) + '</td><td class="n">' + money(it.amount_paise) + '</td></tr>';
    }).join('');
    var tax = q.igst_paise > 0
      ? '<div><span>IGST 18%</span><span>' + money(q.igst_paise) + '</span></div>'
      : '<div><span>CGST 9%</span><span>' + money(q.cgst_paise) + '</span></div><div><span>SGST 9%</span><span>' + money(q.sgst_paise) + '</span></div>';
    var status = q.status === 'accepted' ? 'Accepted' : q.status === 'converted' ? 'Paid' : (q.expired ? 'Expired' : '');
    document.title = 'Quotation ' + q.number + ' · Tokenwala';
    box.removeAttribute('aria-busy');
    box.innerHTML =
      '<div class="qt__top"><div><img src="/assets/brand/tikku-wave.svg" alt="" width="56" height="56" style="margin-bottom:8px">' +
      '<h1>Quotation</h1>' + (status ? '<span class="qt__stamp">' + status + '</span>' : '') + '</div>' +
      '<div class="qt__meta"><b>' + esc(q.number) + '</b><br>Date: ' + date(q.created_at) +
      (q.valid_until ? '<br>Valid until: ' + date(q.valid_until) : '') + '</div></div>' +
      '<div class="qt__parties"><div><h2>From</h2><b>' + esc(s.name || 'Tekhnologia Innovations India Private Limited') + '</b><br>' +
      esc(s.address || '') + (s.gstin ? '<br>GSTIN ' + esc(s.gstin) : '') + '</div>' +
      '<div><h2>For</h2><b>' + esc(q.customer_name) + '</b>' + (q.customer_address ? '<br>' + esc(q.customer_address) : '') +
      (q.customer_gstin ? '<br>GSTIN ' + esc(q.customer_gstin) : '') + (q.place_of_supply ? '<br>Place of supply: ' + esc(q.place_of_supply) : '') + '</div></div>' +
      '<table><thead><tr><th>#</th><th>Item</th><th class="n">Qty</th><th class="n">Rate</th><th class="n">Amount</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<div class="qt__sum"><div><span>Subtotal</span><span>' + money(q.subtotal_paise) + '</span></div>' +
      (q.discount_paise > 0 ? '<div><span>Discount</span><span>− ' + money(q.discount_paise) + '</span></div>' : '') +
      '<div><span>Taxable value</span><span>' + money(q.taxable_paise) + '</span></div>' + tax +
      '<div class="grand"><span>Total</span><span>' + money(q.total_paise) + '</span></div></div>' +
      (q.notes ? '<div class="qt__notes"><b>Notes</b>\n' + esc(q.notes) + '</div>' : '') +
      (q.terms ? '<div class="qt__notes"><b>Terms</b>\n' + esc(q.terms) + '</div>' : '') +
      '<p class="qt__notes">SAC ' + esc(s.sac || '997331') + '. Prices in Indian rupees. Guests pay nothing to Tokenwala; event money settles in the organiser’s own account. ' +
      'To accept, reply to the Tokenwala team or write to hello@tokenwala.co with the quotation number.</p>';
    document.getElementById('qt-actions').hidden = false;
  }).catch(function () { fail('We couldn’t load this quotation just now.'); });

  var pr = document.getElementById('qt-print');
  if (pr) pr.addEventListener('click', function () { window.print(); });
})();
