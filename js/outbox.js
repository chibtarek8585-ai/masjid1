/* تسجيل طلبة القرآن دون انتظار الاتصال:
   يملأ وليّ الأمر الاستمارة ويرفق صورة الطفل ووثائقه حتى دون إنترنت، فيُحفظ الطلب في الهاتف،
   ثم يُرسل تلقائياً إلى خادم المسجد بمجرد الاتصال به (حساب وليّ الأمر + بيانات الطفل + الملفات). */
'use strict';

const Outbox = {
  db: null,
  open() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((res, rej) => {
      const r = indexedDB.open('masjid-outbox', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('items', { keyPath: 'ref' });
      r.onsuccess = () => { this.db = r.result; res(this.db); };
      r.onerror = () => rej(r.error);
    });
  },
  async tx(mode, fn) {
    const db = await this.open();
    return new Promise((res, rej) => {
      const t = db.transaction('items', mode), st = t.objectStore('items'), out = fn(st);
      t.oncomplete = () => res(out && out.result !== undefined ? out.result : undefined);
      t.onerror = () => rej(t.error);
    });
  },
  put(item) { return this.tx('readwrite', s => s.put(item)); },
  del(ref) { return this.tx('readwrite', s => s.delete(ref)); },
  all() { return this.tx('readonly', s => s.getAll()).then(a => a || []); },
};

const FILE_KINDS = { photo: '📷 صورة الطفل', birth: '📄 شهادة الميلاد', school: '🏫 شهادة مدرسية (اختياري)', other: '📎 وثائق أخرى (اختياري)' };
const newRef = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

/* تصغير الصور قبل الحفظ والإرسال (أسرع وأخف على الإنترنت) */
async function shrinkImage(file, max = 1600) {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    if (k === 1 && file.size < 900 * 1024) return file;
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
    return blob ? new File([blob], (file.name || 'photo').replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file;
  } catch (e) { return file; }   // صيغة لا يفتحها المتصفح (HEIC مثلاً): تُرسل كما هي
}

