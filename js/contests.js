/* المسابقات لعامة الناس: المشاركة والإجابة عن الأسئلة، ومتابعة النتيجة وردّ الإدارة برمز المشاركة */
'use strict';
(() => {
  const base = () => (window.API_BASE ?? '');
  const mine = () => { try { return JSON.parse(localStorage.getItem('myEntries') || '[]'); } catch (e) { return []; } };
  const saveMine = arr => localStorage.setItem('myEntries', JSON.stringify(arr.slice(-30)));

  function cModal(title, html, onSubmit, submitText) {
    const bg = document.createElement('div');
    bg.className = 'modal-bg';
    bg.innerHTML = `<form class="modal"><h2>${title}</h2>${html}<div class="actions"><button class="btn primary" type="submit">${submitText}</button>
      <button class="btn" type="button" data-close>إلغاء</button></div></form>`;
    document.body.appendChild(bg);
    bg.addEventListener('click', e => { if (e.target === bg || e.target.hasAttribute('data-close')) bg.remove(); });
    const f = bg.querySelector('form');
    f.onsubmit = async e => { e.preventDefault(); const b = f.querySelector('[type=submit]'); b.disabled = true;
      try { await onSubmit(f); bg.remove(); } catch (er) { toast(er.message, 'err'); b.disabled = false; } };
  }

  async function entryCard(code) {
    try {
      const e = await api(`${base()}/api/public/contest-entry/${encodeURIComponent(code)}`);
      return `<div class="child" style="margin-bottom:10px"><h3>🏆 ${esc(e.title)}</h3>
        <div class="hint">${esc(e.first_name)} ${esc(e.last_name)} — ${e.age} سنة — الرمز <b dir="ltr">${esc(code)}</b></div>
        ${e.questions.length ? `<details style="margin-top:6px"><summary>أجوبتي</summary>${e.questions.map((q, i) => `<div style="margin-top:6px"><b>${i + 1}. ${esc(q)}</b><div>${esc(e.answers[i] || '')}</div></div>`).join('')}</details>` : ''}
        ${e.score != null && e.score !== '' ? `<div class="stats-strip"><b>النتيجة: ${esc(e.score)}</b></div>` : `<div class="hint" style="margin-top:6px">⏳ النتيجة تُعلن بعد التصحيح</div>`}
        ${e.admin_reply ? `<div class="reply"><b>ردّ لجنة المسابقة:</b> ${esc(e.admin_reply)}</div>` : ''}</div>`;
    } catch (er) { return ''; }
  }

  routes['/contests'] = async () => {
    if (window.NO_SERVER_CONTESTS && !base()) {
      view().innerHTML = '<div class="card empty"><h2>🏆 المسابقات</h2><p>المشاركة في المسابقات تحتاج الاتصال بخادم المسجد عبر الإنترنت.</p></div>';
      return;
    }
    const cs = await api(base() + '/api/public/contests');
    const my = mine();
    view().innerHTML = `<div class="card"><div class="card-h"><h2>🏆 المسابقات</h2></div>
      ${cs.length ? cs.map(c => `<div class="child" style="margin-bottom:12px">
        <h3>${esc(c.title)} ${c.results_published ? '<span class="badge accepted">النتائج معلنة</span>' : c.open ? '<span class="badge">مفتوحة</span>' : '<span class="badge rejected">انتهى الأجل</span>'}</h3>
        ${c.description ? `<p style="white-space:pre-wrap">${esc(c.description)}</p>` : ''}
        <p class="hint">الأعمار: من ${c.min_age} إلى ${c.max_age} سنة${c.deadline ? ` — آخر أجل: ${esc(c.deadline)}` : ''}${c.questions.length ? ` — ${c.questions.length} سؤال` : ''}</p>
        ${c.open && !c.results_published ? `<button class="btn primary" data-c="${c.id}">✍ المشاركة${c.questions.length ? ' والإجابة' : ''}</button>` : ''}
      </div>`).join('') : '<div class="empty">لا توجد مسابقات حالياً. ستصلك الأخبار عند نشر مسابقة جديدة.</div>'}
    </div>
    <div class="card"><div class="card-h"><h2>📋 مشاركاتي ونتائجي</h2></div>
      <div id="myEntries">${my.length ? '…' : '<p class="hint">ستظهر هنا مشاركاتك ونتائجها وردّ اللجنة.</p>'}</div>
      <form id="codeForm" class="row" style="margin-top:10px"><div class="field" style="flex:1;margin:0"><input name="code" placeholder="أدخل رمز مشاركة (من جهاز آخر)" dir="ltr"></div><button class="btn">بحث</button></form>
    </div>`;
    if (my.length) Promise.all(my.slice().reverse().map(entryCard)).then(h => { const el = document.getElementById('myEntries'); if (el) el.innerHTML = h.join('') || '<p class="hint">لا توجد مشاركات</p>'; });
    document.getElementById('codeForm').onsubmit = async e => {
      e.preventDefault(); const code = e.target.code.value.trim().toUpperCase(); if (!code) return;
      const h = await entryCard(code);
      if (!h) { toast('لم نجد مشاركة بهذا الرمز', 'err'); return; }
      if (!my.includes(code)) { my.push(code); saveMine(my); }
      router();
    };
    view().querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
      const c = cs.find(x => x.id == b.dataset.c);
      cModal('🏆 ' + esc(c.title),
        `<div class="row">${F('first_name', 'الاسم', '', 'text', 'required')}${F('last_name', 'اللقب', '', 'text', 'required')}</div>
         <div class="row">${F('age', 'العمر', '', 'number', `required min="${c.min_age}" max="${c.max_age}"`)}${F('phone', 'هاتف وليّ الأمر للتواصل', S.me ? S.me.phone : '', 'tel')}</div>
         ${c.questions.map((q, i) => `<div class="field"><label>${i + 1}. ${esc(q)}</label><textarea data-q="${i}" required style="min-height:70px"></textarea></div>`).join('')}`,
        async f => {
          const d = formObj(f);
          d.answers = [...f.querySelectorAll('[data-q]')].map(t => t.value);
          const r = await api(`${base()}/api/public/contests/${c.id}/enter`, { method: 'POST', body: d });
          const m2 = mine(); m2.push(r.code); saveMine(m2);
          toast(`تم تسجيل مشاركتك. رمزك: ${r.code} — احتفظ به لمعرفة النتيجة`);
          router();
        }, 'إرسال المشاركة');
    });
  };
})();
