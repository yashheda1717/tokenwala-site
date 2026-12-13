// Tokenwala site: calls to the public Supabase functions (enquiries, estimates,
// shared quotations). The anon key is public by design; every function it can
// reach is a public_* function that validates its own input.
(function () {
  var URL = 'https://vdglfbvmahbcawrjuuzh.supabase.co';
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZkZ2xmYnZtYWhiY2F3cmp1dXpoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTUyMTM3MzQsImV4cCI6MjExMDc4OTczNH0.8WJbU8F9B7VJvux-WoR6IKOd80zVggF70pwql0E9z78';

  function rpc(fn, args) {
    return fetch(URL + '/rest/v1/rpc/' + fn, {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(args || {})
    }).then(function (r) {
      if (!r.ok) throw new Error('http_' + r.status);
      return r.json();
    });
  }

  // ₹ with Indian grouping, from paise. 0 -> "₹0".
  function inr(paise) {
    var r = Math.round((paise || 0) / 100);
    return '₹' + r.toLocaleString('en-IN');
  }

  var REASONS = {
    phone_invalid: 'Please check the mobile number (10 digits).',
    limit_exceeded: 'We already have a few requests from this number today. We will call you soon.',
    item_invalid: 'Please check the details and try again.',
    not_found: 'We could not find that.'
  };
  function reason(res) {
    if (res && res.reason && REASONS[res.reason]) return REASONS[res.reason];
    return 'Something went wrong. Please try again, or write to hello@tokenwala.co.';
  }

  window.TW = {
    estimate: function (p) { return rpc('public_enquiry_estimate', { p: p }); },
    submit: function (p) { return rpc('public_enquiry_submit', { p: p }); },
    quote: function (token) { return rpc('public_quote', { p_token: token }); },
    stallInvite: function (code) { return rpc('public_stall_invite', { p_code: code }); },
    joinInfo: function (code) { return rpc('public_join_info', { p_code: code }); },
    inr: inr,
    reason: reason
  };
})();
