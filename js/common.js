/* أدوات مشتركة: الاتصال بالخادم، حساب مواقيت الصلاة، التاريخ الهجري */
'use strict';

const api = async (url, opts = {}) => {
  const o = { method: opts.method || 'GET', headers: {}, credentials: 'same-origin' };
  const tok = window.getAuthToken && window.getAuthToken();   // تطبيق الهاتف: الدخول برمز
  if (tok) o.headers.Authorization = 'Bearer ' + tok;
  if (opts.body instanceof FormData) o.body = opts.body;
  else if (opts.body !== undefined) { o.body = JSON.stringify(opts.body); o.headers['Content-Type'] = 'application/json'; }
  const r = await fetch(url, o);
  if (r.status === 204) return null;
  const ct = r.headers.get('content-type') || '';
  const data = ct.includes('json') ? await r.json() : await r.text();
  if (!r.ok) throw new Error((data && data.error) || 'حدث خطأ، حاول مجدداً');
  return data;
};

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');

/* ── حساب مواقيت الصلاة (خوارزمية فلكية، بدون إنترنت) ── */
const PrayerTimes = (() => {
  const d2r = Math.PI / 180, r2d = 180 / Math.PI;
  const sin = d => Math.sin(d * d2r), cos = d => Math.cos(d * d2r), tan = d => Math.tan(d * d2r);
  const asin = x => r2d * Math.asin(x), acos = x => r2d * Math.acos(Math.max(-1, Math.min(1, x)));
  const atan2 = (y, x) => r2d * Math.atan2(y, x), acot = x => r2d * Math.atan(1 / x);
  const fix = (a, b) => { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; };

  function julian(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }
  function sunPos(jd) {
    const D = jd - 2451545.0;
    const g = fix(357.529 + 0.98560028 * D, 360);
    const q = fix(280.459 + 0.98564736 * D, 360);
    const L = fix(q + 1.915 * sin(g) + 0.020 * sin(2 * g), 360);
    const e = 23.439 - 0.00000036 * D;
    const RA = atan2(cos(e) * sin(L), cos(L)) / 15;
    return { decl: asin(sin(e) * sin(L)), eqt: q / 15 - fix(RA, 24) };
  }

  /* y,m,d: تاريخ المسجد. s: الإعدادات. تُرجع الدقائق منذ منتصف الليل بالتوقيت المحلي للمسجد */
  function compute(y, m, d, s) {
    const lat = +s.latitude, lng = +s.longitude, tz = +s.timezone;
    const jDate = julian(y, m, d) - lng / (15 * 24);
    const midDay = t => fix(12 - sunPos(jDate + t).eqt, 24);
    const angleTime = (angle, t, ccw) => {
      const decl = sunPos(jDate + t).decl, noon = midDay(t);
      const T = acos((-sin(angle) - sin(decl) * sin(lat)) / (cos(decl) * cos(lat))) / 15;
      return noon + (ccw ? -T : T);
    };
    const asrTime = (factor, t) => {
      const decl = sunPos(jDate + t).decl;
      return angleTime(-acot(factor + tan(Math.abs(lat - decl))), t);
    };
    let t = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, maghrib: 18, isha: 18 };
    for (let i = 0; i < 2; i++) {
      const p = k => t[k] / 24;
      t = {
        fajr: angleTime(+s.fajr_angle || 18, p('fajr'), true),
        sunrise: angleTime(0.833, p('sunrise'), true),
        dhuhr: midDay(p('dhuhr')),
        asr: asrTime(+s.asr_factor || 1, p('asr')),
        maghrib: angleTime(0.833, p('maghrib')),
        isha: angleTime(+s.isha_angle || 17, p('isha')),
      };
    }
    const out = {};
    for (const k in t) {
      let h = t[k] + tz - lng / 15;
      let mins = Math.round(h * 60) + (+s['adj_' + k] || 0);
      if (k === 'dhuhr') mins += 1; // احتياط الزوال
      out[k] = fix(mins, 1440);
    }
    return out;
  }
  return { compute };
})();

