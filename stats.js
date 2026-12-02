/* The usage statistics page: the developer signs in with their Thara account
   and reads the totals of what people do in the app (P1-ANL).

   Signing in is the feedback inbox's (inbox.js): `hello` says how many
   rounds, the password's proof is made here (PBKDF2-SHA-256, salted with
   "thara-auth-v2:" and the email) and only the proof is sent, to the
   gateway's /v1/events/stats. The gateway answers with a session token
   alone, kept in this tab's session storage and ended by Sign out, and only
   for an account named in ANALYTICS_ADMINS (or FEEDBACK_ADMINS).

   Everything shown is a total the gateway worked out; code names (screens,
   buttons, features) are put on the page as text, never as markup. Arabic
   and English: the words are in WORDS below; the choice is remembered in
   this browser (thara-stats-lang). */
(function () {
  'use strict';

  var gw = window.tharaGateway;
  if (!gw || !window.crypto || !crypto.subtle || !window.fetch) return;

  var root = document.documentElement;
  var DAY = 24 * 60 * 60 * 1000;
  var FLOW_ORDER = ['new_record', 'edit_record', 'sign_up', 'sign_in', 'bank_switch_on', 'new_due', 'new_source', 'new_category'];

  function $(s) { return document.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  function local(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* fine */ }
    return null;
  }
  function keep(k, v) {
    try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { /* fine */ }
  }
  function kept(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }

  /* ---------- words ---------- */

  var WORDS = {
    en: {
      skip: 'Skip to content', appearance: 'Appearance', auto: 'Auto', day: 'Day', night: 'Night', effects: 'Effects',
      effectsSub: 'Things rise in and answer a touch.', developer: 'Developer', title: 'Usage statistics',
      signinLead: 'Sign in with the Thara account that is allowed to read the usage statistics. Your password becomes the same proof the app makes, here in the browser: the password itself never leaves this computer.',
      email: 'Email', password: 'Password', signin: 'Sign in', refresh: 'Refresh', signout: 'Sign out',
      range: 'Time range', d7: '7 days', d30: '30 days', d90: '90 days', custom: 'Custom', from: 'From', to: 'To (included)', apply: 'Show',
      phase: 'Phase', build: 'Build', os: 'Phone system', lang: 'Language', all: 'All', unknown: 'Unknown',
      dau: 'People a day', dauSub: 'Different people who used the app each day (UTC).', asTable: 'Show as a table',
      opens: 'Opens a day', opensSub: 'Times the app was opened from closed. Returns from the background are in the table.',
      taps: 'Most tapped', tapsSub: 'The 50 named buttons tapped most: the screen and the button\'s code name.',
      screens: 'Most shown screens', screensSub: 'The 50 screens opened most.',
      features: 'Features', featuresSub: 'People who used each feature in the range, most to least, and per ISO week.',
      flows: 'Flows: where people stop', flowsSub: 'Of the flows started, how many were finished and how many were left, with the middle time each took.',
      retention: 'Coming back', retentionSub: 'People grouped by the week they were first seen; the share who used the app again exactly 1, 7 and 30 days later. A dash: that day has not come yet for anyone in the group.',
      split: 'Who', splitSub: 'People in the range by phase, build, phone system and language.',
      privacyNote: 'Totals only. The gateway never answers one event or one person, and keeps no name, amount, typed text, message or place.',
      people: 'People', events: 'Events', sessions: 'Sessions', avgSession: 'Average session', medianSession: 'Middle session',
      perDay: 'Time per person a day', dayCol: 'Day', opensCol: 'Opens', resumesCol: 'Returns', backgroundsCol: 'To background', closesCol: 'Closes',
      screen: 'Screen', button: 'Button', tapsCol: 'Taps', viewsCol: 'Views', feature: 'Feature', week: 'Week', firstSeen: 'First seen (week)',
      day1: 'Day 1', day7: 'Day 7', day30: 'Day 30',
      started: 'Started', done: 'Finished', left: 'Left', midDone: 'middle time to finish', midLeft: 'middle time before leaving',
      neverStarted: 'Not started in this range:', nothing: 'Nothing in this range.', checking: 'Checking…', loading: 'Loading…',
      signedInAs: 'Signed in as ', signedOut: 'Signed out.', signedOutAgain: 'Signed out. Sign in again.',
      enterBoth: 'Enter the email and the password.', wrong: 'The email or the password is not right.',
      notAdmin: 'This account cannot read the usage statistics.', tooMany: 'Too many sign-in tries today. Try again tomorrow.',
      minute: 'Too many tries at once. Wait a minute.', failed: 'Signing in did not work just now. Try again in a little while.',
      googleOnly: 'This account signs in with Google only. Set a password for it in the app (Forgot password), then sign in here.',
      unreachable: 'Thara\'s server could not be reached. Check the connection and try again.',
      loadFailed: 'The statistics could not be loaded just now.', off: 'The statistics are not switched on at the gateway yet.',
      badRange: 'Choose a start before the end, at most 400 days apart.', span: 'From {a} to {b}, UTC.',
      ms: '{n} ms', s: '{n} s', m: '{m} min {s} s', h: '{h} h {m} min', of: '{a} of {b}', dash: '—',
      survey: 'Survey',
      surveySub: 'All the answers so far (not only the range above), from the website and from the app. One answer per browser or per app install: answering again replaces it.',
      surveyNotes: 'What people wrote or shared',
      surveyNotesSub: 'Newest first. A name or an email shows only when the person chose to send their details with the app\'s survey.',
      surveyNoNotes: 'Nothing written or shared yet.', more: 'Show more',
      svAll: 'Answers', svSite: 'From the website', svApp: 'From the app', svShared: 'Shared their details', svWritten: 'Wrote something',
      svAnswer: 'Answer', svSiteCol: 'Website', svAppCol: 'App', svAllCol: 'All',
      svFromSite: 'Website', svFromApp: 'App', svBuild: 'build {n}', svName: 'Name', svEmail: 'Email',
      svThinks: 'Thinks', svIdeas: 'Ideas', svPrice: 'Fair price',
      svNotAdmin: 'This account cannot read the survey (it is not named in FEEDBACK_ADMINS).',
      svFailed: 'The survey could not be loaded just now.',
    },
    ar: {
      skip: 'انتقل إلى المحتوى', appearance: 'المظهر', auto: 'تلقائي', day: 'نهار', night: 'ليل', effects: 'الحركة',
      effectsSub: 'تظهر الأشياء بحركة وتستجيب للمس.', developer: 'للمطوّر', title: 'إحصاءات الاستخدام',
      signinLead: 'سجّل الدخول بحساب ثراء المسموح له بقراءة إحصاءات الاستخدام. تتحول كلمة المرور إلى الإثبات نفسه الذي يصنعه التطبيق، هنا في المتصفح: كلمة المرور نفسها لا تغادر هذا الكمبيوتر.',
      email: 'البريد الإلكتروني', password: 'كلمة المرور', signin: 'تسجيل الدخول', refresh: 'تحديث', signout: 'تسجيل الخروج',
      range: 'المدة', d7: '٧ أيام', d30: '٣٠ يومًا', d90: '٩٠ يومًا', custom: 'مدة أخرى', from: 'من', to: 'إلى (ضمنها)', apply: 'اعرض',
      phase: 'المرحلة', build: 'الإصدار', os: 'نظام الهاتف', lang: 'اللغة', all: 'الكل', unknown: 'غير معروف',
      dau: 'الأشخاص في اليوم', dauSub: 'عدد الأشخاص المختلفين الذين استخدموا التطبيق كل يوم (بتوقيت UTC).', asTable: 'اعرض جدولًا',
      opens: 'مرات الفتح في اليوم', opensSub: 'مرات فتح التطبيق وهو مغلق. العودة من الخلفية في الجدول.',
      taps: 'الأكثر لمسًا', tapsSub: 'أكثر ٥٠ زرًّا مسمّى لُمس: الشاشة والاسم البرمجي للزر.',
      screens: 'الشاشات الأكثر ظهورًا', screensSub: 'أكثر ٥٠ شاشة فُتحت.',
      features: 'الميزات', featuresSub: 'عدد الأشخاص الذين استخدموا كل ميزة في المدة، من الأكثر إلى الأقل، ولكل أسبوع.',
      flows: 'الخطوات: أين يتوقف الناس', flowsSub: 'من الخطوات التي بدأت: كم اكتمل وكم تُرك، ومتوسط الوقت (الوسيط) لكلٍّ.',
      retention: 'العودة', retentionSub: 'الأشخاص مجمّعون حسب أسبوع ظهورهم الأول، ونسبة من عاد إلى التطبيق بعد يوم و٧ أيام و٣٠ يومًا بالضبط. الشرطة: لم يأتِ ذلك اليوم بعد لأحد في المجموعة.',
      split: 'مَن', splitSub: 'الأشخاص في المدة حسب المرحلة والإصدار ونظام الهاتف واللغة.',
      privacyNote: 'مجاميع فقط. لا يُجيب الخادم أبدًا بحدث واحد أو بشخص واحد، ولا يحفظ اسمًا ولا مبلغًا ولا نصًّا مكتوبًا ولا رسالة ولا مكانًا.',
      people: 'الأشخاص', events: 'الأحداث', sessions: 'الجلسات', avgSession: 'متوسط الجلسة', medianSession: 'وسيط الجلسة',
      perDay: 'الوقت لكل شخص في اليوم', dayCol: 'اليوم', opensCol: 'فتح', resumesCol: 'عودة', backgroundsCol: 'إلى الخلفية', closesCol: 'إغلاق',
      screen: 'الشاشة', button: 'الزر', tapsCol: 'لمسات', viewsCol: 'مرات الظهور', feature: 'الميزة', week: 'الأسبوع', firstSeen: 'أول ظهور (الأسبوع)',
      day1: 'اليوم ١', day7: 'اليوم ٧', day30: 'اليوم ٣٠',
      started: 'بدأ', done: 'اكتمل', left: 'تُرك', midDone: 'الوقت الوسيط حتى الاكتمال', midLeft: 'الوقت الوسيط قبل الترك',
      neverStarted: 'لم يبدأ في هذه المدة:', nothing: 'لا شيء في هذه المدة.', checking: 'جارٍ التحقق…', loading: 'جارٍ التحميل…',
      signedInAs: 'مسجّل الدخول باسم ', signedOut: 'تم تسجيل الخروج.', signedOutAgain: 'انتهت الجلسة. سجّل الدخول مرة أخرى.',
      enterBoth: 'أدخل البريد الإلكتروني وكلمة المرور.', wrong: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
      notAdmin: 'هذا الحساب لا يستطيع قراءة إحصاءات الاستخدام.', tooMany: 'محاولات دخول كثيرة اليوم. حاول غدًا.',
      minute: 'محاولات كثيرة في وقت واحد. انتظر دقيقة.', failed: 'لم ينجح تسجيل الدخول الآن. حاول بعد قليل.',
      googleOnly: 'هذا الحساب يدخل بحساب جوجل فقط. اضبط له كلمة مرور في التطبيق (نسيت كلمة المرور)، ثم سجّل الدخول هنا.',
      unreachable: 'تعذّر الوصول إلى خادم ثراء. تحقق من الاتصال وحاول مرة أخرى.',
      loadFailed: 'تعذّر تحميل الإحصاءات الآن.', off: 'الإحصاءات غير مفعّلة على الخادم بعد.',
      badRange: 'اختر بداية قبل النهاية، والفرق ٤٠٠ يوم على الأكثر.', span: 'من {a} إلى {b}، بتوقيت UTC.',
      ms: '{n} ملّي ث', s: '{n} ث', m: '{m} د {s} ث', h: '{h} س {m} د', of: '{a} من {b}', dash: '—',
      survey: 'الاستبيان',
      surveySub: 'كل الإجابات حتى الآن (وليس المدة أعلاه فقط)، من الموقع ومن التطبيق. إجابة واحدة لكل متصفح أو لكل تثبيت للتطبيق: الإجابة من جديد تحل محل السابقة.',
      surveyNotes: 'ما كتبه الناس أو شاركوه',
      surveyNotesSub: 'الأحدث أولًا. لا يظهر اسم أو بريد إلا إذا اختار الشخص إرسال بياناته مع استبيان التطبيق.',
      surveyNoNotes: 'لم يكتب أحد أو يشارك شيئًا بعد.', more: 'اعرض المزيد',
      svAll: 'الإجابات', svSite: 'من الموقع', svApp: 'من التطبيق', svShared: 'شاركوا بياناتهم', svWritten: 'كتبوا شيئًا',
      svAnswer: 'الإجابة', svSiteCol: 'الموقع', svAppCol: 'التطبيق', svAllCol: 'الكل',
      svFromSite: 'الموقع', svFromApp: 'التطبيق', svBuild: 'الإصدار {n}', svName: 'الاسم', svEmail: 'البريد',
      svThinks: 'رأيه', svIdeas: 'أفكار', svPrice: 'السعر المناسب',
      svNotAdmin: 'هذا الحساب لا يستطيع قراءة الاستبيان (غير مذكور في FEEDBACK_ADMINS).',
      svFailed: 'تعذّر تحميل الاستبيان الآن.',
    },
  };

  /* The survey's questions and answers (gateway/src/site-data.js,
     SURVEY_QUESTIONS), in the order the page shows them. */
  var SURVEY_QUESTIONS = [
    ['used', { en: 'Have you used Thara?', ar: 'هل استخدمت ثراء؟' }, {
      app: ['The Android app', 'تطبيق أندرويد'], web: ['The web version', 'نسخة الويب'], both: ['Both', 'الاثنان'], not_yet: ['Not yet', 'ليس بعد'],
    }],
    ['useful', { en: 'Is Thara useful to you?', ar: 'هل ثراء مفيد لك؟' }, {
      very: ['Very useful', 'مفيد جدًا'], somewhat: ['Somewhat', 'إلى حد ما'], not_really: ['Not really', 'ليس كثيرًا'], not_sure: ['Not sure yet', 'لست متأكدًا بعد'],
    }],
    ['pay', { en: 'If Thara asked to be paid…', ar: 'لو طلب ثراء مقابلًا…' }, {
      monthly: ['Pay monthly', 'أدفع شهريًا'], once: ['Pay once', 'أدفع مرة واحدة'], extras_only: ['Pay for extras only', 'أدفع للإضافات فقط'],
      free_only: ['Only what is free', 'المجاني فقط'], stop: ['Stop using it', 'أتوقف عن استخدامه'],
    }],
    ['recommend', { en: 'Would recommend it', ar: 'يوصي به' }, { yes: ['Yes', 'نعم'], maybe: ['Maybe', 'ربما'], no: ['No', 'لا'] }],
    ['freq', { en: 'How often they use it', ar: 'كم مرة يستخدمه' }, {
      daily: ['Every day', 'كل يوم'], weekly: ['A few times a week', 'بضع مرات في الأسبوع'], monthly: ['A few times a month', 'بضع مرات في الشهر'], once: ['Tried once', 'جرّبه مرة'],
    }],
    ['features', { en: 'What they use most (any number)', ar: 'ما يستخدمه أكثر (أي عدد)' }, {
      records: ['Records', 'السجلات'], bank_messages: ['Bank messages', 'رسائل البنوك'], receipts: ['Receipts', 'الإيصالات'], talk: ['Talking to Thara', 'التحدث مع ثراء'],
      plans_goals: ['Plans and goals', 'الخطط والأهداف'], family_gameya: ['Family and gameya', 'العائلة والجمعية'], gold_zakat: ['Gold, dollars, zakat', 'الذهب والدولار والزكاة'],
      statistics: ['Statistics', 'الإحصاءات'], backups: ['Backups', 'النسخ الاحتياطية'],
    }],
    ['add', { en: 'How they add a record', ar: 'كيف يضيف سجلًا' }, {
      typing: ['Typing', 'بالكتابة'], speaking: ['Speaking', 'بالصوت'], receipt: ['A receipt', 'بإيصال'], bank_messages: ['Bank messages', 'من رسائل البنوك'], none: ['Not yet', 'ليس بعد'],
    }],
    ['lang', { en: 'Language', ar: 'اللغة' }, { ar: ['Arabic', 'العربية'], en: ['English', 'الإنجليزية'], both: ['Both', 'الاثنتان'] }],
  ];

  var lang = root.getAttribute('lang') === 'ar' ? 'ar' : 'en';
  function t(key, vars) {
    var text = (WORDS[lang] && WORDS[lang][key]) || WORDS.en[key] || key;
    if (vars) Object.keys(vars).forEach(function (k) { text = text.replace('{' + k + '}', vars[k]); });
    return text;
  }
  function num(n) {
    return Number(n || 0).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US');
  }
  function pct(r) {
    if (r === null || r === undefined) return t('dash');
    return (r * 100).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US', { maximumFractionDigits: 1 }) + '%';
  }
  function dur(ms) {
    if (ms === null || ms === undefined) return t('dash');
    if (ms < 1000) return t('ms', { n: num(ms) });
    var s = Math.round(ms / 1000);
    if (s < 60) return t('s', { n: num(s) });
    if (s < 3600) return t('m', { m: num(Math.floor(s / 60)), s: num(s % 60) });
    return t('h', { h: num(Math.floor(s / 3600)), m: num(Math.floor((s % 3600) / 60)) });
  }
  function dayName(day) {
    return new Date(day + 'T12:00:00Z').toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  }

  function applyWords() {
    root.setAttribute('lang', lang);
    root.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    document.title = t('title') + ' · ' + (lang === 'ar' ? 'ثراء' : 'Thara');
    $$('[data-t]').forEach(function (el) { el.textContent = t(el.getAttribute('data-t')); });
    $$('[data-t-label]').forEach(function (el) { el.setAttribute('aria-label', t(el.getAttribute('data-t-label'))); });
    var button = $('#st-lang');
    button.textContent = lang === 'ar' ? 'English' : 'عربي';
    button.setAttribute('lang', lang === 'ar' ? 'en' : 'ar');
    $('#st-who').textContent = state.email ? t('signedInAs') + state.email : '';
    fillFilters();
    if (state.stats) draw(state.stats);
    if (state.survey) drawSurvey();
  }

  /* ---------- the gateway ---------- */

  // The browser's random id, the same one site.js makes for the feedback
  // form (the gateway counts a day's requests by it).
  function siteId() {
    var id = local('thara-site-id');
    if (id && /^[A-Za-z0-9_-]{16,64}$/.test(id)) return id;
    var bytes = new Uint8Array(18);
    crypto.getRandomValues(bytes);
    id = btoa(String.fromCharCode.apply(null, bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    local('thara-site-id', id);
    return id;
  }

  /** One request to /v1/events/stats: `{ status, body }`; rejects only when
   * the gateway could not be reached. */
  function ask(body) {
    return fetch(gw.url + '/v1/events/stats', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-thara-install': siteId() },
      body: JSON.stringify(body),
      cache: 'no-store',
    }).then(function (r) {
      return r.text().then(function (text) {
        var parsed = null;
        try { parsed = text ? JSON.parse(text) : null; } catch (e) { parsed = null; }
        return { status: r.status, body: parsed };
      });
    });
  }

  /** The same, to /v1/feedback: the survey's totals and notes, read with
   * the same session (for an account named in FEEDBACK_ADMINS). */
  function askFeedback(body) {
    return fetch(gw.url + '/v1/feedback', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-thara-install': siteId() },
      body: JSON.stringify(body),
      cache: 'no-store',
    }).then(function (r) {
      return r.text().then(function (text) {
        var parsed = null;
        try { parsed = text ? JSON.parse(text) : null; } catch (e) { parsed = null; }
        return { status: r.status, body: parsed };
      });
    });
  }

  function b64url(buffer) {
    var bytes = new Uint8Array(buffer);
    var text = '';
    for (var i = 0; i < bytes.length; i++) text += String.fromCharCode(bytes[i]);
    return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function proof(email, password, rounds) {
    var enc = new TextEncoder();
    return crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits'])
      .then(function (key) {
        return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('thara-auth-v2:' + email), iterations: rounds }, key, 256);
      })
      .then(b64url);
  }

  /* ---------- state ---------- */

  var state = {
    token: kept('thara-stats-token'),
    email: kept('thara-stats-email'),
    range: '30',
    from: null,
    to: null,
    where: {},
    // The values each filter has offered, kept across filtered answers.
    options: { phase: [], build: [], os: [], lang: [] },
    stats: null,
    asking: 0,
    // The survey (from /v1/feedback): its totals, the notes read so far,
    // and where the next page of notes starts.
    survey: null,
    notes: [],
    notesNext: null,
    surveyAsking: 0,
  };

  function say(el, words, bad) {
    el.textContent = words || '';
    el.classList.toggle('bad', !!bad);
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  /** A date, a week or a number-like name, kept left to right inside
   * Arabic text. */
  function ltr(text) {
    var span = el('span', null, String(text));
    span.setAttribute('dir', 'ltr');
    return span;
  }

  function code(text) {
    var c = el('code', null, text == null ? t('unknown') : String(text));
    c.setAttribute('dir', 'ltr');
    return c;
  }

  /* ---------- signing in and out ---------- */

  function showSignin(words, bad) {
    state.token = null;
    state.stats = null;
    state.survey = null;
    state.notes = [];
    state.notesNext = null;
    keep('thara-stats-token', null);
    $('#st-main').hidden = true;
    $('#st-signin').hidden = false;
    say($('#st-status'), words, bad);
  }

  function showMain() {
    $('#st-signin').hidden = true;
    $('#st-main').hidden = false;
    $('#st-who').textContent = state.email ? t('signedInAs') + state.email : '';
    load();
    loadSurvey();
  }

  function signinWords(answer) {
    var reason = gw.reason(answer);
    if (reason === 'cloud_wrong') return t('wrong');
    if (reason === 'not_admin') return t('notAdmin');
    if (reason === 'cloud_attempts') return t('tooMany');
    if (reason === 'minute') return t('minute');
    return t('failed');
  }

  var form = $('#st-form');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var email = form.email.value.trim().toLowerCase();
    var password = form.password.value;
    var status = $('#st-status');
    if (!email || !password) { say(status, t('enterBoth'), true); return; }
    var button = form.querySelector('button');
    button.disabled = true;
    say(status, t('checking'));
    ask({ op: 'hello', email: email }).then(function (hello) {
      if (hello.status !== 200) throw hello;
      if (!hello.body.password) throw { words: hello.body.google ? t('googleOnly') : t('wrong') };
      return proof(email, password, hello.body.rounds || 60000);
    }).then(function (auth) {
      return ask({ op: 'signin', email: email, auth: auth });
    }).then(function (signed) {
      button.disabled = false;
      if (signed.status !== 200) { say(status, signinWords(signed), true); return; }
      form.password.value = '';
      state.token = signed.body.token;
      state.email = signed.body.email;
      keep('thara-stats-token', state.token);
      keep('thara-stats-email', state.email);
      say(status, '');
      showMain();
    }, function (failure) {
      button.disabled = false;
      if (failure && failure.words) say(status, failure.words, true);
      else if (failure && failure.status) say(status, signinWords(failure), true);
      else say(status, t('unreachable'), true);
    });
  });

  $('#st-signout').addEventListener('click', function () {
    var token = state.token;
    showSignin(t('signedOut'));
    if (token) ask({ op: 'signout', token: token }).catch(function () { /* it ends by itself */ });
  });

  /* ---------- range and filters ---------- */

  function startOfDay(ms) { return Math.floor(ms / DAY) * DAY; }
  function isoDay(ms) { return new Date(ms).toISOString().slice(0, 10); }

  function span() {
    if (state.range === 'custom' && state.from !== null) return { from: state.from, to: state.to };
    var days = Number(state.range) || 30;
    var end = startOfDay(Date.now()) + DAY;
    return { from: end - days * DAY, to: end };
  }

  $$('[data-range]').forEach(function (b) {
    b.addEventListener('click', function () {
      state.range = b.getAttribute('data-range');
      $$('[data-range]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      $('#st-custom').hidden = state.range !== 'custom';
      if (state.range === 'custom') {
        var s = span();
        if (!$('#st-from').value) $('#st-from').value = isoDay(s.from);
        if (!$('#st-to').value) $('#st-to').value = isoDay(s.to - DAY);
        $('#st-from').focus();
      } else {
        state.from = null;
        load();
      }
    });
  });

  $('#st-apply').addEventListener('click', function () {
    var a = Date.parse($('#st-from').value + 'T00:00:00Z');
    var b = Date.parse($('#st-to').value + 'T00:00:00Z') + DAY;
    if (!isFinite(a) || !isFinite(b) || b <= a || b - a > 400 * DAY) { say($('#st-load'), t('badRange'), true); return; }
    state.from = a;
    state.to = b;
    load();
  });

  function label(name, v) {
    if (v === null || v === undefined) return t('unknown');
    if (name === 'lang') return v === 'ar' ? 'العربية (ar)' : v === 'en' ? 'English (en)' : String(v);
    return String(v);
  }

  function fillFilters() {
    $$('[data-filter]').forEach(function (select) {
      var name = select.getAttribute('data-filter');
      var chosen = state.where[name];
      select.textContent = '';
      var any = el('option', null, t('all'));
      any.value = '';
      select.appendChild(any);
      state.options[name].forEach(function (v) {
        if (v === null || v === undefined) return;
        var o = el('option', null, label(name, v));
        o.value = String(v);
        if (chosen !== undefined && String(chosen) === String(v)) o.selected = true;
        select.appendChild(o);
      });
    });
  }

  $$('[data-filter]').forEach(function (select) {
    select.addEventListener('change', function () {
      var name = select.getAttribute('data-filter');
      if (!select.value) delete state.where[name];
      else state.where[name] = name === 'phase' || name === 'build' ? Number(select.value) : select.value;
      load();
    });
  });

  function learnOptions(split) {
    ['phase', 'build', 'os', 'lang'].forEach(function (name) {
      (split[name] || []).forEach(function (row) {
        if (row.v !== null && state.options[name].indexOf(row.v) === -1) state.options[name].push(row.v);
      });
      state.options[name].sort(function (a, b) { return a < b ? -1 : a > b ? 1 : 0; });
    });
  }

  /* ---------- loading ---------- */

  function load() {
    if (!state.token) return;
    var s = span();
    var mine = ++state.asking;
    var where = {};
    Object.keys(state.where).forEach(function (k) { where[k] = state.where[k]; });
    say($('#st-load'), t('loading'));
    ask({ op: 'stats', token: state.token, from: s.from, to: s.to, where: where }).then(function (answer) {
      if (mine !== state.asking) return;
      var reason = gw.reason(answer);
      if (reason === 'cloud_session' || reason === 'not_admin') {
        showSignin(reason === 'not_admin' ? t('notAdmin') : t('signedOutAgain'), true);
        return;
      }
      if (answer.status !== 200) { say($('#st-load'), reason === 'cloud_off' ? t('off') : t('loadFailed'), true); return; }
      say($('#st-load'), '');
      state.stats = answer.body;
      learnOptions(answer.body.split || {});
      fillFilters();
      draw(answer.body);
    }, function () {
      if (mine !== state.asking) return;
      say($('#st-load'), t('unreachable'), true);
    });
  }

  /** The survey: its totals and the first page of notes (all time). An
   * account that may read the usage statistics but not the feedback is
   * told so here, and stays signed in. */
  function loadSurvey() {
    if (!state.token) return;
    var mine = ++state.surveyAsking;
    var status = $('#st-survey-status');
    say(status, t('loading'));
    Promise.all([
      askFeedback({ op: 'stats', token: state.token }),
      askFeedback({ op: 'notes', token: state.token }),
    ]).then(function (answers) {
      if (mine !== state.surveyAsking) return;
      var stats = answers[0];
      var notes = answers[1];
      var reason = gw.reason(stats);
      if (reason === 'not_admin') { say(status, t('svNotAdmin'), true); clearSurvey(); return; }
      if (reason === 'cloud_session') { showSignin(t('signedOutAgain'), true); return; }
      if (stats.status !== 200 || !stats.body || !stats.body.survey) { say(status, t('svFailed'), true); return; }
      say(status, '');
      state.survey = stats.body.survey;
      state.notes = notes.status === 200 && notes.body ? notes.body.items || [] : [];
      state.notesNext = notes.status === 200 && notes.body && notes.body.more ? state.notes[state.notes.length - 1] : null;
      drawSurvey();
    }, function () {
      if (mine !== state.surveyAsking) return;
      say(status, t('unreachable'), true);
    });
  }

  function clearSurvey() {
    state.survey = null;
    state.notes = [];
    state.notesNext = null;
    $('#st-survey-tiles').textContent = '';
    $('#st-survey-questions').textContent = '';
    $('#st-survey-notes').textContent = '';
    $('#st-survey-empty').hidden = true;
    $('#st-survey-more').hidden = true;
  }

  $('#st-survey-more').addEventListener('click', function () {
    var last = state.notesNext;
    if (!last || !state.token) return;
    var button = $('#st-survey-more');
    button.disabled = true;
    askFeedback({ op: 'notes', token: state.token, before: { at: last.at, id: last.id } }).then(function (answer) {
      button.disabled = false;
      if (answer.status !== 200 || !answer.body) { say($('#st-survey-status'), t('svFailed'), true); return; }
      state.notes = state.notes.concat(answer.body.items || []);
      state.notesNext = answer.body.more ? state.notes[state.notes.length - 1] : null;
      drawSurvey();
    }, function () {
      button.disabled = false;
      say($('#st-survey-status'), t('unreachable'), true);
    });
  });

  $('#st-refresh').addEventListener('click', function () {
    load();
    loadSurvey();
  });
  $('#st-lang').addEventListener('click', function () {
    lang = lang === 'ar' ? 'en' : 'ar';
    local('thara-stats-lang', lang);
    applyWords();
  });

  /* ---------- drawing ---------- */

  function table(node, heads, rows) {
    node.textContent = '';
    if (!rows.length) {
      var cap = el('caption', 'st-empty', t('nothing'));
      cap.style.textAlign = 'start';
      node.appendChild(cap);
      return;
    }
    var thead = el('thead');
    var hr = el('tr');
    heads.forEach(function (h) {
      var th = el('th', h.n ? 'n' : null, h.label);
      if (h.ltr) th.setAttribute('dir', 'ltr');
      th.scope = 'col';
      hr.appendChild(th);
    });
    thead.appendChild(hr);
    node.appendChild(thead);
    var tbody = el('tbody');
    rows.forEach(function (cells) {
      var tr = el('tr');
      cells.forEach(function (cell, i) {
        var td = el('td', heads[i] && heads[i].n ? 'n' : null);
        if (cell && cell.nodeType) td.appendChild(cell);
        else td.textContent = cell == null ? '' : String(cell);
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    node.appendChild(tbody);
  }

  function hbars(list, rows, total) {
    list.textContent = '';
    if (!rows.length) { list.appendChild(el('li', 'st-empty', t('nothing'))); return; }
    rows.forEach(function (row) {
      var li = el('li', 'hbar');
      li.title = row.text + ': ' + row.value;
      var lbl = el('span', 'lbl');
      if (row.label && row.label.nodeType) lbl.appendChild(row.label); else lbl.textContent = row.label;
      li.appendChild(lbl);
      var track = el('span', 'track');
      var fill = el('span', 'fill');
      fill.style.setProperty('--w', (total ? Math.max(row.n ? 2 : 0, row.n * 100 / total) : 0) + '%');
      track.appendChild(fill);
      li.appendChild(track);
      li.appendChild(el('span', 'val', row.value));
      list.appendChild(li);
    });
  }

  function tile(box, value, words) {
    var d = el('div', 'st-tile');
    d.appendChild(el('b', null, value));
    d.appendChild(el('span', null, words));
    box.appendChild(d);
  }

  /** A line of one series over the days, with a crosshair and a tip on
   * hover, touch and keyboard (arrow keys). The table holds the same. */
  function line(box, days, key) {
    box.textContent = '';
    var W = 600, H = 170, L = 34, R = 10, T = 12, B = 22;
    var most = Math.max.apply(null, days.map(function (d) { return d[key]; }).concat([1]));
    var top = most <= 4 ? 4 : Math.ceil(most / 4) * 4;
    var x = function (i) { return L + (days.length === 1 ? (W - L - R) / 2 : i * (W - L - R) / (days.length - 1)); };
    var y = function (v) { return T + (H - T - B) * (1 - v / top); };
    var NS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('role', 'img');
    var total = days.reduce(function (s, d) { return s + d[key]; }, 0);
    svg.setAttribute('aria-label', t('dau') + ': ' + days.length + ' · ' + t('people') + ' ' + num(most) + ' max');
    svg.setAttribute('tabindex', '0');
    function add(tag, attrs, text) {
      var n = document.createElementNS(NS, tag);
      Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
      if (text != null) n.textContent = text;
      svg.appendChild(n);
      return n;
    }
    [0, top / 2, top].forEach(function (v) {
      add('line', { class: 'grid', x1: L, x2: W - R, y1: y(v), y2: y(v) });
      add('text', { class: 'axis', x: L - 6, y: y(v) + 4, 'text-anchor': 'end' }, num(v));
    });
    add('text', { class: 'axis', x: L, y: H - 4 }, dayName(days[0].day));
    add('text', { class: 'axis', x: W - R, y: H - 4, 'text-anchor': 'end' }, dayName(days[days.length - 1].day));
    add('path', { class: 'path', d: days.map(function (d, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(d[key]).toFixed(1); }).join(' ') });
    var cross = add('line', { class: 'cross', x1: 0, x2: 0, y1: T, y2: H - B, visibility: 'hidden' });
    var dots = days.length <= 45 ? days.map(function (d, i) { return add('circle', { class: 'pt', cx: x(i), cy: y(d[key]), r: 4 }); }) : [];
    var marker = dots.length ? null : add('circle', { class: 'pt on', cx: 0, cy: 0, r: 6, visibility: 'hidden' });
    box.appendChild(svg);
    var tip = el('div', 'st-tip');
    tip.hidden = true;
    box.appendChild(tip);
    var at = -1;
    function show(i) {
      if (i < 0 || i >= days.length) return;
      at = i;
      cross.setAttribute('x1', x(i));
      cross.setAttribute('x2', x(i));
      cross.setAttribute('visibility', 'visible');
      dots.forEach(function (c, j) { c.setAttribute('r', j === i ? 6 : 4); });
      if (marker) { marker.setAttribute('cx', x(i)); marker.setAttribute('cy', y(days[i][key])); marker.setAttribute('visibility', 'visible'); }
      tip.textContent = dayName(days[i].day) + ': ' + num(days[i][key]);
      tip.hidden = false;
      var r = svg.getBoundingClientRect();
      tip.style.left = (x(i) / W * r.width) + 'px';
      tip.style.top = (y(days[i][key]) / H * r.height - 34) + 'px';
    }
    function hide() {
      at = -1;
      cross.setAttribute('visibility', 'hidden');
      if (marker) marker.setAttribute('visibility', 'hidden');
      dots.forEach(function (c) { c.setAttribute('r', 4); });
      tip.hidden = true;
    }
    svg.addEventListener('pointermove', function (e) {
      var r = svg.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width * W;
      var i = days.length === 1 ? 0 : Math.round((px - L) / ((W - L - R) / (days.length - 1)));
      show(Math.max(0, Math.min(days.length - 1, i)));
    });
    svg.addEventListener('pointerleave', hide);
    svg.addEventListener('blur', hide);
    svg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { show(at < 0 ? 0 : Math.min(days.length - 1, at + 1)); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { show(at < 0 ? days.length - 1 : Math.max(0, at - 1)); e.preventDefault(); }
      if (e.key === 'Escape') hide();
    });
    return total;
  }

  function columns(box, days, key) {
    box.textContent = '';
    var most = Math.max.apply(null, days.map(function (d) { return d[key]; }).concat([1]));
    var total = 0;
    days.forEach(function (d) {
      total += d[key];
      var c = el('span', 'col' + (d[key] ? '' : ' zero'));
      c.tabIndex = 0;
      c.setAttribute('data-tip', dayName(d.day) + ': ' + num(d[key]));
      c.setAttribute('aria-label', dayName(d.day) + ', ' + num(d[key]));
      c.style.setProperty('--h', (d[key] ? Math.max(3, d[key] * 100 / most) : 0) + '%');
      c.appendChild(el('i'));
      box.appendChild(c);
    });
    box.setAttribute('aria-label', t('opens') + ': ' + num(total));
  }

  function draw(s) {
    var days = s.days || [];
    say($('#st-span'), days.length ? t('span', { a: dayName(days[0].day), b: dayName(days[days.length - 1].day) }) : '');

    var tiles = $('#st-tiles');
    tiles.textContent = '';
    tile(tiles, num(s.total.users), t('people'));
    tile(tiles, num(s.total.events), t('events'));
    tile(tiles, num(s.sessions.count), t('sessions'));
    tile(tiles, dur(s.sessions.avgMs), t('avgSession'));
    tile(tiles, dur(s.sessions.medianMs), t('medianSession'));
    tile(tiles, dur(s.sessions.perUserDayMs), t('perDay'));

    if (days.length) {
      line($('#st-dau'), days, 'users');
      columns($('#st-opens'), days, 'opens');
      $('#st-opens-from').textContent = dayName(days[0].day);
      $('#st-opens-to').textContent = dayName(days[days.length - 1].day);
    }
    table($('#st-dau-table'), [{ label: t('dayCol') }, { label: t('people'), n: true }],
      days.map(function (d) { return [ltr(d.day), num(d.users)]; }));
    table($('#st-opens-table'),
      [{ label: t('dayCol') }, { label: t('opensCol'), n: true }, { label: t('resumesCol'), n: true }, { label: t('backgroundsCol'), n: true }, { label: t('closesCol'), n: true }],
      days.map(function (d) { return [ltr(d.day), num(d.opens), num(d.resumes), num(d.backgrounds), num(d.closes)]; }));

    table($('#st-taps'), [{ label: t('screen') }, { label: t('button') }, { label: t('tapsCol'), n: true }, { label: t('people'), n: true }],
      s.taps.map(function (r) { return [code(r.scr), code(r.el), num(r.n), num(r.users)]; }));
    table($('#st-screens'), [{ label: t('screen') }, { label: t('viewsCol'), n: true }, { label: t('people'), n: true }],
      s.screens.map(function (r) { return [code(r.scr), num(r.n), num(r.users)]; }));

    var f = s.features;
    var most = f.totals.length ? f.totals[0].users : 0;
    hbars($('#st-feature-totals'), f.totals.map(function (r) {
      return { label: code(r.f), text: r.f, n: r.users, value: num(r.users) };
    }), most);
    var names = f.totals.map(function (r) { return r.f; });
    var cell = {};
    f.byWeek.forEach(function (r) { cell[r.f + '|' + r.week] = r.users; });
    table($('#st-feature-weeks'), [{ label: t('feature') }].concat(f.weeks.map(function (w) { return { label: w, n: true, ltr: true }; })),
      names.map(function (name) {
        return [code(name)].concat(f.weeks.map(function (w) { return cell[name + '|' + w] ? num(cell[name + '|' + w]) : t('dash'); }));
      }));

    var flows = $('#st-flows');
    flows.textContent = '';
    var idle = [];
    var ordered = (s.flows || []).slice().sort(function (a, b) { return FLOW_ORDER.indexOf(a.f) - FLOW_ORDER.indexOf(b.f); });
    ordered.forEach(function (fl) {
      if (!fl.start && !fl.done && !fl.drop) { idle.push(fl.f); return; }
      var box = el('div', 'st-flow');
      var h = el('h4');
      h.appendChild(code(fl.f));
      h.appendChild(el('span', null, t('started') + ' ' + num(fl.start)));
      box.appendChild(h);
      var list = el('ul', 'hbars');
      hbars(list, [
        { label: t('started'), text: t('started'), n: fl.start, value: num(fl.start) },
        { label: t('done'), text: t('done'), n: fl.done, value: num(fl.done) + ' · ' + pct(fl.doneRate) },
        { label: t('left'), text: t('left'), n: fl.drop, value: num(fl.drop) + ' · ' + pct(fl.dropRate) },
      ], Math.max(fl.start, fl.done, fl.drop));
      box.appendChild(list);
      box.appendChild(el('p', 'st-note', t('midDone') + ': ' + dur(fl.medianDoneMs) + ' · ' + t('midLeft') + ': ' + dur(fl.medianDropMs)));
      flows.appendChild(box);
    });
    if (idle.length) {
      var p = el('p', 'st-note', t('neverStarted') + ' ');
      idle.forEach(function (name, i) { if (i) p.appendChild(document.createTextNode(', ')); p.appendChild(code(name)); });
      flows.appendChild(p);
    }

    function share(row, n) {
      return row['e' + n] ? pct(row['r' + n]) + ' (' + t('of', { a: num(row['d' + n]), b: num(row['e' + n]) }) + ')' : t('dash');
    }
    table($('#st-retention'),
      [{ label: t('firstSeen') }, { label: t('people'), n: true }, { label: t('day1'), n: true }, { label: t('day7'), n: true }, { label: t('day30'), n: true }],
      (s.retention || []).map(function (r) { return [ltr(r.week), num(r.users), share(r, 1), share(r, 7), share(r, 30)]; }));

    var split = $('#st-split');
    split.textContent = '';
    ['phase', 'build', 'os', 'lang'].forEach(function (name) {
      var card = el('div');
      card.appendChild(el('h3', null, t(name)));
      var list = el('ul', 'hbars');
      var rows = (s.split[name] || []);
      var all = rows.reduce(function (sum, r) { return Math.max(sum, r.users); }, 0);
      hbars(list, rows.map(function (r) {
        return { label: label(name, r.v), text: label(name, r.v), n: r.users, value: num(r.users) };
      }), all);
      card.appendChild(list);
      split.appendChild(card);
    });
  }

  /* ---------- the survey ---------- */

  function optionLabel(options, key) {
    var o = options[key];
    return o ? o[lang === 'ar' ? 1 : 0] : key;
  }

  function noteWhen(ms) {
    return new Date(ms).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB', {
      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC',
    }) + ' UTC';
  }

  function drawSurvey() {
    var s = state.survey;
    if (!s) return;
    var from = s.from || { site: { responses: s.responses, counts: s.counts, written: s.written }, app: { responses: 0, counts: {}, written: 0, shared: 0 } };

    var tiles = $('#st-survey-tiles');
    tiles.textContent = '';
    tile(tiles, num(s.responses), t('svAll'));
    tile(tiles, num(from.site.responses), t('svSite'));
    tile(tiles, num(from.app.responses), t('svApp'));
    tile(tiles, num(s.shared || 0), t('svShared'));
    tile(tiles, num(s.written), t('svWritten'));

    var box = $('#st-survey-questions');
    box.textContent = '';
    SURVEY_QUESTIONS.forEach(function (q) {
      var name = q[0];
      var card = el('div');
      card.appendChild(el('h3', null, q[1][lang] || q[1].en));
      var all = (s.counts || {})[name] || {};
      var site = (from.site.counts || {})[name] || {};
      var app = (from.app.counts || {})[name] || {};
      // Several may be chosen in `features`: shared out of all answers.
      var base = name === 'features' ? s.responses : Object.keys(all).reduce(function (sum, k) { return sum + all[k]; }, 0);
      var list = el('ul', 'hbars');
      hbars(list, Object.keys(q[2]).map(function (k) {
        var label = optionLabel(q[2], k);
        return { label: label, text: label, n: all[k] || 0, value: num(all[k] || 0) };
      }), base);
      card.appendChild(list);
      var wrap = el('div', 'st-scroll');
      var tbl = el('table', 'st-table');
      table(tbl, [{ label: t('svAnswer') }, { label: t('svSiteCol'), n: true }, { label: t('svAppCol'), n: true }, { label: t('svAllCol'), n: true }],
        Object.keys(q[2]).map(function (k) {
          return [optionLabel(q[2], k), num(site[k] || 0), num(app[k] || 0), num(all[k] || 0)];
        }));
      wrap.appendChild(tbl);
      var more = el('details', 'in-table');
      more.appendChild(el('summary', null, t('asTable')));
      more.appendChild(wrap);
      card.appendChild(more);
      box.appendChild(card);
    });

    var useful = SURVEY_QUESTIONS[1][2];
    var pay = SURVEY_QUESTIONS[2][2];
    var notes = $('#st-survey-notes');
    notes.textContent = '';
    state.notes.forEach(function (n) {
      var li = el('li', 'in-note');
      var top = el('div', 'in-top');
      top.appendChild(el('span', 'in-when', noteWhen(n.at)));
      var where = n.from === 'app' ? t('svFromApp') : t('svFromSite');
      if (n.from === 'app' && n.build) where += ' · ' + t('svBuild', { n: n.build });
      top.appendChild(el('span', 'tag', where));
      if (n.useful) top.appendChild(el('span', 'tag plain', optionLabel(useful, n.useful)));
      if (n.pay) top.appendChild(el('span', 'tag plain', optionLabel(pay, n.pay)));
      li.appendChild(top);
      // The details the person chose to share (the app's survey only).
      if (n.who && (n.who.name || n.who.email)) {
        [['name', 'svName'], ['email', 'svEmail']].forEach(function (part) {
          if (!n.who[part[0]]) return;
          li.appendChild(el('span', 'k', t(part[1])));
          var p = el('p', null, n.who[part[0]]);
          p.setAttribute('dir', part[0] === 'email' ? 'ltr' : 'auto');
          li.appendChild(p);
        });
      }
      [['see', 'svThinks'], ['ideas', 'svIdeas'], ['payNote', 'svPrice']].forEach(function (part) {
        if (!n[part[0]]) return;
        li.appendChild(el('span', 'k', t(part[1])));
        var p = el('p', null, n[part[0]]);
        p.setAttribute('dir', 'auto');
        li.appendChild(p);
      });
      notes.appendChild(li);
    });
    $('#st-survey-empty').hidden = state.notes.length > 0;
    $('#st-survey-more').hidden = !state.notesNext;
  }

  applyWords();
  if (state.token) showMain();
})();
