/* صفحات عامة لكل الناس: مواقيت الصلاة والتنبيهات، المصحف، الأذكار، الأذان */
'use strict';
const ASSET_BASE = window.ASSET_BASE || '/static/';
const apiBase = () => window.API_BASE || "";   // يتغيّر عند الانتقال إلى مسجد آخر

/* ═════════════ الأذكار (نصوص من الكتاب والسنة) ═════════════ */
// q: [سورة، من آية، إلى آية] → يُعرض من المصحف ويُتلى بصوت القارئ
const ADHKAR = {
  morning: { t: 'أذكار الصباح', icon: '🌅', hint: 'من بعد صلاة الفجر إلى طلوع الشمس' },
  evening: { t: 'أذكار المساء', icon: '🌇', hint: 'من بعد صلاة العصر إلى غروب الشمس' },
  sleep: { t: 'أذكار النوم', icon: '🌙', hint: 'عند الأوي إلى الفراش' },
  prayer: { t: 'أذكار بعد الصلاة', icon: '🕌', hint: 'بعد السلام من الصلاة المفروضة' },
  wake: { t: 'أذكار الاستيقاظ', icon: '☀️', hint: 'عند الاستيقاظ من النوم' },
};
function adhkarList(cat) {
  const M = cat === 'morning', E = cat === 'evening';
  const sb = M ? 'أصبحنا' : 'أمسينا';
  if (M || E) return [
    { q: [2, 255, 255], n: 1, s: 'آية الكرسي — من قالها حين يصبح أُجير من الجن حتى يمسي (رواه الحاكم)' },
    { q: [112, 1, 4], n: 3, s: 'سورة الإخلاص — ثلاث مرات تكفيك من كل شيء (رواه أبو داود والترمذي)' },
    { q: [113, 1, 5], n: 3, s: 'سورة الفلق' },
    { q: [114, 1, 6], n: 3, s: 'سورة الناس' },
    { d: `${sb} وأَ${M ? 'صبح' : 'مسى'} المُلكُ لله، والحمدُ لله، لا إله إلا الله وحده لا شريك له، له المُلكُ وله الحمدُ وهو على كل شيء قدير، ربِّ أسألك خيرَ ما في ${M ? 'هذا اليوم وخيرَ ما بعده' : 'هذه الليلة وخيرَ ما بعدها'}، وأعوذ بك من شرِّ ما في ${M ? 'هذا اليوم وشرِّ ما بعده' : 'هذه الليلة وشرِّ ما بعدها'}، ربِّ أعوذ بك من الكسل وسوء الكِبَر، ربِّ أعوذ بك من عذابٍ في النار وعذابٍ في القبر`, n: 1, s: 'رواه مسلم' },
    { d: M ? 'اللهمَّ بك أصبحنا، وبك أمسينا، وبك نحيا، وبك نموت، وإليك النُّشور' : 'اللهمَّ بك أمسينا، وبك أصبحنا، وبك نحيا، وبك نموت، وإليك المصير', n: 1, s: 'رواه الترمذي' },
    { d: 'اللهمَّ أنت ربي لا إله إلا أنت، خلقتني وأنا عبدُك، وأنا على عهدِك ووعدِك ما استطعت، أعوذ بك من شرِّ ما صنعت، أبوءُ لك بنعمتك عليَّ، وأبوءُ بذنبي فاغفر لي، فإنه لا يغفر الذنوب إلا أنت', n: 1, s: 'سيّد الاستغفار — من قالها موقناً بها فمات من يومه أو ليلته دخل الجنة (رواه البخاري)' },
    { d: 'اللهمَّ عافني في بدني، اللهمَّ عافني في سمعي، اللهمَّ عافني في بصري، لا إله إلا أنت. اللهمَّ إني أعوذ بك من الكفر والفقر، وأعوذ بك من عذاب القبر، لا إله إلا أنت', n: 3, s: 'رواه أبو داود' },
    { d: 'حسبيَ الله لا إله إلا هو، عليه توكلت، وهو ربُّ العرش العظيم', n: 7, s: 'رواه أبو داود' },
    { d: 'اللهمَّ إني أسألك العفوَ والعافيةَ في الدنيا والآخرة، اللهمَّ إني أسألك العفوَ والعافيةَ في ديني ودنياي وأهلي ومالي، اللهمَّ استر عوراتي، وآمِن روعاتي، اللهمَّ احفظني من بين يديَّ ومن خلفي، وعن يميني وعن شمالي، ومن فوقي، وأعوذ بعظمتك أن أُغتال من تحتي', n: 1, s: 'رواه أبو داود وابن ماجه' },
    { d: 'اللهمَّ عالمَ الغيب والشهادة، فاطرَ السماوات والأرض، ربَّ كلِّ شيء ومليكَه، أشهد أن لا إله إلا أنت، أعوذ بك من شرِّ نفسي، ومن شرِّ الشيطان وشِرْكه، وأن أقترف على نفسي سوءاً أو أجرَّه إلى مسلم', n: 1, s: 'رواه الترمذي وأبو داود' },
    { d: 'بسم الله الذي لا يضرُّ مع اسمه شيءٌ في الأرض ولا في السماء، وهو السميع العليم', n: 3, s: 'لم يضرَّه شيء (رواه أبو داود والترمذي)' },
    { d: 'رضيتُ بالله ربّاً، وبالإسلام ديناً، وبمحمدٍ ﷺ نبيّاً', n: 3, s: 'رواه أبو داود والترمذي' },
    { d: 'يا حيُّ يا قيّوم، برحمتك أستغيث، أصلح لي شأني كلَّه، ولا تكلني إلى نفسي طرفةَ عين', n: 1, s: 'رواه النسائي والحاكم' },
    { d: `${sb} على فطرة الإسلام، وعلى كلمة الإخلاص، وعلى دين نبينا محمد ﷺ، وعلى ملّة أبينا إبراهيم حنيفاً مسلماً وما كان من المشركين`, n: 1, s: 'رواه أحمد' },
    ...(E ? [{ d: 'أعوذ بكلمات الله التامّات من شرِّ ما خلق', n: 3, s: 'رواه مسلم' }] : []),
    ...(M ? [{ d: 'سبحان الله وبحمده، عددَ خلقه، ورضا نفسه، وزِنةَ عرشه، ومِدادَ كلماته', n: 3, s: 'رواه مسلم' },
             { d: 'اللهمَّ إني أسألك علماً نافعاً، ورزقاً طيّباً، وعملاً متقبَّلاً', n: 1, s: 'رواه ابن ماجه' }] : []),
    { d: 'لا إله إلا الله وحده لا شريك له، له المُلكُ وله الحمدُ، وهو على كل شيء قدير', n: 10, s: 'رواه النسائي — ومن قالها مائة مرة كانت له عِدل عشر رقاب (متفق عليه)' },
    { d: 'سبحان الله وبحمده', n: 100, s: 'حُطّت خطاياه وإن كانت مثل زَبَد البحر (رواه مسلم)' },
    { d: 'أستغفر الله وأتوب إليه', n: 100, s: 'رواه البخاري ومسلم' },
    { d: 'اللهمَّ صلِّ وسلِّم على نبينا محمد', n: 10, s: 'من صلّى عليّ صلاة صلّى الله عليه بها عشراً (رواه مسلم)' },
  ];
  if (cat === 'sleep') return [
    { d: 'يجمع كفّيه ثم ينفث فيهما فيقرأ: الإخلاص والفلق والناس، ثم يمسح بهما ما استطاع من جسده، يبدأ بهما على رأسه ووجهه وما أقبل من جسده — يفعل ذلك ثلاث مرات', n: 1, s: 'رواه البخاري', title: true },
    { q: [112, 1, 4], n: 3, s: 'سورة الإخلاص' }, { q: [113, 1, 5], n: 3, s: 'سورة الفلق' }, { q: [114, 1, 6], n: 3, s: 'سورة الناس' },
    { q: [2, 255, 255], n: 1, s: 'آية الكرسي — لم يزل عليه من الله حافظ ولا يقربه شيطان حتى يصبح (رواه البخاري)' },
    { q: [2, 285, 286], n: 1, s: 'آخر آيتين من سورة البقرة — من قرأهما في ليلة كفتاه (متفق عليه)' },
    { d: 'باسمك ربي وضعتُ جنبي، وبك أرفعه، فإن أمسكتَ نفسي فارحمها، وإن أرسلتها فاحفظها بما تحفظ به عبادك الصالحين', n: 1, s: 'متفق عليه' },
    { d: 'اللهمَّ قِني عذابك يوم تبعث عبادك', n: 3, s: 'رواه أبو داود' },
    { d: 'باسمك اللهمَّ أموت وأحيا', n: 1, s: 'رواه البخاري' },
    { d: 'سبحان الله (33) — الحمد لله (33) — الله أكبر (34)', n: 1, s: 'خيرٌ لكما من خادم (متفق عليه)' },
    { d: 'اللهمَّ أسلمتُ نفسي إليك، وفوّضتُ أمري إليك، ووجّهتُ وجهي إليك، وألجأتُ ظهري إليك، رغبةً ورهبةً إليك، لا ملجأ ولا منجا منك إلا إليك، آمنتُ بكتابك الذي أنزلت، وبنبيّك الذي أرسلت', n: 1, s: 'متفق عليه — يجعلهنّ آخر ما يقول' },
    { d: 'الحمد لله الذي أطعمنا وسقانا، وكفانا وآوانا، فكم ممّن لا كافيَ له ولا مُؤوي', n: 1, s: 'رواه مسلم' },
    { d: 'ويُستحبّ قراءة سورة الملك قبل النوم', n: 1, s: 'رواه الترمذي', link: '#/quran?s=67' },
  ];
  if (cat === 'prayer') return [
    { d: 'أستغفر الله، أستغفر الله، أستغفر الله', n: 1, s: 'رواه مسلم' },
    { d: 'اللهمَّ أنت السلام ومنك السلام، تباركتَ يا ذا الجلال والإكرام', n: 1, s: 'رواه مسلم' },
    { d: 'لا إله إلا الله وحده لا شريك له، له المُلك وله الحمد وهو على كل شيء قدير، اللهمَّ لا مانع لما أعطيت، ولا معطيَ لما منعت، ولا ينفع ذا الجَدِّ منك الجَدّ', n: 1, s: 'متفق عليه' },
    { d: 'سبحان الله', n: 33, s: 'رواه مسلم' }, { d: 'الحمد لله', n: 33, s: '' }, { d: 'الله أكبر', n: 33, s: '' },
    { d: 'لا إله إلا الله وحده لا شريك له، له المُلك وله الحمد وهو على كل شيء قدير', n: 1, s: 'تمام المائة — غُفرت خطاياه وإن كانت مثل زبد البحر (رواه مسلم)' },
    { q: [2, 255, 255], n: 1, s: 'آية الكرسي — لم يمنعه من دخول الجنة إلا أن يموت (رواه النسائي)' },
    { q: [112, 1, 4], n: 1, s: 'الإخلاص' }, { q: [113, 1, 5], n: 1, s: 'الفلق' }, { q: [114, 1, 6], n: 1, s: 'الناس — وتُقرأ المعوذات ثلاثاً بعد الفجر والمغرب' },
    { d: 'اللهمَّ أعنّي على ذكرك وشكرك وحسن عبادتك', n: 1, s: 'رواه أبو داود' },
  ];
  if (cat === 'wake') return [
    { d: 'الحمد لله الذي أحيانا بعد ما أماتنا وإليه النُّشور', n: 1, s: 'رواه البخاري' },
    { d: 'الحمد لله الذي عافاني في جسدي، وردَّ عليَّ روحي، وأذِن لي بذكره', n: 1, s: 'رواه الترمذي' },
  ];
  return [];
}