/* الوقت الحالي بتوقيت المسجد (مستقل عن توقيت جهاز الزائر) */
function mosqueNow(s) {
  const tz = +s.timezone || 1;
  const d = new Date(Date.now() + tz * 3600e3);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), dow: d.getUTCDay(),
           mins: d.getUTCHours() * 60 + d.getUTCMinutes(), secs: d.getUTCSeconds(), date: d };
}
const fmtMin = m => {
  m = ((m % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60), mi = pad(m % 60);
  if (window.TIME_12H) return `${h % 12 || 12}:${mi} ${h < 12 ? 'ص' : 'م'}`;   // نظام 12 ساعة
  return pad(h) + ':' + mi;
};
const parseHM = v => { const [h, mi] = String(v || '0:0').split(':').map(Number); return (h || 0) * 60 + (mi || 0); };

const AR_DAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const AR_MONTHS = ['جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان', 'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const HIJRI_MONTHS = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];

function hijri(s, offsetDays = 0) {
  const now = mosqueNow(s);
  const d = new Date(Date.UTC(now.y, now.m - 1, now.d, 12) + ((+s.hijri_adjust || 0) + offsetDays) * 864e5);
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' }).formatToParts(d);
    const get = t => +parts.find(p => p.type === t).value.replace(/\D/g, '');
    const hd = get('day'), hm = get('month'), hy = get('year');
    return { day: hd, month: hm, year: hy, text: `${hd} ${HIJRI_MONTHS[hm - 1]} ${hy} هـ` };
  } catch (e) { return { day: 0, month: 0, year: 0, text: '' }; }
}
/* الأيام البيض: 13 و14 و15 من كل شهر هجري (في ذي الحجة 14 و15 لأن 13 من أيام التشريق، ولا تذكير في رمضان) */
const whiteDaysOf = m => m === 12 ? [14, 15] : [13, 14, 15];
function whiteDaysInfo(s) {
  const t = hijri(s), tm = hijri(s, 1);
  if (!t.month) return null;
  if (t.month !== 9 && whiteDaysOf(t.month).includes(t.day))
    return { kind: 'today', text: `اليوم ${t.day} ${HIJRI_MONTHS[t.month - 1]} من الأيام البيض — يُستحب صيامه` };
  if (tm.month !== 9 && tm.day === whiteDaysOf(tm.month)[0])
    return { kind: 'tomorrow', text: `غداً تبدأ الأيام البيض (${whiteDaysOf(tm.month).join(' و')} ${HIJRI_MONTHS[tm.month - 1]}) — انوِ الصيام` };
  return null;
}
function nextWhiteDays(s) {
  for (let i = 0; i < 60; i++) {
    const h = hijri(s, i);
    if (h.month !== 9 && h.day === whiteDaysOf(h.month)[0]) {
      const n = mosqueNow(s), d = new Date(Date.UTC(n.y, n.m - 1, n.d + i));
      return { inDays: i, hijri: `${whiteDaysOf(h.month).join(' و')} ${HIJRI_MONTHS[h.month - 1]}`, greg: `${AR_DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${AR_MONTHS[d.getUTCMonth()]}` };
    }
  }
  return null;
}
function gregText(s) {
  const n = mosqueNow(s);
  return `${AR_DAYS[n.dow]} ${n.d} ${AR_MONTHS[n.m - 1]} ${n.y}`;
}
function isRamadan(s) {
  if (s.ramadan_mode === 'on') return true;
  if (s.ramadan_mode === 'off') return false;
  return hijri(s).month === 9;
}

const PRAYERS = [
  { k: 'fajr', ar: 'الفجر' }, { k: 'sunrise', ar: 'الشروق' }, { k: 'dhuhr', ar: 'الظهر' },
  { k: 'asr', ar: 'العصر' }, { k: 'maghrib', ar: 'المغرب' }, { k: 'isha', ar: 'العشاء' },
];

/* مواقيت اليوم مع الإقامة، مع مراعاة الجمعة */
function todaySchedule(s, offsetDays = 0) {
  const n = mosqueNow(s);
  const dt = new Date(Date.UTC(n.y, n.m - 1, n.d + offsetDays));
  const t = PrayerTimes.compute(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate(), s);
  const friday = dt.getUTCDay() === 5;
  return PRAYERS.map(p => {
    let adhan = t[p.k], name = p.ar, iq = +s['iqama_' + p.k] || 0;
    if (p.k === 'dhuhr' && friday) {
      name = 'الجمعة';
      if (s.jumuah_time) adhan = parseHM(s.jumuah_time);
      iq = +s.iqama_jumuah || 0;
    }
    return { k: p.k, name, adhan, iqama: p.k === 'sunrise' ? null : adhan + iq, iqDelay: iq };
  });
}

function toast(msg, type = 'ok') {
  let box = document.getElementById('toasts');
  if (!box) { box = document.createElement('div'); box.id = 'toasts'; document.body.appendChild(box); }
  const t = document.createElement('div');
  t.className = 'toast ' + type; t.textContent = msg; box.appendChild(t);
  setTimeout(() => t.classList.add('show'), 10);
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 400); }, 3800);
}


