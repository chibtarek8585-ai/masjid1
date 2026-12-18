/* حساب وليّ الأمر داخل تطبيق عامة الناس:
   إنشاء حساب، دخول، تسجيل طلبة القرآن الكريم، متابعة التسجيل، دفتر المتابعة، الرسائل */
'use strict';

window.getAuthToken = () => localStorage.getItem(MK('parentToken')) || '';
const P = (path, opts) => api(server() + path, opts);
const STATUS = { pending: 'قيد الدراسة', accepted: 'مقبول', rejected: 'مرفوض', waiting: 'قائمة الانتظار' };
const GENDER = { m: 'ذكر', f: 'أنثى' };
const ATT = { present: ['حاضر', 'accepted'], absent: ['غائب', 'rejected'], late: ['متأخر', 'pending'], excused: ['غائب بعذر', 'waiting'] };
const badge = st => `<span class="badge ${st}">${STATUS[st] || st}</span>`;
const attBadge = a => `<span class="badge ${ATT[a] ? ATT[a][1] : ''}">${ATT[a] ? ATT[a][0] : esc(a)}</span>`;
function age(bd) {
  if (!bd) return '';
  const b = new Date(bd), n = new Date();
  let a = n.getFullYear() - b.getFullYear();
  if (n < new Date(n.getFullYear(), b.getMonth(), b.getDate())) a--;
  return isNaN(a) ? '' : a + ' سنة';
}
async function needServer() {
  // لا يوجد اتصال بخادم المسجد: الاستمارة متاحة دائماً، ويُرسل الطلب لاحقاً
  view().innerHTML = `<div class="card"><h2>📖 تسجيل طلبة القرآن الكريم</h2>
    <p>املأ استمارة التسجيل وأرفق صورة الطفل ووثائقه الآن، ولو دون إنترنت. يُحفظ الطلب في هاتفك ويُرسل إلى المسجد <b>تلقائياً بمجرد الاتصال</b>، ثم يصلك الرد (قبول، رفض، أو الفوج) في حسابك.</p>
    <button class="btn primary block" id="regNow">📝 تسجيل طالب جديد</button>
    ${S.settings.assoc_phone ? `<a class="btn block" style="margin-top:8px" href="${waLink('السلام عليكم، أريد تسجيل ابني في المدرسة القرآنية')}">💬 الاستفسار عبر واتساب</a>` : ''}
    ${!homeId() ? `<p class="hint">لم تختر مسجدك بعد: <a href="#/mosques">🕌 اختر مسجدك</a> ليُرسل إليه الطلب.</p>` : ''}</div>
  ${await outboxPanel()}`;
  $('#regNow').onclick = () => registrationForm(router);
  bindOutbox();
}
async function refreshMe() {
  if (!getAuthToken()) { S.me = null; return null; }
  try { S.me = (await P('/api/me')).user; S.offline = false; }
  catch (e) { S.me = null; if (e instanceof TypeError) { S.offline = true; return null; } }   // انقطاع: نحتفظ بالدخول
  if (!S.me) localStorage.removeItem(MK('parentToken'));
  return S.me;
}

/* ── نافذة نموذج ── */
function modal(title, fieldsHtml, onSubmit, submitText = 'حفظ') {
  const bg = document.createElement('div');
  bg.className = 'modal-bg';
  bg.innerHTML = `<form class="modal"><h2>${title}</h2>${fieldsHtml}
    <div class="actions"><button class="btn primary" type="submit">${submitText}</button><button class="btn" type="button" data-close>إلغاء</button></div></form>`;
  document.body.appendChild(bg);
  bg.addEventListener('click', e => { if (e.target === bg || e.target.hasAttribute('data-close')) bg.remove(); });
  const form = $('form', bg);
  form.addEventListener('submit', async e => {
    e.preventDefault(); const btn = $('button[type=submit]', form); btn.disabled = true;
    try { await onSubmit(formObj(form)); bg.remove(); } catch (er) { toast(er.message, 'err'); btn.disabled = false; }
  });
}
const childForm = (c = {}) => `
  <div class="row">${F('first_name', 'اسم الطفل', c.first_name, 'text', 'required')}${F('last_name', 'اللقب', c.last_name, 'text', 'required')}</div>
  <div class="row">${F('birth_date', 'تاريخ الميلاد', c.birth_date, 'date', 'required')}${FS('gender', 'الجنس', GENDER, c.gender || 'm')}</div>
  <div class="row">${F('school_level', 'المستوى الدراسي', c.school_level, 'text', 'placeholder="مثال: السنة الثالثة ابتدائي"')}
  ${F('hifz_level', 'مقدار الحفظ الحالي', c.hifz_level, 'text', 'placeholder="مثال: جزء عمّ"')}</div>
  <div class="row">${F('father_name', 'اسم الأب', c.father_name)}${F('mother_name', 'اسم ولقب الأم', c.mother_name)}</div>
  <div class="row">${F('address', 'العنوان', c.address)}${F('phone2', 'هاتف ثانٍ (اختياري)', c.phone2, 'tel')}</div>
  ${F('previous_school', 'درس من قبل في مدرسة قرآنية؟ (أين)', c.previous_school)}
  ${FT('health_notes', 'ملاحظات (صحية أو غيرها)', c.health_notes)}`;

