/* تطبيق «مسجد» لعامة الناس — مستقل عن الإدارة.
   كل الإعدادات في الملف config.json (يُصدَّر من لوحة إدارة المسجد أو يُعدَّل يدوياً). */
'use strict';

const S = { me: null, settings: {}, config: {} };
const $ = (sel, root = document) => root.querySelector(sel);
const view = () => $('#view');
const routes = {};
const isAdmin = () => false;

/* أدوات النماذج (نفس شكل التطبيق الرئيسي) */
const F = (name, label, val = '', type = 'text', extra = '') =>
  `<div class="field"><label>${label}</label><input name="${name}" type="${type}" value="${esc(val)}" ${extra}></div>`;
const FT = (name, label, val = '', extra = '') =>
  `<div class="field"><label>${label}</label><textarea name="${name}" ${extra}>${esc(val)}</textarea></div>`;
const FS = (name, label, opts, val = '') =>
  `<div class="field"><label>${label}</label><select name="${name}">${Object.entries(opts).map(([k, v]) =>
    `<option value="${esc(k)}" ${String(k) === String(val ?? '') ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></div>`;
function formObj(form) {
  const o = {};
  for (const el of form.elements) { if (el.name) o[el.name] = el.type === 'checkbox' ? (el.checked ? 1 : 0) : el.value; }
  return o;
}
const server = () => (S.config.server_url || '').replace(/\/$/, '');
const media = u => !u ? '' : (u.startsWith('/uploads/') && server() ? server() + u : u);
const waNumber = p => { p = String(p || '').replace(/\D/g, ''); return p.startsWith('0') ? '213' + p.slice(1) : p; };
const waLink = (text) => `https://wa.me/${waNumber(S.settings.assoc_phone)}?text=${encodeURIComponent(text)}`;

/* ── تفضيلات هذا الهاتف (المدينة، طريقة الحساب، التعديل بالدقائق، التاريخ الهجري، نظام الساعة) ── */
const USER_KEYS = ['city', 'latitude', 'longitude', 'timezone', 'fajr_angle', 'isha_angle', 'asr_factor',
  'adj_fajr', 'adj_sunrise', 'adj_dhuhr', 'adj_asr', 'adj_maghrib', 'adj_isha', 'hijri_adjust'];
const userPrefs = () => { try { return JSON.parse(localStorage.getItem('userPrefs') || '{}'); } catch (e) { return {}; } };
function applyUserPrefs() {
  const u = userPrefs();
  S.settings = { ...S.mosqueSettings };
  for (const k of USER_KEYS) if (u[k] !== undefined && u[k] !== '') S.settings[k] = String(u[k]);
  window.TIME_12H = u.time12 === '1';
}

/* ── التحميل ── */
// قيم افتراضية (الجزائر العاصمة) حتى لا تبقى المواقيت فارغة أبداً
const DEFAULTS = {
  mosque_name: 'مسجد', association_name: '', city: 'الجزائر العاصمة', latitude: '36.7538', longitude: '3.0588', timezone: '1',
  fajr_angle: '18', isha_angle: '17', asr_factor: '1', adj_fajr: '0', adj_sunrise: '0', adj_dhuhr: '0', adj_asr: '0', adj_maghrib: '3', adj_isha: '0',
  iqama_fajr: '20', iqama_dhuhr: '15', iqama_asr: '15', iqama_maghrib: '7', iqama_isha: '15', iqama_jumuah: '0', jumuah_time: '13:00',
  hijri_adjust: '0', ramadan_mode: 'auto', imsak_minutes: '10', tarawih_after_isha: '15', donation_visibility: 'public',
};
async function loadConfig() {
  let cfg = window.MASJID_CONFIG || null;
  if (!cfg && location.protocol.startsWith('http')) {
    try { cfg = await (await fetch('config.json', { cache: 'no-cache' })).json(); } catch (e) { cfg = null; }
  }
  if (cfg) { try { localStorage.setItem('cfg', JSON.stringify(cfg)); } catch (e) {} }
  else { try { cfg = JSON.parse(localStorage.getItem('cfg') || 'null'); } catch (e) { cfg = null; } }
  cfg = cfg || {};
  S.config = cfg;
  S.settings = { ...DEFAULTS };
  for (const [k, v] of Object.entries(cfg.settings || {})) if (v !== '' && v != null) S.settings[k] = v;
  for (const [k, v] of Object.entries(cfg.media || {})) if (v) S.settings[k] = v;
  for (const k of ['adhan_audio', 'adhan_fajr_audio', 'mosque_logo', 'association_logo']) if (S.settings[k]) S.settings[k] = media(S.settings[k]);
  S.mosqueSettings = { ...S.settings };            // إعدادات المسجد الأصلية (للرجوع إليها)
  applyUserPrefs();
  window.NO_PUSH = !server();
  window.NO_SERVER_CONTESTS = true;
  window.API_BASE = server();
  const st = S.settings;
  $('#brandName').textContent = st.mosque_name || 'مسجد';
  $('#brandAssoc').textContent = st.association_name || '';
  document.title = st.mosque_name || 'مسجد';
  if (st.mosque_logo) $('#brandLogo').src = media(st.mosque_logo);
}

async function loadNews() {
  if (server()) {
    try {
      const n = await api(server() + '/api/public/announcements?limit=100');
      localStorage.setItem('newsCache', JSON.stringify(n));
      return n.map(a => ({ ...a, image: media(a.image) }));
    } catch (e) {
      const c = localStorage.getItem('newsCache');
      if (c) return JSON.parse(c).map(a => ({ ...a, image: media(a.image) }));
    }
  }
  return S.config.news || [];
}

function buildNav(route) {
  const L = (h, t) => `<a href="#${h}" class="${route === h ? 'on' : ''}">${t}</a>`;
  $('#nav').innerHTML = L('/', '🏠 الرئيسية') + L('/account', '📖 تسجيل طلبة القرآن (حسابي)') + L('/news', '📰 أخبار المسجد') + L('/prayer', '🕰 المواقيت والتنبيهات والأذان')
    + L('/quran', '📖 المصحف الشريف') + L('/ramadan', '🌙 رمضان والوِرد') + L('/adhkar', '📿 الأذكار') + L('/contests', '🏆 المسابقات') + L('/volunteer', '🤝 التطوع والانخراط والتبرع')
    + L('/settings', '⚙️ الإعدادات (المواقيت والساعة)') + L('/about', 'ℹ️ عن المسجد');
  $('#tabbar').innerHTML = [['/', '🏠', 'الرئيسية'], ['/prayer', '🕰', 'المواقيت'], ['/quran', '📖', 'المصحف'], ['/adhkar', '📿', 'الأذكار'], ['/news', '📰', 'الأخبار'], ['/account', '👦', 'حسابي']]
    .map(([h, i, t]) => `<a href="#${h}" class="${route === h ? 'on' : ''}"><span>${i}</span>${t}</a>`).join('');
}

async function router() {
  const route = (location.hash || '#/').slice(1).split('?')[0] || '/';
  $('.side').classList.remove('open');
  buildNav(route);
  try { await (routes[route] || routes['/'])(); }
  catch (e) { view().innerHTML = `<div class="card empty">${esc(e.message)}</div>`; }
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', router);

/* ═════════════ الصفحات ═════════════ */
const NEWS_CATS = { news: 'خبر', announcement: 'إعلان', event: 'حدث / مناسبة', help: '🆘 طلب يد العون', activity: 'نشاط', achievement: 'إنجاز', ramadan: 'رمضان' };
const excerpt = (t, n = 160) => { t = String(t || ''); return t.length > n ? t.slice(0, n) + '…' : t; };

routes['/'] = async () => {
  const s = S.settings, sch = todaySchedule(s), now = mosqueNow(s);
  const next = sch.find(p => p.k !== 'sunrise' && p.adhan > now.mins) || sch[0];
  const logos = [s.mosque_logo, s.association_logo].filter(Boolean).map(u => `<img src="${esc(media(u))}" alt="">`).join('');
  view().innerHTML = `
  <section class="hero">
    ${logos ? `<div class="logos">${logos}</div>` : ''}
    <h1>${esc(s.mosque_name || 'مسجد')}</h1>
    <div class="dates">${esc(s.association_name || '')}</div>
    <div class="clockbox"><div class="clk" id="clkHome" dir="ltr"></div>
      <div class="dd"><div id="gHome">${gregText(s)}</div><div id="hHome" class="hj">${hijri(s).text}</div></div>
      <a class="gear" href="#/settings" title="الإعدادات">⚙️</a></div>
    <div class="ptimes">${sch.map(p => `<div class="${p.k === next.k ? 'next' : ''}"><span>${p.name}</span><b>${fmtMin(p.adhan)}</b>
      ${p.iqama ? `<span>الإقامة ${fmtMin(p.iqama)}</span>` : '<span>&nbsp;</span>'}</div>`).join('')}</div>
    <div class="countdown" id="cdHome" style="color:#fff"></div>
  </section>
  ${isRamadan(s) ? `<a class="card" href="#/ramadan" style="display:block;border:2px solid var(--gold)"><h3>🌙 رمضان كريم — اليوم ${hijri(s).day}</h3>
     الإمساك: <b>${fmtMin(sch[0].adhan - (+s.imsak_minutes || 10))}</b> — الإفطار: <b>${fmtMin(sch[4].adhan)}</b>
     — التراويح: <b>${fmtMin(sch[5].iqama + (+s.tarawih_after_isha || 15))}</b><div class="hint">اضغط لتذكيرات السحور والإفطار ووِرد القرآن</div></a>` : ''}
  ${(() => { const w = whiteDaysInfo(s); return w ? `<a class="card white-days" href="#/prayer"><span>🌕</span><div><b>${w.text}</b><small>اضغط لضبط تذكير الصيام</small></div></a>` : ''; })()}
  ${isStandalone() ? '' : `<div class="card install-card"><span>📲</span><div><b>ثبّت تطبيق ${esc(s.mosque_name || 'المسجد')} على هاتفك</b><small>أيقونة على الشاشة، يعمل دون إنترنت، وتصلك الإشعارات</small></div>
    <button class="btn primary" onclick="document.getElementById('installBtn').click()">تثبيت</button></div>`}
  <a class="cta" href="#/account"><span>📖</span><div><b>تسجيل طلبة القرآن الكريم</b><small>سجّل أبناءك وتابع حضورهم وحفظهم وملاحظات المعلّم</small></div><em>←</em></a>
  <div class="quick">
    <a href="#/quran"><span>📖</span>المصحف</a><a href="#/adhkar?c=morning"><span>🌅</span>أذكار الصباح</a>
    <a href="#/adhkar?c=evening"><span>🌇</span>أذكار المساء</a><a href="#/adhkar?c=sleep"><span>🌙</span>أذكار النوم</a>
    <a href="#/contests"><span>🏆</span>المسابقات</a><a href="#/volunteer?t=donate"><span>🤲</span>تطوّع وتبرّع</a>
    <a href="#/ramadan"><span>🌙</span>رمضان والوِرد</a><a href="#/settings"><span>⚙️</span>الإعدادات</a>
  </div>
  <div class="card"><div class="card-h"><h2>📰 آخر الأخبار</h2><a class="btn sm" href="#/news">كل الأخبار</a></div><div id="homeNews" class="empty">…</div></div>`;
  const tick = () => {
    const el = document.getElementById('cdHome'); if (!el) return clearInterval(t);
    const n = mosqueNow(s), sec = n.mins * 60 + n.secs;
    let nx = todaySchedule(s).find(p => p.k !== 'sunrise' && p.adhan * 60 > sec), rem;
    if (nx) rem = nx.adhan * 60 - sec; else { nx = todaySchedule(s, 1)[0]; rem = 86400 - sec + nx.adhan * 60; }
    el.innerHTML = `أذان ${nx.name} بعد <b dir="ltr">${pad(Math.floor(rem / 3600))}:${pad(Math.floor(rem % 3600 / 60))}:${pad(rem % 60)}</b>`;
    const h = Math.floor(n.mins / 60), mi = pad(n.mins % 60);
    document.getElementById('clkHome').innerHTML = window.TIME_12H
      ? `${h % 12 || 12}:${mi}<small>:${pad(n.secs)} ${h < 12 ? 'ص' : 'م'}</small>` : `${pad(h)}:${mi}<small>:${pad(n.secs)}</small>`;
    if (n.secs === 0) { document.getElementById('gHome').textContent = gregText(s); document.getElementById('hHome').textContent = hijri(s).text; }
  };
  const t = setInterval(tick, 1000); tick();
  const news = await loadNews();
  const box = document.getElementById('homeNews'); if (!box) return;
  box.className = '';
  box.innerHTML = news.length ? news.slice(0, 4).map(a => `<a class="news-mini" href="#/news?id=${a.id}">${a.image ? `<img src="${esc(a.image)}" alt="" loading="lazy">` : ''}
    <div><b>${+a.pinned ? '📌 ' : ''}${esc(a.title)}</b><div class="hint">${NEWS_CATS[a.category] || ''} — ${esc((a.created_at || '').slice(0, 10))}</div></div></a>`).join('')
    : '<div class="empty">لا توجد أخبار بعد</div>';
};

routes['/news'] = async () => {
  const qs = new URLSearchParams(location.hash.split('?')[1] || '');
  const id = +qs.get('id'), cat = qs.get('c') || '';
  const all = await loadNews();
  if (id) {
    const a = all.find(x => +x.id === id);
    if (!a) { view().innerHTML = '<div class="card empty">الخبر غير موجود</div>'; return; }
    const link = location.href;
    view().innerHTML = `<article class="card news-full"><a class="btn sm" href="#/news">→ كل الأخبار</a>
      ${a.image ? `<img src="${esc(a.image)}" alt="">` : ''}
      <span class="badge">${NEWS_CATS[a.category] || 'خبر'}</span> <span class="hint">${esc((a.created_at || '').slice(0, 16))}</span>
      <h1>${esc(a.title)}</h1><div class="news-body">${esc(a.body || '')}</div>
      <div class="row" style="margin-top:18px"><button class="btn primary" id="shareBtn">↗ مشاركة</button>
      <a class="btn" target="_blank" href="https://wa.me/?text=${encodeURIComponent(a.title + '\n' + link)}">واتساب</a></div></article>`;
    $('#shareBtn').onclick = async () => { if (navigator.share) { try { await navigator.share({ title: a.title, url: link }); } catch (e) {} } else { await navigator.clipboard.writeText(link); toast('نُسخ الرابط'); } };
    return;
  }
  const list = cat ? all.filter(a => a.category === cat) : all;
  const tab = (v, t) => `<a class="btn sm ${cat === v ? 'primary' : ''}" href="#/news${v ? '?c=' + v : ''}">${t}</a>`;
  view().innerHTML = `<div class="card"><div class="card-h"><h2>📰 أخبار المسجد</h2></div>
    <div class="row" style="margin-bottom:14px">${tab('', 'الكل')}${Object.entries(NEWS_CATS).map(([k, v]) => tab(k, v)).join('')}</div>
    ${list.length ? `<div class="grid g3">${list.map(a => `<a class="news-card" href="#/news?id=${a.id}">
      ${a.image ? `<img src="${esc(a.image)}" alt="" loading="lazy">` : '<div class="news-ph">🕌</div>'}
      <div class="p"><span class="badge">${+a.pinned ? '📌 ' : ''}${NEWS_CATS[a.category] || 'خبر'}</span> <span class="hint">${esc((a.created_at || '').slice(0, 10))}</span>
      <h3>${esc(a.title)}</h3><p>${esc(excerpt(a.body))}</p></div></a>`).join('')}</div>` : '<div class="empty">لا توجد أخبار منشورة بعد</div>'}</div>`;
};

/* التطوع والانخراط والتبرع: يُرسل إلى خادم المسجد إن وُجد، وإلا عبر واتساب الجمعية */
const copyBtn = v => `<button type="button" class="btn sm" onclick="navigator.clipboard.writeText('${esc(v)}').then(()=>toast('نُسخ'))">📋 نسخ</button>`;
function accountRows(d) {
  const R = (l, v) => v ? `<div class="acc-row"><span>${l}</span><b dir="ltr">${esc(v)}</b>${copyBtn(v)}</div>` : '';
  return R('اسم صاحب الحساب', d.assoc_account_name) + R('الحساب البريدي الجاري CCP', d.assoc_ccp) + R('المفتاح (Clé)', d.assoc_ccp_key)
    + R('RIP — للتحويل عبر «بريدي موب»', d.assoc_rip) + R('البنك', d.assoc_bank) + R('RIB — الحساب البنكي', d.assoc_rib);
}
const ANON = lbl => `<label class="check anon"><input type="checkbox" name="anonymous"> 🤍 لا أرغب في أن يُعرف اسمي — أظهر للناس باسم «${lbl} + رقم»</label>`;

routes['/volunteer'] = async () => {
  const t = new URLSearchParams(location.hash.split('?')[1] || '').get('t') || 'effort';
  const st = S.settings, online = !!server();
  const tab = (v, l) => `<a class="btn ${t === v ? 'primary' : ''}" href="#/volunteer?t=${v}">${l}</a>`;
  const sendBtn = txt => online ? `<button class="btn primary">${txt}</button>` : `<button class="btn primary">💬 ${txt} عبر واتساب</button>`;
  let body = '';
  if (t === 'effort') body = `<h2>🤝 التطوع بالجهد في خدمة المسجد</h2>
    <p>قال رسول الله ﷺ: «أحبُّ الناسِ إلى الله أنفعُهم للناس».</p>
    <form id="f" data-url="/api/public/volunteer" data-wa="طلب تطوع">${F('full_name', 'الاسم الكامل', '', 'text', 'required')}${F('phone', 'رقم الهاتف', '', 'tel', 'required')}
    ${FT('skills', 'المجال أو المهارة', '', 'placeholder="كهرباء، تدريس، تنظيف، إعلام آلي…"')}${F('availability', 'الأوقات المتاحة', '')}
    ${ANON('متطوع')}${sendBtn('أرسل طلب التطوع')}</form>`;
  if (t === 'member') body = `<h2>🪪 طلب الانخراط في ${esc(st.association_name || 'الجمعية')}</h2>
    ${st.assoc_agrement ? `<p class="hint">رقم الاعتماد: ${esc(st.assoc_agrement)}</p>` : ''}
    ${st.membership_fee ? `<p><b>الاشتراك: ${esc(st.membership_fee)}</b></p>` : ''}
    <form id="f" data-url="/api/public/membership" data-wa="طلب انخراط في الجمعية">
    <div class="row">${F('full_name', 'الاسم واللقب', '', 'text', 'required')}${F('birth_date', 'تاريخ الميلاد', '', 'date')}</div>
    <div class="row">${F('phone', 'رقم الهاتف', '', 'tel', 'required')}${F('address', 'العنوان / الحي', '')}</div>
    ${F('profession', 'المهنة', '')}${FT('motivation', 'لماذا تريد الانخراط؟', '')}${ANON('عضو')}${sendBtn('إرسال طلب الانخراط')}</form>`;
  if (t === 'donate') {
    const vis = st.donation_visibility || 'public';
    const hasAcc = st.assoc_ccp || st.assoc_rib || st.assoc_rip;
    body = `<h2>🤲 التبرع بالمال لصالح المسجد</h2>
      <div class="ayah-quote">﴿ مَّن ذَا ٱلَّذِي يُقۡرِضُ ٱللَّهَ قَرۡضًا حَسَنٗا فَيُضَٰعِفَهُۥ لَهُۥٓ أَضۡعَافٗا كَثِيرَةٗ ﴾ <small>البقرة ٢٤٥</small></div>
      ${vis === 'public' && hasAcc ? `<div class="acc">${accountRows(st)}</div>${st.donation_note ? `<div class="reply">${esc(st.donation_note)}</div>` : ''}`
      : `<div class="card" style="background:var(--mint);box-shadow:none"><h3>اطلب رقم حساب الجمعية</h3>
          <form id="f" data-url="/api/public/donation-request" data-wa="أرغب في الحصول على رقم حساب الجمعية للتبرع">
          ${F('full_name', 'الاسم', '', 'text', 'required')}${F('phone', 'رقم الهاتف', '', 'tel', 'required')}${sendBtn('أرسل الطلب')}</form></div>`}
      <a class="btn gold" href="#/guide" style="margin-top:12px">📄 دليل التبرع بالمال (عرض وحفظ PDF)</a>`;
  }
  view().innerHTML = `<div class="row" style="margin-bottom:14px">${tab('effort', '🤝 التطوع')}${tab('member', '🪪 الانخراط')}${tab('donate', '🤲 التبرع')}</div>
    <div class="card" style="max-width:720px">${body}</div>`;
  const f = $('#f');
  if (f) f.onsubmit = async e => {
    e.preventDefault();
    const d = formObj(f);
    if (online) {
      try { await api(server() + f.dataset.url, { method: 'POST', body: d }); f.reset(); toast('وصل طلبك، جزاك الله خيراً'); }
      catch (er) { toast(er.message, 'err'); }
    } else {
      if (!st.assoc_phone) { toast('لم تضع الجمعية رقم هاتف بعد', 'err'); return; }
      const lines = [f.dataset.wa + ' — ' + (st.mosque_name || '')];
      for (const el of f.elements) if (el.name && el.value && el.type !== 'checkbox') lines.push(`${el.closest('.field').querySelector('label').textContent}: ${el.value}`);
      if (d.anonymous) lines.push('🤍 لا أرغب في ظهور اسمي للناس');
      location.href = waLink(lines.join('\n'));
    }
  };
};

const CITIES = [['الجزائر العاصمة',36.7538,3.0588],['وهران',35.6971,-0.6308],['قسنطينة',36.365,6.6147],['عنابة',36.9,7.7667],['البليدة',36.47,2.83],['سطيف',36.19,5.41],['باتنة',35.555,6.174],['تلمسان',34.8828,-1.3167],['بجاية',36.75,5.0667],['تيزي وزو',36.7169,4.0497],['الشلف',36.165,1.334],['بومرداس',36.76,3.4772],['المدية',36.264,2.753],['البويرة',36.38,3.9],['جيجل',36.82,5.766],['سكيكدة',36.8667,6.9],['مستغانم',35.9311,0.0892],['سيدي بلعباس',35.19,-0.63],['تيارت',35.371,1.317],['المسيلة',35.705,4.5419],['الجلفة',34.67,3.25],['بسكرة',34.85,5.7333],['تبسة',35.4042,8.1242],['الأغواط',33.8,2.865],['غرداية',32.49,3.67],['ورقلة',31.95,5.3167],['الوادي',33.368,6.867],['بشار',31.6167,-2.2167],['أدرار',27.87,-0.29],['تمنراست',22.785,5.5228]];
const METHODS = { dz: ['وزارة الشؤون الدينية الجزائرية', 18, 17], mwl: ['رابطة العالم الإسلامي', 18, 17], egypt: ['الهيئة المصرية العامة للمساحة', 19.5, 17.5],
  karachi: ['جامعة العلوم الإسلامية بكراتشي', 18, 18], isna: ['أمريكا الشمالية (ISNA)', 15, 15], custom: ['مخصّص', null, null] };

routes['/settings'] = async () => {
  const u = userPrefs(), M = S.mosqueSettings, cur = S.settings;
  const val = k => u[k] !== undefined ? u[k] : M[k];
  const cityIdx = CITIES.findIndex(c => Math.abs(c[1] - +val('latitude')) < 0.01 && Math.abs(c[2] - +val('longitude')) < 0.01);
  const method = Object.keys(METHODS).find(k => METHODS[k][1] == +val('fajr_angle') && METHODS[k][2] == +val('isha_angle')) || 'custom';
  view().innerHTML = `<form class="card" id="setf" style="max-width:720px">
    <div class="card-h"><h2>⚙️ إعدادات المواقيت والعرض</h2></div>
    <p class="hint">هذه الإعدادات خاصة بهاتفك فقط. أوقات الإقامة تبقى حسب مسجدك.</p>

    <h3>🕐 الساعة والتاريخ</h3>
    <div class="row">${FS('time12', 'نظام الساعة', { 0: '24 ساعة (13:30)', 1: '12 ساعة (1:30 م)' }, u.time12 || '0')}
      ${FS('hijri_adjust', 'تصحيح التاريخ الهجري', { '-2': 'يومان قبل (−2)', '-1': 'يوم قبل (−1)', 0: 'بدون تصحيح', 1: 'يوم بعد (+1)', 2: 'يومان بعد (+2)' }, val('hijri_adjust') || '0')}</div>
    <div class="preview-dates" id="pvDates"></div>

    <h3>📍 المدينة / الموقع</h3>
    <div class="row">${FS('city_sel', 'اختر مدينتك', { '-1': '— مواقيت مسجدي (' + (M.city || 'الافتراضي') + ') —', ...Object.fromEntries(CITIES.map((c, i) => [i, c[0]])), custom: 'موقع آخر (إحداثيات)' }, u.latitude === undefined ? '-1' : (cityIdx >= 0 ? cityIdx : 'custom'))}
      <button type="button" class="btn" id="gps" style="align-self:flex-end;margin-bottom:14px">📍 موقعي الحالي</button></div>
    <div class="row" id="coords">${F('latitude', 'خط العرض', val('latitude'), 'number', 'step="0.0001"')}${F('longitude', 'خط الطول', val('longitude'), 'number', 'step="0.0001"')}${F('timezone', 'المنطقة الزمنية', val('timezone'), 'number', 'step="0.5"')}</div>

    <h3>🧮 طريقة الحساب</h3>
    <div class="row">${FS('method', 'الطريقة', Object.fromEntries(Object.entries(METHODS).map(([k, v]) => [k, v[0] + (v[1] ? ` (${v[1]}° / ${v[2]}°)` : '')])), method)}
      ${FS('asr_factor', 'صلاة العصر', { 1: 'الجمهور (المالكي، الشافعي، الحنبلي)', 2: 'الحنفي' }, val('asr_factor') || '1')}</div>
    <div class="row" id="angles">${F('fajr_angle', 'زاوية الفجر', val('fajr_angle'), 'number', 'step="0.5"')}${F('isha_angle', 'زاوية العشاء', val('isha_angle'), 'number', 'step="0.5"')}</div>

    <h3>✏️ تعديل يدوي بالدقائق (+ تأخير / − تقديم)</h3>
    <div class="adj-grid">${PRAYERS.map(p => `<div class="adj"><span>${p.ar}</span>
      <button type="button" class="btn sm" data-m="${p.k}">−</button><input name="adj_${p.k}" type="number" value="${esc(val('adj_' + p.k) || 0)}">
      <button type="button" class="btn sm" data-p="${p.k}">+</button></div>`).join('')}</div>

    <h3>👁 معاينة مواقيت اليوم</h3>
    <div class="ptimes light" id="pv"></div>

    <div class="row" style="margin-top:16px"><button class="btn primary">💾 حفظ</button>
      <button type="button" class="btn ghost" id="reset">↺ الرجوع إلى مواقيت المسجد</button></div>
  </form>`;
  const f = $('#setf');
  const collect = () => {
    const d = formObj(f), out = { time12: d.time12, hijri_adjust: d.hijri_adjust, asr_factor: d.asr_factor };
    if (d.city_sel !== '-1') { out.latitude = d.latitude; out.longitude = d.longitude; out.timezone = d.timezone;
      out.city = d.city_sel === 'custom' ? 'موقعي' : CITIES[+d.city_sel][0]; }
    out.fajr_angle = d.fajr_angle; out.isha_angle = d.isha_angle;
    for (const p of PRAYERS) out['adj_' + p.k] = d['adj_' + p.k];
    return out;
  };
  const preview = () => {
    const d = collect(), tmp = { ...M };
    for (const k of USER_KEYS) if (d[k] !== undefined && d[k] !== '') tmp[k] = d[k];
    const old12 = window.TIME_12H; window.TIME_12H = d.time12 === '1';
    $('#pv').innerHTML = todaySchedule(tmp).map(p => `<div><span>${p.name}</span><b>${fmtMin(p.adhan)}</b><span>${p.iqama ? 'الإقامة ' + fmtMin(p.iqama) : '&nbsp;'}</span></div>`).join('');
    $('#pvDates').innerHTML = `<b>${gregText(tmp)}</b> — <b>${hijri(tmp).text}</b>`;
    window.TIME_12H = old12;
    $('#coords').style.display = d.city_sel === '-1' ? 'none' : '';
    $('#angles').style.display = f.method.value === 'custom' ? '' : 'none';
  };
  f.city_sel.onchange = () => {
    const v = f.city_sel.value;
    if (v === '-1') { f.latitude.value = M.latitude; f.longitude.value = M.longitude; f.timezone.value = M.timezone; }
    else if (v !== 'custom') { const c = CITIES[+v]; f.latitude.value = c[1]; f.longitude.value = c[2]; f.timezone.value = 1; }
    preview();
  };
  f.method.onchange = () => { const m = METHODS[f.method.value]; if (m[1]) { f.fajr_angle.value = m[1]; f.isha_angle.value = m[2]; } preview(); };
  $('#gps').onclick = () => {
    if (!navigator.geolocation) return toast('تحديد الموقع غير مدعوم', 'err');
    navigator.geolocation.getCurrentPosition(pos => {
      f.city_sel.value = 'custom'; f.latitude.value = pos.coords.latitude.toFixed(4); f.longitude.value = pos.coords.longitude.toFixed(4);
      f.timezone.value = -new Date().getTimezoneOffset() / 60; preview(); toast('تم تحديد موقعك');
    }, () => toast('تعذّر تحديد الموقع — فعّل GPS واسمح للتطبيق بالموقع', 'err'), { enableHighAccuracy: false, timeout: 15000 });
  };
  f.querySelectorAll('[data-m],[data-p]').forEach(b => b.onclick = () => {
    const inp = f['adj_' + (b.dataset.m || b.dataset.p)]; inp.value = (+inp.value || 0) + (b.dataset.m ? -1 : 1); preview();
  });
  f.addEventListener('input', preview); f.addEventListener('change', preview);
  f.onsubmit = e => {
    e.preventDefault();
    localStorage.setItem('userPrefs', JSON.stringify(collect())); applyUserPrefs();
    toast('تم حفظ الإعدادات ✔'); location.hash = '#/';
  };
  $('#reset').onclick = () => { localStorage.removeItem('userPrefs'); applyUserPrefs(); toast('رجعت المواقيت إلى إعدادات المسجد'); router(); };
  preview();
};

routes['/guide'] = async () => {
  const d = S.settings, hasAcc = (d.donation_visibility || 'public') === 'public' && (d.assoc_ccp || d.assoc_rib || d.assoc_rip);
  view().innerHTML = `<div class="row no-print" style="margin-bottom:12px"><a class="btn" href="#/volunteer?t=donate">→ رجوع</a>
    <button class="btn primary" onclick="window.print()">🖨 طباعة / حفظ PDF</button></div>
  <article class="card guide">
    <header>${[d.mosque_logo, d.association_logo].filter(Boolean).map(u => `<img src="${esc(media(u))}" alt="">`).join('')}
      <div><h1>دليل التبرع بالمال</h1><b>${esc(d.association_name || '')}</b><div>${esc(d.mosque_name || '')}</div>
      ${d.assoc_agrement ? `<small>رقم الاعتماد: ${esc(d.assoc_agrement)}</small>` : ''}</div></header>
    <div class="ayah-quote">﴿ مَّثَلُ ٱلَّذِينَ يُنفِقُونَ أَمۡوَٰلَهُمۡ فِي سَبِيلِ ٱللَّهِ كَمَثَلِ حَبَّةٍ أَنۢبَتَتۡ سَبۡعَ سَنَابِلَ فِي كُلِّ سُنۢبُلَةٖ مِّاْئَةُ حَبَّةٖ ﴾ <small>البقرة ٢٦١</small></div>
    <h2>أين تُصرف تبرعاتكم؟</h2>
    <ul><li>صيانة المسجد ونظافته وفواتير الكهرباء والماء.</li><li>المدرسة القرآنية.</li><li>الأنشطة الدينية وموائد رمضان.</li><li>مساعدة المحتاجين من أهل الحي.</li></ul>
    <h2>طرق التبرع</h2>
    <ol><li><b>بريدي موب (BaridiMob):</b> تحويل ← رقم RIP الخاص بالجمعية ← المبلغ ← تأكيد.</li>
      <li><b>مكتب البريد:</b> حوالة على الحساب البريدي الجاري CCP للجمعية.</li>
      <li><b>تحويل بنكي:</b> على رقم RIB للجمعية.</li><li><b>في المسجد:</b> لدى أمين المال مقابل وصل استلام.</li></ol>
    ${hasAcc ? `<h2>معلومات الحساب</h2><div class="acc">${accountRows(d)}</div>` : `<h2>معلومات الحساب</h2><p>تُطلب من أمين المال${d.assoc_phone ? ' على الرقم ' + esc(d.assoc_phone) : ''}.</p>`}
    ${d.donation_note ? `<p>${esc(d.donation_note)}</p>` : ''}
    <footer>${[d.assoc_address, d.assoc_phone, d.assoc_email].filter(Boolean).map(esc).join(' — ')}<br>تقبّل الله منا ومنكم</footer>
  </article>`;
};

routes['/about'] = async () => {
  const s = S.settings;
  view().innerHTML = `<div class="card" style="max-width:640px"><h2>ℹ️ ${esc(s.mosque_name || 'المسجد')}</h2>
    <p>${esc(s.association_name || '')}${s.assoc_agrement ? ` — رقم الاعتماد ${esc(s.assoc_agrement)}` : ''}</p>
    ${s.assoc_address ? `<p>📍 ${esc(s.assoc_address)}${s.city ? '، ' + esc(s.city) : ''}</p>` : ''}
    ${s.assoc_phone ? `<p>📞 <a href="tel:${esc(s.assoc_phone)}">${esc(s.assoc_phone)}</a> — <a href="${waLink('السلام عليكم')}">واتساب</a></p>` : ''}
    ${s.assoc_email ? `<p>✉️ <a href="mailto:${esc(s.assoc_email)}">${esc(s.assoc_email)}</a></p>` : ''}
    ${s.latitude ? `<p><a class="btn" target="_blank" href="https://www.google.com/maps?q=${esc(s.latitude)},${esc(s.longitude)}">🗺 موقع المسجد على الخريطة</a></p>` : ''}
    <button class="btn primary" id="shareApp">↗ شارك التطبيق مع غيرك</button>
    <p class="hint" style="margin-top:16px">نص القرآن: موسوعة القرآن الكريم (quranenc.com) — التلاوة: Al Quran Cloud.</p></div>`;
  $('#shareApp').onclick = async () => {
    const url = location.href.split('#')[0];
    if (navigator.share) { try { await navigator.share({ title: s.mosque_name, text: 'تطبيق ' + s.mosque_name, url }); } catch (e) {} }
    else { await navigator.clipboard.writeText(url); toast('نُسخ رابط التطبيق'); }
  };
};

/* تثبيت التطبيق */
/* زر التثبيت: انظر setupInstallButton في common.js */

/* ── متابعة ما تنشره الإدارة: يتحدّث التطبيق تلقائياً عبر الإنترنت ── */
let unseen = 0;
async function checkNews(first) {
  const news = await loadNews();
  const maxId = Math.max(0, ...news.map(a => +a.id || 0));
  const seen = +localStorage.getItem('seenNews') || 0;
  if (first && !seen) { localStorage.setItem('seenNews', maxId); return; }
  const fresh = news.filter(a => +a.id > seen);
  unseen = fresh.length;
  markTab();
  if (fresh.length && !first) {
    const a = fresh[0];
    toast((a.category === 'help' ? '🆘 ' : '📰 ') + a.title);
    if ('Notification' in window && Notification.permission === 'granted' && document.visibilityState !== 'visible') {
      try { (await navigator.serviceWorker.ready).showNotification(S.settings.mosque_name || 'مسجد', { body: a.title, tag: 'news-' + a.id, icon: 'icons/icon-192.png', data: { url: './#/news?id=' + a.id } }); } catch (e) {}
    }
    if (location.hash.startsWith('#/news') || (location.hash || '#/') === '#/') router();
  }
}
function markTab() {
  const t = document.querySelector('#tabbar a[href="#/news"]'), n = document.querySelector('#nav a[href="#/news"]');
  [t, n].forEach(el => { if (!el) return; el.querySelectorAll('.badge').forEach(b => b.remove()); if (unseen) el.insertAdjacentHTML('beforeend', ` <span class="badge red">${unseen}</span>`); });
}
window.addEventListener('hashchange', () => {
  if (location.hash.startsWith('#/news')) {
    loadNews().then(n => { localStorage.setItem('seenNews', Math.max(0, ...n.map(a => +a.id || 0))); unseen = 0; markTab(); });
  } else setTimeout(markTab, 50);
});

// البدء بعد تحميل كل الملفات (الحساب، المصحف، المسابقات…)
window.addEventListener('DOMContentLoaded', async () => {
  await loadConfig(); await router();
  checkNews(true).catch(() => {});
  setInterval(() => checkNews(false).catch(() => {}), 3 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkNews(false).catch(() => {}); });
});