/* استمارة التسجيل الكاملة (تعمل دون إنترنت) */
function registrationForm(onDone) {
  const needParent = !getAuthToken();
  const bg = document.createElement('div');
  bg.className = 'modal-bg';
  bg.innerHTML = `<form class="modal" style="max-width:640px"><h2>📖 تسجيل طالب في المدرسة القرآنية</h2>
    ${!server() || !navigator.onLine ? `<p class="hint" style="background:#fff8e1;padding:8px;border-radius:8px">📴 لا يوجد اتصال بالمسجد الآن. املأ الاستمارة عادياً، وسيُرسل الطلب تلقائياً بمجرد الاتصال.</p>` : ''}
    ${needParent ? `<h3>👤 وليّ الأمر</h3>
      <div class="row">${F('p_full_name', 'الاسم الكامل لوليّ الأمر', '', 'text', 'required autocomplete="name"')}${F('p_phone', 'رقم الهاتف', '', 'tel', 'required inputmode="tel" placeholder="0XXXXXXXXX"')}</div>
      <div class="row">${F('p_password', 'كلمة مرور لحسابك (6 أحرف على الأقل)', '', 'password', 'required minlength="6" autocomplete="new-password"')}${F('p_email', 'البريد الإلكتروني (اختياري — ليصلك الرد عليه أيضاً)', '', 'email')}</div>
      <p class="hint">يُنشأ حسابك تلقائياً عند الإرسال، وتدخل به لاحقاً لمتابعة ابنك. إن كان لك حساب من قبل فاكتب نفس رقمك وكلمة مرورك.</p>` : ''}
    <h3>👦 الطالب</h3>
    ${childForm()}
    <h3>📎 الصور والوثائق</h3>
    ${Object.entries(FILE_KINDS).map(([k, t]) => `<div class="file-pick"><h4>${t}</h4>
      <input type="file" data-kind="${k}" accept="image/*,application/pdf" ${k === 'other' ? 'multiple' : ''}>
      <div class="cfiles" data-prev="${k}"></div></div>`).join('')}
    <div class="actions"><button class="btn primary" type="submit">📨 إرسال طلب التسجيل</button><button class="btn" type="button" data-close>إلغاء</button></div></form>`;
  document.body.appendChild(bg);
  bg.addEventListener('click', e => { if (e.target === bg || e.target.hasAttribute('data-close')) bg.remove(); });
  const form = $('form', bg), picked = { photo: [], birth: [], school: [], other: [] };
  const draw = k => {
    $(`[data-prev="${k}"]`, form).innerHTML = picked[k].map((f, i) => `<a>${f.type.startsWith('image/') ? `<img src="${URL.createObjectURL(f)}" alt="">` : '<span class="doc">📄</span>'}
      <small>${esc((f.name || '').slice(0, 16))}</small><button type="button" class="x" data-k="${k}" data-i="${i}">×</button></a>`).join('');
    form.querySelectorAll(`.x[data-k="${k}"]`).forEach(b => b.onclick = () => { picked[k].splice(+b.dataset.i, 1); draw(k); });
  };
  form.querySelectorAll('input[type=file]').forEach(inp => inp.onchange = async () => {
    const k = inp.dataset.kind;
    for (const f of inp.files) {
      if (f.size > 25 * 1024 * 1024) { toast('الملف كبير جداً: ' + f.name, 'err'); continue; }
      const s = await shrinkImage(f);
      if (k === 'other') picked.other.push(s); else picked[k] = [s];
    }
    inp.value = ''; draw(k);
  });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = $('button[type=submit]', form); btn.disabled = true;
    try {
      const d = formObj(form), child = {}, parent = {};
      for (const [k, v] of Object.entries(d)) { if (k.startsWith('p_')) parent[k.slice(2)] = v; else child[k] = v; }
      if (!picked.photo.length && !confirm('لم ترفق صورة الطفل. هل تريد الإرسال دونها؟')) { btn.disabled = false; return; }
      const files = [];
      for (const [kind, arr] of Object.entries(picked)) for (const f of arr) files.push({ kind, name: f.name || kind, type: f.type, blob: f });
      const item = { ref: newRef(), mosqueId: S.mosqueId || homeId() || '', parent: needParent ? parent : null, child, files, created: Date.now(), childId: 0, error: '' };
      await Outbox.put(item);
      bg.remove();
      toast('✔ حُفظ طلب تسجيل ' + child.first_name + ' في هاتفك');
      const n = await flushOutbox(true);
      if (!n) toast('📴 سيُرسل الطلب تلقائياً إلى المسجد بمجرد الاتصال');
      onDone && onDone();
    } catch (er) { toast(er.message, 'err'); btn.disabled = false; }
  });
}

/* طلب إلى خادم مسجد معيّن برمز وليّ الأمر لذلك المسجد */
async function mreq(base, path, { method = 'GET', body, token } = {}) {
  const o = { method, headers: {} };
  if (token) o.headers.Authorization = 'Bearer ' + token;
  if (body instanceof FormData) o.body = body;
  else if (body !== undefined) { o.body = JSON.stringify(body); o.headers['Content-Type'] = 'application/json'; }
  let r;
  try { r = await fetch(base.replace(/\/+$/, '') + path, o); } catch (e) { const er = new Error('offline'); er.offline = true; throw er; }
  const data = (r.headers.get('content-type') || '').includes('json') ? await r.json() : null;
  if (!r.ok) { const er = new Error((data && data.error) || 'خطأ ' + r.status); er.status = r.status; throw er; }
  return data;
}

