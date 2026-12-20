/* ═════ اسأل الإمام — الدورات والحجز — مشاريع التبرع — طلب الاستفادة — الجمعة — السبحة — المساجد القريبة ═════ */
const newKey = () => { const a = new Uint8Array(16); crypto.getRandomValues(a); return btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const LS = { get: (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch (e) { return d; } }, set: (k, v) => localStorage.setItem(k, JSON.stringify(v)) };
const needSrv = what => `<div class="card empty">🕌 ${what} تحتاج الاتصال بخادم مسجدك.<br><a class="btn primary" href="#/mosques" style="margin-top:10px">اختر مسجدك</a></div>`;
const srvApi = (path, opts) => api(server() + path, opts);
const myC = () => LS.get('myContact', { name: '', phone: '' });
const DAy = v => (+v || 0).toLocaleString('fr-FR') + ' دج';

/* ───────── اسأل الإمام ───────── */
routes['/ask'] = async () => {
  if (!server()) { view().innerHTML = needSrv('خدمة «اسأل الإمام»'); return; }
  const c = myC();
  view().innerHTML = `
  <div class="card"><h2>❓ اسأل إمام المسجد</h2>
    <p class="hint">اكتب سؤالك في أمور دينك، ويصلك جواب الإمام هنا في التطبيق. لا يرى سؤالك أحد غير الإمام، إلا إذا رأى نشره للفائدة دون ذكر اسمك.</p>
    <form id="qf">${FT('question', 'سؤالك', '', 'required minlength="8" style="min-height:110px"')}
      <div class="row">${F('name', 'اسمك (اختياري)', c.name)}${F('phone', 'هاتفك (اختياري، للتواصل إن لزم)', c.phone, 'tel')}</div>
      <label class="check"><input type="checkbox" name="anonymous" checked> لا تذكر اسمي إن نُشر السؤال</label>
      <button class="btn primary" style="margin-top:10px">📨 إرسال السؤال</button></form></div>
  <div class="card"><h2>📬 أسئلتي</h2><div id="myQ" class="empty">…</div></div>
  <div class="card"><div class="card-h"><h2>📚 أسئلة وأجوبة منشورة</h2><input id="qs" placeholder="🔎 بحث" style="max-width:200px"></div><div id="pubQ" class="empty">…</div></div>`;
  $('#qf').onsubmit = async e => {
    e.preventDefault(); const d = formObj(e.target), key = newKey();
    try {
      await srvApi('/api/public/questions', { method: 'POST', body: { ...d, key } });
      LS.set(MK('myQ'), [key, ...LS.get(MK('myQ'), [])].slice(0, 50));
      if (d.name || d.phone) LS.set('myContact', { name: d.name || c.name, phone: d.phone || c.phone });
      toast('✅ وصل سؤالك إلى الإمام، سيصلك الجواب هنا'); router();
    } catch (er) { toast(er.message, 'err'); }
  };
  const keys = LS.get(MK('myQ'), []);
  const mine = keys.length ? await srvApi('/api/public/questions/mine', { method: 'POST', body: { keys } }).catch(() => null) : [];
  const box = $('#myQ'); box.className = '';
  box.innerHTML = mine === null ? '<div class="empty">تعذّر الاتصال الآن</div>' : mine.length ? mine.map(q => `<div class="qa ${q.answer ? 'done' : ''}">
      <div class="qa-q">❓ ${esc(q.question)}</div>${q.answer ? `<div class="qa-a"><b>جواب الإمام:</b> ${esc(q.answer).replace(/\n/g, '<br>')}</div>` : '<div class="hint">⏳ بانتظار جواب الإمام</div>'}
      <small class="hint">${esc((q.created_at || '').slice(0, 10))}</small></div>`).join('') : '<div class="empty">لم ترسل أي سؤال بعد</div>';
  if (mine) LS.set(MK('seenQ'), mine.filter(q => q.answer).map(q => q.key));
  const pub = await srvApi('/api/public/questions').catch(() => []);
  const draw = f => { const b = $('#pubQ'); if (!b) return; b.className = ''; const L = pub.filter(q => !f || (q.question + q.answer).includes(f));
    b.innerHTML = L.length ? L.map(q => `<details class="qa"><summary class="qa-q">❓ ${esc(q.question)}</summary><div class="qa-a">${esc(q.answer).replace(/\n/g, '<br>')}</div></details>`).join('') : '<div class="empty">لا توجد أسئلة منشورة بعد</div>'; };
  draw(''); $('#qs').oninput = e => draw(e.target.value.trim());
};
async function checkAnswers() {
  const keys = LS.get(MK('myQ'), []); if (!server() || !keys.length) return;
  try {
    const mine = await srvApi('/api/public/questions/mine', { method: 'POST', body: { keys } });
    const seen = new Set(LS.get(MK('seenQ'), [])), fresh = mine.filter(q => q.answer && !seen.has(q.key));
    if (fresh.length) {
      toast('📬 أجاب الإمام عن سؤالك — افتح «اسأل الإمام»');
      localNotify(S.settings.mosque_name || 'مسجد', '📬 أجاب الإمام عن سؤالك', 'q-answer', './#/ask', true);
      LS.set(MK('seenQ'), mine.filter(q => q.answer).map(q => q.key));
    }
  } catch (e) {}
}

/* ───────── الدروس والدورات والحجز ───────── */
const AUDP = { all: 'للجميع', men: 'للرجال', women: 'للنساء', children: 'للأطفال', youth: 'للشباب' };
routes['/courses'] = async () => {
  if (!server()) { view().innerHTML = needSrv('حجز الدروس والدورات'); return; }
  view().innerHTML = '<div class="card empty">جارٍ التحميل…</div>';
  const [list, mine] = await Promise.all([srvApi('/api/public/courses').catch(() => null), refreshBookings()]);
  if (!list) { view().innerHTML = '<div class="card empty">تعذّر الاتصال بخادم المسجد الآن</div>'; return; }
  const myIds = new Set((mine || []).filter(b => b.status === 'booked').map(b => b.course_id)), c = myC();
  view().innerHTML = `
  <div class="card"><h2>📚 الدروس والدورات</h2><p class="hint">احجز مكانك في دورات المسجد، ويذكّرك التطبيق قبل الموعد.</p></div>
  ${list.length ? list.map(x => { const cap = +x.capacity || 0, left = cap ? Math.max(0, cap - x.booked) : null, pc = cap ? Math.min(100, Math.round(x.booked * 100 / cap)) : 0;
    return `<div class="card course"><div class="card-h"><h3>${esc(x.title)}</h3><span class="badge">${AUDP[x.audience] || ''}</span></div>
      ${x.teacher ? `<div>👤 ${esc(x.teacher)}</div>` : ''}${x.description ? `<p>${esc(x.description)}</p>` : ''}
      <div class="hint">📅 ${esc(x.start_date || '')} ${x.start_time ? '— 🕐 ' + esc(x.start_time) : ''} ${x.schedule ? '— ' + esc(x.schedule) : ''} ${x.place ? '— 📍 ' + esc(x.place) : ''}</div>
      ${cap ? `<div class="pbar" style="margin:8px 0 4px"><i style="width:${pc}%"></i></div><small>${left ? `بقي <b>${left}</b> مكاناً من ${cap}` : '<b>اكتملت الأماكن</b>'}</small>` : ''}
      <div style="margin-top:10px">${myIds.has(x.id) ? '<span class="badge accepted">✅ أنت مسجَّل في هذه الدورة</span>'
        : left === 0 ? '' : `<form class="bk row" data-c="${x.id}" style="align-items:end">${F('full_name', 'الاسم', c.name, 'text', 'required')}${F('phone', 'الهاتف', c.phone, 'tel', 'required')}<button class="btn primary">احجز مكاني</button></form>`}</div></div>`; }).join('')
    : '<div class="card empty">لا توجد دورات مفتوحة للحجز الآن</div>'}
  ${(mine || []).length ? `<div class="card"><h2>🎫 حجوزاتي</h2>${mine.map(b => `<div class="mrow" style="display:flex;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid var(--line)">
      <div><b>${esc(b.title)}</b><div class="hint">${esc(b.start_date || '')} ${esc(b.start_time || '')} ${b.place ? '— ' + esc(b.place) : ''}</div></div>
      ${b.status === 'booked' ? `<button class="btn sm ghost" data-cancel="${esc(b.key)}">إلغاء الحجز</button>` : `<span class="hint">${b.status === 'attended' ? 'حضرت ✅' : 'ملغى'}</span>`}</div>`).join('')}</div>` : ''}`;
  view().querySelectorAll('form.bk').forEach(f => f.onsubmit = async e => {
    e.preventDefault(); const d = formObj(f), key = newKey();
    try {
      const r = await srvApi(`/api/public/courses/${f.dataset.c}/book`, { method: 'POST', body: { ...d, key } });
      LS.set(MK('myBk'), [...new Set([r.key, ...LS.get(MK('myBk'), [])])].slice(0, 50));
      LS.set('myContact', { name: d.full_name, phone: d.phone });
      toast(r.already ? 'أنت محجوز في هذه الدورة من قبل' : '✅ تم حجز مكانك، سيذكّرك التطبيق قبل الموعد'); router();
    } catch (er) { toast(er.message, 'err'); }
  });
  view().querySelectorAll('[data-cancel]').forEach(b => b.onclick = async () => {
    if (!confirm('إلغاء الحجز وترك المكان لغيرك؟')) return;
    await srvApi('/api/public/bookings/cancel', { method: 'POST', body: { keys: [b.dataset.cancel] } }); router();
  });
};
async function refreshBookings() {
  const keys = LS.get(MK('myBk'), []); if (!server() || !keys.length) return LS.get(MK('myBkCache'), []);
  try { const r = await srvApi('/api/public/bookings/mine', { method: 'POST', body: { keys } }); LS.set(MK('myBkCache'), r); return r; }
  catch (e) { return LS.get(MK('myBkCache'), []); }
}
function courseTick() {
  const s = S.settings; if (!s) return;
  const n = mosqueNow(s), today = `${n.y}-${pad(n.m)}-${pad(n.d)}`;
  const tm = new Date(Date.UTC(n.y, n.m - 1, n.d + 1)), tomorrow = `${tm.getUTCFullYear()}-${pad(tm.getUTCMonth() + 1)}-${pad(tm.getUTCDate())}`;
  for (const b of LS.get(MK('myBkCache'), [])) {
    if (b.status !== 'booked' || !b.start_date) continue;
    const t = b.start_time ? parseHM(b.start_time) : null, where = b.place ? ' — ' + b.place : '';
    if (b.start_date === tomorrow && n.mins >= 20 * 60) onceDay(`bk-eve-${b.key}`, () => localNotify(s.mosque_name || 'مسجد', `📚 غداً: ${b.title}${b.start_time ? ' على الساعة ' + b.start_time : ''}${where}`, 'bk-' + b.key, './#/courses'));
    if (b.start_date === today && t != null && n.mins >= t - 60 && n.mins < t) onceDay(`bk-1h-${b.key}`, () => { toast(`📚 بعد قليل: ${b.title}`); localNotify(s.mosque_name || 'مسجد', `📚 بعد ساعة: ${b.title}${where}`, 'bk-' + b.key, './#/courses', true); });
  }
}

/* ───────── مشاريع التبرع + أرقام التوزيع ───────── */
routes['/projects'] = async () => {
  if (!server()) { view().innerHTML = needSrv('مشاريع المسجد'); return; }
  const [list, stats] = await Promise.all([srvApi('/api/public/projects').catch(() => []), srvApi('/api/public/aid-stats').catch(() => [])]);
  LS.set(MK('projCache'), list);
  view().innerHTML = `<div class="card"><h2>🏗 مشاريع المسجد</h2><p class="hint">قال ﷺ: «من بنى مسجداً لله بنى الله له في الجنة مثله». ساهم ولو بالقليل، وتابع تقدّم كل مشروع.</p></div>
  ${list.length ? list.map(p => { const g = +p.goal || 0, x = +p.raised || 0, pc = g ? Math.min(100, Math.round(x * 100 / g)) : 0;
    return `<div class="card"><h3>${esc(p.title)}</h3>${p.description ? `<p>${esc(p.description)}</p>` : ''}
      ${g ? `<div class="pbar big"><i style="width:${pc}%"></i></div><div class="row" style="justify-content:space-between"><span>جُمع <b>${DAy(x)}</b></span><b>${pc}%</b><span>المطلوب ${DAy(g)}</span></div>
      ${pc < 100 ? `<div class="hint">بقي ${DAy(g - x)}</div>` : '<div class="badge accepted">🎉 اكتمل المبلغ، جزاكم الله خيراً</div>'}` : ''}
      <a class="btn gold" href="#/volunteer?t=donate" style="margin-top:10px">🤲 ساهم في المشروع</a></div>`; }).join('') : '<div class="card empty">لا توجد مشاريع معلنة الآن</div>'}
  ${stats.filter(s => +s.delivered).length ? `<div class="card"><h2>🤍 ثمرة تبرعاتكم</h2>${stats.filter(s => +s.delivered).map(s => `<div class="zr-row"><span>${esc(s.title)}</span><b>${s.delivered} عائلة — ${s.persons} فرداً</b></div>`).join('')}</div>` : ''}
  <a class="card install-card" href="#/aid"><span>🤲</span><div><b>هل أنت أو جارك في حاجة؟</b><small>طلب الاستفادة من قفة رمضان وزكاة الفطر — يبقى سرياً لدى إدارة المسجد</small></div><em>←</em></a>`;
};

/* ───────── طلب الاستفادة (قفة رمضان، زكاة الفطر…) — سرّي ───────── */
routes['/aid'] = async () => {
  if (!server()) { view().innerHTML = needSrv('طلب الاستفادة'); return; }
  if (S.settings.aid_requests_open === '0') { view().innerHTML = `<div class="card empty">طلبات الاستفادة مغلقة حالياً. للتواصل: ${esc(S.settings.assoc_phone || 'إدارة المسجد')}</div>`; return; }
  view().innerHTML = `<div class="card"><h2>🤲 طلب الاستفادة من المساعدات</h2>
    <p>قفة رمضان، زكاة الفطر، زكاة المال، كسوة العيد، الدخول المدرسي…</p>
    <div class="reply">🔒 طلبك <b>سرّي</b>: يصل إلى مدير المسجد فقط، ولا يظهر لأحد في التطبيق. قد تتصل بك الجمعية أو تزورك للتحقق، صوناً لحقّ المستحقين.</div>
    <p class="hint">يمكنك أيضاً تقديم الطلب نيابة عن جار أو قريب محتاج، بموافقته.</p>
    <form id="af">${F('head_name', 'اسم ربّ العائلة', '', 'text', 'required')}
      <div class="row">${F('phone', 'رقم الهاتف', '', 'tel', 'required')}${F('address', 'العنوان / الحي', '')}</div>
      <div class="row">${F('members', 'عدد أفراد العائلة', 1, 'number', 'min="1" max="30"')}${F('children', 'منهم أطفال', 0, 'number', 'min="0" max="30"')}
      ${FS('situation', 'الحالة', { widow: 'أرملة / مطلّقة', orphans: 'أيتام', sick: 'مرض مزمن', disabled: 'إعاقة', unemployed: 'بطالة / دون دخل', elderly: 'مسنّ وحيد', large: 'عائلة كثيرة العدد', other: 'أخرى' }, 'other')}</div>
      ${FT('notes', 'وضّح حالتكم باختصار (اختياري)', '')}
      <button class="btn primary">إرسال الطلب</button></form></div>`;
  $('#af').onsubmit = async e => {
    e.preventDefault();
    try { const r = await srvApi('/api/public/aid-request', { method: 'POST', body: formObj(e.target) });
      view().innerHTML = `<div class="card" style="text-align:center"><h2>✅ وصل طلبك</h2><p>${r.already ? 'هذا الرقم مسجَّل لدينا من قبل.' : 'ستتواصل معك إدارة المسجد إن شاء الله.'}</p><a class="btn" href="#/">الرئيسية</a></div>`; }
    catch (er) { toast(er.message, 'err'); }
  };
};

/* ───────── الجمعة: الكهف وموعد الخطبة ───────── */
function fridayCard() {
  const s = S.settings, n = mosqueNow(s); if (n.dow !== 4 && n.dow !== 5) return '';
  const kTitle = s.khutbah_title && (!s.khutbah_date || s.khutbah_date >= `${n.y}-${pad(n.m)}-${pad(n.d)}`) ? s.khutbah_title : '';
  return `<div class="card friday"><h3>🕌 ${n.dow === 4 ? 'غداً الجمعة' : 'اليوم الجمعة'} — الصلاة ${fmtMin(parseHM(s.jumuah_time || '13:00'))}</h3>
    ${kTitle ? `<div>موضوع الخطبة: <b>${esc(kTitle)}</b></div>${s.khutbah_summary ? `<small class="hint">${esc(s.khutbah_summary)}</small>` : ''}` : ''}
    <div class="row" style="margin-top:8px"><a class="btn gold" href="#/quran?s=18">📖 سورة الكهف</a><a class="btn" href="#/tasbih?d=salat">ﷺ الصلاة على النبي</a></div></div>`;
}
function fridayTick() {
  const s = S.settings; if (!s || !s.latitude || AL.get('friday', '1') !== '1') return;
  const n = mosqueNow(s), day = `${n.y}-${n.m}-${n.d}`, sch = todaySchedule(s), name = s.mosque_name || 'مسجد';
  if (n.dow === 4 && n.mins >= sch[4].adhan + 15) onceDay(`kahf-${day}`, () => { toast('🌙 ليلة الجمعة: اقرأ سورة الكهف'); localNotify(name, '🌙 ليلة الجمعة: اقرأ سورة الكهف وأكثِر من الصلاة على النبي ﷺ', 'kahf', './#/quran?s=18'); });
  const j = parseHM(s.jumuah_time || '13:00');
  if (n.dow === 5 && n.mins >= j - 90 && n.mins < j) onceDay(`jum-${day}`, () => localNotify(name, `🕌 الجمعة على الساعة ${fmtMin(j)}${s.khutbah_title ? ' — الخطبة: ' + s.khutbah_title : ''}. اغتسل وبكّر إلى المسجد`, 'jumuah', './#/', true));
}

/* ───────── السبحة الإلكترونية ───────── */
const DHIKR = [
  { id: 'subhan', t: 'سُبْحَانَ اللهِ' }, { id: 'hamd', t: 'الْحَمْدُ لِلَّهِ' }, { id: 'akbar', t: 'اللهُ أَكْبَرُ' },
  { id: 'tahlil', t: 'لَا إِلَهَ إِلَّا اللهُ' }, { id: 'istighfar', t: 'أَسْتَغْفِرُ اللهَ' }, { id: 'salat', t: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ' },
  { id: 'hawqala', t: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللهِ' }, { id: 'subhanbihamd', t: 'سُبْحَانَ اللهِ وَبِحَمْدِهِ، سُبْحَانَ اللهِ الْعَظِيمِ' },
  { id: 'tahlil_full', t: 'لَا إِلَهَ إِلَّا اللهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ' },
];
const AFTER_PRAYER = [['subhan', 33], ['hamd', 33], ['akbar', 33], ['tahlil_full', 1]];
routes['/tasbih'] = async () => {
  const qs = new URLSearchParams(location.hash.split('?')[1] || '');
  const st = LS.get('tasbih', { d: 'subhan', target: 33, mode: 'free', step: 0, count: 0, today: {}, total: {}, day: '' });
  const todayStr = new Date().toDateString(); if (st.day !== todayStr) { st.day = todayStr; st.today = {}; }
  if (qs.get('d') && DHIKR.find(x => x.id === qs.get('d'))) { st.d = qs.get('d'); st.mode = 'free'; st.count = 0; }
  const save = () => LS.set('tasbih', st);
  const cur = () => st.mode === 'after' ? AFTER_PRAYER[st.step][0] : st.d, tgt = () => st.mode === 'after' ? AFTER_PRAYER[st.step][1] : st.target;
  view().innerHTML = `<div class="card tasbih">
    <div class="row" style="justify-content:center"><select id="tsMode"><option value="free">ذكر حرّ</option><option value="after">أذكار ما بعد الصلاة (33 · 33 · 33 · 1)</option></select>
      <select id="tsD">${DHIKR.map(x => `<option value="${x.id}">${x.t}</option>`).join('')}</select>
      <select id="tsT"><option value="33">33</option><option value="100">100</option><option value="1000">1000</option><option value="0">دون حد</option></select></div>
    <div class="ts-text" id="tsText"></div>
    <button class="ts-btn" id="tsBtn" aria-label="تسبيحة"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" class="ts-bg"/><circle cx="50" cy="50" r="45" class="ts-ring" id="tsRing"/></svg><b id="tsN">0</b><small id="tsOf"></small></button>
    <div class="row" style="justify-content:center"><button class="btn ghost" id="tsReset">↺ تصفير</button><label class="check"><input type="checkbox" id="tsVib" ${LS.get('tsVib', true) ? 'checked' : ''}> اهتزاز</label></div>
    <div class="ts-stats" id="tsStats"></div></div>`;
  $('#tsMode').value = st.mode; $('#tsD').value = st.d; $('#tsT').value = String(st.target);
  const draw = () => {
    const id = cur(), T = tgt(); $('#tsD').disabled = st.mode === 'after'; $('#tsT').disabled = st.mode === 'after';
    $('#tsText').textContent = DHIKR.find(x => x.id === id).t; $('#tsN').textContent = st.count;
    $('#tsOf').textContent = T ? '/ ' + T : ''; const C = 2 * Math.PI * 45;
    $('#tsRing').style.strokeDasharray = C; $('#tsRing').style.strokeDashoffset = T ? C * (1 - Math.min(1, st.count / T)) : C * (1 - (st.count % 100) / 100);
    $('#tsStats').innerHTML = `<div>اليوم: <b>${Object.values(st.today).reduce((a, b) => a + b, 0)}</b> — المجموع: <b>${Object.values(st.total).reduce((a, b) => a + b, 0).toLocaleString('fr-FR')}</b></div>`
      + DHIKR.filter(x => st.today[x.id]).map(x => `<small>${x.t}: ${st.today[x.id]}</small>`).join('<br>');
  };
  const vib = ms => { if ($('#tsVib').checked && navigator.vibrate) navigator.vibrate(ms); };
  $('#tsBtn').onclick = () => {
    const id = cur(); st.count++; st.today[id] = (st.today[id] || 0) + 1; st.total[id] = (st.total[id] || 0) + 1;
    const T = tgt();
    if (T && st.count >= T) {
      vib([120, 60, 120]);
      if (st.mode === 'after') { if (st.step < AFTER_PRAYER.length - 1) { st.step++; st.count = 0; } else { toast('✅ تمّت أذكار ما بعد الصلاة، تقبّل الله'); st.step = 0; st.count = 0; } }
      else { toast(`✅ أتممت ${T}`); st.count = 0; }
    } else vib(15);
    save(); draw();
  };
  $('#tsMode').onchange = e => { st.mode = e.target.value; st.step = 0; st.count = 0; save(); draw(); };
  $('#tsD').onchange = e => { st.d = e.target.value; st.count = 0; save(); draw(); };
  $('#tsT').onchange = e => { st.target = +e.target.value; st.count = 0; save(); draw(); };
  $('#tsReset').onclick = () => { st.count = 0; st.step = 0; save(); draw(); };
  $('#tsVib').onchange = e => LS.set('tsVib', e.target.checked);
  draw(); save();
};

/* ───────── المساجد القريبة (للمسافر وفي الطريق) + مواقيت موقعي ───────── */
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
async function fetchMosquesOSM(lat, lng, r) {
  const q = `[out:json][timeout:25];(node["amenity"="place_of_worship"]["religion"="muslim"](around:${r},${lat},${lng});way["amenity"="place_of_worship"]["religion"="muslim"](around:${r},${lat},${lng});relation["amenity"="place_of_worship"]["religion"="muslim"](around:${r},${lat},${lng}););out center tags 80;`;
  for (const u of OVERPASS) {
    try {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 25000);
      const res = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, signal: ctl.signal });
      clearTimeout(t); if (!res.ok) continue;
      const j = await res.json();
      return j.elements.map(e => ({ lat: e.lat ?? e.center?.lat, lng: e.lon ?? e.center?.lon, name: e.tags?.['name:ar'] || e.tags?.name || e.tags?.['name:fr'] || '',
        street: e.tags?.['addr:street'] || '', city: e.tags?.['addr:city'] || '' })).filter(m => m.lat);
    } catch (e) { /* نجرّب الخادم الآخر */ }
  }
  throw new Error('تعذّر جلب الخريطة الآن، تحقق من الإنترنت');
}
const fmtKmDist = km => km < 1 ? Math.round(km * 1000) + ' م' : km.toFixed(km < 10 ? 1 : 0) + ' كم';
const distKm = (a, b, c, d) => { const R = 6371, x = rad(c - a), y = rad(d - b); const h = Math.sin(x / 2) ** 2 + Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(y / 2) ** 2; return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)); };
const bearingTo = (a, b, c, d) => { const y = Math.sin(rad(d - b)) * Math.cos(rad(c)), x = Math.cos(rad(a)) * Math.sin(rad(c)) - Math.sin(rad(a)) * Math.cos(rad(c)) * Math.cos(rad(d - b)); return (deg(Math.atan2(y, x)) + 360) % 360; };
routes['/nearby'] = async () => {
  const last = LS.get('nearbyLast', null);
  view().innerHTML = `<div class="card"><h2>📍 المساجد القريبة منك</h2>
    <p class="hint">في الطريق أو السفر: يبحث التطبيق عن أقرب المساجد من موقعك، ويعطيك اسمها والمسافة والطريق إليها.</p>
    <div class="row" style="align-items:end"><div class="field" style="margin:0;max-width:200px"><label>نطاق البحث</label><select id="nbR">
      <option value="2000">2 كم</option><option value="5000" selected>5 كم</option><option value="10000">10 كم</option><option value="25000">25 كم (طريق سريع)</option></select></div>
      <button class="btn primary" id="nbGo">📍 ابحث من موقعي الآن</button></div></div>
  <div id="nbTimes"></div><div id="nbList">${last ? '' : '<div class="card empty">اضغط «ابحث من موقعي الآن» وفعّل الموقع GPS</div>'}</div>`;
  const render = (pos, osm) => {
    const net = mosqueList().filter(m => m.lat && m.lng).map(m => ({ ...m, net: true, km: distKm(pos.lat, pos.lng, +m.lat, +m.lng) })).filter(m => m.km <= 50);
    const all = [...net, ...osm.map(m => ({ ...m, km: distKm(pos.lat, pos.lng, m.lat, m.lng) }))
      .filter(m => !net.some(n => distKm(n.lat, n.lng, m.lat, m.lng) < 0.08))].sort((a, b) => a.km - b.km).slice(0, 40);
    $('#nbList').innerHTML = all.length ? `<div class="card"><div class="hint">${all.length} مسجداً — من موقعك ${pos.when ? '(' + esc(pos.when) + ')' : ''}</div>${all.map(m => `<div class="nb-row ${m.net ? 'net' : ''}">
      <div class="nb-d"><b>${fmtKmDist(m.km)}</b><small>${dirName(bearingTo(pos.lat, pos.lng, +m.lat, +m.lng))}</small></div>
      <div class="nb-n"><b>${esc(m.name || 'مسجد')}</b>${m.net ? ' <span class="badge accepted">🕌 في التطبيق</span>' : ''}<div class="hint">${esc([m.street, m.city].filter(Boolean).join(' — '))}</div></div>
      <div class="nb-a"><a class="btn sm primary" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${m.lat},${m.lng}&travelmode=walking">🧭 الطريق</a>
        ${m.net ? `<button class="btn sm gold" data-use="${esc(m.id)}">اتصل به</button>` : ''}</div></div>`).join('')}
      <p class="hint">بيانات المساجد من خريطة OpenStreetMap المفتوحة — قد لا تكون كل المساجد مسجّلة فيها.</p></div>` : '<div class="card empty">لم يُعثر على مساجد في هذا النطاق، وسّع النطاق</div>';
    view().querySelectorAll('[data-use]').forEach(b => b.onclick = () => useMosque(b.dataset.use));
    // مواقيت الصلاة في الموقع الحالي
    const s2 = { ...S.settings, latitude: pos.lat, longitude: pos.lng, timezone: String(-new Date().getTimezoneOffset() / 60), jumuah_time: '' };
    ['adj_fajr', 'adj_sunrise', 'adj_dhuhr', 'adj_asr', 'adj_maghrib', 'adj_isha', 'iqama_fajr', 'iqama_dhuhr', 'iqama_asr', 'iqama_maghrib', 'iqama_isha', 'iqama_jumuah'].forEach(k => s2[k] = '0');
    const sch = todaySchedule(s2), farKm = S.settings.latitude ? distKm(pos.lat, pos.lng, +S.settings.latitude, +S.settings.longitude) : 0;
    $('#nbTimes').innerHTML = `<div class="card"><h3>🕰 مواقيت الصلاة في موقعك الآن</h3><div class="ptimes light">${sch.map(p => `<div><span>${p.name}</span><b>${fmtMin(p.adhan)}</b></div>`).join('')}</div>
      ${farKm > 30 ? `<p class="hint">أنت على بُعد ${Math.round(farKm)} كم من مسجدك. ${farKm >= 80 ? 'المسافر يُشرع له قصر الصلاة الرباعية (الظهر والعصر والعشاء) ركعتين.' : ''}</p>
      <button class="btn" id="nbUse">📌 استعمل موقعي الحالي للمواقيت والتنبيهات</button>` : ''}</div>`;
    const u = document.getElementById('nbUse');
    if (u) u.onclick = () => { const p = userPrefs(); Object.assign(p, { latitude: String(pos.lat.toFixed(4)), longitude: String(pos.lng.toFixed(4)), timezone: s2.timezone, city: 'موقعي الحالي (سفر)' });
      localStorage.setItem('userPrefs', JSON.stringify(p)); applyUserPrefs(); toast('✅ المواقيت والتنبيهات الآن حسب موقعك. للرجوع: ⚙️ الإعدادات ← «رجوع إلى إعدادات المسجد»'); };
  };
  if (last) render(last.pos, last.osm);
  $('#nbGo').onclick = () => {
    if (!navigator.geolocation) { toast('هاتفك لا يدعم تحديد الموقع', 'err'); return; }
    $('#nbList').innerHTML = '<div class="card empty">📡 جارٍ تحديد موقعك والبحث…</div>';
    navigator.geolocation.getCurrentPosition(async p => {
      const pos = { lat: p.coords.latitude, lng: p.coords.longitude, when: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) };
      let osm = [];
      try { osm = await fetchMosquesOSM(pos.lat, pos.lng, +$('#nbR').value); } catch (e) { toast(e.message, 'err'); }
      LS.set('nearbyLast', { pos, osm }); if (document.getElementById('nbList')) render(pos, osm);
    }, () => { $('#nbList').innerHTML = '<div class="card empty">تعذّر تحديد الموقع: فعّل GPS واسمح للتطبيق بالموقع</div>'; }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
  };
};

