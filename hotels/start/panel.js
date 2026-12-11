/* ===== ريزم للفنادق — النسخة مقفولة على فندق واحد =====
   مفيش إنشاء فندق من جوه نسخة الفنادق. الطريق الوحيد: كود الفندق + الرقم السري من ريزم.
   الشيب فوق شمال بيعرض اسم الفندق بس، من غير قايمة. */
(function () {
  const T = () => window.__T;
  const el = (id) => document.getElementById(id);

  function activeHotel() {
    const d = T().data;
    const id = (d.settings || {}).currentHotelId;
    return (d.hotels || []).find((h) => h.id === id) || (d.hotels || [])[0] || null;
  }
  const connected = () => {
    try {
      return !!window.__sync.state().token;
    } catch (e) {
      return false;
    }
  };

  /* ---------- الشيب: اسم الفندق بس ---------- */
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
        'justify-content:center;' +
        'white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
      sel.parentNode.insertBefore(chip, sel);
    }
    const h = activeHotel();
    if (!h || !connected()) {
      chip.style.display = 'none';
      return;
    }
    chip.style.display = 'flex';
    chip.textContent = h.name;
    chip.title = `${h.name} — كود ${h.code}`;
  }

  /* ---------- شاشة البداية = انضمام بكود ---------- */
  function welcomeJoin() {
    const w = el('welcome');
    if (!w) return;
    const box = w.querySelector('section') || w;
    box.innerHTML =
      '<h2>أهلاً بيك في ريزم للفنادق</h2>' +
      '<p>اكتب كود الفندق والرقم السري اللي جابهم لك ريزم، وهتشوف حصر الفندق على جهازك.</p>' +
      '<label style="text-align:right;display:block;margin-top:14px">كود الفندق' +
      '<input id="wjCode" placeholder="8 حروف" autocapitalize="characters" style="width:100%;margin-top:6px;min-height:46px;text-transform:uppercase"></label>' +
      '<label style="text-align:right;display:block;margin-top:10px">الرقم السري' +
      '<input id="wjPin" inputmode="numeric" type="password" autocomplete="off" style="width:100%;margin-top:6px;min-height:46px"></label>' +
      '<button class="primary" id="wjGo" style="width:100%;margin-top:14px;min-height:48px">انضم بكود الفندق</button>' +
      '<p class="sign-meta" id="wjMsg" style="margin-top:10px;min-height:18px"></p>' +
      '<button class="secondary" id="wjLater" style="width:100%;margin-top:6px;min-height:44px">بعدين — التطبيق شغال أوفلاين</button>';
    el('wjGo').onclick = async () => {
      const code = (el('wjCode').value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      const pin = (el('wjPin').value || '').replace(/\D/g, '');
      const msg = el('wjMsg');
      if (code.length < 6) return (msg.textContent = 'اكتب كود الفندق صح');
      if (pin.length < 4) return (msg.textContent = 'اكتب الرقم السري');
      msg.textContent = 'بيتم الانضمام…';
      try {
        await window.__sync.join(code, pin);
        w.classList.remove('open');
        msg.textContent = '';
        paint();
        lockChip();
        T().toast('تم الانضمام للفندق');
      } catch (e) {
        const m = String(e.message || e);
        msg.textContent =
          m === 'wrong_pin' ? 'الرقم السري غلط' : m === 'not_found' ? 'الكود مش موجود — راجع ريزم' : m === 'offline' ? 'محتاج نت للانضمام' : 'مقدرتش أنضم: ' + m;
      }
    };
    el('wjLater').onclick = () => w.classList.remove('open');
  }

  /* ---------- خانة الفندق في الإعدادات ---------- */
  function paint() {
    const box = el('startBody');
    if (!box) return;
    const h = activeHotel();
    const on = connected();
    const status = el('startStatus');
    if (status) {
      status.textContent = on && h ? `${h.name} — كود ${h.code}` : 'مش متصل بفندق. الكود والرقم السري بيجوا من ريزم.';
    }
    box.innerHTML =
      (on
        ? '<p class="sign-meta">الحصر بيوصل لكل الأجهزة اللي انضمت بنفس الكود. عدد المهندسين مفتوح.</p>' +
          '<div class="arow" style="flex-wrap:wrap"><button class="secondary" id="startSwitchBtn">تغيير الفندق</button></div>'
        : '<div class="arow" style="flex-wrap:wrap"><button class="primary" id="startJoinBtn">انضم بكود الفندق</button></div>') +
      '<div id="startForm"></div>';
    if (on) {
      el('startSwitchBtn').onclick = async () => {
        if (!confirm('تغيير الفندق هيفصل الجهاز عن الفندق الحالي. البيانات المحلية هتتشال لما تنضم للفندق الجديد. نكمل؟')) return;
        try {
          await fetch;
        } catch (e) {}
        const s = window.__sync.state();
        try {
          await fetch((localStorage.getItem('rhythmSyncApi') || 'https://rhythm-hotels-sync.kareem-wahba.workers.dev').replace(/\/$/, '') + '/api/leave', {
            method: 'POST',
            headers: { 'content-type': 'application/json', authorization: 'Bearer ' + s.token },
            body: '{}',
          });
        } catch (e) {}
        window.__sync.reset();
        const w = el('welcome');
        if (w) {
          welcomeJoin();
          w.classList.add('open');
        }
        paint();
      };
    } else {
      el('startJoinBtn').onclick = () => {
        const w = el('welcome');
        if (w) {
          welcomeJoin();
          w.classList.add('open');
        }
      };
    }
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

  /* شاشة الانضمام تفتح لحد ما الجهاز يبقى متصل بفندق */
  function welcomeIfNeeded() {
    if (connected()) return;
    setTimeout(() => {
      const w = el('welcome');
      if (!w || connected()) return;
      welcomeJoin();
      w.classList.add('open');
    }, 900);
  }

  function boot() {
    mount();
    lockChip();
    welcomeIfNeeded();
    const r = T().render;
    T().render = function () {
      r();
      try {
        lockChip();
        paint();
      } catch (e) {}
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 700));
  else setTimeout(boot, 700);
})();