/* ═════════════ المصحف ═════════════ */
let QURAN = null, AYAH_OFFSET = [];
async function loadQuran() {
  if (QURAN) return QURAN;
  QURAN = await (await fetch(ASSET_BASE + 'quran/quran.json')).json();
  let n = 0; AYAH_OFFSET = QURAN.map(s => { const o = n; n += s[2].length; return o; });
  return QURAN;
}
const RECITERS = {
  'ar.alafasy': ['مشاري العفاسي', 128], 'ar.husary': ['محمود خليل الحصري', 128], 'ar.minshawi': ['محمد صديق المنشاوي', 128],
  'ar.abdulbasit': ['عبد الباسط عبد الصمد', 192], 'ar.sudais': ['عبد الرحمن السديس', 192], 'ar.shuraim': ['سعود الشريم', 128],
};
const reciter = () => { const r = localStorage.getItem('reciter'); return RECITERS[r] ? r : 'ar.alafasy'; };
const ayahUrl = (s, a) => `https://cdn.islamic.network/quran/audio/${RECITERS[reciter()][1]}/${reciter()}/${AYAH_OFFSET[s - 1] + a}.mp3`;
const arNum = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
// مطابقة الرسم العثماني مع الكتابة العادية: نحذف الحركات والألفات والهمزات ونوحّد الحروف
const stripTashkeel = t => t.replace(/و\u0670/g, '').replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0640]/g, '')
  .replace(/[ٱأإآاءٔ]/g, '').replace(/ؤ/g, 'و').replace(/[ئىی]/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ');

/* مشغّل تلاوة: يقرأ قائمة آيات متتالية ويبرز الآية الجارية */
const Player = {
  audio: new Audio(), queue: [], i: 0, onAyah: null, playing: false,
  play(list, onAyah) {
    this.stop(); this.queue = list; this.i = 0; this.onAyah = onAyah; this.playing = true; this._next();
  },
  _next() {
    if (!this.playing || this.i >= this.queue.length) { this.stop(); return; }
    const [s, a] = this.queue[this.i];
    this.audio.src = ayahUrl(s, a); this.audio.play().catch(() => { toast('تعذّر تشغيل التلاوة، تحقّق من الإنترنت', 'err'); this.stop(); });
    this.onAyah && this.onAyah(s, a);
  },
  stop() { this.playing = false; this.audio.pause(); this.onAyah && this.onAyah(null, null); this.onAyah = null; updateMiniPlayer(); },
};
Player.audio.addEventListener('ended', () => { Player.i++; Player._next(); });
Player.audio.addEventListener('play', updateMiniPlayer);
function updateMiniPlayer() {
  let mp = document.getElementById('miniPlayer');
  if (!Player.playing) { if (mp) mp.remove(); return; }
  if (!mp) { mp = document.createElement('div'); mp.id = 'miniPlayer'; document.body.appendChild(mp); }
  mp.innerHTML = `🔊 ${RECITERS[reciter()][0]} <button class="btn sm" onclick="Player.stop()">■ إيقاف</button>`;
}

routes['/quran'] = async () => {
  view().innerHTML = '<div class="card empty">جارٍ تحميل المصحف…</div>';
  const Q = await loadQuran();
  const qs = new URLSearchParams(location.hash.split('?')[1] || '');
  const sn = +qs.get('s');
  if (!sn) {
    const last = JSON.parse(localStorage.getItem('lastRead') || 'null');
    view().innerHTML = `<div class="card"><div class="card-h"><h2>📖 المصحف الشريف</h2></div>
      ${last ? `<a class="btn gold block" href="#/quran?s=${last.s}&a=${last.a}" style="margin-bottom:12px">↩ متابعة القراءة: سورة ${Q[last.s - 1][0]} — الآية ${arNum(last.a)}</a>` : ''}
      <input id="qsearch" placeholder="🔍 ابحث عن سورة أو كلمة في القرآن…" style="margin-bottom:12px">
      <div id="qres"></div>
      <div class="surahs" id="surahs">${Q.map((s, i) => `<a href="#/quran?s=${i + 1}"><span class="sn">${arNum(i + 1)}</span><b>${s[0]}</b><small>${s[1]} — ${arNum(s[2].length)} آية</small></a>`).join('')}</div></div>`;
    const inp = $('#qsearch');
    inp.oninput = () => {
      const v = inp.value.trim();
      $('#surahs').style.display = v.length > 2 ? 'none' : '';
      if (v.length < 3) { $('#qres').innerHTML = ''; [...$('#surahs').children].forEach((a, i) => a.style.display = !v || Q[i][0].includes(v) ? '' : 'none'); $('#surahs').style.display = ''; return; }
      const needle = stripTashkeel(v), res = [];
      Q.forEach((s, si) => { if (stripTashkeel(s[0]).includes(needle)) res.push(`<a class="qhit" href="#/quran?s=${si + 1}"><b>سورة ${s[0]}</b></a>`); });
      Q.forEach((s, si) => s[2].forEach((t, ai) => { if (res.length < 60 && stripTashkeel(t).includes(needle)) res.push(`<a class="qhit" href="#/quran?s=${si + 1}&a=${ai + 1}"><span class="qtext">${t}</span><small>${s[0]} ${arNum(ai + 1)}</small></a>`); }));
      $('#qres').innerHTML = res.length ? res.join('') : '<div class="empty">لا نتائج</div>';
    };
    return;
  }
  const s = Q[sn - 1], target = +qs.get('a') || 0;
  const basmala = sn !== 1 && sn !== 9;
  view().innerHTML = `<div class="card mushaf">
    <div class="mushaf-bar">
      <a class="btn sm" href="#/quran">☰ الفهرس</a>
      ${sn > 1 ? `<a class="btn sm" href="#/quran?s=${sn - 1}">→ ${Q[sn - 2][0]}</a>` : ''}
      ${sn < 114 ? `<a class="btn sm" href="#/quran?s=${sn + 1}">${Q[sn][0]} ←</a>` : ''}
      <span class="sp"></span>
      <select id="rec" style="width:auto">${Object.entries(RECITERS).map(([k, v]) => `<option value="${k}" ${k === reciter() ? 'selected' : ''}>${v[0]}</option>`).join('')}</select>
      <button class="btn sm primary" id="playAll">▶ تلاوة السورة</button>
      <button class="btn sm" id="fsz">أ±</button>
    </div>
    <div class="surah-head"><b>سورة ${s[0]}</b><small>${s[1]} — ${arNum(s[2].length)} آية</small></div>
    ${basmala ? '<div class="basmala">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</div>' : ''}
    <div class="qtext-block" id="qblock" style="font-size:${localStorage.getItem('qsize') || 28}px">${s[2].map((t, i) => `<span class="ayah" data-a="${i + 1}">${t}<span class="anum">${arNum(i + 1)}</span></span> `).join('')}</div>
    <p class="hint" style="text-align:center">اضغط على أي آية لسماع تلاوتها، أو «تلاوة السورة» للاستماع متواصلاً. التلاوة تحتاج إنترنت.</p>
  </div>`;
  const hl = (ss, a) => {
    view().querySelectorAll('.ayah.on').forEach(x => x.classList.remove('on'));
    if (ss === sn && a) { const el = view().querySelector(`.ayah[data-a="${a}"]`); if (el) { el.classList.add('on'); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
    $('#playAll') && ($('#playAll').textContent = Player.playing ? '■ إيقاف' : '▶ تلاوة السورة');
  };
  const from = a => { localStorage.setItem('lastRead', JSON.stringify({ s: sn, a })); Player.play(s[2].slice(a - 1).map((_, i) => [sn, a + i]), hl); };
  $('#playAll').onclick = () => Player.playing ? Player.stop() : from(1);
  $('#rec').onchange = e => { localStorage.setItem('reciter', e.target.value); toast('القارئ: ' + RECITERS[e.target.value][0]); };
  $('#fsz').onclick = () => { let z = +(localStorage.getItem('qsize') || 28); z = z >= 40 ? 22 : z + 4; localStorage.setItem('qsize', z); $('#qblock').style.fontSize = z + 'px'; };
  view().querySelectorAll('.ayah').forEach(el => el.onclick = () => from(+el.dataset.a));
  if (target) setTimeout(() => { const el = view().querySelector(`.ayah[data-a="${target}"]`); if (el) { el.classList.add('mark'); el.scrollIntoView({ block: 'center' }); } }, 100);
  localStorage.setItem('lastRead', JSON.stringify({ s: sn, a: target || 1 }));
};

/* ═════════════ صفحة الأذكار ═════════════ */
function speakArabic(text, onend) {
  if (!('speechSynthesis' in window)) { toast('القراءة الصوتية غير مدعومة في هذا المتصفح', 'err'); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/[()0-9]/g, ''));
  u.lang = 'ar-SA'; u.rate = 0.85;
  const v = speechSynthesis.getVoices().find(v => v.lang && v.lang.startsWith('ar'));
  if (v) u.voice = v; else toast('لا يوجد صوت عربي مثبّت في جهازك؛ ثبّت «اللغة العربية» من إعدادات تحويل النص إلى كلام', 'err');
  u.onend = onend; speechSynthesis.speak(u);
}

routes['/adhkar'] = async () => {
  const cat = new URLSearchParams(location.hash.split('?')[1] || '').get('c');
  if (!cat || !ADHKAR[cat]) {
    const now = mosqueNow(S.settings).mins, sch = todaySchedule(S.settings);
    const sug = now >= sch[0].adhan && now < sch[2].adhan ? 'morning' : now >= sch[3].adhan && now < sch[5].adhan + 60 ? 'evening' : now >= sch[5].adhan + 60 || now < sch[0].adhan ? 'sleep' : '';
    view().innerHTML = `<div class="card"><h2>📿 الأذكار</h2><p class="hint">من الكتاب والسنة الصحيحة — مع عدّاد للتكرار، وتلاوة للآيات بصوت القارئ</p>
      <div class="grid g2">${Object.entries(ADHKAR).map(([k, v]) => `<a class="dhikr-cat ${k === sug ? 'sug' : ''}" href="#/adhkar?c=${k}"><span>${v.icon}</span><div><b>${v.t}</b><small>${v.hint}</small>${k === sug ? '<em>مناسبة الآن</em>' : ''}</div></a>`).join('')}</div></div>`;
    return;
  }
  const Q = await loadQuran();
  const list = adhkarList(cat), key = 'dk_' + cat + '_' + mosqueNow(S.settings).date.toISOString().slice(0, 10);
  const done = JSON.parse(localStorage.getItem(key) || '{}');
  view().innerHTML = `<div class="card"><div class="card-h"><h2>${ADHKAR[cat].icon} ${ADHKAR[cat].t}</h2><a class="btn sm" href="#/adhkar">→ الأذكار</a></div>
    <p class="hint">${ADHKAR[cat].hint}. اضغط على الذكر لعدّ التكرار.</p>
    <div class="progress"><i id="prog"></i></div>
    ${list.map((d, i) => {
      const text = d.q ? Q[d.q[0] - 1][2].slice(d.q[1] - 1, d.q[2]).map((t, j) => `${t} <span class="anum">${arNum(d.q[1] + j)}</span>`).join(' ') : esc(d.d);
      const c = done[i] || 0;
      return `<div class="dhikr ${c >= d.n ? 'done' : ''}" data-i="${i}">
        ${d.q ? `<div class="hint">${d.q[0] !== 2 ? '﴿ ' + Q[d.q[0] - 1][0] + ' ﴾' : ''}</div>` : ''}
        <div class="dtext ${d.q ? 'quranic' : ''}">${d.q && ![2].includes(d.q[0]) ? '<div class="basmala sm">بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</div>' : ''}${text}</div>
        <div class="dfoot"><span class="hint">${esc(d.s || '')}</span>
          ${d.link ? `<a class="btn sm" href="${d.link}">فتح</a>` : ''}
          <button class="btn sm" data-listen="${i}">🔊 استماع</button>
          <span class="count">${d.n > 1 ? `<b>${Math.min(c, d.n)}</b> / ${d.n}` : (c ? '✔' : 'مرة')}</span></div>
      </div>`;
    }).join('')}
    <button class="btn block" id="resetDk" style="margin-top:10px">↺ إعادة العدّ</button></div>`;
  const prog = () => { const t = list.length, f = list.filter((d, i) => (done[i] || 0) >= d.n).length; $('#prog').style.width = (100 * f / t) + '%'; };
  prog();
  view().querySelectorAll('.dhikr').forEach(el => el.addEventListener('click', e => {
    if (e.target.closest('button,a')) return;
    const i = +el.dataset.i, d = list[i];
    done[i] = Math.min((done[i] || 0) + 1, d.n);
    localStorage.setItem(key, JSON.stringify(done));
    el.querySelector('.count').innerHTML = d.n > 1 ? `<b>${done[i]}</b> / ${d.n}` : '✔';
    if (done[i] >= d.n) { el.classList.add('done'); navigator.vibrate && navigator.vibrate(60); const nx = el.nextElementSibling; if (nx && nx.classList.contains('dhikr')) nx.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    else navigator.vibrate && navigator.vibrate(15);
    prog();
  }));
  view().querySelectorAll('[data-listen]').forEach(b => b.onclick = () => {
    const d = list[+b.dataset.listen];
    if (d.q) { const arr = []; for (let a = d.q[1]; a <= d.q[2]; a++) arr.push([d.q[0], a]); Player.play(arr, null); }
    else { Player.stop(); speakArabic(d.d); }
  });
  $('#resetDk').onclick = () => { localStorage.removeItem(key); router(); };
};

/* ═════════════ مواقيت الصلاة والتنبيهات والأذان ═════════════ */
const PRAYER5 = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const pushPrefs = () => JSON.parse(localStorage.getItem('pushPrefs') || 'null') || { prayers: PRAYER5, before: 0, at_adhan: true, news: true };

async function pushSubscribe(prefs) {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) throw new Error('هاتفك أو متصفحك لا يدعم التنبيهات. على آيفون: ثبّت التطبيق على الشاشة الرئيسية أولاً (iOS 16.4 أو أحدث)');
  if (!window.isSecureContext) throw new Error('التنبيهات تعمل فقط عبر رابط https (نطاق المسجد)');
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('لم يُسمح بالإشعارات. فعّلها من إعدادات المتصفح لهذا الموقع');
  const { key, available } = await api(apiBase() + '/api/push/key');
  if (!available) throw new Error('خدمة التنبيهات غير مفعّلة على الخادم');
  const reg = await navigator.serviceWorker.ready;
  const raw = Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - key.length % 4) % 4)), c => c.charCodeAt(0));
  const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: raw });
  await api(apiBase() + '/api/push/subscribe', { method: 'POST', body: { subscription: sub.toJSON(), prefs } });
  localStorage.setItem('pushPrefs', JSON.stringify(prefs)); localStorage.setItem('pushOn', '1');
}
async function pushUnsubscribe() {
  const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
  if (sub) { await api(apiBase() + '/api/push/unsubscribe', { method: 'POST', body: { endpoint: sub.endpoint } }); await sub.unsubscribe(); }
  localStorage.removeItem('pushOn');
}

