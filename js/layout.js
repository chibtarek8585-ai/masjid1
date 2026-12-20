/* ═════ تنظيم التطبيق: قائمة بأقسام واضحة، صفحة «كل الخدمات»، ورئيسية ذكية تقترح ما يناسب الوقت + آية اليوم ═════ */
const MENU = [
  { h: '🕌 مسجدي', items: [['/news', '📰', 'أخبار المسجد'], ['/live', '🎙', 'البث المباشر والتسجيلات'], ['/courses', '📚', 'الدروس والدورات'],
    ['/ask', '❓', 'اسأل الإمام'], ['/contests', '🏆', 'المسابقات'], ['/mosques', '🕌', 'المساجد (مسجدي)'], ['/about', 'ℹ️', 'عن المسجد']] },
  { h: '🤲 عبادتي', items: [['/prayer', '🕰', 'المواقيت والأذان'], ['/adhan-mode', '🔔', 'وضع المنبّه'], ['/quran', '📖', 'المصحف الشريف'],
    ['/adhkar', '📿', 'الأذكار'], ['/tasbih', '🧮', 'السبحة'], ['/ramadan', '🌙', 'رمضان والوِرد'], ['/qibla', '🧭', 'القبلة']] },
  { h: '👨‍👩‍👧 أسرتي', items: [['/account', '👦', 'تسجيل طلبة القرآن (حسابي)']] },
  { h: '💚 الخير والزكاة', items: [['/volunteer', '🤝', 'التطوع والانخراط والتبرع'], ['/projects', '🏗', 'مشاريع المسجد'],
    ['/zakat', '💰', 'حاسبة الزكاة'], ['/aid', '🫶', 'طلب مساعدة (سرّي)']] },
  { h: '🧳 في السفر والطريق', items: [['/nearby', '📍', 'المساجد القريبة ومواقيت موقعي'], ['/qibla', '🧭', 'اتجاه القبلة']] },
  { h: '⚙️ التطبيق', items: [['/settings', '⚙️', 'الإعدادات (المواقيت والساعة)'], ['/guide', '❔', 'طريقة الاستعمال']] },
];

buildNav = function (route) {
  const seen = new Set();
  let html = `<a href="#/" class="${route === '/' ? 'on' : ''}">🏠 الرئيسية</a>`;
  for (const g of MENU) {
    const items = g.items.filter(([h]) => !seen.has(h) && routes[h]);
    if (!items.length) continue;
    html += `<div class="nav-h">${g.h}</div>` + items.map(([h, i, t]) => { seen.add(h); return `<a href="#${h}" class="${route === h ? 'on' : ''}">${i} ${t}</a>`; }).join('');
  }
  $('#nav').innerHTML = html;
  const tabs = [['/', '🏠', 'الرئيسية'], ['/prayer', '🕰', 'المواقيت'], ['/quran', '📖', 'المصحف'], ['/tasbih', '📿', 'السبحة'], ['/account', '👦', 'حسابي'], ['/menu', '☰', 'المزيد']];
  const inTabs = tabs.some(([h]) => h === route);
  $('#tabbar').innerHTML = tabs.map(([h, i, t]) => `<a href="#${h}" class="${route === h || (h === '/menu' && !inTabs) ? 'on' : ''}">${'<span>' + i + '</span>' + t}</a>`).join('');
  if (typeof liveBadge === 'function') try { liveBadge(); } catch (e) {}
};

