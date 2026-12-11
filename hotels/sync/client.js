/* ===== ريزم للفنادق — المشاركة بين الأجهزة (مزامنة) =====
   محلي أولاً: كل حفظ بيتم على الجهاز فوراً. الطابور بيترفع لما النت يرجع.
   التعارض: الأحدث يفوز لكل يافطة، والحذف علامة بتفضل محفوظة.
   الإرسال على دفعات (١٠٠ تغيير في الطلب)، ومفيش تغيير بيتعلّم «مرفوع» غير لما السيرفر
   يأكد إنه اتطبق. لو سجل أكبر من حد السيرفر بنصغّر الصور ونحاول تاني، ولو مش نفع
   بنعلّمه «مش بيتزامن» ونقول للمهندس اسم اللافتة بدل ما نسكت. */
(function () {
  const API =
    localStorage.getItem('rhythmSyncApi') ||
    'https://rhythm-hotels-sync.kareem-wahba.workers.dev';
  const META = 'rhythmSyncV1';
  const PUSH_DEBOUNCE = 4000;
  const PULL_EVERY = 45000;
  const BATCH_MAX = 100; /* أقصى عدد تغييرات في الطلب الواحد */
  const BATCH_MIN = 20; /* أصغر دفعة بعد التقليص عند فشل السيرفر */
  const RETRY_MS = 10000;
  const PULL_ROUNDS = 10;
  const DEFAULT_MAX_PAYLOAD = 120000;
  const PHOTO_FIELDS = ['photo', 'afterPhoto', 'issuePhoto'];
  const SHRINK_STEPS = [[800, 0.45], [640, 0.42], [520, 0.4], [420, 0.35]];

  const T = () => window.__T;
  const el = (id) => document.getElementById(id);
  const esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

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
  st.pending = st.pending || {};
  function persist() {
    try {
      localStorage.setItem(META, JSON.stringify(st));
    } catch {}
  }

  let busy = false;
  let timer = null;
  let retryTimer = null;
  let lastErr = '';
  let lastOk = st.lastSync || 0;
  const warned = {};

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
    if (!r.ok || !j.ok) {
      const e = new Error(j.error || 'http_' + r.status);
      e.status = r.status;
      throw e;
    }
    return j;
  };

  const maxPayload = () => Number(st.maxPayload) || DEFAULT_MAX_PAYLOAD;

  /* ---------- جمع التغييرات المحلية (من غير ما نعلّمها مرفوعة) ---------- */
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
      if (sh && sh.h === h && !sh.d) {
        delete st.pending[k]; /* متزامن ومش متغير */
        return;
      }
      const p = st.pending[k];
      const upd = p && p.h === h ? p.u : now; /* نفس الوقت عبر المحاولات */
      st.pending[k] = { u: upd, h };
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
      const p = st.pending[k];
      const upd = p ? p.u : now;
      st.pending[k] = { u: upd, h: null, d: 1 };
      changes.push({ kind, id, upd, deleted: true });
    });
    return changes;
  }

  /* ---------- تطبيق ما جاء من السيرفر ---------- */
  function ourUpd(k) {
    const p = st.pending[k];
    const sh = st.shadow[k];
    return Math.max(p ? p.u : 0, sh ? sh.u : 0);
  }
  function apply(changes) {
    const d = T().data;
    let touched = false;
    for (const c of changes) {
      const k = c.kind + ':' + c.id;
      if (ourUpd(k) > c.upd) continue; /* نسختنا أحدث */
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

  function itemOf(kind, id) {
    const arr = kind === 'sign' ? T().data.signs || [] : T().data.hotels || [];
    return arr.find((x) => x && x.id === id);
  }
  function labelOf(kind, id) {
    const it = itemOf(kind, id);
    if (!it) return id;
    return kind === 'sign' ? it.code || it.id : it.name || it.id;
  }

  /* ---------- تأكيد / رفض تغيير ---------- */
  function confirmChange(c) {
    const k = c.kind + ':' + c.id;
    if (c.deleted) st.shadow[k] = { u: c.upd, h: null, d: 1 };
    else st.shadow[k] = { u: c.upd, h: hash(JSON.stringify(c.payload)) };
    delete st.pending[k];
  }
  function blockChange(c, reason) {
    const k = c.kind + ':' + c.id;
    st.shadow[k] = c.deleted
      ? { u: c.upd, h: null, d: 1, blocked: reason }
      : { u: c.upd, h: hash(JSON.stringify(c.payload)), blocked: reason };
    delete st.pending[k];
  }
  function note(key, msg) {
    if (warned[key]) return;
    warned[key] = 1;
    toast(msg);
  }

  function blockedList() {
    const out = [];
    Object.keys(st.shadow).forEach((k) => {
      const sh = st.shadow[k];
      if (!sh || !sh.blocked) return;
      const i = k.indexOf(':');
      const kind = k.slice(0, i);
      const id = k.slice(i + 1);
      out.push({ kind, id, label: labelOf(kind, id), reason: sh.blocked });
    });
    return out;
  }

  /* ---------- تصغير الصور لما السجل يكبر عن حد السيرفر ---------- */
  function photoSlots(o, out) {
    if (!o || typeof o !== 'object') return out;
    PHOTO_FIELDS.forEach((f) => {
      if (typeof o[f] === 'string' && o[f].indexOf('data:image/') === 0) out.push([o, f]);
    });
    const defects = o.inst && Array.isArray(o.inst.defects) ? o.inst.defects : null;
    if (defects) defects.forEach((d) => {
      if (d && typeof d.photo === 'string' && d.photo.indexOf('data:image/') === 0) out.push([d, 'photo']);
    });
    return out;
  }
  function shrinkDataUrl(url, max, q) {
    return new Promise((resolve) => {
      try {
        const img = new Image();
        img.onload = () => {
          try {
            const scale = Math.min(1, max / Math.max(img.width || max, img.height || max));
            const c = document.createElement('canvas');
            c.width = Math.max(1, Math.round((img.width || max) * scale));
            c.height = Math.max(1, Math.round((img.height || max) * scale));
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            resolve(c.toDataURL('image/jpeg', q));
          } catch (e) {
            resolve(null);
          }
        };
        img.onerror = () => resolve(null);
        img.src = url;
      } catch (e) {
        resolve(null);
      }
    });
  }
  async function shrinkPayload(c, limit) {
    if (c.kind !== 'sign' || !c.payload) return null;
    const target = Math.floor(limit * 0.85);
    const clone = JSON.parse(JSON.stringify(c.payload));
    for (let s = 0; s < SHRINK_STEPS.length; s++) {
      const slots = photoSlots(clone, []);
      if (!slots.length) return null; /* مفيش صور نصغّرها */
      for (let i = 0; i < slots.length; i++) {
        const out = await shrinkDataUrl(slots[i][0][slots[i][1]], SHRINK_STEPS[s][0], SHRINK_STEPS[s][1]);
        if (!out) return null;
        slots[i][0][slots[i][1]] = out;
      }
      if (JSON.stringify(clone).length <= target) return clone;
    }
    return null;
  }
  function writeShrunk(kind, id, payload) {
    const d = T().data;
    const arr = kind === 'sign' ? d.signs : d.hotels;
    if (!arr) return;
    const i = arr.findIndex((x) => x && x.id === id);
    if (i < 0) return;
    arr[i] = payload;
    try {
      T().db.write(d);
      T().render();
    } catch (e) {}
  }

  /* ---------- دفع التغييرات على دفعات ---------- */
  async function handleResults(slice, results) {
    let applied = 0;
    for (let j = 0; j < slice.length; j++) {
      const c = slice[j];
      const r = results[j];
      const k = c.kind + ':' + c.id;
      if (!r) continue;
      if (r.status === 'applied') {
        confirmChange(c);
        applied++;
      } else if (r.status === 'newer') {
        delete st.pending[k];
        apply([{ kind: c.kind, id: c.id, upd: r.upd, deleted: !!r.deleted, payload: r.payload || null }]);
        note('newer:' + k, 'فيه نسخة أحدث على السيرفر من ' + labelOf(c.kind, c.id) + ' — اتحدّثت عندك');
      } else if (r.status === 'too_large') {
        await shrinkAndRetry(c, Number(r.max) || maxPayload());
      } else if (r.status === 'room_full') {
        blockChange(c, 'room_full');
        note('full:' + k, 'الغرفة وصلت الحد الأقصى — ' + labelOf(c.kind, c.id) + ' مش هتتزامن');
      } else {
        blockChange(c, 'rejected');
        note('rej:' + k, 'السيرفر رفض ' + labelOf(c.kind, c.id));
      }
    }
    return applied;
  }

  async function shrinkAndRetry(c, limit) {
    const k = c.kind + ':' + c.id;
    const shrunk = await shrinkPayload(c, limit);
    if (shrunk) {
      writeShrunk(c.kind, c.id, shrunk); /* هيترفع تاني في الدورة الجاية */
      delete st.pending[k];
      note('shrunk:' + k, 'صور ' + labelOf(c.kind, c.id) + ' اتصغّرت عشان تزامن');
    } else {
      blockChange(c, 'too_large');
      note('big:' + k, 'لافتة ' + labelOf(c.kind, c.id) + ' كبيرة على المزامنة — قلّل الصور');
    }
  }

  /* بيرفع شريحة واحدة. لو السيرفر رفض جزء منها من غير ما يقول السبب (سيرفر قديم)
     بنقسّمها نصين ونحاول تاني، والتغيير الواحد اللي بيرجع مرفوض بنحاول نصغّره وبعدها بنعلّمه. */
  async function pushSlice(slice) {
    if (!slice.length) return 0;
    const res = await api('/api/sync', { since: st.seq || 0, changes: slice }, st.token);
    st.seq = res.seq || st.seq || 0;
    if (res.maxPayload) st.maxPayload = Number(res.maxPayload) || st.maxPayload;
    const touched = apply(res.changes || []);
    if (touched) {
      T().db.write(T().data);
      T().render();
      if (window.__syncDraw) window.__syncDraw();
    }
    if (Array.isArray(res.results)) return await handleResults(slice, res.results);
    if (Number(res.applied) >= slice.length) {
      slice.forEach(confirmChange);
      return slice.length;
    }
    if (slice.length === 1) {
      const c = slice[0];
      const k = c.kind + ':' + c.id;
      const sh = st.shadow[k];
      const h = c.deleted ? null : hash(JSON.stringify(c.payload));
      const synced = c.deleted ? !!(sh && sh.d) : !!(sh && sh.h === h && !sh.d);
      if (synced) {
        delete st.pending[k]; /* اتطبق فعلًا ووصل في نفس الرد */
        return 0;
      }
      const size = c.deleted ? 0 : JSON.stringify(c.payload || null).length;
      if (c.kind === 'sign' && size > maxPayload() * 0.9) {
        await shrinkAndRetry(c, maxPayload());
        return 0;
      }
      blockChange(c, 'rejected');
      note('rej:' + k, 'مش متزامنة: ' + labelOf(c.kind, c.id) + ' — السيرفر رفضها');
      return 0;
    }
    const mid = Math.ceil(slice.length / 2);
    const a = await pushSlice(slice.slice(0, mid));
    const b = await pushSlice(slice.slice(mid));
    return a + b;
  }

  async function pushBatches(changes) {
    let i = 0;
    let size = BATCH_MAX;
    let applied = 0;
    let rounds = 0;
    while (i < changes.length) {
      if (rounds++ > 200) break;
      const slice = changes.slice(i, i + size);
      try {
        applied += await pushSlice(slice);
        i += slice.length;
        if (size < BATCH_MAX) size = Math.min(BATCH_MAX, size * 2);
      } catch (e) {
        const retryable = !e.status || e.status >= 500 || e.status === 429;
        if (retryable && size > BATCH_MIN) {
          size = Math.max(BATCH_MIN, Math.floor(size / 2)); /* نصغّر الدفعة ونحاول تاني */
          continue;
        }
        throw e;
      }
    }
    return applied;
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
      if (changes.length) await pushBatches(changes);
      /* سحب أي جديد من الأجهزة التانية */
      for (let round = 0; round < PULL_ROUNDS; round++) {
        const res = await api('/api/sync', { since: st.seq || 0, changes: [] }, st.token);
        st.seq = res.seq || st.seq || 0;
        if (res.maxPayload) st.maxPayload = Number(res.maxPayload) || st.maxPayload;
        const touched = apply(res.changes || []);
        if (touched) {
          T().db.write(T().data);
          T().render();
          if (window.__syncDraw) window.__syncDraw();
        }
        if (!res.changes || res.changes.length < 2000) break;
      }
      st.lastSync = Date.now();
      lastOk = st.lastSync;
      persist();
    } catch (e) {
      lastErr = String(e.message || e);
      if (lastErr === 'bad_token' || lastErr === 'revoked') {
        st.token = '';
        persist();
      } else {
        persist();
        scheduleRetry();
      }
    } finally {
      busy = false;
      paint();
      if (manual && !lastErr) toast('تمت المزامنة');
    }
  }

  function scheduleRetry() {
    if (retryTimer || !st.token) return;
    retryTimer = setTimeout(() => {
      retryTimer = null;
      syncNow(false);
    }, RETRY_MS);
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

  function blockedLine() {
    const list = blockedList();
    if (!list.length) return '';
    const names = list.slice(0, 4).map((b) => esc(b.label)).join('، ');
    const more = list.length > 4 ? ' +' + (list.length - 4) : '';
    const why = list[0].reason === 'too_large' ? 'الصور كبيرة على المزامنة — قلّل صور اللافتة' : list[0].reason === 'room_full' ? 'الغرفة وصلت الحد الأقصى' : 'مرفوضة من السيرفر';
    return `<p class="sign-meta" style="margin-top:8px;color:#b3261e">⚠ مش بتتزامن (${list.length}): ${names}${more} — ${why}</p>`;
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
       ${blockedLine()}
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
        st = { code: r.code, token: r.token, deviceId: r.deviceId, seq: 0, shadow: {}, pending: {}, lastSync: 0, maxPayload: r.maxPayload };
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
        st = { code: r.code, token: r.token, deviceId: r.deviceId, seq: 0, shadow: {}, pending: {}, lastSync: 0, maxPayload: r.maxPayload };
        persist();
        toast('تم الانضمام');
        paint();
        await syncNow(false);
        T().render();
        const after = T().data;
        after.settings = after.settings || {};
        if (!(after.hotels || []).some((h) => h.id === after.settings.currentHotelId) && (after.hotels || []).length) {
          after.settings.currentHotelId = after.hotels[0].id;
        }
        after.settings.useDemo = false;
        T().db.write(after);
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
    st = { shadow: {}, pending: {} };
    persist();
    paint();
    toast('تم فصل الجهاز');
  }

  function deviceName() {
    const h = (T().data.hotels || [])[0];
    const base = (h && h.name) || 'جهاز';
    return (base + ' — ' + (navigator.platform || '')).slice(0, 60);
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

  window.__sync = {
    syncNow,
    state: () => st,
    paint,
    blocked: blockedList,
    pending: () => Object.keys(st.pending).length,
    formCreate,
    formJoin,
    reset: () => { st = { shadow: {}, pending: {} }; persist(); paint(); },
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 600));
  else setTimeout(boot, 600);
})();
