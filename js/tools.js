/* ═════════════ القبلة — الزكاة — الأذان (وضع المنبّه وشاشة الأذان) ═════════════ */
const KAABA = { lat: 21.422487, lng: 39.826206 };
const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
function qiblaBearing(lat, lng) {
  const f1 = rad(lat), f2 = rad(KAABA.lat), dl = rad(KAABA.lng - lng);
  const y = Math.sin(dl), x = Math.cos(f1) * Math.tan(f2) - Math.sin(f1) * Math.cos(dl);
  return (deg(Math.atan2(y, x)) + 360) % 360;
}
function kmToKaaba(lat, lng) {
  const dF = rad(KAABA.lat - lat), dL = rad(KAABA.lng - lng);
  const a = Math.sin(dF / 2) ** 2 + Math.cos(rad(lat)) * Math.cos(rad(KAABA.lat)) * Math.sin(dL / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
const DIRS = ['الشمال', 'الشمال الشرقي', 'الشرق', 'الجنوب الشرقي', 'الجنوب', 'الجنوب الغربي', 'الغرب', 'الشمال الغربي'];
const dirName = b => DIRS[Math.round(b / 45) % 8];

/* ── القبلة ── */
let qiblaStop = null;
routes['/qibla'] = async () => {
  if (qiblaStop) qiblaStop();
  const s = S.settings;
  let pos = s.latitude ? { lat: +s.latitude, lng: +s.longitude, src: 'موقع المسجد' } : null;
  const ticks = Array.from({ length: 72 }, (_, i) => `<i style="transform:rotate(${i * 5}deg)" class="${i % 18 === 0 ? 'big' : i % 2 ? '' : 'mid'}"></i>`).join('');
  view().innerHTML = `
  <div class="card qibla-card"><div class="card-h"><h2>🧭 اتجاه القبلة</h2></div>
    <div id="qInfo" class="hint" style="text-align:center"></div>
    <div class="compass-wrap">
      <div class="q-top">▼</div>
      <div class="compass" id="qDial">${ticks}
        <b class="cn n">ش</b><b class="cn e">ق</b><b class="cn s">ج</b><b class="cn w">غ</b>
        <div class="q-needle" id="qNeedle"><span class="kaaba">🕋</span></div>
      </div>
    </div>
    <div id="qState" class="q-state">اضغط «تشغيل البوصلة» ثم ضع الهاتف مسطّحاً</div>
    <div class="row" style="justify-content:center;margin-top:10px">
      <button class="btn primary" id="qStart">🧭 تشغيل البوصلة</button>
      <button class="btn" id="qGps">📍 تحديد موقعي الآن</button>
    </div>
    <div class="hint" style="background:#fff8e1;padding:10px 12px;border-radius:10px;margin-top:14px">
      <b>لدقة أفضل:</b><ul style="margin:6px 0 0;padding-inline-start:20px">
      <li>ضع الهاتف <b>مسطّحاً</b> على كفّك، والجزء العلوي منه أمامك.</li>
      <li>ابتعد عن الحديد والمكبّرات والسيارات والأجهزة الكهربائية.</li>
      <li>إن اضطرب السهم: حرّك الهاتف في الهواء على شكل الرقم <b>8</b> عدة مرات لمعايرة البوصلة.</li>
      <li>عندما يصير السهم فوق العلامة العلوية ▼ ويخضرّ لون البوصلة، فأنت متجه إلى القبلة.</li></ul>
      <p style="margin:6px 0 0">بدون بوصلة في الهاتف: القبلة من موقعك بزاوية <b id="qDeg2"></b> من الشمال باتجاه عقارب الساعة. داخل المسجد اتبع اتجاه المحراب.</p></div>
  </div>`;
  const info = () => {
    if (!pos) { $('#qInfo').innerHTML = 'لم يُحدَّد الموقع بعد — اضغط «📍 تحديد موقعي الآن»'; return; }
    const b = qiblaBearing(pos.lat, pos.lng), km = kmToKaaba(pos.lat, pos.lng);
    $('#qInfo').innerHTML = `القبلة: <b>${b.toFixed(1)}°</b> (نحو ${dirName(b)}) — المسافة إلى الكعبة المشرفة: <b>${Math.round(km).toLocaleString('fr-FR')} كم</b><br><small>حسب: ${pos.src}</small>`;
    $('#qDeg2').textContent = b.toFixed(1) + '°';
    draw(lastHead);
  };
  let lastHead = null, aligned = false;
  const draw = head => {
    if (!pos || !document.getElementById('qDial')) return;
    const b = qiblaBearing(pos.lat, pos.lng);
    const h = head == null ? 0 : head;
    $('#qDial').style.transform = `rotate(${-h}deg)`;
    $('#qNeedle').style.transform = `rotate(${b}deg)`;
    if (head == null) return;
    let diff = ((b - h + 540) % 360) - 180;
    const ok = Math.abs(diff) <= 3;
    $('#qDial').classList.toggle('ok', ok);
    $('#qState').innerHTML = ok ? '✅ أنت متّجه إلى القبلة' : `أدِر الهاتف ${diff > 0 ? 'إلى اليمين ↻' : 'إلى اليسار ↺'} بمقدار <b>${Math.abs(Math.round(diff))}°</b>`;
    if (ok && !aligned && navigator.vibrate) navigator.vibrate(120);
    aligned = ok;
  };
  const getGps = () => new Promise(ok => {
    if (!navigator.geolocation) return ok(false);
    navigator.geolocation.getCurrentPosition(p => { pos = { lat: p.coords.latitude, lng: p.coords.longitude, src: 'موقعك الحالي (GPS)' }; info(); ok(true); },
      () => ok(false), { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  });
  $('#qGps').onclick = async () => { toast('جارٍ تحديد موقعك…'); if (!(await getGps())) toast('تعذّر تحديد الموقع: فعّل GPS واسمح للتطبيق بالموقع', 'err'); };
  let smooth = null;
  const onOri = e => {
    let h = null;
    if (typeof e.webkitCompassHeading === 'number') h = e.webkitCompassHeading;
    else if (e.absolute && e.alpha != null) h = 360 - e.alpha;
    if (h == null) return;
    const so = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
    h = (h + so + 360) % 360;
    if (smooth == null) smooth = h; else { let d = ((h - smooth + 540) % 360) - 180; smooth = (smooth + d * 0.25 + 360) % 360; }
    lastHead = smooth; draw(smooth);
  };
  const evName = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation';
  qiblaStop = () => { window.removeEventListener(evName, onOri, true); qiblaStop = null; };
  $('#qStart').onclick = async () => {
    const iOS = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (iOS && typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      try { if (await DeviceOrientationEvent.requestPermission() !== 'granted') { toast('لم يُسمح باستعمال البوصلة: اسمح بـ«الحركة والاتجاه»', 'err'); return; } }
      catch (e) { toast('لم يُسمح باستعمال البوصلة', 'err'); return; }
    }
    window.addEventListener(evName, onOri, true);
    $('#qState').textContent = 'جارٍ قراءة البوصلة… حرّك الهاتف قليلاً';
    setTimeout(() => { if (lastHead == null && document.getElementById('qState')) $('#qState').innerHTML = '⚠️ هاتفك لا يحتوي على بوصلة أو لا يسمح بها المتصفح. استعمل الزاوية المكتوبة أسفله، أو اتبع اتجاه المحراب.'; }, 4000);
  };
  window.addEventListener('hashchange', () => { if (qiblaStop && !location.hash.startsWith('#/qibla')) qiblaStop(); }, { once: true });
  info();
  if (!pos || localStorage.getItem('geoAsked')) getGps();
};

/* ── الزكاة ── */
const ZK = { get: k => localStorage.getItem('zk_' + k) || '', set: (k, v) => localStorage.setItem('zk_' + k, v) };
const num = v => { const x = parseFloat(String(v || '').replace(/[\s,]/g, '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))); return isFinite(x) && x > 0 ? x : 0; };
const DA = v => Math.round(v).toLocaleString('fr-FR') + ' دج';
const ZH = { get: () => { try { return JSON.parse(localStorage.getItem('zk_history') || '[]'); } catch (e) { return []; } }, set: v => localStorage.setItem('zk_history', JSON.stringify(v)) };
function drawHist() {
  const box = document.getElementById('zHist'); if (!box) return;
  const L = ZH.get();
  if (!L.length) { box.innerHTML = '<div class="empty">لم تحفظ أي حول بعد. بعد الحساب اضغط «حفظ نتيجة هذا الحول».</div>'; return; }
  const sum = L.reduce((a, x) => a + x.zakat, 0), unpaid = L.filter(x => !x.paid).reduce((a, x) => a + x.zakat, 0);
  box.innerHTML = `<table class="zk-tbl"><tr><th>الحول</th><th>المال الزكوي</th><th>الزكاة</th><th>أُخرجت</th><th></th></tr>
    ${L.map(x => `<tr><td><b>${esc(x.year)} هـ</b><div class="hint">${esc(x.date)}</div></td><td>${DA(x.wealth)}</td><td><b>${DA(x.zakat)}</b></td>
      <td><label class="check"><input type="checkbox" data-zpaid="${x.id}" ${x.paid ? 'checked' : ''}> ${x.paid ? '✅' : 'لا'}</label></td>
      <td><button type="button" class="btn sm" data-zdet="${x.id}">التفاصيل</button> <button type="button" class="btn sm ghost" data-zdel="${x.id}">حذف</button></td></tr>
      <tr class="zk-det" id="zdet${x.id}" hidden><td colspan="5">${x.parts.map(p => `${esc(p[0])}: ${DA(p[1])} ← زكاته <b>${DA(p[2])}</b>`).join('<br>')}${x.debt ? `<br>خصم الديون: − ${DA(x.debt)}` : ''}</td></tr>`).join('')}
    <tr class="sum"><td>المجموع لكل الأحوال</td><td></td><td><b>${DA(sum)}</b></td><td colspan="2">${unpaid ? `لم يُخرج بعد: <b>${DA(unpaid)}</b>` : 'أُخرجت كلها ✅'}</td></tr></table>`;
  box.querySelectorAll('[data-zpaid]').forEach(c => c.onchange = () => { const l = ZH.get(), x = l.find(y => y.id == c.dataset.zpaid); if (x) x.paid = c.checked ? 1 : 0; ZH.set(l); drawHist(); });
  box.querySelectorAll('[data-zdet]').forEach(b => b.onclick = () => { const r = document.getElementById('zdet' + b.dataset.zdet); r.hidden = !r.hidden; });
  box.querySelectorAll('[data-zdel]').forEach(b => b.onclick = () => { if (confirm('حذف هذا الحول من السجل؟')) { ZH.set(ZH.get().filter(y => y.id != b.dataset.zdel)); drawHist(); } });
}
routes['/zakat'] = async () => {
  const s = S.settings;
  const goldP = ZK.get('gold') || s.zakat_gold_price || '', silverP = ZK.get('silver') || s.zakat_silver_price || '';
  const field = (id, label, hint = '', ph = '0') => `<div class="field"><label>${label}</label><input id="${id}" inputmode="decimal" placeholder="${ph}" dir="ltr">${hint ? `<small class="hint">${hint}</small>` : ''}</div>`;
  view().innerHTML = `
  <div class="card"><div class="card-h"><h2>💰 حاسبة زكاة المال</h2></div>
    <p class="hint">قال تعالى: ﴿وَأَقِيمُوا الصَّلَاةَ وَآتُوا الزَّكَاةَ﴾. تجب الزكاة إذا بلغ المال <b>النصاب</b> ومرّ عليه <b>حول قمري كامل</b>، ومقدارها <b>2.5%</b> (رُبع العُشر).
    الأرقام لا تُرسل لأحد: الحساب كلّه داخل هاتفك.</p>
    ${s.zakat_nisab ? `<div class="reply">📢 النصاب المعلن ${s.zakat_nisab_year ? 'لسنة ' + esc(s.zakat_nisab_year) : ''} من المسجد: <b>${DA(num(s.zakat_nisab))}</b></div>` : ''}
    <h3>1) أسعار اليوم</h3>
    <div class="row">${field('zGold', 'سعر غرام الذهب الخالص (عيار 24) بالدينار', s.zakat_gold_price ? 'السعر الذي أدخله المسجد: ' + DA(num(s.zakat_gold_price)) : 'اسأل عنه عند الصائغ')}
      ${field('zSilver', 'سعر غرام الفضة الخالصة بالدينار', s.zakat_silver_price ? 'سعر المسجد: ' + DA(num(s.zakat_silver_price)) : '')}</div>
    <div class="field"><label>اعتماد النصاب على</label><select id="zBase">
      <option value="gold">الذهب — 85 غراماً (قول جمهور المعاصرين)</option>
      <option value="silver">الفضة — 595 غراماً (أحوط وأنفع للفقير)</option>
      ${s.zakat_nisab ? '<option value="official" selected>النصاب الذي أعلنه المسجد</option>' : ''}</select></div>
    <h3>2) أموالك</h3>
    <div class="row">${field('zCash', 'النقود في البيت')}${field('zBank', 'الرصيد في البنك / الحساب البريدي CCP')}</div>
    <div class="row">${field('zG24', 'ذهب عيار 24 (غرام)')}${field('zG21', 'ذهب عيار 21 (غرام)')}${field('zG18', 'ذهب عيار 18 (غرام)')}</div>
    <p class="hint">في ذهب الزينة الذي تلبسه المرأة خلاف بين العلماء: من لا يوجب فيه الزكاة لا يكتبه هنا. اسأل إمام المسجد.</p>
    <div class="row">${field('zSil', 'فضة (غرام)')}${field('zTrade', 'سلع التجارة (بسعر البيع اليوم)')}${field('zLent', 'ديون لك يُرجى سدادها')}</div>
    <div class="row">${field('zDebt', 'ديون عليك حالّة (تُخصم)', 'الأقساط والديون التي يجب سدادها الآن')}</div>
    <label class="check big"><input type="checkbox" id="zHawl" checked> مرّ على بلوغ مالي النصاب سنة هجرية كاملة</label>
    <div id="zRes" class="zakat-res"></div>
  </div>
  <div class="card"><h2>📒 سجلّ زكاتي (لكل حول)</h2>
    <p class="hint">يُحفظ في هاتفك فقط. احفظ نتيجة كل سنة هجرية، وأشّر «أُخرجت» بعد دفعها، لتعرف ما بقي عليك.</p>
    <div id="zHist"></div></div>
  <div class="card"><h2>🌾 زكاة الفطر</h2>
    <p class="hint">تجب على كل مسلم عنه وعمّن ينفق عليهم، وتُخرج قبل صلاة العيد.</p>
    <div class="row">${field('zfN', 'عدد الأشخاص', '', '1')}${field('zfV', 'المبلغ عن كل شخص (دج)', s.zakat_fitr ? 'المبلغ الذي أعلنه المسجد' : 'تعلنه وزارة الشؤون الدينية كل سنة')}</div>
    <div id="zfRes" class="zakat-res"></div>
  </div>
  <p class="hint" style="text-align:center">⚠️ هذه الحاسبة للتقريب والتيسير. للمسائل الخاصة (الشركات، العقار، الأنعام، الزروع) استشر إمام المسجد.</p>`;
  $('#zGold').value = goldP; $('#zSilver').value = silverP;
  if (s.zakat_fitr) $('#zfV').value = s.zakat_fitr;
  $('#zfN').value = '1';
  const calc = () => {
    const g = num($('#zGold').value), sv = num($('#zSilver').value), base = $('#zBase').value;
    if ($('#zGold').value !== (s.zakat_gold_price || '')) ZK.set('gold', $('#zGold').value);
    if ($('#zSilver').value !== (s.zakat_silver_price || '')) ZK.set('silver', $('#zSilver').value);
    const pureGold = num($('#zG24').value) + num($('#zG21').value) * 21 / 24 + num($('#zG18').value) * 18 / 24;
    const parts = [
      ['النقود والأرصدة', num($('#zCash').value) + num($('#zBank').value)],
      ['الذهب (' + pureGold.toFixed(1) + ' غ خالص)', pureGold * g],
      ['الفضة', num($('#zSil').value) * sv],
      ['سلع التجارة', num($('#zTrade').value)],
      ['ديون لك', num($('#zLent').value)],
    ];
    const total = parts.reduce((a, p) => a + p[1], 0) - num($('#zDebt').value);
    let nisab = 0, nb = '';
    if (base === 'official') { nisab = num(s.zakat_nisab); nb = 'النصاب المعلن من المسجد'; }
    else if (base === 'silver') { nisab = 595 * sv; nb = '595 غ فضة'; }
    else { nisab = 85 * g; nb = '85 غ ذهب خالص'; }
    const r = $('#zRes');
    if (!nisab) { r.className = 'zakat-res warn'; r.innerHTML = `أدخل ${base === 'silver' ? 'سعر غرام الفضة' : 'سعر غرام الذهب'} لمعرفة النصاب.`; return; }
    const reach = total >= nisab, hawl = $('#zHawl').checked;
    r.className = 'zakat-res ' + (reach && hawl ? 'due' : 'none');
    const debt = num($('#zDebt').value), due = reach && hawl;
    const rows = parts.filter(p => p[1] > 0);
    const table = `<table class="zk-tbl"><tr><th>القسم</th><th>المبلغ</th><th>زكاته (2.5%)</th></tr>
      ${rows.map(p => `<tr><td>${esc(p[0])}</td><td>${DA(p[1])}</td><td><b>${due ? DA(p[1] * 0.025) : '—'}</b></td></tr>`).join('')}
      ${debt ? `<tr class="minus"><td>خصم الديون الحالّة عليك</td><td>− ${DA(debt)}</td><td>${due ? '− ' + DA(debt * 0.025) : '—'}</td></tr>` : ''}
      <tr class="sum"><td>المجموع لهذا الحول</td><td>${DA(Math.max(0, total))}</td><td><b>${due ? DA(total * 0.025) : '—'}</b></td></tr></table>`;
    r.innerHTML = `<div class="zr-row"><span>النصاب (${nb})</span><b>${DA(nisab)}</b></div>
      ${rows.length ? table : ''}
      ${reach ? (hawl ? `<div class="zr-big">الزكاة الواجبة لهذا الحول: <b>${DA(total * 0.025)}</b></div>
        ${pureGold && g ? `<small class="hint">أو إن أخرجت زكاة الذهب ذهباً: ${(pureGold * 0.025).toFixed(2)} غ خالص</small>` : ''}
        <div class="row" style="margin-top:10px"><button type="button" class="btn primary" id="zSave">💾 حفظ نتيجة هذا الحول في سجلّي</button></div>`
        : `<div class="zr-big">بلغ مالك النصاب ✅ — لكن لم يمرّ عليه الحول بعد. سجّل تاريخ اليوم الهجري: ${esc(hijri(s).text)}، وتُخرج الزكاة إذا مرّت سنة هجرية والمال ما زال فوق النصاب.</div>`)
        : `<div class="zr-big">لم يبلغ مالك النصاب، فلا زكاة عليك فيه 🤍 — ينقصك ${DA(nisab - Math.max(0, total))}</div>`}`;
    const zsBtn = document.getElementById('zSave');
    if (zsBtn) zsBtn.onclick = () => {
      const h = hijri(s), list = ZH.get();
      const yr = String(h.year || new Date().getFullYear());
      const rec = { id: Date.now(), year: yr, hijri: h.text, date: new Date().toISOString().slice(0, 10), wealth: Math.round(total), zakat: Math.round(total * 0.025),
        parts: rows.map(p => [p[0], Math.round(p[1]), Math.round(p[1] * 0.025)]), debt: Math.round(debt), paid: 0 };
      const i = list.findIndex(x => x.year === yr);
      if (i >= 0 && !confirm(`يوجد حساب محفوظ لحول ${yr} هـ. استبداله بالحساب الجديد؟`)) return;
      if (i >= 0) list[i] = { ...rec, paid: list[i].paid }; else list.unshift(rec);
      ZH.set(list); drawHist(); toast('✅ حُفظت نتيجة حول ' + yr + ' هـ');
    };
  };
  const calcF = () => { const n = num($('#zfN').value), v = num($('#zfV').value); $('#zfRes').className = 'zakat-res' + (n && v ? ' due' : ''); $('#zfRes').innerHTML = n && v ? `<div class="zr-big">زكاة الفطر: <b>${DA(n * v)}</b> <small>(${n} × ${DA(v)})</small></div>` : 'أدخل عدد الأشخاص والمبلغ'; };
  view().querySelectorAll('input,select').forEach(el => { const f = () => { calc(); calcF(); }; if (el.tagName === 'SELECT' || el.type === 'checkbox') el.onchange = f; else el.oninput = f; });
  calc(); calcF(); drawHist();
};

/* ── شاشة الأذان: تظهر عند دخول الوقت (وعند الضغط على إشعار الأذان) مع زر الإيقاف ودعاء ما بعد الأذان ── */
const DUA_ADHAN = 'اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ';
function adhanOverlay(k) {
  const p = PRAYERS.find(x => x.k === k) || { ar: '' };
  let o = document.getElementById('adhanOv');
  if (!o) { o = document.createElement('div'); o.id = 'adhanOv'; document.body.appendChild(o); }
  o.innerHTML = `<div class="ao-box"><div class="ao-ic">🕌</div><h2>حان الآن موعد أذان ${esc(p.ar)}</h2>
    <div class="ao-m">${esc(S.settings.mosque_name || '')}</div>
    <div class="row" style="justify-content:center"><button class="btn gold" id="aoPlay">▶ تشغيل الأذان</button><button class="btn" id="aoStop">■ إيقاف</button></div>
    <div class="ao-dua"><small>الدعاء بعد الأذان:</small><p>${DUA_ADHAN}</p><small>رواه البخاري — «حلّت له شفاعتي يوم القيامة»</small></div>
    <button class="btn ghost" id="aoClose">إغلاق</button></div>`;
  o.hidden = false;
  const sync = () => { const b = document.getElementById('aoPlay'); if (b) b.hidden = !adhanAudio.paused; };
  $('#aoPlay').onclick = () => { _playAdhan(k); setTimeout(sync, 400); };
  $('#aoStop').onclick = () => { adhanAudio.pause(); adhanAudio.currentTime = 0; sync(); };
  $('#aoClose').onclick = () => { adhanAudio.pause(); o.hidden = true; };
  adhanAudio.onended = adhanAudio.onpause = adhanAudio.onplay = sync; setTimeout(sync, 600);
}
const _playAdhan = playAdhan;
playAdhan = function (k, quiet) {
  const ok = _playAdhan(k, quiet);
  if (ok) adhanAudio.addEventListener('error', () => { if (typeof chime === 'function') chime(3); }, { once: true });   // إن تعذّر الملف: نغمة بدل الصمت
  if (quiet && ok) adhanOverlay(k);   // quiet = تشغيل تلقائي عند دخول الوقت
  return ok;
};
routes['/adhan'] = async () => {
  const k = new URLSearchParams(location.hash.split('?')[1] || '').get('k') || 'dhuhr';
  location.hash = '#/prayer';
  setTimeout(() => { adhanOverlay(k); _playAdhan(k, true); }, 300);
};

/* ── وضع المنبّه: يُبقي الشاشة مضاءة والتطبيق أمامك (على الشاحن) ليُرفع الأذان في وقته مؤكداً ── */
let wakeLock = null;
async function keepAwake() { try { if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen'); } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && document.getElementById('amClock')) keepAwake(); });
routes['/adhan-mode'] = async () => {
  const s = S.settings;
  view().innerHTML = `<div class="adhan-mode"><div class="am-name">${esc(s.mosque_name || '')}</div>
    <div class="am-clock" id="amClock" dir="ltr"></div><div class="am-date">${hijri(s).text}</div>
    <div class="am-next" id="amNext"></div>
    <div id="amStart" class="am-start"><p>اترك الهاتف على الشاحن والتطبيق مفتوحاً: يُرفع الأذان بالصوت في كل وقت، وتبقى الشاشة مضاءة بإضاءة خفيفة.</p>
      <button class="btn gold big" id="amGo">🔔 بدء وضع المنبّه</button></div>
    <a class="btn ghost" href="#/prayer" id="amExit">خروج</a></div>`;
  $('#amGo').onclick = async () => {
    adhanAudio.src = adhanSrc('fajr') || adhanSrc('dhuhr'); adhanAudio.muted = true;   // فتح الصوت مسبقاً بلمسة المستخدم
    try { await adhanAudio.play(); adhanAudio.pause(); } catch (e) {}
    adhanAudio.muted = false; adhanAudio.currentTime = 0;
    AL.set('adhan', '1'); await keepAwake();
    try { await document.documentElement.requestFullscreen(); } catch (e) {}
    $('#amStart').hidden = true; toast('✅ وضع المنبّه يعمل');
  };
  $('#amExit').onclick = () => { try { wakeLock && wakeLock.release(); document.fullscreenElement && document.exitFullscreen(); } catch (e) {} };
  const tick = () => {
    const el = document.getElementById('amClock'); if (!el) { clearInterval(t); try { wakeLock && wakeLock.release(); } catch (e) {} return; }
    const n = mosqueNow(s), sec = n.mins * 60 + n.secs;
    el.textContent = `${pad(Math.floor(n.mins / 60))}:${pad(n.mins % 60)}`;
    let nx = todaySchedule(s).find(p => p.k !== 'sunrise' && p.adhan * 60 > sec), rem;
    if (nx) rem = nx.adhan * 60 - sec; else { nx = todaySchedule(s, 1)[0]; rem = 86400 - sec + nx.adhan * 60; }
    $('#amNext').innerHTML = `أذان <b>${nx.name}</b> ${fmtMin(nx.adhan)} — بعد <b dir="ltr">${pad(Math.floor(rem / 3600))}:${pad(Math.floor(rem % 3600 / 60))}</b>`;
  };
  const t = setInterval(tick, 1000); tick();
};

/* ── أذان افتراضي مضمون: إن لم يختر المستخدم أذاناً ولم يرفع المسجد أذانه، يُنزَّل أذان من المكتبة مرة واحدة ويُحفظ في الهاتف ── */
async function ensureDefaultAdhan() {
  try {
    if (!('indexedDB' in window) || !navigator.onLine) return;
    if (S.settings && S.settings.adhan_audio) return;
    if (await AdhanStore.get('main')) return;
    const a = ADHAN_LIB[0]; if (!a) return;
    await fetchToStore('main', a.url); AL.set('lib_main', a.id); await loadUserAdhan();
  } catch (e) { /* يُعاد المحاولة في التشغيل القادم */ }
}
setTimeout(ensureDefaultAdhan, 6000);
window.addEventListener('online', () => setTimeout(ensureDefaultAdhan, 3000));
