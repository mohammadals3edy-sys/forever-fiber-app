/* ============================================================
   APP — منطق التطبيق (بدون أي مكتبات خارجية)
   ============================================================ */
(function () {
  'use strict';

  const C = window.CONFIG;
  const D = window.APP_DATA;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* ---------- التخزين ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* وضع التصفح الخاص */ } },
  };
  const S = Object.assign(
    { access: null, code: null, start: null, mode: 'sport', zone: null, zoneMode: 'moves' },
    store.get('ff_state', {})
  );
  const save = () => store.set('ff_state', S);
  let track = store.get('ff_track', {});

  // إذا حُذف الكود من CONFIG يُسحب الدخول تلقائياً
  if (S.access === 'full' && !C.ACCESS_CODES[S.code]) { S.access = null; S.code = null; save(); }

  const isFull = () => S.access === 'full';
  const NB = C.NEUTRAL || {};
  // رابط محايد: ?vip أو نطاق مُدرج أو نطاق vercel.app لا يحتوي fiber
  const hostNeutral = /[?&]vip\b/.test(location.search) || (NB.HOSTS || []).includes(location.hostname) ||
    (/\.vercel\.app$/.test(location.hostname) && !/fiber/.test(location.hostname));
  const tier = () => (isFull() ? C.ACCESS_CODES[S.code].tier || 'full' : null);
  const isNeutral = () => (isFull() ? tier() === 'vip' : hostNeutral);
  const canZones = () => isFull() && tier() !== 'basic';
  const prog = () => (isNeutral() ? D.DAYS30 : D.DAYS);
  const dayLabel = (i) => (isNeutral() ? `اليوم ${i + 1}` : `اليوم ${DAY_NAMES[i]}`);
  const noCodeMsg = () => (isNeutral() ? NB.MSG_NO_CODE : C.MESSAGES.noCode);
  const waCta = () => (isNeutral() ? 'اشترك عبر واتساب' : 'اطلب باقتك عبر واتساب');
  let tab = 'plan';
  let selDay = 0;

  /* ---------- أدوات ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const todayKey = () => dateKey(new Date());
  const fmtTime = (s) => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
  const wa = (msg) => `https://wa.me/${String(C.WHATSAPP_NUMBER).replace(/\D/g, '')}?text=${encodeURIComponent(msg)}`;
  const priceText = (p) => `${p.price} ${C.CURRENCY}` + (p.altPrice ? ` أو ${p.altPrice} ${C.ALT_CURRENCY}` : '');
  const DAY_NAMES = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع'];
  const WEEKDAYS = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];

  function cycleDay() {
    if (!S.start) return 0;
    const a = new Date(S.start + 'T00:00:00'), b = new Date(todayKey() + 'T00:00:00');
    const diff = Math.round((b - a) / 86400000);
    const n = prog().length;
    return ((diff % n) + n) % n;
  }

  const P = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
    bowl: '<path d="M3 11h18a9 9 0 0 1-18 0Z"/><path d="M9 20h6M10 7c0-1.6 1.6-1.6 1.6-3.2M14 7.5c0-1.2 1.2-1.2 1.2-2.4"/>',
    apple: '<path d="M12 7.5c-2-1.6-6.5-1-6.5 4 0 4 2.6 8.5 5 8.5.8 0 1-.4 1.5-.4s.7.4 1.5.4c2.4 0 5-4.500 5-8.500 0-5-4.500-5.600-6.500-4Z"/><path d="M12 7.500c0-2 1-3.500 3-4"/>',
    moon: '<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500Z"/>',
    drop: '<path d="M12 3s6.500 6.800 6.500 11.500a6.500 6.500 0 0 1-13 0C5.500 9.800 12 3 12 3Z"/>',
    leaf: '<path d="M5 19c0-9 5-14 15-14 0 10-5 15-14 15"/><path d="M4.500 20c3-5.500 6.500-8.500 11.500-10.500"/>',
    walk: '<circle cx="13" cy="4.500" r="1.800"/><path d="M9 21l2.500-6-2-2.500 1.500-5 3 1.500 1.500 3 3 1M11.500 15l3 2.500 1 3.500M10.500 7.500L7 9.500 6.500 13"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.6.5 1 1.200 1 2.100h5c0-.900.4-1.600 1-2.100A6 6 0 0 0 12 3Z"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2.500"/><path d="M8 11V7.500a4 4 0 0 1 8 0V11"/>',
    check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
    chev: '<path d="M14.500 6l-6 6 6 6"/>',
    back: '<path d="M9.500 6l6 6-6 6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.500M12 7.800v.2"/>',
    star: '<path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900L12 17l-5.200 2.700 1-5.900-4.300-4.100 5.900-.8L12 3.500Z"/>',
    eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z"/><circle cx="12" cy="12" r="2.800"/>',
    chat: '<path d="M20.500 11.500a8.500 8.500 0 0 1-12.600 7.400L3.500 20.500l1.600-4.400A8.500 8.500 0 1 1 20.500 11.500Z"/>',
    insta: '<rect x="3.500" y="3.500" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.200 6.800v.1"/>',
    phone: '<rect x="6.500" y="2.500" width="11" height="19" rx="2.500"/><path d="M11 18.500h2"/>',
    waist: '<path d="M8 3c0 4 2 5 2 9s-2 5-2 9M16 3c0 4-2 5-2 9s2 5 2 9M10 12h4"/>',
    legs: '<path d="M8 3h8l-1 8-1 10M8 3l1 8 1 10M12 8v3"/>',
    arm: '<path d="M4 15c0-3 2-5 5-5l2-5c.5-1.200 2.500-.800 2.500.700V10c3.500 0 6.500 2 6.500 5.500 0 2-1.500 3.500-4 3.500H8c-2.500 0-4-1.500-4-4Z"/>',
    body: '<circle cx="12" cy="4.500" r="2"/><path d="M5 9.500h14M12 9.500V15M12 15l-3.500 6.500M12 15l3.500 6.500"/>',
  };
  const ico = (n, cls) => `<svg class="ico ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;

  let toastT;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => el.classList.remove('show'), 2400);
  }

  /* ============================================================
     الدخول والتفعيل
     ============================================================ */
  function findCode(raw) {
    const v = String(raw || '').trim().toUpperCase();
    if (!v) return null;
    return Object.keys(C.ACCESS_CODES).find((k) => k.toUpperCase() === v) || null;
  }

  function tryActivate(input, errEl) {
    const key = findCode(input.value);
    if (!key) {
      errEl.textContent = input.value.trim()
        ? 'الكود غير صحيح. تأكد منه أو تواصل معنا عبر واتساب.'
        : 'فضلاً أدخل كود التفعيل أولاً.';
      input.classList.remove('invalid');
      void input.offsetWidth;
      input.classList.add('invalid');
      return false;
    }
    errEl.textContent = '';
    input.classList.remove('invalid');
    input.value = '';
    S.access = 'full';
    S.code = key;
    if (!S.start) S.start = todayKey();
    save();
    closeSheet();
    enterApp();
    toast('تم التفعيل — أهلاً بك في رحلتك');
    return true;
  }

  // يضبط كل النصوص التي تتغير بين نسخة المنتج والنسخة المحايدة
  function applyBrand() {
    const n = isNeutral();
    $('#gateTitle').textContent = n ? NB.APP_NAME : C.APP_NAME;
    $('#gateTagline').textContent = n ? NB.TAGLINE : C.APP_TAGLINE;
    $('#gateHint').textContent = n ? 'يصلك كود التفعيل برسالة بعد الاشتراك.' : 'تجد الكود مرفقاً مع باقتك عند الاستلام.';
    $('#gateWaText').textContent = n ? 'اشترك الآن عبر واتساب' : 'اطلب باقتك الآن عبر واتساب';
    $('#gateWa').href = wa(noCodeMsg());
    $('.topbar-kicker').textContent = n ? NB.KICKER : C.PRODUCT_NAME;
    $('.tab[data-tab="plan"] span').textContent = n ? 'برنامج 30 يوم' : 'النظام العام';
    $('.tab[data-tab="support"] span').textContent = n ? 'المتابعة والدعم' : 'المتابعة والباقات';
    document.title = n ? NB.APP_NAME : `${C.APP_NAME} — ${C.PRODUCT_NAME}`;
  }

  function showGate() {
    applyBrand();
    stopTimers();
    $('#app').hidden = true;
    $('#gate').hidden = false;
    window.scrollTo(0, 0);
  }

  function enterApp() {
    $('#gate').hidden = true;
    $('#app').hidden = false;
    applyBrand();
    selDay = isFull() ? cycleDay() : 0;
    renderBadge();
    go(tab === 'support' && !isFull() ? 'support' : 'plan');
  }

  function renderBadge() {
    const b = $('#planBadge');
    if (isFull()) b.innerHTML = `${ico('star')}<span>${C.ACCESS_CODES[S.code].label}</span>`;
    else b.innerHTML = `${ico('eye')}<span>معاينة مجانية</span>`;
  }

  function openSheet(desc, waMsg, waLabel) {
    $('#sheetDesc').textContent = desc || (isNeutral()
      ? 'أدخل كود التفعيل لفتح برنامج الـ30 يوماً كاملاً وخطط المناطق والمتتبع.'
      : 'أدخل كود التفعيل المرفق مع باقتك لفتح الأيام السبعة كاملة وخطط المناطق والمتتبع.');
    $('#sheetWa').href = wa(waMsg || noCodeMsg());
    $('#sheetWa').textContent = waLabel || waCta();
    $('#sheetError').textContent = '';
    $('#sheetCode').value = '';
    $('#sheet').hidden = false;
  }
  function closeSheet() { $('#sheet').hidden = true; }

  /* ============================================================
     التنقل
     ============================================================ */
  const TITLES = { plan: 'النظام العام', zones: 'تنسيق المناطق', tracker: 'متتبع الالتزام', support: 'المتابعة والباقات' };

  function go(t) {
    if (t !== 'zones') stopTimers();
    tab = t;
    $$('.tab').forEach((b) => {
      const on = b.dataset.tab === t;
      b.classList.toggle('active', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    $('#viewTitle').textContent = isNeutral() && t === 'plan' ? 'برنامج 30 يوماً' : isNeutral() && t === 'support' ? 'المتابعة والدعم' : TITLES[t];
    render();
    window.scrollTo(0, 0);
  }

  function render(keepScroll) {
    const y = window.scrollY;
    const html = { plan: viewPlan, zones: viewZones, tracker: viewTracker, support: viewSupport }[tab]();
    $('#main').innerHTML = `<div class="view" ${keepScroll ? 'style="animation:none"' : ''}>${html}</div>`;
    if (keepScroll) window.scrollTo(0, y);
    if (tab === 'plan') {
      const a = $('.day.active');
      if (a && a.scrollIntoView && !keepScroll) a.scrollIntoView({ inline: 'center', block: 'nearest' });
    }
  }

  function lockedPanel(title, desc) {
    return `
      <div class="card locked-panel">
        <div class="lock-ico">${ico('lock')}</div>
        <h2>${title}</h2>
        <p>${desc}</p>
        <button class="btn btn-primary" data-act="unlock" type="button">إدخال كود التفعيل</button>
        <a class="btn btn-wa" href="${wa(noCodeMsg())}" target="_blank" rel="noopener">${waCta()}</a>
      </div>`;
  }

  /* ============================================================
     التبويب 1 — النظام العام
     ============================================================ */
  const portion = (txt) =>
    txt.replace(/\[\[(.*?)\|\|(.*?)\]\]/g, (m, a, b) => `<mark>${S.mode === 'sport' ? a : b}</mark>`);

  function modeToggle() {
    return `
      <div class="seg" data-on="${S.mode === 'rest' ? 1 : 0}" role="group" aria-label="نمط الخطة">
        <span class="seg-thumb"></span>
        <button type="button" data-act="mode" data-v="sport" aria-pressed="${S.mode === 'sport'}">
          <b>مع رياضة</b><small>20–30 دقيقة يومياً</small>
        </button>
        <button type="button" data-act="mode" data-v="rest" aria-pressed="${S.mode === 'rest'}">
          <b>بدون رياضة</b><small>${isNeutral() ? 'تنظيم الأكل فقط' : 'تنظيم الأكل والألياف'}</small>
        </button>
      </div>`;
  }

  function viewPlan() {
    const list = prog();
    const neutral = isNeutral();
    if (selDay >= list.length) selDay = 0;
    const today = isFull() ? cycleDay() : 0;
    const day = list[selDay];
    const week = neutral ? D.WEEKS30.find((w) => selDay >= w.from && selDay <= w.to) : null;
    const weeks = neutral ? `<div class="weeks">${D.WEEKS30.map((w, i) => `
      <button type="button" class="week-chip ${w === week ? 'active' : ''}" data-act="week" data-i="${i}">${!isFull() && i > 0 ? ico('lock') : ''}${w.name}</button>`).join('')}</div>` : '';
    const days = list.map((d, i) => {
      if (week && (i < week.from || i > week.to)) return '';
      const locked = !isFull() && i > 0;
      return `<button type="button" class="day ${i === selDay ? 'active' : ''} ${i === today ? 'today' : ''} ${locked ? 'locked' : ''}"
                data-act="day" data-i="${i}" aria-label="${dayLabel(i)}${locked ? ' — مقفل' : ''}">
                ${locked ? ico('lock', 'lock') : ''}<small>اليوم</small><b>${i + 1}</b></button>`;
    }).join('');

    const meals = D.MEALS.map((m) => `
      <article class="card">
        <div class="meal-head">
          <div class="ico-bubble">${ico(m.icon)}</div>
          <div><h3>${m.name}</h3><time>${m.time}</time></div>
        </div>
        <ol class="opts">
          ${day[m.key].map((o, i) => `<li class="opt"><span class="opt-n">${i + 1}</span><span>${portion(o)}</span></li>`).join('')}
        </ol>
      </article>`).join('');

    return `
      ${modeToggle()}
      ${weeks}
      <div class="days">${days}</div>
      <div class="day-head">
        <h2>${dayLabel(selDay)}: ${day.title}</h2>
        <span>${selDay === today && isFull() ? 'يومك الحالي' : 'اختر بديلاً واحداً لكل وجبة'}</span>
      </div>
      ${neutral ? `
      <div class="fiber">
        <div class="ico-bubble">${ico('star')}</div>
        <div>
          <h3>${week.name}: ${week.title}</h3>
          <p>${week.goal}</p>
        </div>
      </div>` : `
      <div class="fiber">
        <div class="ico-bubble">${ico('leaf')}</div>
        <div>
          <h3>موعد ${C.PRODUCT_NAME}: ${C.FIBER_TIME}</h3>
          <p>ذوّب كيساً واحداً واشرب معه <strong>كوبين كبيرين من الماء</strong>. الألياف تحتاج الماء لتمنحك الشبع وتدعم هضمك براحة.</p>
        </div>
      </div>`}
      ${meals}
      <div class="card">
        <div class="tip-row">
          <div class="ico-bubble gold">${ico('walk')}</div>
          <div><h4>${S.mode === 'sport' ? 'حركة اليوم' : 'عادة اليوم البسيطة'}</h4><p>${day.move[S.mode]}</p></div>
        </div>
        <div class="tip-row">
          <div class="ico-bubble gold">${ico('bulb')}</div>
          <div><h4>نصيحة اليوم</h4><p>${day.tip[S.mode]}</p></div>
        </div>
      </div>
      <div class="note">${ico('info')}<span>الكميات المظللة <mark>بالذهبي</mark> تتغير حسب نمطك. بعد اليوم ${neutral ? 'الثلاثين' : 'السابع'} تبدأ الدورة من جديد، ويمكنك التبديل بين البدائل بحرية.</span></div>
      ${!isFull() ? `
        <div class="upsell">
          <h3>أعجبتك المعاينة؟</h3>
          <p>فعّل الدخول الكامل لفتح ${neutral ? 'برنامج الـ30 يوماً كاملاً' : 'بقية الأيام السبعة'}، خطط تنسيق المناطق بالمؤقت، ومتتبع الالتزام اليومي.</p>
          <button class="btn btn-gold" data-act="unlock" type="button">فتح الخطة الكاملة</button>
        </div>` : ''}
    `;
  }

  /* ============================================================
     التبويب 2 — تنسيق المناطق
     ============================================================ */
  const RING = 2 * Math.PI * 32;
  let timers = {};
  let tickT = null;
  let audioCtx = null;

  function stopTimers() {
    timers = {};
    if (tickT) { clearInterval(tickT); tickT = null; }
  }

  function beep() {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.22, 0.44].forEach((t) => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.frequency.value = 880; o.connect(g); g.connect(audioCtx.destination);
        g.gain.setValueAtTime(0.0001, audioCtx.currentTime + t);
        g.gain.exponentialRampToValueAtTime(0.25, audioCtx.currentTime + t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + t + 0.18);
        o.start(audioCtx.currentTime + t); o.stop(audioCtx.currentTime + t + 0.2);
      });
    } catch (e) { /* الصوت غير متاح */ }
    if (navigator.vibrate) navigator.vibrate([180, 90, 180]);
  }

  function paintTimer(id) {
    const t = timers[id];
    const el = $(`.ex[data-id="${id}"]`);
    if (!t || !el) return;
    el.classList.toggle('running', t.running);
    el.classList.toggle('done', t.done);
    $('.ring-in b', el).textContent = t.done ? '✓' : fmtTime(Math.ceil(t.left));
    $('.ring-in small', el).textContent = t.done ? 'أحسنت' : t.running ? 'إيقاف' : t.left < t.total ? 'متابعة' : 'ابدأ';
    $('.ring-fg', el).style.strokeDashoffset = String(RING * (1 - t.left / t.total));
    $('.ring-btn', el).setAttribute('aria-label',
      t.done ? 'اكتمل التمرين، اضغط للإعادة' : t.running ? 'إيقاف المؤقت مؤقتاً' : 'تشغيل المؤقت');
    $('.ex-reset', el).hidden = t.left === t.total && !t.done;
  }

  function tick() {
    let any = false;
    Object.keys(timers).forEach((id) => {
      const t = timers[id];
      if (!t.running) return;
      t.left = Math.max(0, (t.endAt - Date.now()) / 1000);
      if (t.left <= 0) { t.running = false; t.done = true; beep(); toast('انتهى الوقت — أحسنت!'); }
      else any = true;
      paintTimer(id);
    });
    if (!any && tickT) { clearInterval(tickT); tickT = null; }
  }

  function toggleTimer(id, total) {
    let t = timers[id] || (timers[id] = { total, left: total, running: false, done: false });
    if (t.done) { t.done = false; t.left = t.total; }
    if (t.running) {
      t.left = Math.max(0, (t.endAt - Date.now()) / 1000);
      t.running = false;
    } else {
      // مؤقت واحد فقط يعمل في كل مرة
      Object.keys(timers).forEach((k) => {
        const o = timers[k];
        if (k !== id && o.running) { o.left = Math.max(0, (o.endAt - Date.now()) / 1000); o.running = false; paintTimer(k); }
      });
      try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === 'suspended') audioCtx.resume(); } catch (e) { /* */ }
      t.endAt = Date.now() + t.left * 1000;
      t.running = true;
      if (!tickT) tickT = setInterval(tick, 200);
    }
    paintTimer(id);
  }

  function resetTimer(id) {
    const t = timers[id];
    if (!t) return;
    t.running = false; t.done = false; t.left = t.total;
    paintTimer(id);
  }

  const durLabel = (s) => {
    if (s < 60) return `${s} ثانية`;
    const m = Math.round(s / 60);
    if (m === 1) return 'دقيقة واحدة';
    if (m === 2) return 'دقيقتان';
    return `${m} ${m <= 10 ? 'دقائق' : 'دقيقة'}`;
  };

  function viewZones() {
    const zone = D.ZONES.find((z) => z.id === S.zone);

    if (!zone || !canZones()) {
      return `
        <div class="note">${ico('info')}<span><strong>للأمانة العلمية:</strong> خسارة الدهون تحدث للجسم كله عبر الالتزام الغذائي والحركة، ولا يمكن حرقها من منطقة واحدة. أما هذه الخطط فتركّز على <strong>شدّ عضلات المنطقة وتنسيق شكلها</strong> وتخفيف الانتفاخ واحتباس السوائل.</span></div>
        <h2 class="section-title">اختر المنطقة التي تود التركيز عليها</h2>
        <div class="zone-list">
          ${D.ZONES.map((z, i) => `
            <button type="button" class="zone" data-act="zone" data-id="${z.id}">
              <div class="ico-bubble">${ico(z.icon)}</div>
              <div><h3>${i + 1}. ${z.name}</h3><p>${z.sub}</p></div>
              ${canZones() ? ico('chev', 'chev') : ico('lock', 'chev lock')}
            </button>`).join('')}
        </div>
        ${!isFull() ? `<p class="muted" style="text-align:center">خطط المناطق متاحة للمشتركين — اضغط على أي منطقة لإدخال الكود.</p>`
          : !canZones() ? `<p class="muted" style="text-align:center">تمارين المناطق متاحة مع علبتين فأكثر — اضغط على أي منطقة للترقية.</p>` : ''}
      `;
    }

    const list = zone[S.zoneMode];
    return `
      <button type="button" class="back" data-act="zone-back">${ico('back')}<span>كل المناطق</span></button>
      <div class="zone-hero">
        <h2>${zone.name}</h2>
        <p>${zone.sub}</p>
      </div>
      <div class="card">
        <div class="card-title"><div class="ico-bubble gold">${ico('drop')}</div><span>نصائح غذائية مساعدة</span></div>
        <ul class="bullets">${zone.nutrition.map((n) => `<li><span>${isNeutral() && /جرعة الألياف/.test(n) ? D.ZONE_FULL_NEUTRAL_TIP : n}</span></li>`).join('')}</ul>
      </div>
      <h2 class="section-title">خطة الحركة</h2>
      <div class="seg compact" data-on="${S.zoneMode === 'easy' ? 1 : 0}" role="group" aria-label="نوع الخطة">
        <span class="seg-thumb"></span>
        <button type="button" data-act="zmode" data-v="moves" aria-pressed="${S.zoneMode === 'moves'}"><b>تمارين منزلية</b></button>
        <button type="button" data-act="zmode" data-v="easy" aria-pressed="${S.zoneMode === 'easy'}"><b>بدائل للمنشغلين</b></button>
      </div>
      <p class="muted">${S.zoneMode === 'moves'
        ? 'اضغط على الدائرة لبدء المؤقت. خذ راحة 20–30 ثانية بين التمارين، وكرر الخطة 3–4 أيام في الأسبوع.'
        : 'حركات خفيفة تندمج في يومك دون ملابس رياضية أو وقت مخصص. شغّل المؤقت والتزم بها يومياً.'}</p>
      <ol class="ex-list">
        ${list.map((x, i) => {
          const id = `${zone.id}-${S.zoneMode}-${i}`;
          return `
          <li class="ex" data-id="${id}">
            <div class="ex-body">
              <h4>${i + 1}. ${x.name}</h4>
              <p>${x.desc}</p>
              <span class="ex-meta">${durLabel(x.sec)}${x.rounds ? ` × ${x.rounds} جولات` : ''}</span>
            </div>
            <div class="ex-timer">
              <button type="button" class="ring-btn" data-act="timer" data-id="${id}" data-sec="${x.sec}" aria-label="تشغيل المؤقت">
                <svg viewBox="0 0 72 72" aria-hidden="true"><circle class="ring-bg" cx="36" cy="36" r="32"/><circle class="ring-fg" cx="36" cy="36" r="32"/></svg>
                <span class="ring-in"><b>${fmtTime(x.sec)}</b><small>ابدأ</small></span>
              </button>
              <button type="button" class="ex-reset" data-act="timer-reset" data-id="${id}" hidden>إعادة</button>
            </div>
          </li>`;
        }).join('')}
      </ol>
      <div class="note">${ico('info')}<span>توقف فوراً عند أي ألم حاد أو دوخة. إن كانت لديك إصابة أو حالة صحية أو حمل فاستشر طبيبك قبل البدء.</span></div>
    `;
  }

  /* ============================================================
     التبويب 3 — متتبع الالتزام
     ============================================================ */
  const WATER_GOAL = 8;
  const TASKS = () => [
    isNeutral()
      ? { id: 'veg', t: 'خضار في وجبتين على الأقل', d: 'نصف الطبق خضار في الغداء والعشاء' }
      : { id: 'fiber', t: `أخذ جرعة ${C.PRODUCT_NAME}`, d: `${C.FIBER_TIME} مع كوبين من الماء` },
    { id: 'meals', t: 'الالتزام بوجبات اليوم', d: 'بديل واحد من كل وجبة بالكميات المحددة' },
    { id: 'move', t: S.mode === 'sport' ? 'المشي أو التمرين' : 'الحركة الخفيفة', d: S.mode === 'sport' ? '20–30 دقيقة' : '5 دقائق بعد كل ساعة جلوس' },
  ];

  function dayRec(key) {
    return track[key] || { water: 0, tasks: {} };
  }
  function pctOf(rec) {
    const done = TASKS().filter((t) => rec.tasks && rec.tasks[t.id]).length;
    return Math.round(((done + Math.min(rec.water || 0, WATER_GOAL) / WATER_GOAL) / 4) * 100);
  }
  function saveTrack(rec) {
    track[todayKey()] = rec;
    // الاحتفاظ بآخر 60 يوماً فقط
    const keys = Object.keys(track).sort();
    while (keys.length > 60) delete track[keys.shift()];
    store.set('ff_track', track);
  }
  function cheer(p) {
    if (p >= 100) return 'يوم مكتمل! هذا هو الالتزام الذي يصنع النتيجة.';
    if (p >= 75) return 'ممتاز، بقيت خطوة صغيرة لإكمال يومك.';
    if (p >= 50) return 'أنت في منتصف الطريق — واصل بنفس الهمة.';
    if (p > 0) return 'بداية طيبة، كل خطوة تُحسب.';
    return 'ابدأ يومك بكوب ماء، ثم علّم إنجازاتك أولاً بأول.';
  }

  function viewTracker() {
    if (!isFull()) {
      return lockedPanel('متتبع الالتزام اليومي', `تابع شرب الماء${isNeutral() ? '' : ' وجرعة الألياف'} ووجباتك وحركتك، وشاهد نسبة إنجازك تكبر يوماً بعد يوم.`);
    }
    const rec = dayRec(todayKey());
    const p = pctOf(rec);
    const now = new Date();
    const dateStr = now.toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' });

    const cups = Array.from({ length: WATER_GOAL }, (_, i) => `
      <button type="button" class="cup ${i < rec.water ? 'full' : ''}" data-act="cup" data-i="${i}" aria-label="الكوب ${i + 1}" aria-pressed="${i < rec.water}">
        <svg viewBox="0 0 30 34" aria-hidden="true"><path class="water" d="M7.200 13h15.600l-1.800 17H9Z"/><path class="glass" d="M5.500 3h19l-2.500 28H8Z"/></svg>
      </button>`).join('');

    const tasks = TASKS().map((t) => `
      <button type="button" class="task ${rec.tasks[t.id] ? 'done' : ''}" data-act="task" data-id="${t.id}" role="checkbox" aria-checked="${!!rec.tasks[t.id]}">
        <span class="check"><svg viewBox="0 0 24 24"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg></span>
        <span><b>${t.t}</b><small>${t.d}</small></span>
      </button>`).join('') + `
      <button type="button" class="task ${rec.water >= WATER_GOAL ? 'done' : ''}" disabled role="checkbox" aria-checked="${rec.water >= WATER_GOAL}">
        <span class="check"><svg viewBox="0 0 24 24"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg></span>
        <span><b>شرب ${WATER_GOAL} أكواب ماء</b><small>يُحتسب تلقائياً من عداد الماء (${rec.water}/${WATER_GOAL})</small></span>
      </button>`;

    const week = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now); d.setDate(now.getDate() - (6 - i));
      const pp = pctOf(dayRec(dateKey(d)));
      return `<div class="${i === 6 ? 'now' : ''}"><span class="col" title="${pp}%"><i style="height:${pp}%"></i></span>${WEEKDAYS[d.getDay()]}</div>`;
    }).join('');

    return `
      <div class="progress-card">
        <div class="progress-top">
          <div><h2>إنجاز اليوم</h2><div class="pct">${p}%</div></div>
          <div class="date">${dateStr}<br>${isNeutral() ? `اليوم ${cycleDay() + 1} من 30` : `اليوم ${DAY_NAMES[cycleDay()]} من الدورة`}</div>
        </div>
        <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}"><i style="width:${p}%"></i></div>
        <p>${cheer(p)}</p>
      </div>
      <div class="card">
        <div class="card-title"><div class="ico-bubble">${ico('drop')}</div><span>عداد الماء</span><span class="count">${rec.water} / ${WATER_GOAL}</span></div>
        <div class="cups">${cups}</div>
      </div>
      <div class="card">
        <div class="card-title"><div class="ico-bubble">${ico('check')}</div><span>مهام اليوم</span></div>
        <div class="tasks">${tasks}</div>
      </div>
      <div class="card">
        <div class="card-title"><div class="ico-bubble gold">${ico('star')}</div><span>آخر 7 أيام</span></div>
        <div class="week">${week}</div>
      </div>
    `;
  }

  /* ============================================================
     التبويب 4 — المتابعة والباقات
     ============================================================ */
  let installEvt = null;

  function pkgHref(p, kind) {
    if (p.link) return p.link;
    const cur = isFull() ? C.ACCESS_CODES[S.code].label : '';
    const msg = C.MESSAGES[kind].replace('{pkg}', p.name).replace('{price}', priceText(p)).replace('{current}', cur);
    return wa(msg);
  }

  function installCard() {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (standalone) return '';
    return `
      <div class="card">
        <div class="card-title"><div class="ico-bubble">${ico('phone')}</div><span>أضف التطبيق إلى شاشتك الرئيسية</span></div>
        <p class="muted" style="margin-top:6px">${isIOS
          ? 'في سفاري: اضغط زر المشاركة أسفل الشاشة ثم اختر «إضافة إلى الشاشة الرئيسية».'
          : installEvt ? 'ثبّت التطبيق ليفتح كتطبيق مستقل بنقرة واحدة.'
          : 'من قائمة المتصفح (⋮) اختر «إضافة إلى الشاشة الرئيسية» أو «تثبيت التطبيق».'}</p>
        ${installEvt && !isIOS ? `<button type="button" class="btn btn-soft" data-act="install" style="margin-top:12px">تثبيت التطبيق</button>` : ''}
      </div>`;
  }

  function accountCard() {
    const sub = !isFull() ? 'اليوم الأول فقط متاح'
      : tier() === 'basic' ? 'خطة الأكل والمتتبع مفعّلان — تمارين المناطق مع علبتين فأكثر'
      : 'الدخول الكامل مفعّل على هذا الجهاز';
    return `
      <div class="card">
        <div class="account-row">
          <div>
            <b style="color:var(--green)">${isFull() ? C.ACCESS_CODES[S.code].label : 'وضع المعاينة المجانية'}</b>
            <p class="muted">${sub}</p>
          </div>
          ${isFull()
            ? `<button type="button" class="btn btn-ghost btn-sm" data-act="logout">تسجيل الخروج</button>`
            : `<button type="button" class="btn btn-primary btn-sm" data-act="unlock">إدخال الكود</button>`}
        </div>
      </div>`;
  }

  // تبويب المتابعة في النسخة المحايدة: بدون أي منتج أو عروض
  function viewSupportNeutral() {
    return `
      <div class="card">
        <div class="card-title"><div class="ico-bubble gold">${ico('star')}</div><span>كيف تستفيد من البرنامج؟</span></div>
        <ol class="steps">
          ${D.GUIDE30.map((u, i) => `<li><span class="n">${i + 1}</span><div><h4>${u.t}</h4><p>${u.d}</p></div></li>`).join('')}
        </ol>
      </div>
      ${!isFull() ? `
      <div class="upsell">
        <h3>برنامج 30 يوماً كاملاً</h3>
        <p>أربعة أسابيع متدرجة بوجبات متنوعة، تمارين منزلية بالمؤقت، ومتتبع التزام يومي.</p>
        <a class="btn btn-gold" href="${wa(NB.MSG_NO_CODE)}" target="_blank" rel="noopener">اشترك عبر واتساب</a>
      </div>` : ''}
      <div class="card">
        <div class="card-title"><div class="ico-bubble">${ico('chat')}</div><span>نحن معك في كل خطوة</span></div>
        <p class="muted" style="margin-top:6px">استفسار عن وجبة أو تمرين؟ راسلنا وسنرد عليك في أقرب وقت.</p>
        <div class="contact">
          <a class="btn btn-wa" href="${wa(NB.MSG_SUPPORT)}" target="_blank" rel="noopener">${ico('chat')}<span>واتساب</span></a>
          <a class="btn btn-ig" href="${C.INSTAGRAM_URL}" target="_blank" rel="noopener">${ico('insta')}<span>إنستغرام</span></a>
        </div>
      </div>
      ${installCard()}
      ${accountCard()}
      <p class="disclaimer">هذا البرنامج إرشادات غذائية عامة للبالغين الأصحاء وليس وصفة علاجية، ولا يُغني عن استشارة الطبيب أو أخصائي التغذية. النتائج تختلف من شخص لآخر. لا يناسب الحوامل والمرضعات ومرضى السكري والكلى والأمراض المزمنة ومن هم دون 18 عاماً إلا بإشراف طبي.</p>
    `;
  }

  function viewSupport() {
    if (isNeutral()) return viewSupportNeutral();
    const mineId = isFull() ? C.ACCESS_CODES[S.code].pkg : null;
    const mineIdx = C.PACKAGES.findIndex((p) => p.id === mineId);
    const featIdx = Math.max(0, C.PACKAGES.findIndex((p) => p.featured));
    const top = C.PACKAGES[featIdx];

    let upsell = '';
    if (top && mineIdx < featIdx) {
      const kind = isFull() ? 'upgrade' : 'order';
      upsell = `
        <div class="upsell">
          <h3>${isFull() ? 'ترقية ذكية لباقتك' : 'الاستمرار هو سر النتيجة'}</h3>
          <p>كل علبة تكفي شهراً، وأثر الألياف تراكمي. «${top.name}» (${top.sub}) تغطي رحلتك دون انقطاع، وكل علبة إضافية تُنزل سعر العلبة عليك.${tier() === 'basic' ? ' ومعها يُفتح لك تبويب تمارين المناطق.' : ''}</p>
          <a class="btn btn-gold" href="${pkgHref(top, kind)}" target="_blank" rel="noopener">${isFull() ? 'الترقية إلى' : 'اطلب'} ${top.name} — ${top.price} ${C.CURRENCY}</a>
        </div>`;
    } else if (mineIdx >= 0) {
      const mineP = C.PACKAGES[mineIdx];
      upsell = `
        <div class="upsell">
          <h3>لا تدع رحلتك تنقطع</h3>
          <p>اطلب علبك القادمة قبل انتهاء الحالية بأسبوع لتحافظ على استمرارية عادتك اليومية.</p>
          <a class="btn btn-gold" href="${pkgHref(mineP, 'reorder')}" target="_blank" rel="noopener">إعادة طلب ${mineP.name}</a>
        </div>`;
    }

    const pkgs = C.PACKAGES.map((p, i) => {
      const mine = p.id === mineId;
      const kind = mine ? 'reorder' : (isFull() && i > mineIdx && mineIdx >= 0 ? 'upgrade' : 'order');
      const label = { reorder: 'إعادة طلب باقتي', upgrade: 'الترقية إلى هذه الباقة', order: 'اطلب الآن' }[kind];
      const best = i === featIdx;
      return `
        <article class="card pkg ${best ? 'best' : ''} ${mine ? 'mine' : ''}">
          ${p.badge || mine ? `<div class="pkg-tags">${mine ? '<span class="tag green">باقتك الحالية</span>' : ''}${p.badge ? `<span class="tag">${p.badge}</span>` : ''}</div>` : ''}
          <div class="pkg-top">
            <div><h3>${p.name}</h3><p class="sub">${p.sub}</p></div>
            <div class="price">${p.oldPrice ? `<s>${p.oldPrice}</s>` : ''}<b>${p.price}</b><span>${C.CURRENCY}</span></div>
          </div>
          ${p.altPrice ? `<p class="alt-price">${C.ALT_REGION}: <b>${p.altPrice}</b> ${C.ALT_CURRENCY}${p.altOldPrice ? ` <s>${p.altOldPrice}</s>` : ''}</p>` : ''}
          <ul class="feat">${p.features.map((f) => `<li>${ico('check')}<span>${f}</span></li>`).join('')}</ul>
          <a class="btn ${best ? 'btn-primary' : 'btn-soft'}" href="${pkgHref(p, kind)}" target="_blank" rel="noopener">${label}</a>
        </article>`;
    }).join('');

    return `
      <div class="card">
        <div class="card-title"><div class="ico-bubble gold">${ico('leaf')}</div><span>الطريقة الصحيحة لاستخدام ${C.PRODUCT_NAME}</span></div>
        <ol class="steps">
          ${D.USAGE.map((u, i) => `<li><span class="n">${i + 1}</span><div><h4>${u.t}</h4><p>${u.d}</p></div></li>`).join('')}
        </ol>
      </div>
      ${C.PRODUCT_FACTS && C.PRODUCT_FACTS.length ? `
      <div class="card">
        <div class="card-title"><div class="ico-bubble">${ico('info')}</div><span>ماذا يحتوي الكيس؟</span></div>
        <ul class="bullets">${C.PRODUCT_FACTS.map((f) => `<li><span>${f}</span></li>`).join('')}</ul>
      </div>` : ''}
      ${upsell}
      <h2 class="section-title">العروض المتاحة</h2>
      ${C.SHIPPING_NOTE ? `<p class="muted">${C.CURRENCY_REGION}: الأسعار بـ${C.CURRENCY}. ${C.SHIPPING_NOTE}.</p>` : ''}
      ${pkgs}
      <div class="card">
        <div class="card-title"><div class="ico-bubble">${ico('chat')}</div><span>نحن معك في كل خطوة</span></div>
        <p class="muted" style="margin-top:6px">استفسار عن الجرعة أو الخطة؟ راسلنا وسنرد عليك في أقرب وقت.</p>
        <div class="contact">
          <a class="btn btn-wa" href="${wa(C.MESSAGES.support)}" target="_blank" rel="noopener">${ico('chat')}<span>واتساب</span></a>
          <a class="btn btn-ig" href="${C.INSTAGRAM_URL}" target="_blank" rel="noopener">${ico('insta')}<span>إنستغرام</span></a>
        </div>
        ${C.STORE_URL ? `<a class="btn btn-soft" style="margin-top:10px" href="${C.STORE_URL}" target="_blank" rel="noopener">صفحة المنتج في المتجر</a>` : ''}
      </div>
      ${installCard()}
      ${accountCard()}
      <p class="disclaimer">${C.PRODUCT_NAME} مكمل غذائي من الألياف وليس دواءً، ولا يُغني عن نظام غذائي متوازن. النتائج تختلف من شخص لآخر بحسب الالتزام ونمط الحياة. استشر طبيبك قبل الاستخدام في حالات الحمل والرضاعة أو الأمراض المزمنة أو عند تناول أدوية منتظمة.</p>
    `;
  }

  /* ============================================================
     الأحداث
     ============================================================ */
  function onMainClick(e) {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;

    if (act === 'unlock') return openSheet();

    if (act === 'mode') {
      if (S.mode === el.dataset.v) return;
      S.mode = el.dataset.v; save();
      render(true);
      const v = $('.view'); v.classList.add('swap');
      toast(S.mode === 'sport' ? 'تم ضبط الكميات لنمط «مع رياضة»' : 'تم ضبط الكميات لنمط «بدون رياضة»');
      return;
    }
    if (act === 'day') {
      const i = +el.dataset.i;
      if (!isFull() && i > 0) return openSheet(`${dayLabel(i)} وبقية الأيام متاحة للمشتركين. أدخل كود التفعيل أو تواصل معنا عبر واتساب.`);
      selDay = i;
      render(true);
      return;
    }
    if (act === 'week') {
      const w = D.WEEKS30[+el.dataset.i];
      if (!isFull() && w.from > 0) return openSheet(`${w.name} وبقية البرنامج متاحة للمشتركين. أدخل كود التفعيل أو تواصل معنا عبر واتساب.`);
      selDay = w.from;
      render(true);
      return;
    }
    if (act === 'zone') {
      if (!isFull()) return openSheet('خطط تنسيق المناطق بالتمارين والمؤقت متاحة للمشتركين. أدخل كود التفعيل أو تواصل معنا عبر واتساب.');
      if (!canZones()) {
        const up = C.PACKAGES.find((p) => p.featured) || C.PACKAGES[1];
        return openSheet('تمارين المناطق بالمؤقت متاحة مع علبتين فأكثر. اطلب الترقية عبر واتساب وسنرسل لك كودك الجديد لتدخله هنا.',
          C.MESSAGES.upgrade.replace('{pkg}', up.name).replace('{price}', priceText(up)).replace('{current}', C.ACCESS_CODES[S.code].label),
          'اطلب الترقية عبر واتساب');
      }
      stopTimers();
      S.zone = el.dataset.id; S.zoneMode = 'moves'; save();
      render(); window.scrollTo(0, 0);
      return;
    }
    if (act === 'zone-back') { stopTimers(); S.zone = null; save(); render(); window.scrollTo(0, 0); return; }
    if (act === 'zmode') {
      if (S.zoneMode === el.dataset.v) return;
      stopTimers(); S.zoneMode = el.dataset.v; save(); render(true);
      return;
    }
    if (act === 'timer') return toggleTimer(el.dataset.id, +el.dataset.sec);
    if (act === 'timer-reset') return resetTimer(el.dataset.id);

    if (act === 'cup') {
      const rec = dayRec(todayKey());
      const i = +el.dataset.i;
      const before = rec.water;
      rec.water = rec.water === i + 1 ? i : i + 1;
      saveTrack(rec); render(true);
      if (rec.water >= WATER_GOAL && before < WATER_GOAL) toast('أكملت 8 أكواب — ترطيب مثالي!');
      return;
    }
    if (act === 'task') {
      const rec = dayRec(todayKey());
      rec.tasks[el.dataset.id] = !rec.tasks[el.dataset.id];
      saveTrack(rec); render(true);
      if (pctOf(rec) === 100) toast('يوم مكتمل 100% — فخورون بك!');
      return;
    }
    if (act === 'logout') {
      if (!window.confirm('سيتم تسجيل الخروج من هذا الجهاز، وستحتاج إلى إدخال الكود مجدداً. بيانات المتتبع ستبقى محفوظة. متابعة؟')) return;
      S.access = null; S.code = null; save();
      tab = 'plan';
      showGate();
      return;
    }
    if (act === 'install' && installEvt) {
      installEvt.prompt();
      installEvt.userChoice.finally(() => { installEvt = null; if (tab === 'support') render(true); });
    }
  }

  function init() {
    applyBrand();

    $('#gateForm').addEventListener('submit', (e) => { e.preventDefault(); tryActivate($('#codeInput'), $('#gateError')); });
    $('#sheetForm').addEventListener('submit', (e) => { e.preventDefault(); tryActivate($('#sheetCode'), $('#sheetError')); });
    [['#codeInput', '#gateError'], ['#sheetCode', '#sheetError']].forEach(([i, er]) =>
      $(i).addEventListener('input', () => { $(i).classList.remove('invalid'); $(er).textContent = ''; }));

    $('#previewBtn').addEventListener('click', () => {
      S.access = 'preview'; save();
      tab = 'plan';
      enterApp();
      toast('وضع المعاينة: اليوم الأول متاح لك');
    });

    $('#planBadge').addEventListener('click', () => (isFull() ? go('support') : openSheet()));
    $$('.tab').forEach((b) => b.addEventListener('click', () => { if (b.dataset.tab !== tab || S.zone) { if (b.dataset.tab === 'zones' && tab === 'zones') { stopTimers(); S.zone = null; save(); } go(b.dataset.tab); } }));
    $('#main').addEventListener('click', onMainClick);
    $('#sheet').addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeSheet(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });

    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; if (tab === 'support' && !$('#app').hidden) render(true); });

    // تحديث المتتبع واليوم الحالي عند العودة للتطبيق في يوم جديد
    let lastDay = todayKey();
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && todayKey() !== lastDay && !$('#app').hidden) {
        lastDay = todayKey();
        selDay = isFull() ? cycleDay() : 0;
        render();
      }
    });

    if (S.access) enterApp(); else showGate();

    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
    }
  }

  init();
})();