/* صفحة «كل الخدمات» مرتبة بالأقسام */
routes['/menu'] = async () => {
  view().innerHTML = `<div class="card"><h2>☰ كل خدمات التطبيق</h2><input id="mSearch" placeholder="🔎 ابحث عن خدمة…" style="width:100%"></div>
  ${MENU.map(g => `<section class="menu-g"><h3>${g.h}</h3><div class="quick">${g.items.filter(([h]) => routes[h]).map(([h, i, t]) => `<a href="#${h}" data-t="${esc(t)}"><span>${i}</span>${esc(t)}</a>`).join('')}</div></section>`).join('')}`;
  $('#mSearch').oninput = e => {
    const q = e.target.value.trim();
    view().querySelectorAll('.menu-g').forEach(sec => { let any = false;
      sec.querySelectorAll('a').forEach(a => { const ok = !q || a.dataset.t.includes(q); a.hidden = !ok; any = any || ok; }); sec.hidden = !any; });
  };
};

/* ── «الآن يُستحب لك»: اقتراحات حسب وقت الصلاة واليوم ── */
function nowSuggestions() {
  const s = S.settings; if (!s || !s.latitude) return [];
  const n = mosqueNow(s), sch = todaySchedule(s), t = n.mins, L = [];
  const [fajr, sunrise, dhuhr, asr, maghrib, isha] = sch.map(p => p.adhan);
  for (const p of sch) {   // بعد كل صلاة: أذكار ما بعد الصلاة
    if (p.k === 'sunrise' || !p.iqama) continue;
    if (t >= p.iqama + 5 && t <= p.iqama + 30) L.push(['/tasbih', '📿', `أذكار ما بعد صلاة ${p.name}`, 'سبحان الله 33 · الحمد لله 33 · الله أكبر 33']);
  }
  if (t >= fajr && t < dhuhr) L.push(['/adhkar?c=morning', '🌅', 'أذكار الصباح', 'حصّن يومك بذكر الله']);
  if (t >= sunrise + 20 && t < dhuhr - 15) L.push(['/quran', '☀️', 'وقت صلاة الضحى', 'ولو ركعتين — «صلاة الأوّابين»']);
  if (t >= asr && t < maghrib + 60) L.push(['/adhkar?c=evening', '🌇', 'أذكار المساء', 'من العصر إلى ما بعد المغرب']);
  if (t >= isha + 30 || t < fajr - 60) L.push(['/adhkar?c=sleep', '🌙', 'أذكار النوم', 'آية الكرسي والمعوذات قبل النوم']);
  // الثلث الأخير من الليل: من المغرب إلى الفجر مقسوماً على 3
  const night = (fajr + 1440 - maghrib) % 1440, last = (maghrib + Math.round(night * 2 / 3)) % 1440;
  if ((t >= last && t < fajr) || (last > fajr && t >= last)) L.push(['/quran', '✨', 'الثلث الأخير من الليل', 'وقت النزول الإلهي: قيام ودعاء واستغفار']);
  if ((n.dow === 4 && t >= maghrib) || (n.dow === 5 && t < maghrib)) L.push(['/quran?s=18', '🕌', 'سورة الكهف', 'نورٌ ما بين الجمعتين']);
  if (n.dow === 5 && t >= asr && t < maghrib) L.push(['/tasbih?d=salat', '🤲', 'ساعة الاستجابة', 'آخر ساعة من يوم الجمعة: أكثِر من الدعاء']);
  if (typeof isRamadan === 'function' && isRamadan(s)) L.push(['/ramadan', '🌙', 'وِردك في رمضان', 'تابع ختمتك وتذكير السحور والإفطار']);
  return L.slice(0, 4);
}

/* ── آية اليوم: آيات مختارة تتغيّر كل يوم ── */
const DAILY_AYAT = [[2, 152], [2, 186], [2, 286], [3, 139], [3, 173], [7, 56], [9, 51], [12, 87], [13, 28], [14, 7], [16, 97], [16, 128], [17, 80], [18, 46],
  [20, 114], [21, 87], [25, 63], [29, 69], [33, 41], [39, 10], [39, 53], [40, 60], [42, 19], [49, 10], [49, 13], [55, 13], [57, 4], [57, 20], [59, 18],
  [64, 16], [65, 3], [67, 2], [73, 20], [93, 5], [94, 5], [94, 6], [94, 7], [96, 1], [103, 1], [112, 1]];