/* ───────── ربط بالرئيسية والمواقيت ───────── */
const _home = routes['/'];
routes['/'] = async () => {
  await _home();
  const anchor = document.getElementById('liveBanner'); if (!anchor) return;
  anchor.insertAdjacentHTML('afterend', fridayCard() + '<div id="homeExtra"></div>');
  if (!server()) return;
  const [proj, courses] = await Promise.all([srvApi('/api/public/projects').catch(() => LS.get(MK('projCache'), [])), srvApi('/api/public/courses').catch(() => [])]);
  const box = document.getElementById('homeExtra'); if (!box) return;
  const p = (proj || [])[0], c = (courses || [])[0];
  box.innerHTML = (p ? (() => { const g = +p.goal || 0, pc = g ? Math.min(100, Math.round((+p.raised || 0) * 100 / g)) : 0;
      return `<a class="card" href="#/projects" style="display:block"><b>🏗 ${esc(p.title)}</b>${g ? `<div class="pbar" style="margin:8px 0 4px"><i style="width:${pc}%"></i></div><small>${pc}% من ${DAy(g)} — ساهم معنا</small>` : ''}</a>`; })() : '')
    + (c ? `<a class="card install-card" href="#/courses"><span>📚</span><div><b>${esc(c.title)}</b><small>${esc(c.start_date || '')} ${esc(c.start_time || '')} — احجز مكانك</small></div><em>←</em></a>` : '');
};
const _prayer = routes['/prayer'];
routes['/prayer'] = async () => {
  await _prayer();
  const c = view().querySelector('.card:nth-of-type(2)') || view().firstElementChild;
  c.insertAdjacentHTML('afterend', `<div class="card"><h3>🕌 تذكير الجمعة</h3><label class="check big"><input type="checkbox" id="alFri" ${AL.get('friday', '1') === '1' ? 'checked' : ''}> ليلة الجمعة: سورة الكهف — ويوم الجمعة: موعد الصلاة وعنوان الخطبة</label></div>`);
  $('#alFri').onchange = e => AL.set('friday', e.target.checked ? '1' : '0');
};

setInterval(() => { try { fridayTick(); courseTick(); } catch (e) {} }, 30000);
setTimeout(() => { try { fridayTick(); courseTick(); } catch (e) {} checkAnswers(); refreshBookings(); }, 8000);
setInterval(checkAnswers, 10 * 60 * 1000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { checkAnswers(); try { fridayTick(); courseTick(); } catch (e) {} } });