const adhanAudio = new Audio();
/* إعدادات التنبيه داخل الهاتف (محفوظة في الجهاز) */
const AL = {
  get(k, def) { const v = localStorage.getItem('al_' + k); return v === null ? def : v; },
  set(k, v) { localStorage.setItem('al_' + k, v); },
};
if (localStorage.getItem('adhanInApp') !== null && localStorage.getItem('al_adhan') === null) AL.set('adhan', localStorage.getItem('adhanInApp'));
/* ── أذان خاص بهذا الهاتف (ملف من الهاتف أو تسجيل بالصوت) محفوظ في الجهاز ── */
const AdhanStore = {
  db: null,
  open() {
    if (this.db) return Promise.resolve(this.db);
    return new Promise((ok, ko) => {
      const r = indexedDB.open('masjid-adhan', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('files');
      r.onsuccess = () => { this.db = r.result; ok(this.db); };
      r.onerror = () => ko(r.error);
    });
  },
  async put(key, blob) { const db = await this.open(); return new Promise((ok, ko) => { const t = db.transaction('files', 'readwrite'); t.objectStore('files').put(blob, key); t.oncomplete = ok; t.onerror = () => ko(t.error); }); },
  async get(key) { const db = await this.open(); return new Promise(ok => { const r = db.transaction('files').objectStore('files').get(key); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); }); },
  async del(key) { const db = await this.open(); return new Promise(ok => { const t = db.transaction('files', 'readwrite'); t.objectStore('files').delete(key); t.oncomplete = ok; }); },
};
window.USER_ADHAN = {};
async function loadUserAdhan() {
  for (const k of ['main', 'fajr']) {
    if (window.USER_ADHAN[k]) URL.revokeObjectURL(window.USER_ADHAN[k]);
    try { const b = await AdhanStore.get(k); window.USER_ADHAN[k] = b ? URL.createObjectURL(b) : ''; } catch (e) { window.USER_ADHAN[k] = ''; }
  }
}
if ('indexedDB' in window) loadUserAdhan();
function adhanSrc(k) {
  const s = S.settings, u = window.USER_ADHAN || {};
  return (k === 'fajr' && (u.fajr || s.adhan_fajr_audio)) || u.main || s.adhan_audio
    || (k === 'fajr' && window.ADHAN_FAJR_DEFAULT) || window.ADHAN_DEFAULT || '';
}
function playAdhan(k, quiet) {
  const src = adhanSrc(k);
  if (!src) { if (!quiet) toast('لم يُضف تسجيل الأذان بعد', 'err'); return false; }
  adhanAudio.src = src;
  adhanAudio.play().catch(() => {
    if (k === 'fajr' && src !== (S.settings.adhan_audio || window.ADHAN_DEFAULT)) { adhanAudio.src = S.settings.adhan_audio || window.ADHAN_DEFAULT; adhanAudio.play().catch(() => {}); return; }
    if (!quiet) toast('تعذّر تشغيل الأذان: لم يُرفع ملف الأذان بعد، أو اضغط على الشاشة مرة ثم أعد المحاولة', 'err');
  });
  return true;
}
/* ── مكتبة الأذان: تسجيلات حرّة الترخيص من ويكيميديا كومنز (تُنزَّل مرة واحدة ثم تعمل دون إنترنت) ── */
const ADHAN_LIB = [
  { id: 'beautiful', name: 'أذان بصوت هادئ', len: '2:34', url: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/b/b0/Beautiful_adhan.ogg/Beautiful_adhan.ogg.mp3',
    credit: 'Adam-synagda — CC0', page: 'https://commons.wikimedia.org/wiki/File:Beautiful_adhan.ogg' },
  { id: 'madinah', name: 'أذان من المدينة المنورة', len: '', url: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/1/1f/Oraci%C3%B3n_Al-Azzan.ogg/Oraci%C3%B3n_Al-Azzan.ogg.mp3',
    credit: 'B9. — ملكية عامة', page: 'https://commons.wikimedia.org/wiki/File:Oraci%C3%B3n_Al-Azzan.ogg' },
  { id: 'fakhri', name: 'أذان بصوت صباح فخري', len: '', url: 'https://upload.wikimedia.org/wikipedia/commons/2/27/Call_to_prayer_by_Sabah_Fakhry.mp3',
    credit: 'Sabah Fakhri — ملكية عامة', page: 'https://commons.wikimedia.org/wiki/File:Call_to_prayer_by_Sabah_Fakhry.mp3' },
  { id: 'azeez', name: 'أذان بصوت عاقب عزيز', len: '', url: 'https://upload.wikimedia.org/wikipedia/commons/7/7d/The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3',
    credit: 'Atcovi — CC0', page: 'https://commons.wikimedia.org/wiki/File:The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3' },
  { id: 'hassan2', name: 'أذان مسجد الحسن الثاني (تسجيل من الساحة)', len: '', url: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/9/9c/Llamada_a_oraci%C3%B3n_Mezquita_Hassan_II.wav/Llamada_a_oraci%C3%B3n_Mezquita_Hassan_II.wav.mp3',
    credit: 'Fraguando — CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Llamada_a_oraci%C3%B3n_Mezquita_Hassan_II.wav' },
];
/* ── نغمات التذكير: نغمات هادئة تُولَّد داخل الهاتف (دون موسيقى ولا إنترنت) + التكبير بالصوت ── */
const TONES = [
  { id: 'soft', name: '🔔 نغمة هادئة', notes: [[784, 0], [988, .28], [1175, .56]], dur: 1.1, gap: 1.4 },
  { id: 'drop', name: '💧 قطرات', notes: [[1320, 0], [990, .22], [1320, .5], [990, .72]], dur: .35, gap: 1.3 },
  { id: 'deep', name: '🌙 نغمة عميقة', notes: [[392, 0], [523, .45]], dur: 1.6, gap: 2 },
  { id: 'pulse', name: '⏰ نبضات خفيفة', notes: [[880, 0], [880, .25], [880, .5]], dur: .16, gap: 1.2 },
  { id: 'takbir', name: '🗣 «الله أكبر» بالصوت', url: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/6/6b/Allahuakbar.opus/Allahuakbar.opus.mp3', credit: 'Bod lnga klang — CC0', page: 'https://commons.wikimedia.org/wiki/File:Allahuakbar.opus' },
  { id: 'takbir2', name: '🗣 «الله أكبر» (صوت ثانٍ)', url: 'https://upload.wikimedia.org/wikipedia/commons/transcoded/6/69/Ar-eg-%D8%A7%D9%84%D9%84%D9%87_%D8%A3%D9%83%D8%A8%D8%B1.oga/Ar-eg-%D8%A7%D9%84%D9%84%D9%87_%D8%A3%D9%83%D8%A8%D8%B1.oga.mp3', credit: 'Assem khidhr — CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Ar-eg-%D8%A7%D9%84%D9%84%D9%87_%D8%A3%D9%83%D8%A8%D8%B1.oga' },
];
// تنزيل تسجيل وحفظه في الهاتف (يعمل بعدها دون إنترنت)
async function fetchToStore(key, url) {
  const r = await fetch(url, { mode: 'cors' });
  if (!r.ok) throw new Error('تعذّر التنزيل (' + r.status + ')');
  const b = await r.blob();
  if (!b.size) throw new Error('الملف فارغ');
  await AdhanStore.put(key, b);
  return b;
}
const toneAudio = new Audio();
let chimeCtx = null;
async function chime(times = 2) {
  const t = TONES.find(x => x.id === AL.get('tone', 'soft')) || TONES[0];
  try { navigator.vibrate && navigator.vibrate([400, 200, 400, 200, 400]); } catch (e) {}
  if (t.url) {   // تكبير بالصوت: من النسخة المحفوظة في الهاتف
    try {
      const b = await AdhanStore.get('tone_' + t.id) || await fetchToStore('tone_' + t.id, t.url);
      toneAudio.src = URL.createObjectURL(b); toneAudio.volume = 1;
      let n = 0; toneAudio.onended = () => { if (++n < times) toneAudio.play().catch(() => {}); };
      await toneAudio.play(); return;
    } catch (e) { /* دون إنترنت ولم يُحفظ بعد: نغمة هادئة بدلها */ }
  }
  const tt = t.notes ? t : TONES[0];
  try {
    chimeCtx = chimeCtx || new (window.AudioContext || window.webkitAudioContext)();
    chimeCtx.resume();
    const vol = +AL.get('chimeVol', '0.8');
    for (let r = 0; r < times; r++) tt.notes.forEach(([f, at]) => {
      const t0 = chimeCtx.currentTime + r * tt.gap + at, o = chimeCtx.createOscillator(), g = chimeCtx.createGain();
      o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(chimeCtx.destination);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.5 * vol, t0 + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t0 + tt.dur);
      o.start(t0); o.stop(t0 + tt.dur + 0.1);
    });
  } catch (e) {}
}
// المتصفح يمنع الصوت قبل أول لمسة: نجهّز الصوت عند أول لمسة للشاشة
document.addEventListener('pointerdown', () => { try { chimeCtx = chimeCtx || new (window.AudioContext || window.webkitAudioContext)(); chimeCtx.resume(); } catch (e) {} }, { once: true });