function statsStrip(st) {
  if (!st || !st.sessions) return '<div class="hint" style="margin-top:8px">لم تُسجَّل أي حصة بعد</div>';
  return `<div class="stats-strip"><span>📅 ${st.sessions} حصة</span><span>✅ ${st.present}</span><span>❌ ${st.absent}</span>
    ${st.late ? `<span>⏰ ${st.late}</span>` : ''}<b>الحضور ${st.rate}%</b></div>
    ${st.last && st.last.hifz ? `<div class="hint">آخر حفظ (${esc(st.last.log_date)}): <b>${esc(st.last.hifz)}</b></div>` : ''}`;
}

/* ═════════════ حسابي ═════════════ */
routes['/account'] = async () => {
  if (!server()) return needServer();
  const me = await refreshMe();
  if (!me && (S.offline || S.online === false)) return needServer();
  if (!me) { authPage(); const box = document.createElement('div'); box.innerHTML = await outboxPanel(); view().append(box); bindOutbox(); return; }
  flushOutbox().catch(() => {});
  const [kids, unread] = await Promise.all([P('/api/children'), P('/api/messages/unread').catch(() => ({ unread: 0 }))]);
  const open = S.settings.registration_open !== '0';
  view().innerHTML = `
  <div class="card"><div class="card-h"><h2>👋 ${esc(me.full_name)}</h2><button class="btn sm ghost" id="logout">خروج</button></div>
    <div class="row"><a class="btn ${unread.unread ? 'gold' : ''}" href="#/messages">✉️ رسائل المسجد ${unread.unread ? `<span class="badge red">${unread.unread}</span>` : ''}</a>
    <a class="btn" href="#/profile">👤 بياناتي</a><a class="btn" href="#/prayer">🔔 تفعيل الإشعارات</a></div></div>
  <div class="card"><div class="card-h"><h2>📖 تسجيل طلبة القرآن الكريم</h2>
    ${open ? '<button class="btn primary" id="addKid">+ تسجيل طالب جديد</button>' : '<span class="badge pending">التسجيل مغلق حالياً</span>'}</div>
    ${kids.length ? `<div class="grid g2">${kids.map(c => `<div class="child">
      <h3>${esc(c.first_name)} ${esc(c.last_name)} ${badge(c.status)}</h3>
      <dl><dt>العمر</dt><dd>${age(c.birth_date)}</dd>
      ${c.group_name ? `<dt>الفوج</dt><dd>${esc(c.group_name)}</dd><dt>المعلّم</dt><dd>${esc(c.teacher || '—')}</dd>
        <dt>القاعة</dt><dd>${esc(c.room || '—')}</dd><dt>الأيام</dt><dd>${esc(c.days || '—')}</dd>
        <dt>التوقيت</dt><dd>${esc(c.time_from || '')} ${c.time_to ? '← ' + esc(c.time_to) : ''}</dd>` : ''}
      <dt>الحفظ</dt><dd>${esc(c.hifz_level || '—')}</dd><dt>تاريخ الطلب</dt><dd>${esc((c.created_at || '').slice(0, 10))}</dd></dl>
      <div class="cfiles" data-files="${c.id}"></div>
      ${c.admin_reply ? `<div class="reply"><b>ردّ الإدارة:</b> ${esc(c.admin_reply)}</div>` : ''}
      ${c.progress ? `<div class="reply" style="border-color:var(--green3);background:var(--mint)"><b>تقييم المعلّم:</b> ${esc(c.progress)}</div>` : ''}
      ${c.status === 'accepted' ? statsStrip(c.stats) + `<a class="btn primary block" style="margin-top:10px" href="#/child?id=${c.id}">📒 دفتر المتابعة (الحضور، الحفظ، الملاحظات)</a>` : ''}
      ${c.status !== 'accepted' ? `<div class="row" style="margin-top:10px"><button class="btn sm" data-edit="${c.id}">تعديل</button>
        <label class="btn sm">📎 إضافة صورة/وثيقة<input type="file" hidden accept="image/*,application/pdf" data-up="${c.id}"></label>
        <button class="btn sm ghost" data-del="${c.id}">حذف الطلب</button></div>` : ''}
    </div>`).join('')}</div>` : `<div class="empty">لم تسجّل أي طالب بعد.<br>اضغط «تسجيل طالب جديد» لتسجيل ابنك أو ابنتك في المدرسة القرآنية.</div>`}
  </div>
  ${await outboxPanel()}`;
  bindOutbox();
  // صور ووثائق كل طفل (تُجلب بالرمز ثم تُعرض)
  kids.forEach(async c => {
    const box = view().querySelector(`[data-files="${c.id}"]`); if (!box) return;
    try {
      const fs = await P(`/api/children/${c.id}/files`);
      for (const f of fs) {
        const r = await fetch(server() + `/api/children/${c.id}/files/${f.id}`, { headers: { Authorization: 'Bearer ' + getAuthToken() } });
        const u = URL.createObjectURL(await r.blob());
        box.insertAdjacentHTML('beforeend', f.mime.startsWith('image/') ? `<a href="${u}" target="_blank"><img src="${u}" alt=""><small>${esc(f.kind_ar)}</small></a>`
          : `<a href="${u}" target="_blank"><span class="doc">📄</span><small>${esc(f.kind_ar)}</small></a>`);
      }
    } catch (e) {}
  });
  view().querySelectorAll('[data-up]').forEach(inp => inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    const fd = new FormData(); fd.append('kind', /image/.test(f.type) ? 'photo' : 'other'); fd.append('file', await shrinkImage(f), f.name);
    try { await P(`/api/children/${inp.dataset.up}/files`, { method: 'POST', body: fd }); toast('تم رفع الملف'); router(); } catch (e) { toast(e.message, 'err'); }
  });
  $('#logout').onclick = async () => { try { await P('/api/logout', { method: 'POST' }); } catch (e) {} localStorage.removeItem(MK('parentToken')); S.me = null; router(); };
  const add = $('#addKid');
  if (add) add.onclick = () => registrationForm(router);
  view().querySelectorAll('[data-edit]').forEach(b => b.onclick = () => {
    const c = kids.find(k => k.id == b.dataset.edit);
    modal('تعديل بيانات الطالب', childForm(c), async d => { await P('/api/children/' + c.id, { method: 'PUT', body: d }); toast('تم الحفظ'); router(); });
  });
  view().querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
    if (!confirm('حذف طلب التسجيل؟')) return;
    try { await P('/api/children/' + b.dataset.del, { method: 'DELETE' }); router(); } catch (e) { toast(e.message, 'err'); }
  });
};

