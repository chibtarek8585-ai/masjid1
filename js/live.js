/* البث المباشر في تطبيق الناس: الدروس، خطبة الجمعة، صلاة التراويح — مع الدروس المسجّلة.
   يستمع الهاتف إلى رابط صوتي عادي من خادم المسجد المتصل (يعمل على أندرويد وآيفون). */
'use strict';

const LIVE_KIND = { lesson: 'درس', tarawih: 'صلاة التراويح', jumuah: 'خطبة الجمعة', qiyam: 'قيام الليل', quran: 'تلاوة / حلقة قرآن', other: 'بث' };
const LIVE = { st: null, audio: new Audio(), want: false, timer: null };
LIVE.audio.preload = 'none';
const lmmss = s => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600); return (h ? pad(h) + ':' : '') + pad(Math.floor(s % 3600 / 60)) + ':' + pad(s % 60); };

async function liveStatus() {
  if (!server()) return null;
  try { LIVE.st = await api(server() + '/api/live/status'); } catch (e) { LIVE.st = null; }
  liveBadge();
  return LIVE.st;
}
function liveBadge() {
  const on = LIVE.st && LIVE.st.live;
  document.querySelectorAll('#nav a[href="#/live"]').forEach(a => { a.querySelectorAll('.live-dot').forEach(d => d.remove()); if (on) a.insertAdjacentHTML('afterbegin', '<span class="live-dot"></span> '); });
  const b = document.getElementById('liveBanner');
  if (b) b.innerHTML = on ? `<a class="card live-banner" href="#/live"><span class="live-dot"></span><div><b>مباشر الآن: ${esc(LIVE.st.kind_ar || LIVE_KIND[LIVE.st.kind] || '')}</b>
    <small>${esc(LIVE.st.title || '')} — ${LIVE.st.video ? 'اضغط للمشاهدة' : 'اضغط للاستماع'}</small></div><em>${LIVE.st.video ? '📺' : '🔊'}</em></a>` : '';
}
function livePlay() {
  if (!LIVE.st || !LIVE.st.live) return;
  LIVE.want = true;
  LIVE.audio.src = server() + (LIVE.st.stream || '/live.mp3') + '?t=' + Date.now();
  LIVE.audio.play().catch(() => toast('اضغط «استماع» مرة أخرى', 'err'));
  if ('mediaSession' in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({ title: LIVE.st.title || 'بث مباشر', artist: S.settings.mosque_name || 'المسجد',
      artwork: [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }] });
  }
}
function liveStop() { LIVE.want = false; LIVE.audio.pause(); LIVE.audio.removeAttribute('src'); videoStop(); }

/* مشاهدة البث بالصورة (عندما يبثّ المسجد بالكاميرا): اتصال مباشر بخادم المسجد — مشاهدة فقط */
const LV = { ws: null, ms: null, sb: null, q: [], on: false };
function videoStop() {
  LV.on = false; try { LV.ws && LV.ws.close(); } catch (e) {} LV.ws = null; LV.sb = null; LV.q = [];
  const v = document.getElementById('lvVideo'); if (v) { v.pause(); v.removeAttribute('src'); v.load(); }
}
function videoPump() {
  const v = document.getElementById('lvVideo'); if (!LV.sb || LV.sb.updating || !LV.q.length || !v) return;
  try { LV.sb.appendBuffer(LV.q.shift()); } catch (e) {}
  if (v.buffered.length) {
    const end = v.buffered.end(v.buffered.length - 1), st = v.buffered.start(0);
    if (v.currentTime < st) v.currentTime = st;
    if (v.paused && v.readyState >= 2) v.play().catch(() => {});
    if (end - v.currentTime > 3) v.currentTime = end - 0.5;
    try { if (!LV.sb.updating && v.currentTime > 40) LV.sb.remove(0, v.currentTime - 30); } catch (e) {}
  }
}
function videoPlay() {
  const v = document.getElementById('lvVideo'), MSx = window.MediaSource || window.ManagedMediaSource;
  if (!v || !MSx) { toast('هاتفك لا يدعم المشاهدة، نشغّل الصوت فقط'); livePlay(); return; }
  LIVE.audio.pause(); videoStop(); LV.on = true; LIVE.want = true;
  LV.ws = new WebSocket(server().replace(/^http/, 'ws') + '/ws/live/listen'); LV.ws.binaryType = 'arraybuffer';
  LV.ws.onmessage = ev => {
    if (typeof ev.data === 'string') {
      const m = JSON.parse(ev.data);
      if (m.type === 'start') {
        if (!MSx.isTypeSupported(m.mime)) { toast('هاتفك لا يدعم صيغة الصورة، نشغّل الصوت فقط'); videoStop(); livePlay(); return; }
        LV.ms = new MSx(); LV.q = []; v.disableRemotePlayback = true; v.src = URL.createObjectURL(LV.ms);
        LV.ms.addEventListener('sourceopen', () => { try { LV.sb = LV.ms.addSourceBuffer(m.mime); LV.sb.mode = 'sequence'; LV.sb.addEventListener('updateend', videoPump); videoPump(); } catch (e) { videoStop(); livePlay(); } });
        v.play().catch(() => {});
      }
      if (m.type === 'end') { videoStop(); toast('انتهى البث — جزاكم الله خيراً'); router(); }
      return;
    }
    LV.q.push(ev.data); videoPump();
  };
  LV.ws.onclose = () => { if (LV.on) setTimeout(() => { if (LV.on && LIVE.st && LIVE.st.live) videoPlay(); }, 3000); };
}
// شبكة ضعيفة: إعادة الاتصال تلقائياً ما دام البث جارياً
LIVE.audio.addEventListener('error', () => { if (LIVE.want) setTimeout(async () => { if ((await liveStatus())?.live && LIVE.want) livePlay(); }, 2500); });
LIVE.audio.addEventListener('ended', () => { if (LIVE.want) setTimeout(async () => { if ((await liveStatus())?.live && LIVE.want) livePlay(); else liveStop(); }, 2000); });