async function localNotify(title, body, tag, url, important) {
  if (AL.get('notify', '0') !== '1' || !('Notification' in window) || Notification.permission !== 'granted') return;
  const icon = (window.ASSET_BASE || '/static/') === './' ? 'icons/icon-192.png' : '/static/icons/icon-192.png';
  try {
    const reg = await navigator.serviceWorker.ready;
    await reg.showNotification(title, { body, tag, renotify: true, silent: false, requireInteraction: !!important, dir: 'rtl', lang: 'ar', icon, badge: icon,
      vibrate: [400, 200, 400, 200, 400], data: { url: url || './#/prayer' } });
  } catch (e) { try { new Notification(title, { body, icon, silent: false }); } catch (er) {} }
}

routes['/prayer'] = async () => {
  const s = S.settings, n = mosqueNow(s), sch = todaySchedule(s);
  const prefs = pushPrefs(), on = localStorage.getItem('pushOn') === '1';
  const nextP = sch.find(p => p.k !== 'sunrise' && p.adhan > n.mins);
  const week = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(Date.UTC(n.y, n.m - 1, n.d + i));
    week.push([`${AR_DAYS[d.getUTCDay()]} ${d.getUTCDate()}/${d.getUTCMonth() + 1}`, todaySchedule(s, i)]);
  }
  view().innerHTML = `
  <div class="card"><div class="card-h"><h2>🕰 مواقيت الصلاة — ${esc(s.city || '')}</h2></div>
    <p class="hint">${gregText(s)} — ${hijri(s).text}</p>
    <div class="ptimes light">${sch.map(p => `<div class="${nextP && p.k === nextP.k ? 'next' : ''}"><span>${p.name}</span><b>${fmtMin(p.adhan)}</b>
      ${p.iqama ? `<span>الإقامة ${fmtMin(p.iqama)}</span>` : '<span>&nbsp;</span>'}</div>`).join('')}</div>
    <div id="cd" class="countdown"></div>
    ${isRamadan(s) ? `<div class="reply" style="margin-top:12px">🌙 الإمساك ${fmtMin(sch[0].adhan - (+s.imsak_minutes || 10))} — الإفطار ${fmtMin(sch[4].adhan)} — التراويح ${fmtMin(sch[5].iqama + (+s.tarawih_after_isha || 15))}</div>` : ''}
  </div>
  ${(() => { const w = whiteDaysInfo(s); return w ? `<div class="card white-days"><span>🌕</span><div><b>${w.text}</b><small>قال ﷺ: «صيام ثلاثة أيام من كل شهر صيامُ الدهر كلِّه» (متفق عليه)</small></div></div>` : ''; })()}
  <div class="card"><h2>🔔 تنبيهات الصلاة والأذان</h2>
    <label class="check big"><input type="checkbox" id="alAdhan" ${AL.get('adhan', '1') === '1' ? 'checked' : ''}> 📢 رفع الأذان بالصوت عند دخول وقت كل صلاة</label>
    <label class="check big"><input type="checkbox" id="alNotify" ${AL.get('notify', '0') === '1' ? 'checked' : ''}> 🔔 إشعار على الهاتف عند الأذان</label>
    <div class="row" style="margin:6px 0 10px">
      <div class="field" style="margin:0;max-width:260px">${FS('alBefore', 'تذكير قبل الأذان', { 0: 'بدون', 5: 'قبل 5 دقائق', 10: 'قبل 10 دقائق', 15: 'قبل 15 دقيقة', 20: 'قبل 20 دقيقة', 30: 'قبل 30 دقيقة' }, AL.get('before', '10'))}</div>
      <label class="check"><input type="checkbox" id="alChime" ${AL.get('chime', '1') === '1' ? 'checked' : ''}> 🔊 نغمة واهتزاز مع التذكير</label>
      <div class="field" style="margin:0;max-width:240px">${FS('alTone', 'نغمة التذكير', Object.fromEntries(TONES.map(t => [t.id, t.name])), AL.get('tone', 'soft'))}</div>
      <button type="button" class="btn sm" id="alTest">🔔 تجربة التنبيه الآن</button>
    </div>
    <div class="hint" style="background:#fff8e1;padding:8px 10px;border-radius:8px;margin-bottom:8px">ℹ️ داخل التطبيق: يعمل التنبيه والأذان ما دام التطبيق مفتوحاً أو في الخلفية قليلاً.
      ${(typeof server === 'function' ? !server() : false) ? 'وحتى تصلك التنبيهات <b>والهاتف مقفل والتطبيق مغلق</b>، اتصل بخادم مسجدك (🕌 المساجد)، أو أضفها إلى منبّهات تقويم الهاتف:' : 'وعند الاتصال بخادم المسجد تصلك أيضاً والتطبيق مغلق — فعّلها من «تفعيل التنبيهات» أسفله.'}
      <div style="margin-top:6px"><button type="button" class="btn sm gold" id="alIcs">📅 إضافة تنبيهات 30 يوماً إلى تقويم الهاتف</button></div></div>
    <div class="row">${PRAYER5.map(k => `<label class="check"><input type="checkbox" data-alp="${k}" ${AL.get('p_' + k, '1') === '1' ? 'checked' : ''}> ${PRAYERS.find(p => p.k === k).ar}</label>`).join('')}</div>
    <div class="row" style="margin-top:10px"><button class="btn" id="testAdhan">▶ استمع للأذان</button><button class="btn ghost" id="stopAdhan">■ إيقاف</button>
      <a class="btn gold" href="#/adhan-mode">🔔 وضع المنبّه: الأذان في وقته مؤكداً (الهاتف على الشاحن)</a></div>
    <div class="adhan-box">
      <h3>🎙 صوت الأذان</h3>
      <div class="row" style="gap:6px;margin-bottom:8px">
        <label class="check"><input type="radio" name="adhanFor" value="main" checked> لكل الصلوات</label>
        <label class="check"><input type="radio" name="adhanFor" value="fajr"> للفجر فقط («الصلاة خير من النوم»)</label>
      </div>
      <div id="adhanStatus" class="hint"></div>
      <div class="row" style="margin-top:8px">
        <label class="btn primary" style="cursor:pointer">📁 إضافة أذان من الهاتف<input type="file" id="adhanFile" accept="audio/*" hidden></label>
        <button type="button" class="btn gold" id="adhanRec">🎙 تسجيل أذان بصوتي</button>
        <button type="button" class="btn ghost" id="adhanDel">🗑 حذف</button>
      </div>
      <div id="recBox" class="rec-box" hidden><span class="live-dot"></span> جارٍ التسجيل… <b id="recTime" dir="ltr">00:00</b>
        <button type="button" class="btn sm danger" id="recStop">■ إيقاف وحفظ</button></div>
      <p class="hint">الأذان يُحفظ في هاتفك فقط ويعمل دون إنترنت. يمكنك اختيار ملف MP3 لأذان مؤذّن مسجدك، أو تسجيله مباشرة من مكبّر الصوت.</p>
      <h3 style="margin-top:14px">📚 مكتبة الأذان</h3>
      <p class="hint">استمع ثم اضغط «اختيار»: يُنزَّل الأذان مرة واحدة (يحتاج إنترنت) ويُحفظ في هاتفك لما اخترته أعلاه (لكل الصلوات أو للفجر).</p>
      <div class="adhan-lib">${ADHAN_LIB.map(a => `<div class="al-row"><div><b>${esc(a.name)}</b>${a.len ? ` <small>${a.len}</small>` : ''}<div class="hint"><a href="${a.page}" target="_blank" rel="noopener">${esc(a.credit)}</a></div></div>
        <button type="button" class="btn sm" data-alplay="${a.id}">▶</button><button type="button" class="btn sm primary" data-alpick="${a.id}">اختيار</button></div>`).join('')}</div>
      <p class="hint">التسجيلات من <a href="https://commons.wikimedia.org/wiki/Category:Adhan" target="_blank" rel="noopener">ويكيميديا كومنز</a> بتراخيص حرّة (CC0، ملكية عامة، CC BY-SA)، مع ذكر أصحابها.</p>
    </div>
    <hr style="border:0;border-top:1px solid var(--line);margin:16px 0">
    <h3>🌕 تذكير الصيام</h3>
    <label class="check big"><input type="checkbox" id="alWhite" ${AL.get('white', '1') === '1' ? 'checked' : ''}> الأيام البيض (13 و14 و15 من كل شهر هجري) — تذكير في اليوم الذي قبلها وأيامها</label>
    <label class="check big"><input type="checkbox" id="alMonThu" ${AL.get('monthu', '0') === '1' ? 'checked' : ''}> صيام الاثنين والخميس — تذكير في الليلة التي قبلهما</label>
    ${(() => { const nx = nextWhiteDays(s); return nx ? `<p class="hint">الأيام البيض القادمة: <b>${nx.hijri}</b> — ${nx.inDays === 0 ? 'تبدأ اليوم' : nx.inDays === 1 ? 'تبدأ غداً' : 'تبدأ ' + nx.greg}</p>` : ''; })()}
    <p class="hint">⚠️ هذه التنبيهات تعمل والتطبيق مفتوح أو في الخلفية. ${window.NO_PUSH ? 'لتصلك والهاتف مقفل والتطبيق مغلق تماماً، يجب ربط التطبيق بخادم المسجد.' : 'ولتصلك والتطبيق مغلق تماماً فعّل «التنبيهات عبر الإنترنت» أسفله.'}</p>
  </div>
  ${window.NO_PUSH ? '' : `
  <div class="card"><h2>📡 التنبيهات عبر الإنترنت (والتطبيق مغلق)</h2>
    <p class="hint">يرسلها خادم المسجد عند كل أذان، وفي الأيام البيض، ومع أخبار المسجد — حتى والهاتف مقفل.</p>
    <div class="row">${PRAYER5.map(k => `<label class="check"><input type="checkbox" data-pr="${k}" ${prefs.prayers.includes(k) ? 'checked' : ''}> ${PRAYERS.find(p => p.k === k).ar}</label>`).join('')}</div>
    <div class="row" style="margin-top:8px">
      <label class="check"><input type="checkbox" id="atAdhan" ${prefs.at_adhan ? 'checked' : ''}> عند الأذان</label>
      <div class="field" style="margin:0;max-width:220px">${FS('before', '', { 0: 'بدون تذكير مسبق', 5: 'تذكير قبل 5 دقائق', 10: 'تذكير قبل 10 دقائق', 15: 'تذكير قبل 15 دقيقة', 30: 'تذكير قبل 30 دقيقة' }, prefs.before).replace('<label></label>', '')}</div>
      <label class="check"><input type="checkbox" id="whiteN" ${prefs.white_days !== false ? 'checked' : ''}> الأيام البيض</label>
      <label class="check"><input type="checkbox" id="newsN" ${prefs.news ? 'checked' : ''}> أخبار المسجد</label>
    </div>
    <div class="row" style="margin-top:12px"><button class="btn primary" id="pushOn">${on ? '💾 حفظ التفضيلات' : '🔔 تفعيل التنبيهات عبر الإنترنت'}</button>
      ${on ? '<button class="btn ghost" id="pushOff">إيقاف</button>' : ''}</div>
  </div>`}
  <div class="card"><h2>📅 مواقيت الأسبوع</h2><div class="tbl-wrap"><table><tr><th>اليوم</th>${PRAYERS.map(p => `<th>${p.ar}</th>`).join('')}</tr>
    ${week.map(([d, w]) => `<tr><td><b>${d}</b></td>${w.map(p => `<td>${fmtMin(p.adhan)}</td>`).join('')}</tr>`).join('')}</table></div></div>`;
  const tick = () => {
    const el = document.getElementById('cd'); if (!el) return clearInterval(t);
    const now = mosqueNow(s), sec = now.mins * 60 + now.secs;
    let nx = todaySchedule(s).find(p => p.k !== 'sunrise' && p.adhan * 60 > sec), rem;
    if (nx) rem = nx.adhan * 60 - sec; else { nx = todaySchedule(s, 1)[0]; rem = 86400 - sec + nx.adhan * 60; }
    el.innerHTML = `أذان <b>${nx.name}</b> بعد <b dir="ltr">${pad(Math.floor(rem / 3600))}:${pad(Math.floor(rem % 3600 / 60))}:${pad(rem % 60)}</b>`;
  };
  const t = setInterval(tick, 1000); tick();
  const collect = () => ({ prayers: [...view().querySelectorAll('[data-pr]:checked')].map(c => c.dataset.pr), before: +view().querySelector('select[name=before]').value,
    at_adhan: $('#atAdhan').checked, news: $('#newsN').checked, white_days: $('#whiteN').checked });
  if ($('#pushOn')) $('#pushOn').onclick = async () => { try { await pushSubscribe(collect()); toast('تم تفعيل التنبيهات ✔'); router(); } catch (e) { toast(e.message, 'err'); } };
  const off = $('#pushOff'); if (off) off.onclick = async () => { await pushUnsubscribe(); toast('أُوقفت التنبيهات'); router(); };
  $('#alAdhan').onchange = e => { AL.set('adhan', e.target.checked ? '1' : '0'); if (e.target.checked) toast('سيُرفع الأذان عند دخول الوقت والتطبيق مفتوح'); };
  $('#alNotify').onchange = async e => {
    if (e.target.checked) {
      if (!('Notification' in window)) { toast('متصفحك لا يدعم الإشعارات. على آيفون ثبّت التطبيق أولاً', 'err'); e.target.checked = false; return; }
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { toast('لم يُسمح بالإشعارات، فعّلها من إعدادات المتصفح لهذا الموقع', 'err'); e.target.checked = false; return; }
      AL.set('notify', '1'); localNotify(S.settings.mosque_name || 'مسجد', '✅ تم تفعيل تنبيهات الصلاة', 'test');
    } else AL.set('notify', '0');
  };
  view().querySelector('select[name=alBefore]').onchange = e => AL.set('before', e.target.value);
  $('#alChime').onchange = e => AL.set('chime', e.target.checked ? '1' : '0');
  view().querySelector('select[name=alTone]').onchange = async e => {
    AL.set('tone', e.target.value);
    const t = TONES.find(x => x.id === e.target.value);
    if (t && t.url && !(await AdhanStore.get('tone_' + t.id).catch(() => null))) {
      try { await fetchToStore('tone_' + t.id, t.url); toast('✔ حُفظت النغمة في هاتفك'); } catch (er) { toast('تحتاج إنترنت مرة واحدة لتنزيل هذه النغمة', 'err'); }
    }
    chime(1);
  };
  $('#alTest').onclick = async () => {
    chime(2); toast('⏰ هكذا يكون التذكير قبل الأذان');
    if (AL.get('notify', '0') !== '1') toast('فعّل «🔔 إشعار على الهاتف» ليظهر الإشعار أيضاً', 'err');
    else localNotify(S.settings.mosque_name || 'مسجد', '⏰ تجربة: بقي 10 دقائق على أذان الصلاة', 'test-' + Date.now());
  };
  $('#alIcs').onclick = () => downloadPrayerIcs();
  view().querySelectorAll('[data-alp]').forEach(c => c.onchange = () => AL.set('p_' + c.dataset.alp, c.checked ? '1' : '0'));
  $('#alWhite').onchange = e => AL.set('white', e.target.checked ? '1' : '0');
  $('#alMonThu').onchange = e => AL.set('monthu', e.target.checked ? '1' : '0');
  $('#testAdhan').onclick = () => playAdhan(nextP ? nextP.k : 'dhuhr');
  // ── إضافة / تسجيل / حذف الأذان ──
  const which = () => view().querySelector('input[name=adhanFor]:checked').value;
  const status = async () => {
    const el = document.getElementById('adhanStatus'); if (!el) return;
    const m = await AdhanStore.get('main').catch(() => null), f = await AdhanStore.get('fajr').catch(() => null);
    const mosque = s.adhan_audio ? 'أذان المسجد' : '';
    const libName = k => { const a = ADHAN_LIB.find(x => x.id === AL.get('lib_' + k, '')); return a ? '✔ ' + a.name : '✔ أذانك الخاص'; };
    el.innerHTML = `الأذان العام: <b>${m ? libName('main') : (mosque || '<span style="color:var(--red)">لا يوجد — اختر من المكتبة أسفله أو أضف أذاناً</span>')}</b>
      — أذان الفجر: <b>${f ? libName('fajr') : (s.adhan_fajr_audio ? 'أذان المسجد' : 'نفس الأذان العام')}</b>`;
  };
  status();
  const save = async (blob, how) => {
    if (!blob || !blob.size) return toast('الملف فارغ', 'err');
    if (blob.size > 15 * 1024 * 1024) return toast('الملف كبير جداً (أكثر من 15 ميغا)', 'err');
    const k = which();
    await AdhanStore.put(k, blob); AL.set('lib_' + k, ''); await loadUserAdhan(); await status();
    toast(`✔ تم حفظ ${how} ${k === 'fajr' ? 'لأذان الفجر' : 'لكل الصلوات'}`);
    adhanAudio.src = window.USER_ADHAN[k]; adhanAudio.play().catch(() => {});
  };
  // مكتبة الأذان: استماع واختيار
  view().querySelectorAll('[data-alplay]').forEach(b => b.onclick = () => {
    const a = ADHAN_LIB.find(x => x.id === b.dataset.alplay);
    if (adhanAudio.dataset.lib === a.id && !adhanAudio.paused) { adhanAudio.pause(); b.textContent = '▶'; return; }
    view().querySelectorAll('[data-alplay]').forEach(x => x.textContent = '▶');
    adhanAudio.src = a.url; adhanAudio.dataset.lib = a.id; b.textContent = '⏸';
    adhanAudio.play().catch(() => { b.textContent = '▶'; toast('تعذّر التشغيل: تحقّق من الإنترنت', 'err'); });
  });
  view().querySelectorAll('[data-alpick]').forEach(b => b.onclick = async () => {
    const a = ADHAN_LIB.find(x => x.id === b.dataset.alpick), k = which();
    b.disabled = true; b.textContent = '⏳';
    try {
      await fetchToStore(k, a.url); AL.set('lib_' + k, a.id);
      await loadUserAdhan(); await status();
      toast(`✔ «${a.name}» ${k === 'fajr' ? 'لأذان الفجر' : 'لكل الصلوات'} — محفوظ في هاتفك`);
    } catch (er) { toast(er.message + ' — تحقّق من الإنترنت', 'err'); }
    b.disabled = false; b.textContent = 'اختيار';
  });
  $('#adhanFile').onchange = e => { const f = e.target.files[0]; if (f) save(f, 'الأذان'); e.target.value = ''; };
  $('#adhanDel').onclick = async () => {
    const k = which();
    if (!confirm(k === 'fajr' ? 'حذف أذان الفجر الخاص؟' : 'حذف الأذان الخاص؟')) return;
    await AdhanStore.del(k); AL.set('lib_' + k, ''); await loadUserAdhan(); await status(); toast('تم الحذف');
  };
  let rec = null, recStream = null, recTimer = null;
  $('#adhanRec').onclick = async () => {
    if (!navigator.mediaDevices || !window.MediaRecorder) return toast('التسجيل غير مدعوم في هذا المتصفح، استعمل «إضافة أذان من الهاتف»', 'err');
    try { recStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } }); }
    catch (e) { return toast('اسمح للتطبيق باستعمال الميكروفون', 'err'); }
    const mime = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', ''].find(t => !t || MediaRecorder.isTypeSupported(t));
    rec = new MediaRecorder(recStream, mime ? { mimeType: mime, audioBitsPerSecond: 96000 } : undefined);
    const chunks = []; rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    rec.onstop = () => { recStream.getTracks().forEach(t => t.stop()); clearInterval(recTimer); $('#recBox').hidden = true; $('#adhanRec').disabled = false;
      save(new Blob(chunks, { type: rec.mimeType || 'audio/webm' }), 'التسجيل'); };
    rec.start(1000);
    const t0 = Date.now(); $('#recBox').hidden = false; $('#adhanRec').disabled = true;
    recTimer = setInterval(() => { const x = Math.floor((Date.now() - t0) / 1000); const el = document.getElementById('recTime'); if (!el) return clearInterval(recTimer);
      el.textContent = `${pad(Math.floor(x / 60))}:${pad(x % 60)}`; if (x >= 300) rec.stop(); }, 500);
  };
  $('#recStop').onclick = () => { if (rec && rec.state === 'recording') rec.stop(); };
  $('#stopAdhan').onclick = () => adhanAudio.pause();
};