/* إرسال كل الطلبات المحفوظة — يُستدعى عند الفتح، وعند عودة الإنترنت، وكل دقيقة */
let flushing = false;
async function flushOutbox(fromForm) {
  if (flushing) return 0;
  flushing = true;
  let sent = 0;
  try {
    for (const it of await Outbox.all()) {
      if (!it.mosqueId) { if (!homeId()) continue; it.mosqueId = homeId(); await Outbox.put(it); }
      const m = findMosque(it.mosqueId);
      if (!m) continue;
      const tkKey = 'parentToken@' + m.id;
      try {
        let token = localStorage.getItem(tkKey);
        if (!token) {
          if (!it.parent) { it.error = 'سجّل الدخول إلى حسابك ليُرسل الطلب'; await Outbox.put(it); continue; }
          let r;
          try { r = await mreq(m.server_url, '/api/register', { method: 'POST', body: it.parent }); }
          catch (e) {
            if (e.offline) throw e;
            r = await mreq(m.server_url, '/api/login', { method: 'POST', body: { phone: it.parent.phone, password: it.parent.password } })
              .catch(er => { if (er.offline) throw er; throw new Error('هذا الرقم له حساب بكلمة مرور أخرى. ادخل إلى حسابك ثم أعد الإرسال'); });
          }
          token = r.token; localStorage.setItem(tkKey, token);
        }
        if (!it.childId) {
          const r = await mreq(m.server_url, '/api/children', { method: 'POST', token, body: { ...it.child, client_ref: it.ref } });
          it.childId = r.id; it.parent = null; it.error = ''; await Outbox.put(it);     // لا نحتفظ بكلمة المرور بعد إنشاء الحساب
        }
        while (it.files.length) {
          const f = it.files[0], fd = new FormData();
          fd.append('kind', f.kind); fd.append('file', f.blob, f.name);
          await mreq(m.server_url, `/api/children/${it.childId}/files`, { method: 'POST', token, body: fd });
          it.files.shift(); await Outbox.put(it);
        }
        await Outbox.del(it.ref);
        sent++;
        const msg = `✔ وصل طلب تسجيل ${it.child.first_name} ${it.child.last_name} إلى «${m.name}»`;
        toast(msg);
        if (!fromForm && typeof localNotify === 'function') localNotify(m.name, msg, 'reg-' + it.ref, './#/account');
      } catch (e) {
        if (e.offline) continue;                                           // المسجد غير متاح الآن: نعيد المحاولة لاحقاً
        if (e.status === 401) { localStorage.removeItem(tkKey); continue; }
        it.error = e.message; await Outbox.put(it);
      }
    }
  } finally { flushing = false; }
  if (sent && location.hash.startsWith('#/account')) router();
  return sent;
}

/* قائمة الطلبات التي لم تصل بعد (تظهر في «حسابي») */
async function outboxPanel() {
  const items = (await Outbox.all()).filter(it => !it.mosqueId || it.mosqueId === S.mosqueId || it.mosqueId === homeId());
  if (!items.length) return '';
  return `<div class="card outbox"><div class="card-h"><h2>📤 طلبات تنتظر الإرسال (${items.length})</h2><button class="btn sm primary" id="obSend">إرسال الآن</button></div>
    ${items.map(it => `<div class="row" style="align-items:center;border-top:1px solid var(--line);padding-top:8px">
      <div style="flex:1"><b>${esc(it.child.first_name)} ${esc(it.child.last_name)}</b>
      <div class="hint">${(findMosque(it.mosqueId) || {}).name ? 'إلى «' + esc(findMosque(it.mosqueId).name) + '» — ' : ''}${it.files.length ? '📎 ' + it.files.length + ' ملف — ' : ''}${new Date(it.created).toLocaleString('ar-DZ')}</div>
      ${it.error ? `<div class="hint" style="color:#b00">⚠️ ${esc(it.error)}</div>` : '<div class="hint">⏳ يُرسل تلقائياً عند الاتصال بالمسجد</div>'}</div>
      <button class="btn sm ghost" data-obdel="${esc(it.ref)}">حذف</button></div>`).join('')}</div>`;
}
function bindOutbox() {
  const s = $('#obSend'); if (s) s.onclick = async () => { const n = await flushOutbox(); if (!n) toast('لم يُرسل بعد: لا يوجد اتصال بالمسجد', 'err'); };
  document.querySelectorAll('[data-obdel]').forEach(b => b.onclick = async () => { if (confirm('حذف هذا الطلب من هاتفك؟')) { await Outbox.del(b.dataset.obdel); router(); } });
}

window.addEventListener('online', () => setTimeout(() => flushOutbox().catch(() => {}), 1500));
setInterval(() => { if (navigator.onLine) flushOutbox().catch(() => {}); }, 60 * 1000);