/* ── زر «تثبيت التطبيق»: يثبّت مباشرة إن سمح المتصفح، وإلا يشرح الطريقة حسب الجهاز ── */
window.__installPrompt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.__installPrompt = e; });
function isStandalone() { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; }
function showInstallHelp() {
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(ua), samsung = /SamsungBrowser/i.test(ua);
  const secure = window.isSecureContext && location.protocol !== 'file:';
  let html;
  if (!secure) html = `<p>⚠️ التثبيت لا يعمل من هذا العنوان:</p><p dir="ltr" style="text-align:center"><b>${esc(location.origin === 'null' ? location.href.split('#')[0] : location.origin)}</b></p>
      <p>المتصفحات تسمح بتثبيت التطبيق فقط عند فتحه من:</p>
      <ul><li>رابط آمن يبدأ بـ <b dir="ltr">https://</b> (نطاق المسجد، أو GitHub Pages)</li><li>أو على حاسوب المسجد نفسه عبر <b dir="ltr">http://localhost:8100</b></li></ul>
      <p class="hint">العنوان المحلي مثل http://192.168.x.x يصلح للتصفح داخل المسجد، لكنه لا يسمح بالتثبيت ولا بالإشعارات.</p>`;
  else if (ios) html = `<ol><li>افتح الرابط في متصفح <b>Safari</b> (ليس داخل فيسبوك أو واتساب).</li>
      <li>اضغط زر <b>المشاركة</b> <span style="font-size:1.3em">⬆️</span> أسفل الشاشة.</li><li>اختر <b>«إضافة إلى الشاشة الرئيسية»</b> ثم <b>«إضافة»</b>.</li></ol>`;
  else if (android) html = `<ol><li>افتح الرابط في متصفح <b>${samsung ? 'Samsung Internet' : 'Chrome'}</b> (إن فتحته من واتساب أو فيسبوك اختر «فتح في المتصفح»).</li>
      <li>اضغط القائمة <b>${samsung ? '☰' : '⋮'}</b> ${samsung ? 'أسفل' : 'أعلى'} الشاشة.</li><li>اختر <b>«تثبيت التطبيق»</b> أو <b>«إضافة إلى الشاشة الرئيسية»</b>.</li></ol>
      <p class="hint">إن لم يظهر الخيار، أعد تحميل الصفحة وانتظر ثوانٍ ثم حاول.</p>`;
  else html = `<ol><li>في Chrome أو Edge: اضغط أيقونة التثبيت <b>⊕</b> في يمين شريط العنوان.</li><li>أو القائمة <b>⋮</b> ← <b>«تثبيت التطبيق…»</b> / «التطبيقات ← تثبيت هذا الموقع كتطبيق».</li></ol>`;
  const bg = document.createElement('div');
  bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal"><h2>📲 تثبيت التطبيق على جهازك</h2>${html}<div class="actions"><button class="btn primary" data-close>حسناً</button></div></div>`;
  bg.addEventListener('click', e => { if (e.target === bg || e.target.hasAttribute('data-close')) bg.remove(); });
  document.body.appendChild(bg);
}
function setupInstallButton() {
  const btn = document.getElementById('installBtn');
  if (!btn) return;
  if (isStandalone()) { btn.hidden = true; return; }   // مثبّت مسبقاً
  btn.hidden = false;
  btn.onclick = async () => {
    const p = window.__installPrompt;
    if (p) {
      p.prompt();
      const r = await p.userChoice; window.__installPrompt = null;
      if (r.outcome === 'accepted') btn.hidden = true;
    } else showInstallHelp();
  };
  window.addEventListener('appinstalled', () => { btn.hidden = true; toast('تم تثبيت التطبيق ✔'); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setupInstallButton); else setupInstallButton();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register(window.SW_PATH || '/sw.js').catch(() => {}));
}