routes['/live'] = async () => {
  if (!server()) {
    view().innerHTML = `<div class="card empty"><h2>🎙 البث المباشر</h2><p>يحتاج الاتصال بخادم المسجد.</p><a class="btn" href="#/mosques">🕌 اختر مسجدك</a></div>`;
    return;
  }
  const st = await liveStatus();
  let recs = [];
  try { recs = await api(server() + '/api/public/recordings'); } catch (e) {}
  const on = st && st.live, playing = LIVE.want && !LIVE.audio.paused;
  view().innerHTML = `<div class="card live-card ${on ? 'on' : ''}"><h2>🎙 البث المباشر</h2>
    ${on ? `<p class="st"><span class="live-dot"></span> مباشر الآن: <span class="kindtag">${esc(st.kind_ar || LIVE_KIND[st.kind] || '')}</span><br><b>${esc(st.title || '')}</b></p>
      <div class="kpis"><div><span>منذ</span><b id="lvSince">${lmmss(st.since)}</b></div><div><span>المستمعون</span><b>${st.listeners}</b></div></div>
      ${st.video ? `<video id="lvVideo" class="lv-video" playsinline controls></video>
        <button class="btn gold big" id="lvWatch">${LV.on ? '⏸ إيقاف المشاهدة' : '📺 مشاهدة بالصورة والصوت'}</button> ` : ''}
      <button class="btn ${playing ? '' : 'primary'} big" id="lvBtn">${playing ? '⏸ إيقاف' : '🔊 استماع فقط'}</button>
      <p class="hint">يمكنك قفل الهاتف والاستماع مستمر. في قاعة النساء يُستعمل جهاز القاعة (أقل تأخيراً).</p>`
    : `<p class="hint">لا يوجد بث الآن. تُبث الدروس وخطبة الجمعة وصلاة التراويح مباشرة، ويصلك تنبيه عند البدء إن فعّلت التنبيهات.</p>`}
  </div>
  <div class="card"><h2>🎧 الدروس والتراويح المسجّلة</h2>
    ${recs.length ? recs.map(x => `<div class="rec-row"><div><b>${esc(x.title)}</b><div class="hint">${esc(LIVE_KIND[x.kind] || '')} — ${esc((x.created_at || '').slice(0, 10))} — ${lmmss(x.seconds)}</div></div>
      <audio controls preload="none" src="${server()}/api/public/recordings/${x.id}/audio"></audio></div>`).join('') : '<p class="hint">لا توجد تسجيلات بعد</p>'}</div>`;
  const b = $('#lvBtn');
  if (b) b.onclick = () => { if (LIVE.want && !LIVE.audio.paused) liveStop(); else { videoStop(); livePlay(); } router(); };
  const w = document.getElementById('lvWatch');
  if (w) w.onclick = () => { if (LV.on) { videoStop(); LIVE.want = false; w.textContent = '📺 مشاهدة بالصورة والصوت'; } else { videoPlay(); w.textContent = '⏸ إيقاف المشاهدة'; } };
  clearInterval(LIVE.timer);
  if (on) { const t0 = Date.now() - st.since * 1000; LIVE.timer = setInterval(() => { const el = $('#lvSince'); if (!el) return clearInterval(LIVE.timer); el.textContent = lmmss((Date.now() - t0) / 1000); }, 1000); }
};

window.addEventListener('DOMContentLoaded', () => {
  setTimeout(liveStatus, 2000);
  setInterval(() => { if (document.visibilityState === 'visible' || LIVE.want) liveStatus().then(st => { if (LIVE.want && st && !st.live) liveStop(); }); }, 20000);
});
