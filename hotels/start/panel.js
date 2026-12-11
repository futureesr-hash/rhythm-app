/* ===== ريزم للفنادق — بدء فندق حقيقي =====
   الشيب اللي فوق بيبدّل بين الفنادق الموجودة بس. الخانة دي بتعمل فندق جديد
   وتشيل البيانات التجريبية، وبتفتح شاشة البداية كل مرة لو لسه مفيش فندق حقيقي. */
(function () {
  const T = () => window.__T;
  const el = (id) => document.getElementById(id);

  function activeHotel() {
    const d = T().data;
    const id = (d.settings || {}).currentHotelId;
    return (d.hotels || []).find((h) => h.id === id) || (d.hotels || [])[0] || null;
  }
  const isDemo = (h) => h && (h.id === 'hotel-demo' || /تجريبي/.test(h.name || ''));

  function realHotels() {
    return (T().data.hotels || []).filter((h) => !isDemo(h));
  }

  function paint() {
    const box = el('startBody');
    if (!box) return;
    const h = activeHotel();
    const demoOnly = !realHotels().length;
    const status = el('startStatus');
    if (status) {
      status.textContent = h
        ? isDemo(h)
          ? 'إنت دلوقتي على البيانات التجريبية. ابدأ فندقك الحقيقي من هنا.'
          : `الفندق الحالي: ${h.name} (كود ${h.code})`
        : 'مفيش فندق. ابدأ بفندقك الحقيقي.';
    }
    box.innerHTML =
      `<div class="arow" style="flex-wrap:wrap"><button class="primary" id="startNewBtn">${demoOnly ? 'ابدأ فندق حقيقي' : 'إضافة فندق تاني'}</button></div>` +
      (demoOnly && h && isDemo(h) ? '<p class="sign-meta" style="margin-top:8px">البيانات التجريبية هتتشال تلقائي لما تعمل فندقك (لو مفيش عليها يافطات مسجّلة).</p>' : '') +
      '<div id="startForm"></div>';
    const keep = el('startForm');
    if (keep && keep.dataset.open === '1') { /* سيب الفورم مفتوح لو المستخدم بيكتب */ }
    el('startNewBtn').onclick = form;
  }

  function form() {
    const h = activeHotel();
    const zones = (h && h.zones && h.zones.length ? h.zones : []).slice();
    el('startForm').innerHTML =
      `<div style="margin-top:12px">
         <label>اسم الفندق<input id="stName" placeholder="مثال: فندق شرم الشيخ"></label>
         <label style="margin-top:8px">كود الفندق (اختياري)<input id="stCode" maxlength="6" placeholder="SHM"></label>
         <button class="primary" id="stGo" style="margin-top:10px">حفظ وابدأ</button>
       </div>`;
    el('stName').focus();
    el('stGo').onclick = () => {
      const d = T().data;
      const name = (el('stName').value || '').trim();
      if (!name) return T().toast('اكتب اسم الفندق');
      let code = (el('stCode').value || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (!code) code = (name.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 5) || 'HTL' + Math.floor(100 + Math.random() * 900));
      if ((d.hotels || []).some((x) => (x.code || '').toUpperCase() === code)) return T().toast('كود الفندق مستخدم بالفعل');
      const id = crypto.randomUUID ? crypto.randomUUID() : String(Date.now());
      d.hotels = d.hotels || [];
      d.hotels.push({ id, name, code, zones: zones.length ? zones : ['المدخل واللوبي'] });
      d.settings = d.settings || {};
      d.settings.currentHotelId = id;
      d.settings.welcomed = true;
      d.settings.useDemo = false;
      /* شيل الفندق التجريبي لو مفيش عليه يافطات */
      const demo = d.hotels.filter(isDemo);
      demo.forEach((dh) => {
        const hasSigns = (d.signs || []).some((s) => s.hotelId === dh.id);
        const hasOther = (d.designs || []).some((x) => x.hotelId === dh.id) || (d.wos || []).some((x) => x.hotelId === dh.id);
        if (!hasSigns && !hasOther) d.hotels = d.hotels.filter((x) => x.id !== dh.id);
      });
      T().db.write(d);
      T().render();
      const sel = el('hotelSwitch');
      if (sel) {
        sel.value = id;
        sel.dispatchEvent(new Event('change'));
      }
      T().toast('تم إنشاء الفندق — ابدأ الحصر');
      const f = el('startForm');
      if (f) f.innerHTML = '';
      paint();
    };
  }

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

  /* شاشة البداية تفتح كل مرة لو لسه مفيش فندق حقيقي */
  function welcomeIfDemoOnly() {
    const w = el('welcome');
    if (!w) return;
    if (realHotels().length) return;
    setTimeout(() => {
      w.classList.add('open');
      const inp = el('wHotel');
      if (inp) inp.focus();
    }, 900);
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
    welcomeIfDemoOnly();
    const ws = el('wStart');
    if (ws && !ws.dataset.hooked) {
      const prev = ws.onclick;
      ws.dataset.hooked = '1';
      ws.onclick = function (e) {
        if (prev) prev.call(this, e);
        setTimeout(() => { try { cleanupDemo(); } catch (_) {} }, 400);
      };
    }
  }
  window.__start = { paint, realHotels };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 700));
  else setTimeout(boot, 700);
})();