function authPage(mode) {
  mode = mode || (location.hash.includes('register') ? 'register' : 'login');
  view().innerHTML = `<div class="card auth">
    <h2 style="text-align:center">📖 تسجيل طلبة القرآن الكريم</h2>
    <p class="hint" style="text-align:center">أنشئ حساب وليّ الأمر مرة واحدة، ثم سجّل أبناءك وتابع حضورهم وحفظهم وملاحظات المعلّم من هاتفك.</p>
    <div class="tabs"><button class="${mode === 'login' ? 'on' : ''}" data-m="login">تسجيل الدخول</button>
    <button class="${mode === 'register' ? 'on' : ''}" data-m="register">حساب جديد</button></div>
    <form id="authForm">
      ${mode === 'register' ? F('full_name', 'الاسم الكامل لوليّ الأمر', '', 'text', 'required autocomplete="name"') : ''}
      ${F('phone', 'رقم الهاتف', '', 'tel', 'required inputmode="tel" autocomplete="tel" placeholder="0XXXXXXXXX"')}
      ${mode === 'register' ? F('email', 'البريد الإلكتروني (اختياري)', '', 'email') : ''}
      ${F('password', 'كلمة المرور', '', 'password', `required minlength="6" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}"`)}
      <button class="btn primary block">${mode === 'login' ? 'دخول' : 'إنشاء الحساب'}</button>
    </form>
    <div style="text-align:center;margin:14px 0 4px"><span class="hint">أو</span></div>
    <button class="btn gold block" id="regDirect" type="button">📝 سجّل ابنك مباشرة (يُنشأ حسابك تلقائياً)</button>
    ${mode === 'login' ? `<p class="hint">نسيت كلمة المرور؟ تواصل مع إدارة المسجد${S.settings.assoc_phone ? ` (<a href="tel:${esc(S.settings.assoc_phone)}">${esc(S.settings.assoc_phone)}</a>)` : ''} لإعادة تعيينها.</p>` : ''}
  </div>`;
  view().querySelectorAll('.tabs button').forEach(b => b.onclick = () => authPage(b.dataset.m));
  $('#regDirect').onclick = () => registrationForm(router);
  $('#authForm').onsubmit = async e => {
    e.preventDefault();
    try {
      const r = await P(mode === 'login' ? '/api/login' : '/api/register', { method: 'POST', body: formObj(e.target) });
      if (r.role && r.role !== 'parent') toast('حسابات الإدارة تُستعمل من برنامج المسجد، هنا تظهر صفحة وليّ الأمر فقط');
      localStorage.setItem(MK('parentToken'), r.token);
      location.hash = '#/account'; router(); flushOutbox().catch(() => {});
    } catch (er) { toast(er.message, 'err'); }
  };
}

routes['/child'] = async () => {
  if (!server()) return needServer();
  if (!await refreshMe()) return authPage();
  const id = +new URLSearchParams(location.hash.split('?')[1] || '').get('id');
  const d = await P(`/api/children/${id}/logs`);
  const c = d.child, g = d.group, st = d.stats;
  const tile = (n, l, cls = '') => `<div class="stat ${cls}"><b>${n}</b><span>${l}</span></div>`;
  view().innerHTML = `<div class="card"><div class="card-h"><h2>📒 ${esc(c.first_name)} ${esc(c.last_name)}</h2><a class="btn sm" href="#/account">→ رجوع</a></div>
    <p class="hint">${g ? `الفوج: <b>${esc(g.name)}</b> — المعلّم: ${esc(g.teacher || '—')} — القاعة: ${esc(g.room || '—')} — ${esc(g.days || '')} ${esc(g.time_from || '')}` : ''}</p>
    <div class="grid g4">${tile(st.sessions, 'حصة')}${tile(st.rate == null ? '—' : st.rate + '%', 'الحضور', st.rate != null && st.rate < 75 ? 'warn' : '')}
      ${tile(st.present, 'حضور')}${tile(st.absent, 'غياب', 'danger')}${tile(st.late, 'تأخّر', 'warn')}${tile(st.excused, 'بعذر')}</div>
    ${c.progress ? `<div class="reply" style="margin-top:14px;border-color:var(--green3);background:var(--mint)"><b>تقييم عام من المعلّم:</b> ${esc(c.progress)}</div>` : ''}</div>
  <div class="card"><h2>سجلّ الحصص</h2>
    ${d.logs.length ? d.logs.map(l => `<div class="log ${l.attendance}">
      <div class="log-h"><b>${AR_DAYS[new Date(l.log_date + 'T12:00').getDay()]} ${esc(l.log_date)}</b> ${attBadge(l.attendance)}
        ${l.grade ? `<span class="badge">التقدير: ${esc(l.grade)}</span>` : ''}${l.behavior ? `<span class="badge">السلوك: ${esc(l.behavior)}</span>` : ''}</div>
      ${l.hifz ? `<div>📖 <b>ما لُقّن من الحفظ:</b> ${esc(l.hifz)}</div>` : ''}
      ${l.muraja ? `<div>🔁 <b>المراجعة:</b> ${esc(l.muraja)}</div>` : ''}
      ${l.note ? `<div class="reply"><b>ملاحظة ${esc(l.teacher || 'المعلّم')}:</b> ${esc(l.note)}</div>` : ''}
    </div>`).join('') : '<div class="empty">لم يسجّل المعلّم أي حصة بعد</div>'}</div>`;
};

routes['/messages'] = async () => {
  if (!server()) return needServer();
  if (!await refreshMe()) return authPage();
  const msgs = await P('/api/messages');
  view().innerHTML = `<div class="card"><div class="card-h"><h2>✉️ مراسلة إدارة المسجد</h2><a class="btn sm" href="#/account">→ حسابي</a></div>
    <div class="chat" id="chat">${msgs.length ? msgs.map(m => `<div class="msg ${m.from_admin ? 'them' : 'me'}">${esc(m.body)}<time>${m.from_admin ? 'إدارة المسجد — ' : ''}${esc(m.created_at)}</time></div>`).join('') : '<div class="empty">لا توجد رسائل بعد</div>'}</div>
    <form id="msgForm" class="row" style="margin-top:12px"><div class="field" style="flex:1;margin:0"><textarea name="body" required placeholder="اكتب رسالتك…" style="min-height:60px"></textarea></div>
    <button class="btn primary">إرسال</button></form></div>`;
  const chat = $('#chat'); chat.scrollTop = chat.scrollHeight;
  $('#msgForm').onsubmit = async e => { e.preventDefault(); try { await P('/api/messages', { method: 'POST', body: formObj(e.target) }); router(); } catch (er) { toast(er.message, 'err'); } };
  updateAccountBadge(0);
};

routes['/profile'] = async () => {
  if (!server()) return needServer();
  const me = await refreshMe(); if (!me) return authPage();
  view().innerHTML = `<div class="card" style="max-width:560px"><div class="card-h"><h2>👤 بياناتي</h2><a class="btn sm" href="#/account">→ حسابي</a></div>
    <p class="hint">رقم الهاتف (للدخول): <b>${esc(me.phone)}</b></p>
    <form id="pf">${F('full_name', 'الاسم الكامل', me.full_name, 'text', 'required')}${F('email', 'البريد الإلكتروني', me.email || '', 'email')}
    <h3 style="margin-top:20px">تغيير كلمة المرور</h3>
    ${F('old_password', 'كلمة المرور الحالية', '', 'password')}${F('new_password', 'كلمة المرور الجديدة', '', 'password', 'minlength="6"')}
    <button class="btn primary">حفظ</button></form></div>`;
  $('#pf').onsubmit = async e => { e.preventDefault(); try { await P('/api/me', { method: 'PUT', body: formObj(e.target) }); toast('تم الحفظ'); } catch (er) { toast(er.message, 'err'); } };
};

/* شارة الرسائل الجديدة على زر «حسابي» */
function updateAccountBadge(n) {
  document.querySelectorAll('#tabbar a[href="#/account"], #nav a[href="#/account"]').forEach(el => {
    el.querySelectorAll('.badge').forEach(b => b.remove());
    if (n) el.insertAdjacentHTML('beforeend', ` <span class="badge red">${n}</span>`);
  });
}
async function checkMessages() {
  if (!server() || !getAuthToken()) return;
  try {
    const u = (await P('/api/messages/unread')).unread, prev = +localStorage.getItem(MK('unreadSeen')) || 0;
    updateAccountBadge(u);
    if (u > prev) {   // ردّ جديد من الإدارة (قبول، رفض، الفوج…)
      toast('📩 وصلك ردّ من إدارة المسجد — افتح «حسابي»');
      if (typeof localNotify === 'function') localNotify(S.settings.mosque_name || 'المسجد', 'وصلك ردّ جديد بخصوص التسجيل أو رسالة من الإدارة', 'msg', './#/messages');
    }
    localStorage.setItem(MK('unreadSeen'), u);
  } catch (e) {}
}
window.addEventListener('hashchange', () => setTimeout(checkMessages, 300));
setTimeout(checkMessages, 1500);
setInterval(checkMessages, 3 * 60 * 1000);