/* ── محرّك التنبيهات داخل الهاتف: الأذان، التذكير قبله، الأيام البيض، الاثنين والخميس ── */
const fired = new Set();
function once(key, fn) {
  if (fired.has(key) || localStorage.getItem('al_fired_' + key)) return;
  fired.add(key); try { localStorage.setItem('al_fired_' + key, '1'); } catch (e) {} fn();
}
// تنظيف مفاتيح الأيام السابقة
try { const today = new Date().toDateString(); if (localStorage.getItem('al_fired_day') !== today) { Object.keys(localStorage).filter(k => k.startsWith('al_fired_')).forEach(k => localStorage.removeItem(k)); localStorage.setItem('al_fired_day', today); } } catch (e) {}
// الهاتف يبطئ المؤقتات أحياناً: نقبل التنبيه إذا فاتت لحظته بثلاث دقائق على الأكثر
const due = (now, target) => now >= target && now - target <= 3;
function alertTick() {
  const s = S.settings; if (!s || !s.latitude) return;
  const n = mosqueNow(s), day = `${n.y}-${n.m}-${n.d}`, name = s.mosque_name || 'مسجد';
  const sch = todaySchedule(s), before = +AL.get('before', '10');
  for (const p of sch) {
    if (p.k === 'sunrise' || AL.get('p_' + p.k, '1') !== '1') continue;
    if (due(n.mins, p.adhan)) once(`${day}-${p.k}-adhan`, () => {
      toast(`🕌 حان الآن موعد أذان ${p.name}`);
      if (!(AL.get('adhan', '1') === '1' && playAdhan(p.k, true))) chime(3);
      localNotify(name, `🕌 حان الآن موعد أذان ${p.name}` + (p.iqDelay ? ` — الإقامة بعد ${p.iqDelay} دقيقة` : ''), 'prayer-' + p.k, './#/adhan?k=' + p.k, true);
    });
    else if (before && due(n.mins, p.adhan - before) && n.mins < p.adhan) once(`${day}-${p.k}-before`, () => {
      const left = p.adhan - n.mins;
      toast(`⏰ بقي ${left} دقائق على أذان ${p.name}`);
      if (AL.get('chime', '1') === '1') chime(2);
      localNotify(name, `⏰ بقي ${left} دقائق على أذان ${p.name}`, 'before-' + p.k);
    });
  }
  // تذكير الصيام بعد صلاة المغرب (بداية الليلة الهجرية)، أو عند فتح التطبيق بعدها
  const afterMaghrib = n.mins >= sch[4].adhan + 10;
  if (AL.get('white', '1') === '1') {
    const w = whiteDaysInfo(s);
    if (w && w.kind === 'tomorrow' && afterMaghrib) onceDay(`white-${day}`, () => { toast('🌕 ' + w.text); localNotify(name, '🌕 ' + w.text, 'white', './#/prayer'); });
    if (w && w.kind === 'today' && n.mins < sch[4].adhan) onceDay(`white-today-${day}`, () => toast('🌕 ' + w.text));
  }
  if (AL.get('monthu', '0') === '1' && afterMaghrib && (n.dow === 0 || n.dow === 3)) {
    const d = n.dow === 0 ? 'الاثنين' : 'الخميس';
    onceDay(`monthu-${day}`, () => { const t = `غداً ${d} — يُستحب صيامه، تُعرض فيه الأعمال على الله`; toast('🌙 ' + t); localNotify(name, t, 'monthu', './#/prayer'); });
  }
}
function onceDay(key, fn) { if (localStorage.getItem('al_done_' + key)) return; localStorage.setItem('al_done_' + key, '1'); fn(); }
setInterval(alertTick, 5000);
setTimeout(alertTick, 3000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') alertTick(); });

/* تنبيهات تعمل والتطبيق مغلق دون خادم: ملف تقويم (ics) فيه مواقيت 30 يوماً مع منبّه قبل الأذان وعنده */
function downloadPrayerIcs() {
  const s = S.settings, before = +AL.get('before', '10'), n = mosqueNow(s), tz = +s.timezone || 1;
  const pad2 = x => String(x).padStart(2, '0');
  const stamp = (y, m, d, mins) => { // وقت المسجد ← توقيت عالمي UTC
    const t = new Date(Date.UTC(y, m - 1, d, 0, mins - tz * 60));
    return `${t.getUTCFullYear()}${pad2(t.getUTCMonth() + 1)}${pad2(t.getUTCDate())}T${pad2(t.getUTCHours())}${pad2(t.getUTCMinutes())}00Z`;
  };
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Masjid//Prayer//AR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:مواقيت الصلاة — ' + (s.mosque_name || 'المسجد')];
  for (let i = 0; i < 30; i++) {
    const d = new Date(Date.UTC(n.y, n.m - 1, n.d + i)), y = d.getUTCFullYear(), m = d.getUTCMonth() + 1, dd = d.getUTCDate();
    for (const p of todaySchedule(s, i)) {
      if (p.k === 'sunrise' || AL.get('p_' + p.k, '1') !== '1') continue;
      L.push('BEGIN:VEVENT', `UID:${y}${m}${dd}-${p.k}@masjid`, `DTSTAMP:${stamp(n.y, n.m, n.d, n.mins)}`, `DTSTART:${stamp(y, m, dd, p.adhan)}`,
        `DTEND:${stamp(y, m, dd, p.adhan + 10)}`, `SUMMARY:🕌 أذان ${p.name}`, `DESCRIPTION:${s.mosque_name || ''}${p.iqama ? ' — الإقامة ' + fmtMin(p.iqama) : ''}`,
        'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:أذان ${p.name}`, 'TRIGGER:PT0M', 'END:VALARM');
      if (before) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:بقي ${before} دقائق على أذان ${p.name}`, `TRIGGER:-PT${before}M`, 'END:VALARM');
      L.push('END:VEVENT');
    }
  }
  L.push('END:VCALENDAR');
  const blob = new Blob([L.join('\r\n')], { type: 'text/calendar' }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'mawaqit-salat.ics'; document.body.appendChild(a); a.click(); a.remove();
  toast('افتح الملف المنزَّل واختر «التقويم» لإضافة التنبيهات (أعد ذلك كل شهر)');
}
