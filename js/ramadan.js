/* 🌙 خانة رمضان والوِرد: السحور والإمساك والإفطار والتراويح، وتذكير بحزب القرآن بعد كل صلاة */
'use strict';
(() => {
  const RM = { get: (k, d) => { const v = localStorage.getItem('rm_' + k); return v === null ? d : v; }, set: (k, v) => localStorage.setItem('rm_' + k, v) };
  const PLANS = {
    p5: ['حزب بعد كل صلاة (5 أحزاب يومياً — ختمة كل 12 يوماً)', ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']],
    p2: ['حزبان في اليوم: بعد الفجر وبعد العشاء (ختمة في 30 يوماً — مناسبة لرمضان)', ['fajr', 'isha']],
    p3: ['ثلاثة أحزاب: بعد الفجر والعصر والعشاء (ختمة في 20 يوماً)', ['fajr', 'asr', 'isha']],
    p1: ['حزب واحد بعد الفجر (ختمة كل شهرين)', ['fajr']],
  };
  const done = () => { try { return JSON.parse(RM.get('done', '[]')); } catch (e) { return []; } };
  const setDone = a => RM.set('done', JSON.stringify(a));
  const currentHizb = () => { const d = done(); for (let h = 1; h <= 60; h++) if (!d.includes(h)) return h; return 61; };
  const hizbStart = h => (window.HIZB_STARTS || [])[h - 1] || [1, 1];
  async function surahName(n) { try { const Q = await loadQuran(); return Q[n - 1][0]; } catch (e) { return 'سورة ' + n; } }
  const IFTAR_DUA = 'ذهب الظمأُ، وابتلّت العروقُ، وثبت الأجرُ إن شاء الله';

  function ramadanInfo(s) {
    const h = hijri(s);
    if (h.month === 9) return { active: true, day: h.day };
    for (let i = 1; i < 360; i++) { const x = hijri(s, i); if (x.month === 9 && x.day === 1) return { active: false, inDays: i, year: x.year }; }
    return { active: false };
  }
  window.ramadanInfo = ramadanInfo;

  async function wirdLabel(h) {
    if (h > 60) return 'أتممت الختمة — تقبّل الله منك 🤲';
    const [s, a] = hizbStart(h);
    return `الحزب ${h} — من سورة ${await surahName(s)}، الآية ${a}`;
  }

  routes['/ramadan'] = async () => {
    const s = S.settings, sch = todaySchedule(s), r = ramadanInfo(s);
    const imsak = sch[0].adhan - (+s.imsak_minutes || 10), iftar = sch[4].adhan, tarawih = sch[5].iqama + (+s.tarawih_after_isha || 15);
    const suhoorBefore = +RM.get('suhoor_before', '45');
    const cur = currentHizb(), d = done();
    const [hs, ha] = hizbStart(Math.min(cur, 60));
    view().innerHTML = `
    <div class="card ramadan-hero">
      <h2>🌙 ${r.active ? `رمضان — اليوم ${r.day}` : 'شهر رمضان'}</h2>
      ${r.active ? '' : (r.inDays ? `<p>يبقى على رمضان ${r.year} هـ تقريباً <b>${r.inDays}</b> يوماً — اللهم بلّغنا رمضان</p>` : '')}
      <div class="ptimes light rm-times">
        <div><span>آخر السحور</span><b>${fmtMin(imsak - 5)}</b></div>
        <div><span>الإمساك</span><b>${fmtMin(imsak)}</b></div>
        <div><span>الفجر</span><b>${fmtMin(sch[0].adhan)}</b></div>
        <div class="next"><span>الإفطار (المغرب)</span><b>${fmtMin(iftar)}</b></div>
        <div><span>العشاء</span><b>${fmtMin(sch[5].adhan)}</b></div>
        <div><span>التراويح</span><b>${fmtMin(tarawih)}</b></div>
      </div>
      <div class="countdown" id="rmCd"></div>
      ${r.active ? `<div class="reply" style="margin-top:10px"><b>دعاء الإفطار:</b> «${IFTAR_DUA}» (رواه أبو داود)</div>` : ''}
    </div>

    <div class="card"><h2>⏰ تذكيرات رمضان</h2>
      <label class="check big"><input type="checkbox" id="rmSuhoor" ${RM.get('suhoor', '1') === '1' ? 'checked' : ''}> 🍽 تذكير السحور</label>
      <div class="field" style="max-width:260px;margin:6px 0">${FS('suhoor_before', 'قبل أذان الفجر بـ', { 30: '30 دقيقة', 45: '45 دقيقة', 60: 'ساعة', 90: 'ساعة ونصف' }, suhoorBefore)}</div>
      <label class="check big"><input type="checkbox" id="rmImsak" ${RM.get('imsak', '1') === '1' ? 'checked' : ''}> ⛔ تنبيه الإمساك</label>
      <label class="check big"><input type="checkbox" id="rmIftar" ${RM.get('iftar', '1') === '1' ? 'checked' : ''}> 🌅 تنبيه الإفطار مع الدعاء</label>
      <label class="check big"><input type="checkbox" id="rmTarawih" ${RM.get('tarawih', '1') === '1' ? 'checked' : ''}> 🕌 تذكير صلاة التراويح (قبلها بـ 15 دقيقة)</label>
      <p class="hint">تعمل في رمضان فقط، والتطبيق مفتوح أو في الخلفية. فعّل «إشعار على الهاتف» من صفحة المواقيت لتصلك كإشعارات.</p>
    </div>

    <div class="card"><div class="card-h"><h2>📖 وِردي من القرآن — ختمة</h2></div>
      <label class="check big"><input type="checkbox" id="wOn" ${RM.get('wird', '1') === '1' ? 'checked' : ''}> تذكيري بحزبي بعد الصلاة (طوال السنة)</label>
      ${FS('plan', 'الخطة', Object.fromEntries(Object.entries(PLANS).map(([k, v]) => [k, v[0]])), RM.get('plan', 'p5'))}
      <div class="wird-now">${cur > 60 ? `<b>🎉 أتممت الختمة!</b> تقبّل الله منك` :
        `<div>وِردك الآن: <b>الحزب ${cur}</b> من 60</div><div class="hint" id="wLbl">…</div>
        <div class="row" style="margin-top:8px"><a class="btn primary" href="#/quran?s=${hs}&a=${ha}">📖 اقرأ الحزب ${cur}</a>
        <button class="btn gold" id="wDone">✔ قرأته</button></div>`}</div>
      <div class="progress" style="position:static;margin-top:12px"><i style="width:${(d.length / 60) * 100}%"></i></div>
      <p class="hint">${d.length} من 60 حزباً — ${Math.round(d.length / 60 * 100)}% من الختمة. ${RM.get('khatmas', '0') !== '0' ? `ختمات سابقة: ${RM.get('khatmas', '0')} 🌟` : ''}</p>
      <div class="hizb-grid">${Array.from({ length: 60 }, (_, i) => i + 1).map(h => `<button type="button" class="${d.includes(h) ? 'on' : ''} ${h === cur ? 'cur' : ''}" data-h="${h}">${h}</button>`).join('')}</div>
      <div class="row" style="margin-top:12px"><button class="btn ghost sm" id="wReset">↺ ختمة جديدة</button></div>
    </div>`;
    if (cur <= 60) wirdLabel(cur).then(t => { const el = document.getElementById('wLbl'); if (el) el.textContent = t; });
    const tick = () => {
      const el = document.getElementById('rmCd'); if (!el) return clearInterval(t);
      const n = mosqueNow(s), sec = n.mins * 60 + n.secs;
      let txt;
      if (sec < imsak * 60) txt = `حتى الإمساك <b dir="ltr">${hms(imsak * 60 - sec)}</b>`;
      else if (sec < iftar * 60) txt = `حتى الإفطار <b dir="ltr">${hms(iftar * 60 - sec)}</b>`;
      else txt = `حتى سحور الغد <b dir="ltr">${hms(86400 - sec + (imsak - suhoorBefore) * 60)}</b>`;
      el.innerHTML = txt;
    };
    const hms = x => { x = Math.max(0, x); return `${pad(Math.floor(x / 3600))}:${pad(Math.floor(x % 3600 / 60))}:${pad(x % 60)}`; };
    const t = setInterval(tick, 1000); tick();
    const bindChk = (id, key) => { $('#' + id).onchange = e => RM.set(key, e.target.checked ? '1' : '0'); };
    bindChk('rmSuhoor', 'suhoor'); bindChk('rmImsak', 'imsak'); bindChk('rmIftar', 'iftar'); bindChk('rmTarawih', 'tarawih'); bindChk('wOn', 'wird');
    view().querySelector('select[name=suhoor_before]').onchange = e => RM.set('suhoor_before', e.target.value);
    view().querySelector('select[name=plan]').onchange = e => { RM.set('plan', e.target.value); toast('تم حفظ الخطة'); };
    const wd = $('#wDone'); if (wd) wd.onclick = () => { const a = done(); if (!a.includes(cur)) a.push(cur); setDone(a); if (a.length >= 60) toast('🎉 مبارك! أتممت الختمة'); else toast('بارك الله فيك ✔'); router(); };
    view().querySelectorAll('[data-h]').forEach(b => b.onclick = () => {
      const h = +b.dataset.h, a = done(), i = a.indexOf(h);
      if (i >= 0) a.splice(i, 1); else a.push(h);
      setDone(a); router();
    });
    $('#wReset').onclick = () => {
      if (!confirm('بدء ختمة جديدة؟')) return;
      if (done().length >= 60) RM.set('khatmas', String(+RM.get('khatmas', '0') + 1));
      setDone([]); router();
    };
  };

  /* ── التذكيرات (كل 15 ثانية) ── */
  const fired = new Set();
  const once = (k, fn) => { if (!fired.has(k)) { fired.add(k); fn(); } };
  async function tick() {
    const s = S.settings; if (!s || !s.latitude) return;
    const n = mosqueNow(s), day = `${n.y}-${n.m}-${n.d}`, name = s.mosque_name || 'مسجد', sch = todaySchedule(s);
    const go = (key, title, body, url) => once(key, () => { toast(body); localNotify(name + ' — ' + title, body, key, url || './#/ramadan'); });
    if (ramadanInfo(s).active) {
      const fajr = sch[0].adhan, imsak = fajr - (+s.imsak_minutes || 10), iftar = sch[4].adhan;
      const tarawih = sch[5].iqama + (+s.tarawih_after_isha || 15);
      if (RM.get('suhoor', '1') === '1' && n.mins === fajr - +RM.get('suhoor_before', '45')) go(`${day}-suhoor`, 'السحور', `🍽 حان وقت السحور — «تسحّروا فإن في السحور بركة». الإمساك ${fmtMin(imsak)}`);
      if (RM.get('imsak', '1') === '1' && n.mins === imsak) go(`${day}-imsak`, 'الإمساك', `⛔ حان وقت الإمساك — أذان الفجر ${fmtMin(fajr)}`);
      if (RM.get('iftar', '1') === '1' && n.mins === iftar) go(`${day}-iftar`, 'الإفطار', `🌅 حان وقت الإفطار — ${IFTAR_DUA}`);
      if (RM.get('tarawih', '1') === '1' && n.mins === tarawih - 15) go(`${day}-tarawih`, 'التراويح', `🕌 صلاة التراويح بعد 15 دقيقة (${fmtMin(tarawih)})`);
    }
    if (RM.get('wird', '1') === '1') {
      const prayers = (PLANS[RM.get('plan', 'p5')] || PLANS.p5)[1], cur = currentHizb();
      if (cur <= 60) for (const p of sch) {
        if (!prayers.includes(p.k) || p.iqama == null) continue;
        if (n.mins === p.iqama + 15) {
          const [hs, ha] = hizbStart(cur);
          const label = await wirdLabel(cur);
          go(`${day}-wird-${p.k}`, 'وِردك', `📖 بعد صلاة ${p.name}: ${label}`, `./#/quran?s=${hs}&a=${ha}`);
        }
      }
    }
  }
  setInterval(() => tick().catch(() => {}), 15000);
})();
