/* ===== ريزم للفنادق — المشاركة بين الأجهزة (مزامنة) =====
   محلي أولاً: كل حفظ بيتم على الجهاز فوراً. الطابور بيترفع لما النت يرجع.
   التعارض: الأحدث يفوز لكل يافطة، والحذف علامة بتفضل محفوظة. */
(function () {
  const API =
    localStorage.getItem('rhythmSyncApi') ||
    'https://rhythm-hotels-sync.kareem-wahba.workers.dev';
  const META = 'rhythmSyncV1';
  const PUSH_DEBOUNCE = 4000;
  const PULL_EVERY = 45000;

  const T = () => window.__T;
  const el = (id) => document.getElementById(id);

  function hash(s) {
    let h = 5381;
    for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return (h >>> 0).toString(36) + ':' + s.length;
  }
  function load() {
    try {
      return JSON.parse(localStorage.getItem(META)) || {};
    } catch {
      return {};
    }
  }
  let st = load();
  st.shadow = st.shadow || {};
  function persist() {
    try {
      localStorage.setItem(META, JSON.stringify(st));
    } catch {}
  }

  let busy = false;
  let timer = null;
  let lastErr = '';
  let lastOk = st.lastSync || 0;

  const api = async (path, body, token) => {
    const r = await fetch(API.replace(/\/$/, '') + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: Object.assign(
        { 'content-type': 'application/json' },
        token ? { authorization: 'Bearer ' + token } : {}
      ),
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error(j.error || 'http_' + r.status);
    return j;
  };

  /* ---------- جمع التغييرات المحلية ---------- */
  function collect() {
    const d = T().data;
    const changes = [];
    const now = Date.now();
    const seen = {};
    const put = (kind, item) => {
      const k = kind + ':' + item.id;
      seen[k] = 1;
      const h = hash(JSON.stringify(item));
      const sh = st.shadow[k];
      if (sh && sh.h === h && !sh.d) return;
      const upd = now;
      st.shadow[k] = { u: upd, h };
      changes.push({ kind, id: item.id, upd, payload: item });
    };
    (d.signs || []).forEach((s) => s && s.id && put('sign', s));
    (d.hotels || []).forEach((h) => h && h.id && put('hotel', h));
    Object.keys(st.shadow).forEach((k) => {
      if (seen[k]) return;
      const sh = st.shadow[k];
      if (sh.d) return;
      const i = k.indexOf(':');
      const kind = k.slice(0, i);
      const id = k.slice(i + 1);
      const upd = now;
      st.shadow[k] = { u: upd, h: null, d: 1 };
      changes.push({ kind, id, upd, deleted: true });
    });
    return changes;
  }

  /* ---------- تطبيق ما جاء من السيرفر ---------- */
  function apply(changes) {
    const d = T().data;
    let touched = false;
    for (const c of changes) {
      const k = c.kind + ':' + c.id;
      const sh = st.shadow[k];
      if (sh && sh.u > c.upd) continue; // نسختنا أحدث
      if (c.kind === 'sign') {
        const arr = d.signs || (d.signs = []);
        const i = arr.findIndex((x) => x.id === c.id);
        if (c.deleted) {
          if (i >= 0) {
            arr.splice(i, 1);
            touched = true;
          }
          st.shadow[k] = { u: c.upd, h: null, d: 1 };
        } else if (c.payload) {
          if (i >= 0) arr[i] = c.payload;
          else arr.push(c.payload);
          st.shadow[k] = { u: c.upd, h: hash(JSON.stringify(c.payload)) };
          touched = true;
        }
      } else if (c.kind === 'hotel') {
        const arr = d.hotels || (d.hotels = []);
        const i = arr.findIndex((x) => x.id === c.id);
        if (c.deleted) {
          if (i >= 0) {
            arr.splice(i, 1);
            touched = true;
          }
          st.shadow[k] = { u: c.upd, h: null, d: 1 };
        } else if (c.payload) {
          if (i >= 0) arr[i] = c.payload;
          else arr.push(c.payload);
          st.shadow[k] = { u: c.upd, h: hash(JSON.stringify(c.payload)) };
          touched = true;
        }
      }
    }
    return touched;
  }

  /* ---------- المزامنة ---------- */
  async function syncNow(manual) {
    if (!st.token) return;
    if (busy) return;
    if (!navigator.onLine) {
      lastErr = 'offline';
      paint();
      return;
    }
    busy = true;
    lastErr = '';
    paint();
    try {
      const changes = collect();
      const res = await api('/api/sync', { since: st.seq || 0, changes }, st.token);
      st.seq = res.seq || st.seq || 0;
      const touched = apply(res.changes || []);
      if (touched) {
        T().db.write(T().data);
        T().render();
        if (window.__syncDraw) window.__syncDraw();
      }
      if (changes.length && res.applied === 0 && (res.changes || []).length) {
        /* في تغييرات اترفضت لأن عند السيرفر أحدث — نجيبها في الدورة الجاية */
      }
      st.lastSync = Date.now();
      lastOk = st.lastSync;
      persist();
    } catch (e) {
      lastErr = String(e.message || e);
      if (lastErr === 'bad_token' || lastErr === 'revoked') {
        st.token = '';
        persist();
      }
    } finally {
      busy = false;
      paint();
      if (manual && !lastErr) toast('تمت المزامنة');
    }
  }

  function schedule() {
    if (!st.token) return;
    clearTimeout(timer);
    timer = setTimeout(() => syncNow(false), PUSH_DEBOUNCE);
  }

  function toast(m) {
    try {
      T().toast(m);
    } catch {}
  }

  /* ---------- الواجهة ---------- */
  function ago(t) {
    if (!t) return 'لسه';
    const s = Math.floor((Date.now() - t) / 1000);
    if (s < 60) return 'من لحظات';
    if (s < 3600) return `من ${Math.floor(s / 60)} دقيقة`;
    if (s < 86400) return `من ${Math.floor(s / 3600)} ساعة`;
    return new Date(t).toLocaleDateString('ar-EG');
  }

  function pendingCount() {
    const d = T().data;
    let n = 0;
    const seen = {};
    (d.signs || []).forEach((s) => {
      const k = 'sign:' + s.id;
      seen[k] = 1;
      const sh = st.shadow[k];
      if (!sh || sh.h !== hash(JSON.stringify(s)) || sh.d) n++;
    });
    (d.hotels || []).forEach((h) => {
      const k = 'hotel:' + h.id;
      seen[k] = 1;
      const sh = st.shadow[k];
      if (!sh || sh.h !== hash(JSON.stringify(h)) || sh.d) n++;
    });
    Object.keys(st.shadow).forEach((k) => {
      if (!seen[k] && !st.shadow[k].d) n++;
    });
    return n;
  }

  function paint() {
    const box = el('syncBody');
    if (!box) return;
    const status = el('syncStatus');
    if (!st.token) {
      if (status) status.textContent = 'مش مفعّلة. فعّلها عشان فريق الفندق يشتغل على نفس الحصر من أكتر من جهاز.';
      if (!el('syncCreateBtn')) {
        box.innerHTML =
          '<div class="arow"><button class="primary" id="syncCreateBtn">إنشاء كود للفندق</button>' +
          '<button class="secondary" id="syncJoinBtn">الانضمام بكود</button></div>' +
          '<div id="syncForm"></div>' +
          '<p class="sign-meta" style="margin-top:10px">التطبيق شغال أوفلاين زي ما هو. المزامنة بتحصل لما يكون فيه نت.</p>';
        el('syncCreateBtn').onclick = () => formCreate();
        el('syncJoinBtn').onclick = () => formJoin();
      }
      return;
    }
    const code = st.code || '';
    const shown = code.length === 8 ? code.slice(0, 4) + '-' + code.slice(4) : code;
    if (status)
      status.textContent = `متصل بكود ${shown} · آخر مزامنة ${ago(lastOk)}` + (lastErr === 'offline' ? ' · بانتظار النت' : lastErr ? ' · خطأ: ' + lastErr : '');
    const pend = pendingCount();
    box.innerHTML =
      `<div class="arow" style="align-items:center;gap:10px;flex-wrap:wrap">
         <button class="primary" id="syncNowBtn"${busy ? ' disabled' : ''}>${busy ? 'بيزامن…' : 'مزامنة الآن'}</button>
         <button class="secondary" id="syncShareBtn">مشاركة الكود</button>
       </div>
       <p class="sign-meta" style="margin-top:8px">${pend ? 'فيه ' + pend + ' تغيير مستني الرفع' : 'كل التغييرات مرفوعة'} · ${navigator.onLine ? 'متصل بالنت' : 'من غير نت'}</p>
       <div class="arow" style="margin-top:8px;flex-wrap:wrap">
         <button class="small-btn" id="syncPinBtn">تغيير الرقم السري</button>
         <button class="small-btn" id="syncDevBtn">أجهزة الغرفة</button>
         <button class="small-btn" id="syncLeaveBtn" style="color:#b3261e">فصل هذا الجهاز</button>
       </div>
       <div id="syncExtra" style="margin-top:10px"></div>`;
    el('syncNowBtn').onclick = () => syncNow(true);
    el('syncShareBtn').onclick = () => shareCode(shown);
    el('syncPinBtn').onclick = () => formPin();
    el('syncDevBtn').onclick = () => listDevices();
    el('syncLeaveBtn').onclick = () => leave();
  }
  window.__syncPaint = paint;

  function shareCode(shown) {
    const hotel = (T().data.hotels || [])[0];
    const name = hotel ? hotel.name : 'الفندق';
    const txt =
      `كود المشاركة لتطبيق ريزم — ${name}\n` +
      `الكود: ${shown}\n` +
      `الرقم السري: (اكتبه هنا)\n` +
      `التطبيق: ${location.origin + location.pathname}\n` +
      `افتح الإعدادات ← المشاركة بين الأجهزة ← الانضمام بكود.`;
    window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank');
  }

  function formCreate() {
    el('syncForm').innerHTML =
      `<div style="margin-top:12px">
         <label>رقم سري للمشاركة (4-8 أرقام)<input id="syncPin1" inputmode="numeric" type="password" autocomplete="new-password"></label>
         <label style="margin-top:8px">تأكيد الرقم<input id="syncPin2" inputmode="numeric" type="password" autocomplete="new-password"></label>
         <label style="margin-top:8px">اسم الفندق (اختياري)<input id="syncName" value="${((T().data.hotels || [])[0] || {}).name || ''}"></label>
         <button class="primary" id="syncCreateGo" style="margin-top:10px">إنشاء الكود</button>
       </div>`;
    el('syncCreateGo').onclick = async () => {
      const p1 = (el('syncPin1').value || '').replace(/\D/g, '');
      const p2 = (el('syncPin2').value || '').replace(/\D/g, '');
      if (p1.length < 4 || p1.length > 8) return toast('الرقم السري 4-8 أرقام');
      if (p1 !== p2) return toast('الرقمين مش متطابقين');
      if (!navigator.onLine) return toast('محتاج نت لإنشاء الكود');
      try {
        const r = await api('/api/room', { pin: p1, name: el('syncName').value || '', deviceName: deviceName() });
        st = { code: r.code, token: r.token, deviceId: r.deviceId, seq: 0, shadow: {}, lastSync: 0 };
        persist();
        toast('اتعمل كود الفندق');
        paint();
        syncNow(false);
      } catch (e) {
        toast('مقدرتش أعمل الكود: ' + e.message);
      }
    };
  }

  function formJoin() {
    el('syncForm').innerHTML =
      `<div style="margin-top:12px">
         <label>كود الفندق<input id="syncCode" placeholder="8 حروف" autocapitalize="characters" style="text-transform:uppercase"></label>
         <label style="margin-top:8px">الرقم السري<input id="syncPin" inputmode="numeric" type="password" autocomplete="off"></label>
         <button class="primary" id="syncJoinGo" style="margin-top:10px">انضمام</button>
       </div>`;
    el('syncJoinGo').onclick = async () => {
      const code = (el('syncCode').value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      const pin = (el('syncPin').value || '').replace(/\D/g, '');
      if (code.length < 6) return toast('اكتب كود الفندق صح');
      if (pin.length < 4) return toast('اكتب الرقم السري');
      if (!navigator.onLine) return toast('محتاج نت للانضمام');
      try {
        const r = await api('/api/join', { code, pin, deviceName: deviceName() });
        /* نسخة الفنادق مقفولة على فندق واحد: بنمسح المحلي ونسحب بيانات غرفة الفندق */
        const d = T().data;
        try { if (T().takeSnapshot) await T().takeSnapshot(true); } catch (e) {}
        d.hotels = [];
        d.signs = [];
        T().db.write(d);
        T().render();
        st = { code: r.code, token: r.token, deviceId: r.deviceId, seq: 0, shadow: {}, lastSync: 0 };
        persist();
        toast('تم الانضمام');
        paint();
        await syncNow(false);
        const after = T().data;
        after.settings = after.settings || {};
        if (!(after.hotels || []).some((h) => h.id === after.settings.currentHotelId) && (after.hotels || []).length) {
          after.settings.currentHotelId = after.hotels[0].id;
        }
        after.settings.useDemo = false;
        T().db.write(after);
        T().render();
        if (window.__syncDraw) window.__syncDraw();
        if (window.__hotelPaint) window.__hotelPaint();
      } catch (e) {
        toast(e.message === 'wrong_pin' ? 'الرقم السري غلط' : e.message === 'not_found' ? 'الكود مش موجود' : 'مقدرتش أنضم: ' + e.message);
      }
    };
  }

  function formPin() {
    const x = el('syncExtra');
    x.innerHTML =
      `<label>الرقم السري الحالي<input id="syncOldPin" inputmode="numeric" type="password"></label>
       <label style="margin-top:8px">الرقم الجديد<input id="syncNewPin" inputmode="numeric" type="password"></label>
       <button class="secondary" id="syncPinGo" style="margin-top:10px">حفظ الرقم الجديد</button>`;
    el('syncPinGo').onclick = async () => {
      const o = (el('syncOldPin').value || '').replace(/\D/g, '');
      const n = (el('syncNewPin').value || '').replace(/\D/g, '');
      if (n.length < 4) return toast('الرقم الجديد 4-8 أرقام');
      try {
        await api('/api/pin', { oldPin: o, newPin: n }, st.token);
        toast('اتغير الرقم السري');
        x.innerHTML = '';
      } catch (e) {
        toast(e.message === 'wrong_pin' ? 'الرقم الحالي غلط' : 'مقدرتش أغيّر: ' + e.message);
      }
    };
  }

  async function listDevices() {
    const x = el('syncExtra');
    try {
      const r = await api('/api/devices', undefined, st.token);
      x.innerHTML = (r.devices || [])
        .map(
          (d) =>
            `<div style="display:flex;gap:8px;align-items:center;justify-content:space-between;padding:6px 0;border-bottom:1px solid #eef2ee">
               <span>${d.name || 'جهاز'}${d.id === st.deviceId ? ' (هذا الجهاز)' : ''}${Number(d.revoked) ? ' — مفصول' : ''}</span>
               ${d.id === st.deviceId || Number(d.revoked) ? '' : `<button class="small-btn" data-rev="${d.id}" style="color:#b3261e">فصل</button>`}
             </div>`
        )
        .join('');
      x.querySelectorAll('[data-rev]').forEach((b) => {
        b.onclick = async () => {
          await api('/api/devices/revoke', { deviceId: b.dataset.rev }, st.token).catch(() => {});
          listDevices();
        };
      });
    } catch (e) {
      x.textContent = 'مقدرتش أجيب الأجهزة: ' + e.message;
    }
  }

  function leave() {
    if (!confirm('فصل الجهاز معناه إن التعديلات الجديدة مش هتتزامن من الجهاز ده. البيانات المحلية هتفضل موجودة. نكمل؟')) return;
    api('/api/leave', {}, st.token).catch(() => {});
    st = { shadow: {} };
    persist();
    paint();
    toast('تم فصل الجهاز');
  }

  function deviceName() {
    const h = (T().data.hotels || [])[0];
    const base = (h && h.name) || 'جهاز';
    return (base + ' — ' + (navigator.platform || '') ).slice(0, 60);
  }

  /* ---------- التركيب ---------- */
  function mount() {
    const view = document.getElementById('view-settings');
    if (!view || document.getElementById('syncPanel')) return;
    const panel = document.createElement('div');
    panel.className = 'panel';
    panel.id = 'syncPanel';
    panel.innerHTML = '<h2>المشاركة بين الأجهزة</h2><p class="sign-meta" id="syncStatus">…</p><div id="syncBody"></div>';
    const bk = document.getElementById('bkPanel');
    if (bk && bk.parentNode === view) view.insertBefore(panel, bk);
    else view.appendChild(panel);
    paint();
  }

  function boot() {
    mount();
    const write = T().db.write.bind(T().db);
    T().db.write = function (d) {
      write(d);
      try {
        schedule();
      } catch {}
    };
    window.addEventListener('online', () => {
      lastErr = '';
      syncNow(false);
    });
    window.addEventListener('offline', () => {
      lastErr = 'offline';
      paint();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && st.token) syncNow(false);
    });
    setInterval(() => {
      if (st.token && document.visibilityState === 'visible') syncNow(false);
    }, PULL_EVERY);
    if (st.token) setTimeout(() => syncNow(false), 1500);
    paint();
  }

  window.__sync = { syncNow, state: () => st, paint, formCreate, formJoin, reset: () => { st = { shadow: {} }; persist(); paint(); } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 600));
  else setTimeout(boot, 600);
})();
