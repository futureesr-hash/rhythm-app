/* ===== ريزم للفنادق — النسخة مقفولة على فندق واحد =====
   الفندق بيكتب اسمه في شاشة البداية ويعمل فندقه بنفسه.
   بعد كده بيعمل كود من الإعدادات ويديه لمهندسينه، وكلهم ينضموا على نفس الحصر.
   مفيش إضافة فندق تاني ولا قايمة فنادق: الشيب فوق شمال باسم الفندق بس. */
(function () {
  const T = () => window.__T;
  const el = (id) => document.getElementById(id);

  const isDemo = (h) => h && (h.id === 'hotel-demo' || /تجريبي/.test(h.name || ''));
  function realHotels() {
    return (T().data.hotels || []).filter((h) => !isDemo(h));
  }
  function activeHotel() {
    const d = T().data;
    const id = (d.settings || {}).currentHotelId;
    return realHotels().find((h) => h.id === id) || realHotels()[0] || null;
  }
  const connected = () => {
    try {
      return !!window.__sync.state().token;
    } catch (e) {
      return false;
    }
  };

  /* ---------- الشيب: اسم الفندق بس، من غير قايمة ---------- */
  function lockChip() {
    const sel = el('hotelSwitch');
    if (!sel) return;
    sel.style.display = 'none';
    let chip = el('hotelChip');
    if (!chip) {
      chip = document.createElement('div');
      chip.id = 'hotelChip';
      chip.style.cssText =
        'display:flex;align-items:center;gap:6px;max-width:44vw;padding:0 14px;height:42px;border-radius:12px;' +
        'border:1px solid var(--line,#e3e9e3);background:#fff;color:#22331f;font-weight:700;font-size:13px;' +
        'justify-content:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
      sel.parentNode.insertBefore(chip, sel);
    }
    const h = activeHotel();
    if (!h) {
      chip.style.display = 'none';
      return;
    }
    chip.style.display = 'flex';
    chip.textContent = h.name;
    chip.title = h.name;
  }

  /* ---------- خانة الفندق في الإعدادات ---------- */
  function goSync(which) {
    T().navigate('settings');
    setTimeout(() => {
      const card = el('syncStatus');
      if (card && card.scrollIntoView) card.scrollIntoView({ block: 'center' });
      try {
        if (which === 'create') window.__sync.formCreate();
        else window.__sync.formJoin();
      } catch (e) {}
    }, 350);
  }

  function paint() {
    const box = el('startBody');
    if (!box) return;
    const h = activeHotel();
    const on = connected();
    const status = el('startStatus');
    if (status) {
      let rc = '';
      try { rc = on ? window.__sync.state().code || '' : ''; } catch (e) {}
      const shown = rc && rc.length === 8 ? rc.slice(0, 4) + '-' + rc.slice(4) : rc;
      status.textContent = h ? (shown ? `${h.name} — كود ${shown}` : h.name) : 'لسه مفيش فندق على الجهاز ده.';
    }
    let html = '';
    if (!h) {
      html =
        '<div class="arow" style="flex-wrap:wrap"><button class="primary" id="startNewBtn">ابدأ فندقك</button></div>' +
        '<p class="sign-meta" style="margin-top:8px">اكتب اسم الفندق في شاشة البداية وابدأ الحصر.</p>';
    } else if (!on) {
      html =
        '<p class="sign-meta">اعمل كود للفندق وابعته لمهندسينك، وكلهم ينضموا على نفس الحصر. عدد المهندسين مفتوح.</p>' +
        '<div class="arow" style="flex-wrap:wrap">' +
        '<button class="primary" id="startCreateBtn">اعمل كود الفندق</button>' +
        '<button class="secondary" id="startJoinBtn">انضم بكود فندق</button></div>';
    } else {
      html = '<p class="sign-meta">الحصر بيوصل لكل الأجهزة اللي انضمت بنفس الكود. عدد المهندسين مفتوح.</p>';
    }
    box.innerHTML = html + '<div id="startForm"></div>';
    if (el('startNewBtn')) el('startNewBtn').onclick = openWelcome;
    if (el('startCreateBtn')) el('startCreateBtn').onclick = () => goSync('create');
    if (el('startJoinBtn')) el('startJoinBtn').onclick = () => goSync('join');
  }
  window.__hotelPaint = paint;

  function mount() {
    const view = el('view-settings');
    if (!view || el('startPanel')) return;
    const panel = document.createElement('div');
    panel.className = 'panel';
    panel.id = 'startPanel';
    panel.innerHTML = '<h2>الفندق</h2><p class="sign-meta" id="startStatus">…</p><div id="startBody"></div>';
    const first = view.querySelector('.panel');
    if (first && first.parentNode === view) view.insertBefore(panel, first);
    else view.appendChild(panel);
    paint();
  }

  /* ---------- شاشة البداية: اسم الفندق ---------- */
  function openWelcome() {
    const w = el('welcome');
    if (!w) return;
    w.classList.add('open');
    const inp = el('wHotel');
    if (inp) inp.focus();
  }

  function welcomeIfNeeded() {
    if (realHotels().length) return;
    setTimeout(() => {
      if (realHotels().length) return;
      openWelcome();
    }, 900);
  }

  /* أزرار «شوف مثال جاهز» و«احجز عرض توضيحي» — تفتح مثال جاهز أو واتساب ريزم */
  function wireCta() {
    const wa = window.__bookWa ? window.__bookWa() : 'https://wa.me/201278796494';
    ['wBook', 'bookBtn'].forEach((id) => { const a = el(id); if (a) a.href = wa; });
    ['wBookNum', 'bookNum2'].forEach((id) => { const a = el(id); if (a) a.href = 'https://wa.me/201278796494'; });
    const openDemo = () => { try { if (window.__openDemo) window.__openDemo(); } catch (e) {} };
    ['wDemo', 'demoBtn'].forEach((id) => {
      const b = el(id);
      if (!b || b.dataset.cta) return;
      b.dataset.cta = '1';
      b.onclick = openDemo;
    });
  }

  /* شيل «تخطي ببيانات تجريبية» وضيف طريق الانضمام لمهندس جاي بكود */
  function tuneWelcome() {
    const skip = el('wSkip');
    if (skip) skip.remove();
    /* لوجو الفندق: الخانة تحت العنوان مش جنبه */
    const logo = el('wLogo');
    const lab = logo && logo.closest('label');
    if (lab) {
      lab.style.cssText = 'display:block;text-align:right;margin-top:10px';
      const fb = lab.querySelector('.file-btn');
      if (fb) fb.style.cssText = 'display:block;width:100%;margin-top:6px;text-align:center';
    }
    const start = el('wStart');
    if (!start || el('wJoinLink')) return;
    const a = document.createElement('button');
    a.className = 'text-btn';
    a.id = 'wJoinLink';
    a.style.cssText = 'width:100%;margin-top:10px;min-height:40px';
    a.textContent = 'عندك كود فندق؟ انضم بيه';
    a.onclick = () => {
      const w = el('welcome');
      if (w) w.classList.remove('open');
      goSync('join');
    };
    start.parentNode.insertBefore(a, start.nextSibling);
  }

  /* نفس التنظيف لو بدأ من شاشة البداية */
  function cleanupDemo() {
    const d = T().data;
    if (!realHotels().length) return;
    const demo = (d.hotels || []).filter(isDemo);
    let changed = false;
    demo.forEach((dh) => {
      const used = (d.signs || []).some((s) => s.hotelId === dh.id) ||
        (d.designs || []).some((x) => x.hotelId === dh.id) ||
        (d.wos || []).some((x) => x.hotelId === dh.id);
      if (!used) { d.hotels = d.hotels.filter((x) => x.id !== dh.id); changed = true; }
    });
    if (changed) { T().db.write(d); T().render(); paint(); }
  }

  function boot() {
    mount();
    lockChip();
    tuneWelcome();
    wireCta();
    welcomeIfNeeded();
    const ws = el('wStart');
    if (ws && !ws.dataset.hooked) {
      const prev = ws.onclick;
      ws.dataset.hooked = '1';
      ws.onclick = function (e) {
        if (prev) prev.call(this, e);
        setTimeout(() => { try { cleanupDemo(); lockChip(); } catch (_) {} }, 400);
      };
    }
    const r = T().render;
    T().render = function () {
      r();
      try {
        lockChip();
        paint();
        wireCta();
        if (window.__refreshShareHotels) window.__refreshShareHotels();
      } catch (e) {}
    };
  }
  window.__start = { paint, realHotels, openWelcome };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 700));
  else setTimeout(boot, 700);
})();