async function ayahOfDay() {
  try {
    const Q = await loadQuran(), n = mosqueNow(S.settings), dayNo = Math.floor(Date.UTC(n.y, n.m - 1, n.d) / 864e5);
    const [s, a] = DAILY_AYAT[dayNo % DAILY_AYAT.length], sura = Q[s - 1];
    return { s, a, text: sura[2][a - 1], sura: sura[0] };
  } catch (e) { return null; }
}

/* ── الرئيسية: ترتيب أوضح ── */
const _homeL = routes['/'];
routes['/'] = async () => {
  await _homeL();
  const q = view().querySelector('.quick');
  if (q) {
    const tiles = [['/quran', '📖', 'المصحف'], ['/adhkar', '📿', 'الأذكار'], ['/tasbih', '🧮', 'السبحة'], ['/qibla', '🧭', 'القبلة'],
      ['/ask', '❓', 'اسأل الإمام'], ['/courses', '📚', 'الدورات'], ['/projects', '🏗', 'مشاريع المسجد'], ['/zakat', '💰', 'الزكاة'],
      ['/nearby', '📍', 'مساجد قريبة'], ['/adhan-mode', '🔔', 'وضع المنبّه'], ['/volunteer', '🤝', 'تطوّع وتبرّع'], ['/menu', '☰', 'كل الخدمات']];
    q.innerHTML = tiles.filter(([h]) => routes[h.split('?')[0]]).map(([h, i, t]) => `<a href="#${h}"><span>${i}</span>${t}</a>`).join('');
    const sug = nowSuggestions();
    const hero = view().querySelector('.hero') || q;
    hero.insertAdjacentHTML(hero === q ? 'beforebegin' : 'afterend', (sug.length ? `<div class="card now-card"><h3>⏳ الآن يُستحب لك</h3><div class="now-list">${sug.map(([h, i, t, d]) =>
      `<a href="#${h}"><span>${i}</span><div><b>${t}</b><small>${d}</small></div><em>←</em></a>`).join('')}</div></div>` : '') + '<div id="ayahDay"></div>');
  }
  const ay = await ayahOfDay(), box = document.getElementById('ayahDay');
  if (ay && box) {
    box.innerHTML = `<div class="card ayah-day"><div class="ad-h">📖 آية اليوم</div><p class="ad-t">﴿ ${esc(ay.text)} ﴾</p>
      <div class="ad-f"><small>سورة ${esc(ay.sura)} — الآية ${arNum(ay.a)}</small>
      <span><a class="btn sm" href="#/quran?s=${ay.s}">اقرأ السورة</a> <button class="btn sm gold" id="adShare">↗ شارك</button></span></div></div>`;
    $('#adShare').onclick = async () => {
      const txt = `﴿ ${ay.text} ﴾\n[سورة ${ay.sura}: ${ay.a}]\n— من تطبيق ${S.settings.mosque_name || 'المسجد'}`;
      try { if (navigator.share) await navigator.share({ text: txt }); else location.href = 'https://wa.me/?text=' + encodeURIComponent(txt); } catch (e) {}
    };
  }
};

/* زر الرجوع في كل الصفحات (التطبيق المثبّت ليس فيه زر المتصفح) */
(function () {
  let depth = 0;
  const route = () => (location.hash || '#/').slice(1).split('?')[0] || '/';
  const show = () => { const b = document.getElementById('backBtn'); if (b) b.hidden = route() === '/'; };
  window.addEventListener('hashchange', () => { depth++; show(); });
  document.addEventListener('click', e => {
    if (e.target.closest('#backBtn')) {
      if (depth > 0 && history.length > 1) { depth -= 2; history.back(); } else location.hash = '#/';
    }
  });
  document.addEventListener('DOMContentLoaded', show); setTimeout(show, 500);
})();
