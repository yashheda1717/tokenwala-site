// Tikku, the Tokenwala ticket: a guided helper on every marketing page.
// No AI: buttons and simple keyword matching. Gives instant estimates, answers
// common questions, takes enquiries and call-back requests (they land in the
// super-admin console), and points existing organisers to in-app support.
// Needs api.js (window.TW). No dependencies.
(function () {
  if (!window.TW || document.getElementById('tikku-helper')) return;

  var POSE = {
    wave: '/assets/brand/tikku-wave.svg', happy: '/assets/brand/tikku-happy.svg', wink: '/assets/brand/tikku-wink.svg',
    wow: '/assets/brand/tikku-wow.svg', paid: '/assets/brand/tikku-paid.svg', sleepy: '/assets/brand/tikku-sleepy-expired.svg'
  };
  var store = {
    get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  };
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  // ---------------------------------------------------------------- DOM
  var root = el('div', 'tikku-bot');
  root.id = 'tikku-helper';
  var fab = el('button', 'tikku__fab');
  fab.type = 'button';
  fab.setAttribute('aria-haspopup', 'dialog');
  fab.setAttribute('aria-expanded', 'false');
  fab.setAttribute('aria-label', 'Chat with Tikku, the Tokenwala helper');
  var fabImg = el('img');
  fabImg.src = POSE.wave; fabImg.alt = ''; fabImg.width = 64; fabImg.height = 64;
  fab.appendChild(fabImg);
  var bubble = el('div', 'tikku__hint');
  bubble.innerHTML = '<b>Namaste! I’m Tikku.</b> Want a price for your event in 30 seconds?';
  var hintClose = el('button', 'tikku__hint-x', '×');
  hintClose.type = 'button';
  hintClose.setAttribute('aria-label', 'Hide');
  bubble.appendChild(hintClose);

  var panel = el('section', 'tikku__panel');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Tikku, the Tokenwala helper');
  panel.hidden = true;
  var head = el('header', 'tikku__head');
  var avatar = el('img', 'tikku__avatar');
  avatar.src = POSE.happy; avatar.alt = ''; avatar.width = 44; avatar.height = 44;
  var titles = el('div', 'tikku__titles');
  titles.appendChild(el('b', null, 'Tikku'));
  titles.appendChild(el('span', null, 'Tokenwala helper · usually replies instantly'));
  var restart = el('button', 'tikku__icon', '↺');
  restart.type = 'button'; restart.title = 'Start over'; restart.setAttribute('aria-label', 'Start over');
  var close = el('button', 'tikku__icon', '×');
  close.type = 'button'; close.setAttribute('aria-label', 'Close chat');
  head.appendChild(avatar); head.appendChild(titles); head.appendChild(restart); head.appendChild(close);
  var log = el('div', 'tikku__log');
  log.setAttribute('role', 'log');
  log.setAttribute('aria-live', 'polite');
  var chips = el('div', 'tikku__chips');
  var form = el('form', 'tikku__form');
  var input = el('input');
  input.type = 'text'; input.autocomplete = 'off'; input.placeholder = 'Type a question…';
  input.setAttribute('aria-label', 'Message to Tikku');
  input.maxLength = 500;
  var send = el('button', 'tikku__send', '➤');
  send.type = 'submit'; send.setAttribute('aria-label', 'Send');
  form.appendChild(input); form.appendChild(send);
  panel.appendChild(head); panel.appendChild(log); panel.appendChild(chips); panel.appendChild(form);
  root.appendChild(panel); root.appendChild(bubble); root.appendChild(fab);
  document.body.appendChild(root);

  // ---------------------------------------------------------------- chat basics
  var waiting = null;        // function(text) for a typed answer, or null
  var queue = Promise.resolve();
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function pose(p) {
    avatar.src = POSE[p] || POSE.happy;
    avatar.classList.remove('tikku__avatar--pop');
    void avatar.offsetWidth;
    avatar.classList.add('tikku__avatar--pop');
  }
  function scroll() { log.scrollTop = log.scrollHeight; }
  function you(text) {
    var m = el('div', 'tikku__msg tikku__msg--you', text);
    log.appendChild(m); scroll();
  }
  // Tikku says something (text or a node), after a short "typing" pause.
  function say(content, p) {
    queue = queue.then(function () {
      return new Promise(function (done) {
        var dots = el('div', 'tikku__msg tikku__typing');
        dots.innerHTML = '<i></i><i></i><i></i>';
        dots.setAttribute('aria-hidden', 'true');
        log.appendChild(dots); scroll();
        setTimeout(function () {
          dots.remove();
          var m = el('div', 'tikku__msg');
          if (typeof content === 'string') m.innerHTML = content; else m.appendChild(content);
          log.appendChild(m); scroll();
          if (p) pose(p);
          done();
        }, reduce ? 0 : Math.min(300 + (typeof content === 'string' ? content.length * 6 : 400), 1100));
      });
    });
    return queue;
  }
  // Buttons under the chat. opts: [{label, go, primary?, href?}]
  function offer(opts, placeholder) {
    queue.then(function () {
      chips.innerHTML = '';
      opts.forEach(function (o) {
        var b;
        if (o.href) {
          b = el('a', 'tikku__chip' + (o.primary ? ' tikku__chip--go' : ''), o.label);
          b.href = o.href;
          if (/^https?:/.test(o.href)) { b.target = '_blank'; b.rel = 'noopener'; }
        } else {
          b = el('button', 'tikku__chip' + (o.primary ? ' tikku__chip--go' : ''), o.label);
          b.type = 'button';
          b.addEventListener('click', function () {
            chips.innerHTML = ''; waiting = null;
            you(o.label);
            o.go();
          });
        }
        chips.appendChild(b);
      });
      input.placeholder = placeholder || 'Type a question…';
      scroll();
    });
  }
  // Ask for a typed answer; check(text) returns an error string or null.
  function ask(question, placeholder, check, then, opts) {
    say(question);
    offer(opts || [], placeholder);
    queue.then(function () {
      input.type = (placeholder && /mobile/i.test(placeholder)) ? 'tel' : 'text';
      waiting = function (text) {
        var err = check ? check(text) : null;
        if (err) { say(err, 'wow'); return; }
        waiting = null; chips.innerHTML = '';
        then(text.trim());
      };
      if (!matchMedia('(pointer: coarse)').matches) input.focus();
    });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var text = input.value.trim();
    if (!text) return;
    input.value = '';
    you(text);
    if (waiting) waiting(text); else route(text);
  });

  // ---------------------------------------------------------------- knowledge
  var A = {
    how: 'Guests top up a digital pass once (UPI or cash) and pay every stall by scanning a QR. Stalls hear “₹80 received” out loud. You see the whole ground live, and leftover balance is refunded on its own.',
    money: 'Money settles straight into <b>your own payment gateway account</b> (or your UPI ID). Tokenwala is software only, it never holds guest money.',
    offline: 'Yes. Stalls keep taking payments even when the network drops, and sync when it comes back.',
    refund: 'Leftover balance goes back to guests automatically after the event (or you can choose a counter cash refund).',
    nfc: 'Guests without phones can use NFC wristbands or printed cards. Kids can get a family sub-pass with a daily limit.',
    lang: 'The app speaks English, हिंदी, मराठी and ગુજરાતી, including the voice alerts at stalls.',
    setup: 'Most organisers set up in an evening: create the event, add stalls (or let them join with a code), print the QR posters. We help with your first event.',
    pricing: 'Launch pricing, GST included: <b>Free</b> (1 event, up to 5 stalls), <b>Mela ₹2,999 per event</b> (up to 50 stalls), <b>Outlet ₹999 a month</b> for canteens and restaurants, <b>Pro ₹24,999 a year</b>. Each plan includes a payment volume; above it there’s a small usage fee. <a href="/pricing.html">Full pricing</a>.'
  };
  var TOPICS = [
    { re: /(price|pricing|cost|charge|rate|fee|kitna|kitne|quote|quotation|estimate|budget|plan)/i, go: function () { estimateStart(); } },
    { re: /(existing|already|my event|login|sign ?in|account|support|problem|issue|not working|help me)/i, go: function () { organiser(); } },
    { re: /(settle|bank|money go|payout|gateway|safe|razorpay|upi id)/i, go: function () { answer('money', 'wink'); } },
    { re: /(offline|network|internet|signal)/i, go: function () { answer('offline'); } },
    { re: /(refund|leftover|balance back)/i, go: function () { answer('refund'); } },
    { re: /(nfc|band|card|kid|child|without phone)/i, go: function () { answer('nfc'); } },
    { re: /(hindi|marathi|gujarati|language|bhasha)/i, go: function () { answer('lang'); } },
    { re: /(setup|set up|start|how long|onboard)/i, go: function () { answer('setup'); } },
    { re: /(how.*work|what is|kaise)/i, go: function () { answer('how'); } },
    { re: /(call|talk|person|human|phone|contact|baat)/i, go: function () { callback(); } },
    { re: /^(hi|hello|hey|namaste|namaskar)\b/i, go: function () { say('Namaste! 🙏', 'wave'); menu(true); } }
  ];
  function route(text) {
    for (var i = 0; i < TOPICS.length; i++) if (TOPICS[i].re.test(text)) return TOPICS[i].go();
    say('I’m a simple helper and didn’t catch that. Pick one of these, or leave your number and a person will call you.', 'sleepy');
    menu(true);
  }
  function answer(key, p) {
    say(A[key], p || 'happy');
    offer([
      { label: 'Get a price estimate', go: estimateStart, primary: true },
      { label: 'Ask something else', go: function () { menu(true); } },
      { label: 'Talk to a person', go: callback }
    ]);
  }

  // ---------------------------------------------------------------- flows
  function menu(quiet) {
    if (!quiet) say('Namaste! I’m <b>Tikku</b> 🎟️ I can price your event, answer questions, or get a person to call you.', 'wave');
    offer([
      { label: '💰 Price my event', go: estimateStart, primary: true },
      { label: 'How does it work?', go: function () { answer('how'); } },
      { label: 'Plans & pricing', go: function () { answer('pricing'); } },
      { label: 'Where does the money go?', go: function () { answer('money', 'wink'); } },
      { label: 'I’m already an organiser', go: organiser },
      { label: 'Talk to a person', go: callback }
    ]);
  }

  var E = {};  // the estimate being built
  var TYPES = [['mela', 'Mela / fair'], ['concert', 'Concert / show'], ['school', 'School event'], ['college', 'College fest'],
               ['corporate', 'Corporate event'], ['restaurant', 'Restaurant / canteen'], ['other', 'Something else']];
  function num(min, max, unit) {
    return function (t) {
      var n = parseInt(String(t).replace(/[^0-9]/g, ''), 10);
      if (!(n >= min && n <= max)) return 'Please type a number between ' + min.toLocaleString('en-IN') + ' and ' + max.toLocaleString('en-IN') + ' ' + unit + '.';
      return null;
    };
  }
  function toInt(t) { return parseInt(String(t).replace(/[^0-9]/g, ''), 10); }

  function estimateStart() {
    E = { addons: {} };
    say('Great! Four quick questions. What kind of event is it?', 'happy');
    offer(TYPES.map(function (t) {
      return { label: t[1], go: function () {
        E.event_type = t[0];
        if (t[0] === 'restaurant') {
          say('For restaurants and canteens the <b>Outlet plan is ₹999 a month</b> (up to 5 counters, prepaid passes and table QR). Want us to call you to set it up?', 'wink');
          offer([{ label: 'Yes, call me', go: function () { callback('Outlet plan for a restaurant / canteen'); }, primary: true },
                 { label: 'Back', go: function () { menu(true); } }]);
          return;
        }
        askStalls();
      } };
    }));
  }
  function askStalls() {
    var pick = function (n) { return { label: n, go: function () { E.stalls = toInt(n); askFootfall(); } }; };
    ask('How many <b>stalls or counters</b>? Type a number or pick one.', 'Number of stalls', num(1, 2000, 'stalls'),
        function (t) { E.stalls = toInt(t); askFootfall(); },
        [pick('10'), pick('25'), pick('50'), pick('100'), pick('200')]);
  }
  function askFootfall() {
    var pick = function (label, n) { return { label: label, go: function () { E.footfall = n; askDays(); } }; };
    ask('Roughly how many <b>visitors</b> in total?', 'Number of visitors', num(1, 1000000, 'visitors'),
        function (t) { E.footfall = toInt(t); askDays(); },
        [pick('Under 1,000', 800), pick('1,000–5,000', 5000), pick('5,000–20,000', 20000), pick('20,000–50,000', 50000), pick('50,000+', 80000)]);
  }
  function askDays() {
    var pick = function (n) { return { label: n + (n === '1' ? ' day' : ' days'), go: function () { E.days = toInt(n); askAddons(); } }; };
    ask('How many <b>days</b> does it run?', 'Number of days', num(1, 60, 'days'),
        function (t) { E.days = toInt(t); askAddons(); },
        [pick('1'), pick('2'), pick('3'), pick('5'), pick('9'), pick('10')]);
  }
  function askAddons() {
    say('Would you like any extras? (You can skip these.)');
    var A = E.addons;
    var opts = function () {
      return [
        { label: (A.setup_days ? '✓ ' : '') + 'On-ground setup day', go: function () {
            if (A.setup_days) { A.setup_days = 0; offer(opts()); return; }
            ask('How many days should our person be at the ground? (₹7,999 a day + travel)', 'Number of days', num(1, 60, 'days'),
                function (t) { A.setup_days = toInt(t); say('Noted 👍'); offer(opts()); });
          } },
        { label: (A.priority ? '✓ ' : '') + 'Event-day priority line', go: function () { A.priority = !A.priority; you(A.priority ? 'Added' : 'Removed'); offer(opts()); } },
        { label: (A.branding ? '✓ ' : '') + 'Your branding', go: function () { A.branding = !A.branding; you(A.branding ? 'Added' : 'Removed'); offer(opts()); } },
        { label: (A.bands ? '✓ ' : '') + 'NFC wristbands', go: function () {
            if (A.bands) { A.bands = 0; offer(opts()); return; }
            ask('How many wristbands? (₹49 each, minimum 100)', 'Number of wristbands', num(1, 100000, 'bands'),
                function (t) { A.bands = toInt(t); say('Noted 👍'); offer(opts()); });
          } },
        { label: (A.cards ? '✓ ' : '') + 'Printed QR cards', go: function () {
            if (A.cards) { A.cards = 0; offer(opts()); return; }
            ask('How many cards? (₹12 each, minimum 200)', 'Number of cards', num(1, 100000, 'cards'),
                function (t) { A.cards = toInt(t); say('Noted 👍'); offer(opts()); });
          } },
        { label: 'Show my estimate →', go: showEstimate, primary: true }
      ];
    };
    offer(opts());
  }
  function estimateCard(est) {
    var card = el('div', 'tikku__est');
    card.appendChild(el('p', 'tikku__est-plan', est.plan === 'free' ? 'Free plan fits your event 🎉' : 'Your estimate'));
    var ul = el('ul');
    (est.lines || []).forEach(function (l) {
      var li = el('li');
      li.appendChild(el('span', null, (l.estimated ? '~ ' : '') + l.description + (l.qty > 1 ? ' × ' + Number(l.qty).toLocaleString('en-IN') : '')));
      li.appendChild(el('b', null, TW.inr(l.amount_paise)));
      ul.appendChild(li);
    });
    card.appendChild(ul);
    var tot = el('p', 'tikku__est-total');
    tot.appendChild(el('span', null, 'Total (GST included)'));
    tot.appendChild(el('b', null, TW.inr(est.total_paise)));
    card.appendChild(tot);
    card.appendChild(el('p', 'tikku__est-note', 'Based on about ' + TW.inr(est.expected_spend_paise) + ' spent at stalls (₹300 a visitor). ~ marks the usage fee, billed monthly on actual payments. Launch pricing, subject to change.'));
    return card;
  }
  function showEstimate() {
    say('Working it out… 🧮');
    TW.estimate({ stalls: E.stalls, footfall: E.footfall, days: E.days, addons: E.addons }).then(function (est) {
      if (!est || est.status !== 'completed') { say(TW.reason(est), 'sleepy'); menu(true); return; }
      E.estimate = est;
      say(estimateCard(est), est.plan === 'free' ? 'wow' : 'paid');
      say('Want a <b>formal quotation</b>? Our team checks it and sends it to you, usually within a working day.');
      offer([
        { label: 'Yes, send me a quotation', go: function () { contact(true); }, primary: true },
        { label: 'Just call me', go: function () { contact(false); } },
        { label: 'Change the numbers', go: estimateStart },
        { label: 'Full enquiry form', href: '/enquiry.html?stalls=' + E.stalls + '&footfall=' + E.footfall + '&days=' + E.days + '&type=' + (E.event_type || '') }
      ]);
    }).catch(function () {
      say('I couldn’t reach our server just now. Please try again, or use the <a href="/enquiry.html">enquiry form</a>.', 'sleepy');
      menu(true);
    });
  }
  function contact(wantsQuote) {
    E.wants_quote = wantsQuote;
    ask('What’s your <b>name</b>?', 'Your name', function (t) { return t.trim().length < 2 ? 'Please type your name.' : null; }, function (name) {
      E.name = name;
      ask('And your <b>mobile number</b>? We’ll call or WhatsApp you on it.', 'Mobile number', phoneCheck, function (phone) {
        E.phone = phone;
        ask('Organisation or event name? (optional)', 'e.g. Navratri Utsav Samiti', null, function (org) {
          E.organisation = org; submitEstimate();
        }, [{ label: 'Skip', go: function () { submitEstimate(); } }]);
      });
    });
  }
  function phoneCheck(t) {
    var d = String(t).replace(/[^0-9]/g, '').replace(/^(91|0)(?=[6-9][0-9]{9}$)/, '');
    return /^[6-9][0-9]{9}$/.test(d) ? null : 'That doesn’t look like an Indian mobile number. Please type the 10 digits.';
  }
  function submitEstimate() {
    say('Sending…');
    TW.submit({
      name: E.name, phone: E.phone, organisation: E.organisation || null, event_type: E.event_type,
      stalls: E.stalls, footfall: E.footfall, days: E.days, addons: E.addons,
      wants_quote: !!E.wants_quote, source: 'bot', page: location.pathname
    }).then(function (r) {
      if (!r || r.status !== 'completed') { say(TW.reason(r), 'sleepy'); offer([{ label: 'Start over', go: estimateStart }]); return; }
      say('Done! Your reference is <b>' + r.ref + '</b>. ' + (E.wants_quote
        ? 'We’ll check the numbers and send your quotation, usually within a working day.'
        : 'Someone from Tokenwala will call you soon.') + ' 🙏', 'paid');
      offer([{ label: 'Ask something else', go: function () { menu(true); } }]);
    }).catch(function () {
      say('Couldn’t send it just now. Please try again in a minute, or email <a href="mailto:hello@tokenwala.co">hello@tokenwala.co</a>.', 'sleepy');
      offer([{ label: 'Try again', go: submitEstimate, primary: true }]);
    });
  }
  function callback(about) {
    var C = { message: typeof about === 'string' ? about : null };
    var finish = function () {
      say('Sending…');
      TW.submit({ kind: 'callback', name: C.name, phone: C.phone, message: C.message, source: 'bot' }).then(function (r) {
        if (!r || r.status !== 'completed') { say(TW.reason(r), 'sleepy'); menu(true); return; }
        say('Thanks, ' + esc(C.name.split(' ')[0]) + '! Reference <b>' + r.ref + '</b>. A person from Tokenwala will call you, usually the same working day.', 'paid');
        offer([{ label: 'Ask something else', go: function () { menu(true); } }]);
      }).catch(function () {
        say('Couldn’t send it just now. You can also call <a href="tel:+918007205205">+91 80072 05205</a>.', 'sleepy');
        offer([{ label: 'Try again', go: finish, primary: true }]);
      });
    };
    ask('Sure! What’s your <b>name</b>?', 'Your name', function (t) { return t.trim().length < 2 ? 'Please type your name.' : null; }, function (name) {
      C.name = name;
      ask('Your <b>mobile number</b>?', 'Mobile number', phoneCheck, function (phone) {
        C.phone = phone;
        if (C.message) { finish(); return; }
        ask('In a line, what would you like to talk about?', 'e.g. School fair on 20 Jan, 30 stalls',
            function (t) { return t.trim().length < 3 ? 'Just a few words, please.' : null; },
            function (msg) { C.message = msg; finish(); });
      });
    });
  }
  function organiser() {
    say('Welcome back! 🙌 The fastest way to reach us is <b>inside the app</b>: open Tokenwala → your organisation → <b>Help &amp; support</b>, and chat with our team there. You’ll see our replies and get a notification.', 'wink');
    offer([
      { label: 'Open the organizer app', href: '/organizer', primary: true },
      { label: 'I can’t sign in', go: function () {
          say('Sign in with the mobile number you used for your event; we send a 6-digit code. If the code doesn’t come, tap <b>Resend</b> and we’ll try another route.');
          offer([{ label: 'Still stuck? Call me', go: function () { callback('Existing organiser: cannot sign in'); }, primary: true },
                 { label: 'Back', go: function () { menu(true); } }]);
        } },
      { label: 'Call me instead', go: function () { callback('Existing organiser needs help'); } }
    ]);
  }

  // ---------------------------------------------------------------- open / close
  var started = false;
  function open() {
    panel.hidden = false;
    root.classList.add('tikku-bot--open');
    fab.setAttribute('aria-expanded', 'true');
    bubble.hidden = true;
    store.set('tikku_seen', '1');
    if (!started) { started = true; menu(); }
    setTimeout(function () { (chips.querySelector('button') || input).focus(); }, reduce ? 0 : 250);
  }
  function shut() {
    panel.hidden = true;
    root.classList.remove('tikku-bot--open');
    fab.setAttribute('aria-expanded', 'false');
    fab.focus();
  }
  fab.addEventListener('click', function () { if (panel.hidden) open(); else shut(); });
  close.addEventListener('click', shut);
  restart.addEventListener('click', function () { log.innerHTML = ''; chips.innerHTML = ''; waiting = null; menu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) shut(); });
  hintClose.addEventListener('click', function (e) { e.stopPropagation(); bubble.hidden = true; store.set('tikku_seen', '1'); });
  bubble.addEventListener('click', open);
  // Links anywhere on the page: <a href="#tikku"> or data-tikku="estimate".
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[href="#tikku"],[data-tikku]');
    if (!a) return;
    e.preventDefault();
    var flow = a.getAttribute('data-tikku');
    if (panel.hidden) { started = true; panel.hidden = false; root.classList.add('tikku-bot--open'); fab.setAttribute('aria-expanded', 'true'); bubble.hidden = true; }
    if (flow === 'estimate') { log.innerHTML = ''; estimateStart(); }
    else if (flow === 'organiser') { log.innerHTML = ''; organiser(); }
    else if (!log.childNodes.length) menu();
  });

  // Say hello once per visit, and blink between poses now and then.
  bubble.hidden = true;
  if (!store.get('tikku_seen')) setTimeout(function () { if (panel.hidden) bubble.hidden = false; }, 6000);
  if (!reduce) {
    var poses = ['wave', 'wink', 'happy', 'wave'];
    var i = 0;
    setInterval(function () {
      if (!panel.hidden) return;
      i = (i + 1) % poses.length;
      fabImg.src = POSE[poses[i]];
    }, 4000);
  }
})();
